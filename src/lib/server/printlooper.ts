import type { D1Database } from '@cloudflare/workers-types';

export const PRINTLOOPER_API_BASE = 'https://api.printlooper.com/api/partner/v1';
export const PRINTLOOPER_SUCCESS_URL = 'https://www.truedraftcad.com/printed';
export const PRINTLOOPER_CANCEL_URL = 'https://www.truedraftcad.com/studio';

export const MAX_STL_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MIN_STL_TRIANGLES = 4;
export const MAX_STL_TRIANGLES = 300_000;

const CACHE_TTL_MS = 5 * 60 * 1000;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const US_ZIP_RE = /^\d{5}$/;
const SAFE_TOKEN_RE = /^[A-Za-z0-9 _.-]{1,48}$/;

export interface PrintlooperAccountStatus {
	configured: boolean;
	status: string;
	approved: boolean;
	liveEnabled: boolean;
	readyToEarn: boolean;
	reviewMode: boolean;
	markupEnabled: boolean;
	defaultMarkupPercent: number;
	defaultMarkupFixedCents: number;
}

export interface PrintlooperCatalogMaterial {
	type: string;
	finishes: string[];
	supplier_count: number;
}

export interface PrintlooperCatalogStrength {
	id: string;
	infill: number;
}

export interface PrintlooperCatalogColor {
	material: string;
	finish: string;
	name: string;
	hex: string;
	color_family: string | null;
	supplier_count: number;
}

export interface PrintlooperCatalogData {
	materials: PrintlooperCatalogMaterial[];
	strengths: PrintlooperCatalogStrength[];
	colors: PrintlooperCatalogColor[];
	selectedMaterial: string;
	shippingCountries: string[];
	currency: string;
}

export interface PrintlooperFileGeometry {
	dimensions_mm: { x: number | null; y: number | null; z: number | null };
	volume_mm3: number | null;
	weight_grams: number | null;
	part_count: number;
	print_strategy: string;
}

export interface PrintlooperFileResult {
	id: string;
	filename: string;
	size_bytes: number;
	status: 'awaiting_upload' | 'processing' | 'ready' | 'failed';
	review_status: 'clear' | 'flagged' | 'rejected';
	needs_review: boolean;
	geometry: PrintlooperFileGeometry | null;
	failure: { code: string; message: string } | null;
}

export interface PrintlooperQuoteOffer {
	supplier_id: string;
	name: string;
	location: string | null;
	lead_time_days: number | null;
	unit_price_cents: number;
	total_cents: number;
	hardware_cents: number;
	markup_cents: number;
	total_with_markup_cents: number;
	unit_price_with_markup_cents: number;
	shipping_cents: number | null;
	shipping_is_estimate: boolean | null;
	estimated_delivery_days: number | null;
	delivered_total_cents: number | null;
	delivered_total_with_markup_cents: number | null;
	fits_build_volume: boolean | null;
	matches_color: boolean | null;
	accepting_orders: boolean;
	listed_last: boolean;
}

export interface PrintlooperQuoteResponse {
	file_id: string;
	material: string;
	color_hex: string | null;
	finish: string | null;
	strength: string;
	quantity: number;
	postal_code: string | null;
	currency: string;
	estimate: boolean;
	offers: PrintlooperQuoteOffer[];
	generated_at: string;
}

export interface PrintlooperCheckoutResponse {
	id: string;
	status: 'open' | 'completed' | 'expired' | 'cancelled';
	url: string | null;
	file_id: string;
	file_status?: 'ready' | 'processing';
	reference: string | null;
	order_id: string | null;
	advice?: Array<{ code: string; message: string; fix: string }>;
}

export interface PrintlooperPublicOrderStatus {
	checkoutId: string;
	orderId: string | null;
	status: string;
	planName: string | null;
	scaleDenominator: number | null;
	material: string | null;
	colorHex: string | null;
	strength: string | null;
	quantity: number;
	totalCents: number | null;
	supplierName: string | null;
	carrier: string | null;
	trackingNumber: string | null;
	trackingUrl: string | null;
	updatedAt: string | null;
}

