import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { getIpHash } from '#lib/server/auth.js';
import { db } from '#lib/server/platform.js';
import {
	getPrintlooperAccount,
	getPrintlooperFile,
	isValidPrintlooperId,
	PrintlooperApiError,
	quotaHourBucket,
	reservePrintlooperQuota
} from '#lib/server/printlooper.js';

export const GET: RequestHandler = async ({ params, request, url }) => {
	const apiKey = env.PRINTLOOPER_API_KEY;
	if (!apiKey) {
		return Response.json({ error: '3D print ordering is not active yet.' }, { status: 503 });
	}
	if (!isValidPrintlooperId(params.id, 'file')) {
		return Response.json({ error: 'Invalid model file ID.' }, { status: 400 });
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
		const pollQuota = await reservePrintlooperQuota(db(), quotaHourBucket('pl_poll_ip', ipHash), 60);
		if (!pollQuota.allowed) {
			return Response.json(
				{ error: 'Too many model status checks. Please wait a minute and try again.' },
				{ status: 429 }
			);
		}

		const waitParam = Number(url.searchParams.get('wait') ?? '10');
		const waitSeconds = Number.isFinite(waitParam) ? Math.max(0, Math.min(10, Math.floor(waitParam))) : 10;
		const file = await getPrintlooperFile(apiKey, params.id, waitSeconds);

		return Response.json({
			fileId: file.id,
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
		return Response.json({ error: 'Could not check model printability.' }, { status: 502 });
	}
};
