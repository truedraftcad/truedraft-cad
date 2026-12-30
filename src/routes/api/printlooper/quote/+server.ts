import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { getIpHash } from '#lib/server/auth.js';
import { db } from '#lib/server/platform.js';
import {
	getPrintlooperAccount,
	isValidHexColor,
	isValidPrintlooperId,
	isValidUsZip,
	PrintlooperApiError,
	quotaHourBucket,
	quotePrintlooperFile,
	reservePrintlooperQuota,
	sanitizeCatalogToken
} from '#lib/server/printlooper.js';

interface QuoteBody {
	fileId?: unknown;
	material?: unknown;
	colorHex?: unknown;
	finish?: unknown;
	strength?: unknown;
	quantity?: unknown;
	postalCode?: unknown;
}

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.PRINTLOOPER_API_KEY;
	if (!apiKey) {
		return Response.json({ error: '3D print ordering is not active yet.' }, { status: 503 });
	}

	let body: QuoteBody;
	try {
		body = (await request.json()) as QuoteBody;
	} catch {
		return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
	}

	if (!isValidPrintlooperId(body.fileId, 'file')) {
		return Response.json({ error: 'Invalid fileId.' }, { status: 400 });
	}
	const material = sanitizeCatalogToken(body.material);
	if (!material) {
		return Response.json({ error: 'Invalid material.' }, { status: 400 });
	}
	if (!isValidHexColor(body.colorHex)) {
		return Response.json({ error: 'Invalid colorHex.' }, { status: 400 });
	}
	const finish = sanitizeCatalogToken(body.finish);
	const strength = sanitizeCatalogToken(body.strength) ?? 'display';
	const quantity =
		typeof body.quantity === 'number' && Number.isFinite(body.quantity)
			? Math.max(1, Math.min(99, Math.floor(body.quantity)))
			: 1;
	const postalCode = isValidUsZip(body.postalCode) ? body.postalCode.trim() : null;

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
		const quota = await reservePrintlooperQuota(db(), quotaHourBucket('pl_qt_ip', ipHash), 40);
		if (!quota.allowed) {
			return Response.json(
				{ error: 'Too many quote requests. Please wait a moment and try again.' },
				{ status: 429 }
			);
		}

		const quote = await quotePrintlooperFile(apiKey, {
			fileId: body.fileId,
			material,
			colorHex: body.colorHex,
			finish,
			strength,
			quantity,
			postalCode
		});

		return Response.json(quote);
	} catch (err) {
		if (err instanceof PrintlooperApiError) {
			return Response.json(
				{ error: err.message, code: err.code },
				{ status: err.httpStatus >= 500 ? 502 : err.httpStatus }
			);
		}
		return Response.json({ error: 'Could not calculate 3D print quote right now.' }, { status: 502 });
	}
};