export class PrintlooperApiError extends Error {
	readonly httpStatus: number;
	readonly code: string;
	readonly requestId: string | null;

	constructor(httpStatus: number, code: string, message: string, requestId: string | null = null) {
		super(message);
		this.name = 'PrintlooperApiError';
		this.httpStatus = httpStatus;
		this.code = code;
		this.requestId = requestId;
	}
}

export type StlValidationResult =
	| { ok: true; triangleCount: number; byteLength: number }
	| { ok: false; status: 400 | 413; error: string };

export function validateBinaryStl(bytes: Uint8Array): StlValidationResult {
	if (bytes.byteLength < 84) {
		return { ok: false, status: 400, error: 'Model file is too small to be a valid binary STL.' };
	}
	if (bytes.byteLength > MAX_STL_UPLOAD_BYTES) {
		return {
			ok: false,
			status: 413,
			error: 'Model file exceeds the 15 MB upload limit. Try a smaller scale such as 1:150 or 1:200.'
		};
	}

	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const triangleCount = view.getUint32(80, true);
	if (triangleCount < MIN_STL_TRIANGLES || triangleCount > MAX_STL_TRIANGLES) {
		return {
			ok: false,
			status: 400,
			error: 'Invalid binary STL triangle count.'
		};
	}

	const expectedBytes = 84 + triangleCount * 50;
	if (bytes.byteLength !== expectedBytes) {
		return {
			ok: false,
			status: 400,
			error: 'STL byte length does not match binary triangle count.'
		};
	}

	return { ok: true, triangleCount, byteLength: bytes.byteLength };
}

export function sanitizeStlFilename(raw: string | null | undefined): string {
	const cleaned = (raw ?? '')
		.replace(/\.stl$/i, '')
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 72);
	const base = cleaned || 'truedraft-floor-plan-model';
	return `${base}.stl`;
}

export function isValidPrintlooperId(
	id: unknown,
	prefix: 'file' | 'chk' | 'ord'
): id is string {
	if (typeof id !== 'string') return false;
	const re = new RegExp(`^${prefix}_[A-Za-z0-9_-]{4,96}$`);
	return re.test(id);
}

