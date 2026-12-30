import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { getIpHash } from '#lib/server/auth.js';
import { db } from '#lib/server/platform.js';
import {
	getPrintlooperAccount,
	MAX_STL_UPLOAD_BYTES,
	PrintlooperApiError,
	quotaDayBucket,
	quotaHourBucket,
	readBoundedBodyBytes,
	reservePrintlooperQuota,
	sanitizeStlFilename,
	uploadStlToPrintlooper,
	validateBinaryStl
} from '#lib/server/printlooper.js';

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.PRINTLOOPER_API_KEY;
	if (!apiKey) {
		return Response.json({ error: '3D print ordering is not active yet.' }, { status: 503 });
	}

	const declaredLen = Number(request.headers.get('content-length') ?? '0');
	if (Number.isFinite(declaredLen) && declaredLen > MAX_STL_UPLOAD_BYTES) {
		return Response.json(
			{ error: 'Model file exceeds the 15 MB upload limit. Try a smaller scale such as 1:150 or 1:200.' },
			{ status: 413 }
		);
	}

	try {
		const account = await getPrintlooperAccount(apiKey);
		const isPreview = request.headers.get('x-printlooper-preview') === '1';
		if (!account.approved && !isPreview) {
			return Response.json(
				{ error: '3D print ordering is currently in partner preview.' },
				{ status: 403 }
			);
		}

		const ipHash = await getIpHash(request);
		const database = db();
		const hourly = await reservePrintlooperQuota(database, quotaHourBucket('pl_up_ip', ipHash), 8);
		if (!hourly.allowed) {
			return Response.json(
				{ error: 'Too many model uploads right now. Please wait a few minutes and try again.' },
				{ status: 429 }
			);
		}
		const daily = await reservePrintlooperQuota(database, quotaDayBucket('pl_up_ip', ipHash), 20);
		if (!daily.allowed) {
			return Response.json(
				{ error: 'Daily model upload limit reached. Please try again tomorrow.' },
				{ status: 429 }
			);
		}
		const globalDaily = await reservePrintlooperQuota(
			database,
			quotaDayBucket('pl_up_global', 'all'),
			150
		);
		if (!globalDaily.allowed) {
			return Response.json(
				{ error: '3D print uploads are temporarily busy. Please try again shortly.' },
				{ status: 429 }
			);
		}

		const bytes = await readBoundedBodyBytes(request, MAX_STL_UPLOAD_BYTES);
		if (!bytes) {
			return Response.json(
				{ error: 'Model file exceeds the 15 MB upload limit. Try a smaller scale such as 1:150 or 1:200.' },
				{ status: 413 }
			);
		}
		const check = validateBinaryStl(bytes);
		if (!check.ok) {
			return Response.json({ error: check.error }, { status: check.status });
		}

		const filename = sanitizeStlFilename(request.headers.get('x-stl-filename'));
		const scaleHeader = request.headers.get('x-stl-scale') ?? '100';
		const scaleClean = /^(50|100|150|200)$/.test(scaleHeader) ? scaleHeader : '100';
		const idempotencyKey = request.headers.get('x-idempotency-key')?.trim() || undefined;

		const file = await uploadStlToPrintlooper(apiKey, {
			filename,
			bytes,
			metadata: {
				source: 'truedraft-cad',
				scale: `1:${scaleClean}`,
				triangles: String(check.triangleCount)
			},
			idempotencyKey
		});

		return Response.json({
			fileId: file.id,
			filename: file.filename,
			status: file.status,
			reviewStatus: file.review_status,
			needsReview: file.needs_review,
			geometry: file.geometry,
			failure: file.failure
		});
	} catch (err) {
		if (err instanceof PrintlooperApiError) {
			return Response.json(
				{ error: err.message, code: err.code },
				{ status: err.httpStatus >= 500 ? 502 : err.httpStatus }
			);
		}
		return Response.json(
			{ error: 'Could not upload your 3D model to Printlooper. Please try again.' },
			{ status: 502 }
		);
	}
};
