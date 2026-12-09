import type { D1Database } from '@cloudflare/workers-types';
import type { LicenseStatus } from '#lib/cad/types.js';
import { getIpHash } from '#lib/server/auth.js';
import { runAiFloorPlanTrace } from '#lib/server/trace.js';

export const MIN_IMAGE_BYTES = 64;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/;
const FEET_TO_METERS = 0.3048;

export interface TraceQuotaCaps {
	freeDailyPerIp: number;
	licensedDailyPerIp: number;
	globalDaily: number;
}

export const DEFAULT_TRACE_CAPS: TraceQuotaCaps = {
	freeDailyPerIp: 2,
	licensedDailyPerIp: 60,
	globalDaily: 150
};

export type ValidatedImageResult =
	| { ok: true; mime: 'png' | 'jpeg' | 'webp'; rawBase64: string; byteLength: number }
	| { ok: false; status: 400 | 413; error: string };

function hasPngMagic(bytes: Uint8Array): boolean {
	return (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	);
}

function hasJpegMagic(bytes: Uint8Array): boolean {
	return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function hasWebpMagic(bytes: Uint8Array): boolean {
	return (
		bytes.length >= 12 &&
		bytes[0] === 0x52 && // R
		bytes[1] === 0x49 && // I
		bytes[2] === 0x46 && // F
		bytes[3] === 0x46 && // F
		bytes[8] === 0x57 && // W
		bytes[9] === 0x45 && // E
		bytes[10] === 0x42 && // B
		bytes[11] === 0x50 // P
	);
}

export function validateImageDataUrl(imageDataUrl: unknown): ValidatedImageResult {
	if (typeof imageDataUrl !== 'string') {
		return { ok: false, status: 400, error: 'Missing imageDataUrl' };
	}

	// Early O(1) upper bound before regex/whitespace stripping on oversized payloads
	const MAX_DATA_URL_CHARS = Math.ceil(MAX_IMAGE_BYTES * 1.5) + 128;
	if (imageDataUrl.length > MAX_DATA_URL_CHARS) {
		return { ok: false, status: 413, error: 'Image exceeds 4MB maximum size.' };
	}

	const match = imageDataUrl.trim().match(DATA_URL_RE);
	if (!match) {
		return {
			ok: false,
			status: 400,
			error: 'Unsupported image format. Please upload a PNG, JPEG, or WebP image.'
		};
	}

	const declaredKind = match[1] === 'jpg' ? 'jpeg' : (match[1] as 'png' | 'jpeg' | 'webp');
	const rawBase64 = match[2].replace(/\s+/g, '');

	if (rawBase64.length === 0 || rawBase64.length % 4 !== 0) {
		return { ok: false, status: 400, error: 'Malformed base64 image payload.' };
	}

	const approxBytes = Math.floor((rawBase64.length * 3) / 4);
	if (approxBytes > MAX_IMAGE_BYTES) {
		return { ok: false, status: 413, error: 'Image exceeds 4MB maximum size.' };
	}

	let decoded: string;
	try {
		decoded = atob(rawBase64);
	} catch {
		return { ok: false, status: 400, error: 'Malformed base64 image payload.' };
	}

	const byteLength = decoded.length;
	if (byteLength > MAX_IMAGE_BYTES) {
		return { ok: false, status: 413, error: 'Image exceeds 4MB maximum size.' };
	}
	if (byteLength < MIN_IMAGE_BYTES) {
		return {
			ok: false,
			status: 400,
			error: 'Image payload is too small to be a valid floor plan image.'
		};
	}

	const headerLen = Math.min(16, byteLength);
	const header = new Uint8Array(headerLen);
	for (let i = 0; i < headerLen; i++) {
		header[i] = decoded.charCodeAt(i);
	}

	const magicMatches =
		(declaredKind === 'png' && hasPngMagic(header)) ||
		(declaredKind === 'jpeg' && hasJpegMagic(header)) ||
		(declaredKind === 'webp' && hasWebpMagic(header));

	if (!magicMatches) {
		return {
			ok: false,
			status: 400,
			error: 'Image bytes do not match a valid PNG, JPEG, or WebP file.'
		};
	}

	return { ok: true, mime: declaredKind, rawBase64, byteLength };
}

export function getUtcDayKey(now: Date = new Date()): string {
	return now.toISOString().slice(0, 10);
}

async function atomicIncrementBucket(
	database: D1Database,
	bucketKey: string,
	cap: number
): Promise<{ allowed: boolean; used: number }> {
	if (cap <= 0) return { allowed: false, used: 0 };
	await database
		.prepare('INSERT OR IGNORE INTO ai_trace_quotas (bucket_key, used) VALUES (?, 0)')
		.bind(bucketKey)
		.run();
	const row = await database
		.prepare(
			`UPDATE ai_trace_quotas
			 SET used = used + 1, updated_at = CURRENT_TIMESTAMP
			 WHERE bucket_key = ? AND used < ?
			 RETURNING used`
		)
		.bind(bucketKey, cap)
		.first<{ used: number }>();
	if (!row) {
		return { allowed: false, used: cap };
	}
	return { allowed: true, used: row.used };
}

async function rollbackBucket(database: D1Database, bucketKey: string): Promise<void> {
	await database
		.prepare(
			`UPDATE ai_trace_quotas
			 SET used = CASE WHEN used > 0 THEN used - 1 ELSE 0 END,
			     updated_at = CURRENT_TIMESTAMP
			 WHERE bucket_key = ?`
		)
		.bind(bucketKey)
		.run()
		.catch(() => {});
}

export type InitialReservationResult =
	| {
			ok: true;
			logId: number | null;
			remainingTraces: number;
			dayKey: string;
	  }
	| {
			ok: false;
			status: 402 | 429;
			code: 'QUOTA_EXCEEDED' | 'RATE_LIMIT_EXCEEDED' | 'GLOBAL_LIMIT_EXCEEDED';
			error: string;
	  };

export async function reserveInitialTraceAttempt(params: {
	database: D1Database;
	ipHash: string;
	license: LicenseStatus;
	dayKey: string;
	caps?: TraceQuotaCaps;
}): Promise<InitialReservationResult> {
	const caps = params.caps ?? DEFAULT_TRACE_CAPS;
	const globalKey = `global:${params.dayKey}`;
	const ipTotalKey = `ip-total:${params.dayKey}:${params.ipHash}`;
	const ipFreeKey = `ip-free:${params.dayKey}:${params.ipHash}`;

	// 1. Atomic global daily ceiling across all users (protects against distributed floods)
	const globalRes = await atomicIncrementBucket(params.database, globalKey, caps.globalDaily);
	if (!globalRes.allowed) {
		return {
			ok: false,
			status: 429,
			code: 'GLOBAL_LIMIT_EXCEEDED',
			error:
				'Daily AI trace capacity is temporarily full. You can still place your image as a Scale Underlay and trace manually right now.'
		};
	}

	// 2. Atomic per-IP daily total safety ceiling
	const ipTotalRes = await atomicIncrementBucket(
		params.database,
		ipTotalKey,
		caps.licensedDailyPerIp
	);
	if (!ipTotalRes.allowed) {
		await rollbackBucket(params.database, globalKey);
		return {
			ok: false,
			status: 429,
			code: 'RATE_LIMIT_EXCEEDED',
			error: 'Daily per-IP AI trace safety limit reached. Please try again tomorrow.'
		};
	}

	// 3. Atomic user/tier quota reservation BEFORE any model call
	let remainingTraces = 0;
	if (params.license.licensed && params.license.licenseKey) {
		const updated = await params.database
			.prepare(
				`UPDATE licenses
				 SET ai_traces_used = ai_traces_used + 1
				 WHERE id = ? AND status = 'active' AND ai_traces_used < ai_traces_limit
				 RETURNING ai_traces_used, ai_traces_limit`
			)
			.bind(params.license.licenseKey)
			.first<{ ai_traces_used: number; ai_traces_limit: number }>();

		if (!updated) {
			await rollbackBucket(params.database, ipTotalKey);
			await rollbackBucket(params.database, globalKey);
			return {
				ok: false,
				status: 402,
				code: 'QUOTA_EXCEEDED',
				error:
					'AI trace limit reached for your current license. Upgrade your license for more AI sketch traces.'
			};
		}
		remainingTraces = Math.max(0, updated.ai_traces_limit - updated.ai_traces_used);
	} else {
		const ipFreeRes = await atomicIncrementBucket(params.database, ipFreeKey, caps.freeDailyPerIp);
		if (!ipFreeRes.allowed) {
			await rollbackBucket(params.database, ipTotalKey);
			await rollbackBucket(params.database, globalKey);
			return {
				ok: false,
				status: 402,
				code: 'QUOTA_EXCEEDED',
					error: `Daily free AI trace limit reached (${caps.freeDailyPerIp}/${caps.freeDailyPerIp}). Unlock a one-time license for 5 or 25 AI traces plus clean PDF/DXF/OBJ/STL exports.`
			};
		}
		remainingTraces = Math.max(0, caps.freeDailyPerIp - ipFreeRes.used);
	}

	// 4. Record reserved attempt in audit log BEFORE calling any AI model
	const inserted = await params.database
		.prepare(
			`INSERT INTO ai_trace_logs (client_hash, license_key, status, wall_count, model_used)
			 VALUES (?, ?, 'reserved', 0, NULL)
			 RETURNING id`
		)
		.bind(params.ipHash, params.license.licenseKey)
		.first<{ id: number }>()
		.catch(() => null);

	return {
		ok: true,
		logId: inserted?.id ?? null,
		remainingTraces,
		dayKey: params.dayKey
	};
}

// Atomically reserve an additional outbound model call before falling back to a secondary model.
// Ensures fallback attempts are never uncounted against global or per-IP limits.
export async function reserveFallbackModelAttempt(params: {
	database: D1Database;
	ipHash: string;
	isLicensed: boolean;
	dayKey: string;
	caps?: TraceQuotaCaps;
}): Promise<{ allowed: boolean; freeUsed?: number }> {
	const caps = params.caps ?? DEFAULT_TRACE_CAPS;
	const globalKey = `global:${params.dayKey}`;
	const ipTotalKey = `ip-total:${params.dayKey}:${params.ipHash}`;
	const ipFreeKey = `ip-free:${params.dayKey}:${params.ipHash}`;

	const globalRes = await atomicIncrementBucket(params.database, globalKey, caps.globalDaily);
	if (!globalRes.allowed) return { allowed: false };

	const ipTotalRes = await atomicIncrementBucket(
		params.database,
		ipTotalKey,
		caps.licensedDailyPerIp
	);
	if (!ipTotalRes.allowed) {
		await rollbackBucket(params.database, globalKey);
		return { allowed: false };
	}

	if (!params.isLicensed) {
		const ipFreeRes = await atomicIncrementBucket(params.database, ipFreeKey, caps.freeDailyPerIp);
		if (!ipFreeRes.allowed) {
			await rollbackBucket(params.database, ipTotalKey);
			await rollbackBucket(params.database, globalKey);
			return { allowed: false };
		}
		return { allowed: true, freeUsed: ipFreeRes.used };
	}

	return { allowed: true };
}

export async function finalizeTraceLog(
	database: D1Database,
	logId: number | null,
	status: 'ok' | 'empty' | 'error',
	wallCount: number,
	modelUsed: string | null
): Promise<void> {
	if (logId === null) return;
	await database
		.prepare(
			`UPDATE ai_trace_logs
			 SET status = ?, wall_count = ?, model_used = ?
			 WHERE id = ?`
		)
		.bind(status, wallCount, modelUsed, logId)
		.run()
		.catch(() => {});
}

interface TraceRequestBody {
	imageDataUrl?: unknown;
	widthFeet?: unknown;
	aspectRatio?: unknown;
}

export async function executeTraceRequest(params: {
	request: Request;
	database: D1Database;
	resolveLicense: (request: Request) => Promise<{ license: LicenseStatus }>;
	fetcher?: typeof fetch;
	now?: Date;
	caps?: TraceQuotaCaps;
}): Promise<Response> {
	const noStoreHeaders = { 'cache-control': 'no-store, private' };

	let body: TraceRequestBody;
	try {
		body = (await params.request.json()) as TraceRequestBody;
	} catch {
		return Response.json({ error: 'Invalid JSON body' }, { status: 400, headers: noStoreHeaders });
	}

	// Validate image format, base64 encoding, byte bounds, and binary magic bytes BEFORE quota or model calls
	const validated = validateImageDataUrl(body.imageDataUrl);
	if (!validated.ok) {
		return Response.json(
			{ error: validated.error },
			{ status: validated.status, headers: noStoreHeaders }
		);
	}

	const { license } = await params.resolveLicense(params.request);
	const ipHash = await getIpHash(params.request);
	const dayKey = getUtcDayKey(params.now);
	const caps = params.caps ?? DEFAULT_TRACE_CAPS;

	// Atomically reserve attempt BEFORE invoking any AI model (never refunded once reserved)
	const reservation = await reserveInitialTraceAttempt({
		database: params.database,
		ipHash,
		license,
		dayKey,
		caps
	});

	if (!reservation.ok) {
		return Response.json(
			{ error: reservation.error, code: reservation.code },
			{ status: reservation.status, headers: noStoreHeaders }
		);
	}

	const widthFeet =
		typeof body.widthFeet === 'number' && Number.isFinite(body.widthFeet) && body.widthFeet > 0
			? body.widthFeet
			: null;
	const hintWidthM = widthFeet ? widthFeet * FEET_TO_METERS : 12;
	const aspectRatio =
		typeof body.aspectRatio === 'number' &&
		Number.isFinite(body.aspectRatio) &&
		body.aspectRatio > 0
			? body.aspectRatio
			: 4 / 3;

	let remainingTraces = reservation.remainingTraces;

	try {
		const traced = await runAiFloorPlanTrace(validated.rawBase64, hintWidthM, aspectRatio, {
			fetcher: params.fetcher,
			beforeFallbackAttempt: async () => {
				const fb = await reserveFallbackModelAttempt({
					database: params.database,
					ipHash,
					isLicensed: Boolean(license.licensed && license.licenseKey),
					dayKey,
					caps
				});
				if (fb.allowed && typeof fb.freeUsed === 'number') {
					remainingTraces = Math.max(0, caps.freeDailyPerIp - fb.freeUsed);
				}
				return fb.allowed;
			}
		});

		if (traced.walls.length < 2) {
			await finalizeTraceLog(
				params.database,
				reservation.logId,
				'empty',
				traced.walls.length,
				traced.modelUsed
			);

			return Response.json(
				{
					error:
						'No clear floor plan walls were detected in that image. Try cropping closer to a top-down floor plan, or click "Place as Scale Underlay" below to trace over it manually.',
					code: 'NO_WALLS_DETECTED',
					remainingTraces
				},
				{ status: 422, headers: noStoreHeaders }
			);
		}

		await finalizeTraceLog(
			params.database,
			reservation.logId,
			'ok',
			traced.walls.length,
			traced.modelUsed
		);

		return Response.json(
			{
				ok: true,
				walls: traced.walls,
				openings: traced.openings,
				rooms: traced.rooms,
				modelUsed: traced.modelUsed,
				imageWidthMeters: traced.imageWidthMeters,
				remainingTraces
			},
			{ status: 200, headers: noStoreHeaders }
		);
	} catch (err) {
		console.error('AI trace failed:', err);
		await finalizeTraceLog(params.database, reservation.logId, 'error', 0, null);

		return Response.json(
			{
				error: 'AI sketch trace failed. Please try a clearer top-down floor plan image.',
				remainingTraces
			},
			{ status: 502, headers: noStoreHeaders }
		);
	}
}