export function isValidHexColor(value: unknown): value is string {
	return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function isValidUsZip(value: unknown): value is string {
	return typeof value === 'string' && US_ZIP_RE.test(value.trim());
}

export function sanitizeCatalogToken(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (!SAFE_TOKEN_RE.test(trimmed)) return null;
	return trimmed;
}

export function validateSignedUploadUrl(rawUrl: string): boolean {
	try {
		const u = new URL(rawUrl);
		if (u.protocol !== 'https:') return false;
		if (u.username || u.password) return false;
		const host = u.hostname.toLowerCase();
		if (
			!host ||
			host === 'localhost' ||
			host.endsWith('.local') ||
			host.endsWith('.internal') ||
			/^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
			host.includes(':')
		) {
			return false;
		}
		return host === 'storage.googleapis.com' || host.endsWith('.storage.googleapis.com');
	} catch {
		return false;
	}
}

export function validatePrintlooperCheckoutUrl(rawUrl: unknown): rawUrl is string {
	if (typeof rawUrl !== 'string') return false;
	try {
		const u = new URL(rawUrl);
		if (u.protocol !== 'https:') return false;
		if (u.username || u.password) return false;
		const host = u.hostname.toLowerCase();
		return host === 'printlooper.com' || host.endsWith('.printlooper.com');
	} catch {
		return false;
	}
}

export function sanitizeHttpUrl(rawUrl: unknown): string | null {
	if (typeof rawUrl !== 'string') return null;
	const trimmed = rawUrl.trim();
	if (!trimmed || trimmed.length > 2048) return null;
	try {
		const u = new URL(trimmed);
		if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
		if (u.username || u.password) return null;
		return u.toString();
	} catch {
		return null;
	}
}

export async function readBoundedBodyBytes(
	request: Request,
	maxBytes: number
): Promise<Uint8Array | null> {
	if (!request.body) {
		const arr = new Uint8Array(await request.arrayBuffer());
		return arr.byteLength > maxBytes ? null : arr;
	}
	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel();
				return null;
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	const out = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return out;
}

export function selectPreferredOffer(
	offers: PrintlooperQuoteOffer[]
): PrintlooperQuoteOffer | null {
	if (!offers || offers.length === 0) return null;
	const regular = offers.filter((o) => !o.listed_last && o.accepting_orders !== false);
	const pool = regular.length > 0 ? regular : offers;
	const colorMatch = pool.find((o) => o.matches_color === true);
	return colorMatch ?? pool[0] ?? null;
}

export async function reservePrintlooperQuota(
	database: D1Database,
	bucketKey: string,
	cap: number
): Promise<{ allowed: boolean; used: number }> {
	const safeCap = Math.max(1, Math.floor(cap));
	const row = await database
		.prepare(
			'INSERT INTO printlooper_quotas (bucket_key, used, updated_at) VALUES (?, 1, CURRENT_TIMESTAMP) ' +
				'ON CONFLICT (bucket_key) DO UPDATE SET used = used + 1, updated_at = CURRENT_TIMESTAMP ' +
				'WHERE used < ? RETURNING used'
		)
		.bind(bucketKey, safeCap)
		.first<{ used: number }>();

	if (!row) {
		return { allowed: false, used: safeCap };
	}
	return { allowed: true, used: row.used };
}

export function quotaHourBucket(prefix: string, id: string, now = new Date()): string {
	const hourKey = now.toISOString().slice(0, 13);
	return `${prefix}:h:${hourKey}:${id}`;
}

export function quotaDayBucket(prefix: string, id: string, now = new Date()): string {
	const dayKey = now.toISOString().slice(0, 10);
	return `${prefix}:d:${dayKey}:${id}`;
}

interface CacheEntry<T> {
	value: T;
	expiresAt: number;
}

let accountCache: CacheEntry<PrintlooperAccountStatus> | null = null;
let rawCatalogCache: CacheEntry<{
	materials: PrintlooperCatalogMaterial[];
	strengths: PrintlooperCatalogStrength[];
	shippingCountries: string[];
	currency: string;
}> | null = null;
const colorsCache = new Map<string, CacheEntry<PrintlooperCatalogColor[]>>();

export function clearPrintlooperCaches(): void {
	accountCache = null;
	rawCatalogCache = null;
	colorsCache.clear();
}

async function plFetchJson<T>(
	apiKey: string,
	path: string,
	init: RequestInit = {},
	fetchFn: typeof fetch = fetch
): Promise<T> {
	const headers = new Headers(init.headers);
	headers.set('Authorization', `Bearer ${apiKey}`);
	if (init.body && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json');
	}

	const res = await fetchFn(`${PRINTLOOPER_API_BASE}${path}`, {
		...init,
		headers
	});

	let parsed: unknown = null;
	try {
		parsed = await res.json();
	} catch {
		parsed = null;
	}

	if (!res.ok) {
		const errObj =
			parsed && typeof parsed === 'object' && 'error' in parsed
				? (parsed as { error?: { code?: unknown; message?: unknown; request_id?: unknown } }).error
				: undefined;
		const code = typeof errObj?.code === 'string' ? errObj.code : `http_${res.status}`;
		const message =
			typeof errObj?.message === 'string'
				? errObj.message
				: `Printlooper request failed with HTTP ${res.status}`;
		const requestId = typeof errObj?.request_id === 'string' ? errObj.request_id : null;
		throw new PrintlooperApiError(res.status, code, message, requestId);
	}

	return parsed as T;
}

export async function getPrintlooperAccount(
	apiKey: string | undefined,
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperAccountStatus> {
	if (!apiKey) {
		return {
			configured: false,
			status: 'unconfigured',
			approved: false,
			liveEnabled: false,
			readyToEarn: false,
			reviewMode: false,
			markupEnabled: false,
			defaultMarkupPercent: 0,
			defaultMarkupFixedCents: 0
		};
	}

	const now = Date.now();
	if (accountCache && accountCache.expiresAt > now) {
		return accountCache.value;
	}

	const raw = await plFetchJson<{
		status: string;
		live_enabled: boolean;
		review_mode: boolean;
		setup?: { ready_to_earn?: boolean };
		markup?: {
			enabled?: boolean;
			default_percent?: number;
			default_fixed_cents?: number;
		};
	}>(apiKey, '/account', { method: 'GET' }, fetchFn);

	const value: PrintlooperAccountStatus = {
		configured: true,
		status: raw.status,
		approved: raw.status === 'approved' && raw.live_enabled === true,
		liveEnabled: raw.live_enabled === true,
		readyToEarn: raw.setup?.ready_to_earn === true,
		reviewMode: raw.review_mode === true,
		markupEnabled: raw.markup?.enabled === true,
		defaultMarkupPercent: raw.markup?.default_percent ?? 0,
		defaultMarkupFixedCents: raw.markup?.default_fixed_cents ?? 0
	};

	accountCache = { value, expiresAt: now + CACHE_TTL_MS };
	return value;
}

export async function getPrintlooperCatalog(
	apiKey: string,
	requestedMaterial?: string | null,
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperCatalogData> {
	const now = Date.now();
	let baseCatalog = rawCatalogCache && rawCatalogCache.expiresAt > now ? rawCatalogCache.value : null;

	if (!baseCatalog) {
		const raw = await plFetchJson<{
			materials: PrintlooperCatalogMaterial[];
			strengths: PrintlooperCatalogStrength[];
			shipping?: { countries?: string[]; currency?: string };
		}>(apiKey, '/catalog', { method: 'GET' }, fetchFn);

		baseCatalog = {
			materials: (raw.materials ?? []).filter((m) => m.supplier_count > 0),
			strengths: raw.strengths ?? [],
			shippingCountries: raw.shipping?.countries ?? ['US'],
			currency: raw.shipping?.currency ?? 'usd'
		};
		rawCatalogCache = { value: baseCatalog, expiresAt: now + CACHE_TTL_MS };
	}

	const preferredDefault =
		baseCatalog.materials.find((m) => m.type.toUpperCase() === 'PLA')?.type ??
		baseCatalog.materials[0]?.type ??
		'PLA';

	const cleanReq = sanitizeCatalogToken(requestedMaterial);
	const selectedMaterial =
		cleanReq && baseCatalog.materials.some((m) => m.type.toLowerCase() === cleanReq.toLowerCase())
			? baseCatalog.materials.find((m) => m.type.toLowerCase() === cleanReq.toLowerCase())!.type
			: preferredDefault;

	const cacheKey = selectedMaterial.toLowerCase();
	let colors =
		colorsCache.get(cacheKey) && colorsCache.get(cacheKey)!.expiresAt > now
			? colorsCache.get(cacheKey)!.value
			: null;

	if (!colors) {
		const rawColors = await plFetchJson<{
			data: Array<{
				material: string;
				finish: string;
				name: string;
				hex: string | null;
				color_family: string | null;
				supplier_count: number;
			}>;
		}>(
			apiKey,
			`/catalog/colors?material=${encodeURIComponent(selectedMaterial)}`,
			{ method: 'GET' },
			fetchFn
		);

		colors = (rawColors.data ?? [])
			.filter(
				(c): c is PrintlooperCatalogColor =>
					typeof c.hex === 'string' && HEX_COLOR_RE.test(c.hex) && c.supplier_count > 0
			)
			.sort((a, b) => b.supplier_count - a.supplier_count || a.name.localeCompare(b.name));

		colorsCache.set(cacheKey, { value: colors, expiresAt: now + CACHE_TTL_MS });
	}

	return {
		materials: baseCatalog.materials,
		strengths: baseCatalog.strengths,
		colors,
		selectedMaterial,
		shippingCountries: baseCatalog.shippingCountries,
		currency: baseCatalog.currency
	};
}

export async function uploadStlToPrintlooper(
	apiKey: string,
	opts: {
		filename: string;
		bytes: Uint8Array;
		metadata?: Record<string, string>;
		idempotencyKey?: string;
	},
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperFileResult> {
	const safeName = sanitizeStlFilename(opts.filename);
	const headers: Record<string, string> = {};
	if (opts.idempotencyKey) {
		headers['Idempotency-Key'] = opts.idempotencyKey.slice(0, 128);
	}

	const created = await plFetchJson<
		PrintlooperFileResult & {
			upload: {
				method: 'PUT';
				url: string;
				headers: Record<string, string>;
				expires_at: string;
			} | null;
		}
	>(
		apiKey,
		'/files',
		{
			method: 'POST',
			headers,
			body: JSON.stringify({
				filename: safeName,
				size_bytes: opts.bytes.byteLength,
				...(opts.metadata ? { metadata: opts.metadata } : {})
			})
		},
		fetchFn
	);

	if (!created.upload?.url || !validateSignedUploadUrl(created.upload.url)) {
		throw new PrintlooperApiError(
			502,
			'invalid_upload_url',
			'Printlooper returned an invalid signed upload URL.'
		);
	}

	const uploadHeaders = new Headers(created.upload.headers ?? {});
	if (!uploadHeaders.has('Content-Type')) {
		uploadHeaders.set('Content-Type', 'model/stl');
	}

	const bodyCopy = new Uint8Array(opts.bytes.byteLength);
	bodyCopy.set(opts.bytes);

	const putRes = await fetchFn(created.upload.url, {
		method: 'PUT',
		headers: uploadHeaders,
		body: bodyCopy
	});

	if (!putRes.ok) {
		throw new PrintlooperApiError(
			502,
			'storage_upload_failed',
			`Failed to upload STL bytes to Printlooper storage (HTTP ${putRes.status}).`
		);
	}

	const completed = await plFetchJson<PrintlooperFileResult>(
		apiKey,
		`/files/${encodeURIComponent(created.id)}/complete`,
		{ method: 'POST' },
		fetchFn
	);

	return completed;
}

export async function getPrintlooperFile(
	apiKey: string,
	fileId: string,
	waitSeconds = 10,
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperFileResult> {
	if (!isValidPrintlooperId(fileId, 'file')) {
		throw new PrintlooperApiError(400, 'invalid_file_id', 'Invalid Printlooper file identifier.');
	}
	const clampedWait = Math.max(0, Math.min(10, Math.floor(waitSeconds)));
	const qs = clampedWait > 0 ? `?wait=${clampedWait}` : '';
	return plFetchJson<PrintlooperFileResult>(
		apiKey,
		`/files/${encodeURIComponent(fileId)}${qs}`,
		{ method: 'GET' },
		fetchFn
	);
}

export async function quotePrintlooperFile(
	apiKey: string,
	opts: {
		fileId: string;
		material: string;
		colorHex: string;
		finish?: string | null;
		strength?: string | null;
		quantity: number;
		postalCode?: string | null;
	},
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperQuoteResponse> {
	const payload: Record<string, unknown> = {
		file_id: opts.fileId,
		material: opts.material,
		color_hex: opts.colorHex.toLowerCase(),
		quantity: Math.max(1, Math.min(99, Math.floor(opts.quantity)))
	};
	if (opts.finish) payload.finish = opts.finish;
	if (opts.strength) payload.strength = opts.strength;
	if (opts.postalCode && isValidUsZip(opts.postalCode)) {
		payload.postal_code = opts.postalCode.trim();
	}

	return plFetchJson<PrintlooperQuoteResponse>(
		apiKey,
		'/quotes',
		{
			method: 'POST',
			body: JSON.stringify(payload)
		},
		fetchFn
	);
}

export async function createPrintlooperCheckout(
	apiKey: string,
	opts: {
		fileId: string;
		reference: string;
		material?: string | null;
		colorHex?: string | null;
		finish?: string | null;
		strength?: string | null;
		quantity?: number;
		supplierId?: string | null;
		idempotencyKey?: string;
	},
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperCheckoutResponse> {
	const prefill: Record<string, unknown> = {};
	if (opts.material) prefill.material = opts.material;
	if (opts.colorHex && isValidHexColor(opts.colorHex)) {
		prefill.color_hex = opts.colorHex.toLowerCase();
	}
	if (opts.finish) prefill.finish = opts.finish;
	if (opts.strength) prefill.strength = opts.strength;
	if (opts.quantity && opts.quantity >= 1 && opts.quantity <= 99) {
		prefill.quantity = Math.floor(opts.quantity);
	}
	if (opts.supplierId && /^[A-Za-z0-9_-]{3,80}$/.test(opts.supplierId)) {
		prefill.supplier_id = opts.supplierId;
	}

	const headers: Record<string, string> = {};
	if (opts.idempotencyKey) {
		headers['Idempotency-Key'] = opts.idempotencyKey.slice(0, 128);
	}

	const checkout = await plFetchJson<PrintlooperCheckoutResponse>(
		apiKey,
		'/checkouts',
		{
			method: 'POST',
			headers,
			body: JSON.stringify({
				file_id: opts.fileId,
				success_url: PRINTLOOPER_SUCCESS_URL,
				cancel_url: PRINTLOOPER_CANCEL_URL,
				reference: opts.reference.slice(0, 255),
				prefill,
				display: {
					shops: 'auto',
					shop_order: 'price'
				}
			})
		},
		fetchFn
	);

	if (Array.isArray(checkout.advice) && checkout.advice.length > 0) {
		console.warn(
			JSON.stringify({
				event: 'printlooper_checkout_advice',
				checkout_id: checkout.id,
				advice: checkout.advice
			})
		);
	}

	if (checkout.url !== null && !validatePrintlooperCheckoutUrl(checkout.url)) {
		throw new PrintlooperApiError(
			502,
			'invalid_checkout_url',
			'Printlooper returned an invalid checkout URL.'
		);
	}

	return checkout;
}

export async function getPrintlooperPublicOrderStatus(
	apiKey: string | undefined,
	database: D1Database,
	checkoutId: string,
	fetchFn: typeof fetch = fetch
): Promise<PrintlooperPublicOrderStatus | null> {
	if (!isValidPrintlooperId(checkoutId, 'chk')) return null;

	const local = await database
		.prepare(
			'SELECT checkout_id, order_id, status, scale_denominator, plan_name, material, color_hex, strength, ' +
				'quantity, total_cents, supplier_name, carrier, tracking_number, tracking_url, updated_at ' +
				'FROM printlooper_orders WHERE checkout_id = ?'
		)
		.bind(checkoutId)
		.first<{
			checkout_id: string;
			order_id: string | null;
			status: string;
			scale_denominator: number;
			plan_name: string | null;
			material: string | null;
			color_hex: string | null;
			strength: string | null;
			quantity: number;
			total_cents: number | null;
			supplier_name: string | null;
			carrier: string | null;
			tracking_number: string | null;
			tracking_url: string | null;
			updated_at: string | null;
		}>();

	if (!local) return null;

	const result: PrintlooperPublicOrderStatus = {
		checkoutId: local.checkout_id,
		orderId: local.order_id,
		status: local.status,
		planName: local.plan_name,
		scaleDenominator: local.scale_denominator,
		material: local.material,
		colorHex: local.color_hex,
		strength: local.strength,
		quantity: local.quantity,
		totalCents: local.total_cents,
		supplierName: local.supplier_name,
		carrier: local.carrier,
		trackingNumber: local.tracking_number,
		trackingUrl: sanitizeHttpUrl(local.tracking_url),
		updatedAt: local.updated_at
	};

	if (!apiKey) return result;

	try {
		const chk = await plFetchJson<PrintlooperCheckoutResponse>(
			apiKey,
			`/checkouts/${encodeURIComponent(checkoutId)}`,
			{ method: 'GET' },
			fetchFn
		);

		let merged: PrintlooperPublicOrderStatus = { ...result };

		merged.orderId = chk.order_id ?? merged.orderId;
		if (chk.status === 'completed' && merged.status === 'open') {
			merged.status = 'completed';
		} else if (
			(chk.status === 'expired' || chk.status === 'cancelled') &&
			merged.status === 'open'
		) {
			merged.status = chk.status;
		}

		if (merged.orderId && isValidPrintlooperId(merged.orderId, 'ord')) {
			const ord = await plFetchJson<{
				id: string;
				status: string;
				quantity: number;
				item?: { material?: string | null; color_hex?: string | null; strength?: string | null } | null;
				supplier?: { name?: string | null } | null;
				amounts?: { total?: number; markup?: number } | null;
				shipping?: {
					carrier?: string | null;
					tracking_number?: string | null;
					tracking_url?: string | null;
				} | null;
			}>(apiKey, `/orders/${encodeURIComponent(merged.orderId)}`, { method: 'GET' }, fetchFn);

			merged = {
				...merged,
				status: ord.status,
				quantity: ord.quantity ?? merged.quantity,
				material: ord.item?.material ?? merged.material,
				colorHex: ord.item?.color_hex ?? merged.colorHex,
				strength: ord.item?.strength ?? merged.strength,
				totalCents: typeof ord.amounts?.total === 'number' ? ord.amounts.total : merged.totalCents,
				supplierName: ord.supplier?.name ?? merged.supplierName,
				carrier: ord.shipping?.carrier ?? merged.carrier,
				trackingNumber: ord.shipping?.tracking_number ?? merged.trackingNumber,
				trackingUrl: sanitizeHttpUrl(ord.shipping?.tracking_url) ?? merged.trackingUrl
			};
		}

		return merged;
	} catch {
		return result;
	}
}

export interface PrintlooperWebhookEnvelope {
	id?: unknown;
	type?: unknown;
	test?: unknown;
	livemode?: unknown;
	data?: {
		object?: Record<string, unknown>;
	};
}

export async function handlePrintlooperWebhookEvent(
	database: D1Database,
	event: PrintlooperWebhookEnvelope
): Promise<{ ignoredTest: boolean; newlyCompleted: boolean; checkoutId: string | null }> {
	if (event.test === true) {
		return { ignoredTest: true, newlyCompleted: false, checkoutId: null };
	}

	const type = typeof event.type === 'string' ? event.type : '';
	const obj = event.data?.object ?? {};
	const livemode = event.livemode === false ? 0 : 1;

	if (type.startsWith('checkout.')) {
		const checkoutId = typeof obj.id === 'string' ? obj.id : null;
		const fileId = typeof obj.file_id === 'string' ? obj.file_id : '';
		const orderId = typeof obj.order_id === 'string' ? obj.order_id : null;
		const status =
			type === 'checkout.completed'
				? 'completed'
				: type === 'checkout.expired'
					? 'expired'
					: typeof obj.status === 'string'
						? obj.status
						: 'open';
		const reference = typeof obj.reference === 'string' ? obj.reference : null;

		if (!checkoutId || !isValidPrintlooperId(checkoutId, 'chk')) {
			return { ignoredTest: false, newlyCompleted: false, checkoutId: null };
		}

		const existing = await database
			.prepare('SELECT status FROM printlooper_orders WHERE checkout_id = ?')
			.bind(checkoutId)
			.first<{ status: string }>();

		const advancedStatuses = new Set([
			'accepted',
			'in_production',
			'shipped',
			'delivered',
			'cancelled',
			'refunded'
		]);
		const wasCompleted =
			existing !== null &&
			(existing.status === 'completed' || advancedStatuses.has(existing.status));
		const nextStatus =
			existing !== null && advancedStatuses.has(existing.status) ? existing.status : status;

		if (existing) {
			await database
				.prepare(
					'UPDATE printlooper_orders SET order_id = COALESCE(?, order_id), status = ?, updated_at = CURRENT_TIMESTAMP WHERE checkout_id = ?'
				)
				.bind(orderId, nextStatus, checkoutId)
				.run();
		} else if (fileId) {
			await database
				.prepare(
					'INSERT INTO printlooper_orders (checkout_id, order_id, file_id, reference, status, livemode) VALUES (?, ?, ?, ?, ?, ?)'
				)
				.bind(checkoutId, orderId, fileId, reference, status, livemode)
				.run();
		}

		const newlyCompleted = type === 'checkout.completed' && !wasCompleted;
		if (newlyCompleted) {
			await database
				.prepare(
					'INSERT INTO funnel_events (session_id, event_name, tier, path, meta_json) VALUES (?, ?, ?, ?, ?)'
				)
				.bind(
					reference || checkoutId,
					'printlooper_order_paid',
					'printlooper',
					'/printed',
					JSON.stringify({ checkout_id: checkoutId, order_id: orderId, livemode: livemode === 1 })
				)
				.run();
		}

		return { ignoredTest: false, newlyCompleted, checkoutId };
	}

	if (type.startsWith('order.')) {
		const orderId = typeof obj.id === 'string' ? obj.id : null;
		const checkoutId = typeof obj.checkout_id === 'string' ? obj.checkout_id : null;
		const status = typeof obj.status === 'string' ? obj.status : type.slice('order.'.length);
		const amounts = (obj.amounts && typeof obj.amounts === 'object'
			? obj.amounts
			: {}) as Record<string, unknown>;
		const shipping = (obj.shipping && typeof obj.shipping === 'object'
			? obj.shipping
			: {}) as Record<string, unknown>;
		const supplier = (obj.supplier && typeof obj.supplier === 'object'
			? obj.supplier
			: {}) as Record<string, unknown>;

		const totalCents = typeof amounts.total === 'number' ? Math.round(amounts.total) : null;
		const markupCents = typeof amounts.markup === 'number' ? Math.round(amounts.markup) : null;
		const supplierName = typeof supplier.name === 'string' ? supplier.name : null;
		const carrier = typeof shipping.carrier === 'string' ? shipping.carrier : null;
		const trackingNumber =
			typeof shipping.tracking_number === 'string' ? shipping.tracking_number : null;
		const trackingUrl = sanitizeHttpUrl(shipping.tracking_url);

		if (checkoutId && isValidPrintlooperId(checkoutId, 'chk')) {
			await database
				.prepare(
					'UPDATE printlooper_orders SET order_id = COALESCE(?, order_id), status = ?, ' +
						'total_cents = COALESCE(?, total_cents), markup_cents = COALESCE(?, markup_cents), ' +
						'supplier_name = COALESCE(?, supplier_name), carrier = COALESCE(?, carrier), ' +
						'tracking_number = COALESCE(?, tracking_number), tracking_url = COALESCE(?, tracking_url), ' +
						'updated_at = CURRENT_TIMESTAMP WHERE checkout_id = ?'
				)
				.bind(
					orderId,
					status,
					totalCents,
					markupCents,
					supplierName,
					carrier,
					trackingNumber,
					trackingUrl,
					checkoutId
				)
				.run();
		} else if (orderId && isValidPrintlooperId(orderId, 'ord')) {
			await database
				.prepare(
					'UPDATE printlooper_orders SET status = ?, ' +
						'total_cents = COALESCE(?, total_cents), markup_cents = COALESCE(?, markup_cents), ' +
						'supplier_name = COALESCE(?, supplier_name), carrier = COALESCE(?, carrier), ' +
						'tracking_number = COALESCE(?, tracking_number), tracking_url = COALESCE(?, tracking_url), ' +
						'updated_at = CURRENT_TIMESTAMP WHERE order_id = ?'
				)
				.bind(
					status,
					totalCents,
					markupCents,
					supplierName,
					carrier,
					trackingNumber,
					trackingUrl,
					orderId
				)
				.run();
		}

		return { ignoredTest: false, newlyCompleted: false, checkoutId };
	}

	return { ignoredTest: false, newlyCompleted: false, checkoutId: null };
}
