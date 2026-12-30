import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { getIpHash } from '#lib/server/auth.js';
import { db } from '#lib/server/platform.js';
import {
	createPrintlooperCheckout,
	getPrintlooperAccount,
	isValidHexColor,
	isValidPrintlooperId,
	PrintlooperApiError,
	quotaHourBucket,
	reservePrintlooperQuota,
	sanitizeCatalogToken
} from '#lib/server/printlooper.js';

interface CheckoutBody {
	fileId?: unknown;
	material?: unknown;
	colorHex?: unknown;
	finish?: unknown;
	strength?: unknown;
	quantity?: unknown;
	supplierId?: unknown;
	planName?: unknown;
	scaleDenominator?: unknown;
	sessionId?: unknown;
	idempotencyKey?: unknown;
}

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.PRINTLOOPER_API_KEY;
	if (!apiKey) {
		return Response.json({ error: '3D print ordering is not active yet.' }, { status: 503 });
	}

	let body: CheckoutBody;
	try {
		body = (await request.json()) as CheckoutBody;
	} catch {
		return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
	}

	if (!isValidPrintlooperId(body.fileId, 'file')) {
		return Response.json({ error: 'Invalid fileId.' }, { status: 400 });
	}
	const material = sanitizeCatalogToken(body.material);
	const colorHex = isValidHexColor(body.colorHex) ? body.colorHex.trim().toLowerCase() : null;
	const finish = sanitizeCatalogToken(body.finish);
	const strength = sanitizeCatalogToken(body.strength) ?? 'display';
	const quantity =
		typeof body.quantity === 'number' && Number.isFinite(body.quantity)
			? Math.max(1, Math.min(99, Math.floor(body.quantity)))
			: 1;
	const supplierId =
		typeof body.supplierId === 'string' && /^[A-Za-z0-9_-]{3,80}$/.test(body.supplierId.trim())
			? body.supplierId.trim()
			: null;
	const planName =
		typeof body.planName === 'string' ? body.planName.trim().slice(0, 120) || null : null;
	const scaleNum = Number(body.scaleDenominator ?? 100);
	const scaleDenominator =
		scaleNum === 50 || scaleNum === 100 || scaleNum === 150 || scaleNum === 200 ? scaleNum : 100;
	const sessionId =
		typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 64) : '';
	const idempotencyKey =
		typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
			? body.idempotencyKey.trim().slice(0, 128)
			: undefined;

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
		const quota = await reservePrintlooperQuota(database, quotaHourBucket('pl_chk_ip', ipHash), 15);
		if (!quota.allowed) {
			return Response.json(
				{ error: 'Too many checkout attempts. Please wait a few minutes and try again.' },
				{ status: 429 }
			);
		}

		const reference = sessionId ? `td:${sessionId}:${scaleDenominator}` : `td:${scaleDenominator}:${Date.now()}`;
		const checkout = await createPrintlooperCheckout(apiKey, {
			fileId: body.fileId,
			reference,
			material,
			colorHex,
			finish,
			strength,
			quantity,
			supplierId,
			idempotencyKey
		});

		if (!checkout.url) {
			return Response.json(
				{ error: 'Checkout link was unavailable. Please try starting a fresh checkout.' },
				{ status: 502 }
			);
		}

		await database
			.prepare(
				'INSERT INTO printlooper_orders ' +
					'(checkout_id, file_id, reference, status, scale_denominator, plan_name, material, color_hex, strength, quantity, updated_at) ' +
					'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP) ' +
					'ON CONFLICT (checkout_id) DO NOTHING'
			)
			.bind(
				checkout.id,
				body.fileId,
				reference,
				checkout.status,
				scaleDenominator,
				planName,
				material,
				colorHex,
				strength,
				quantity
			)
			.run();

		return Response.json({
			checkoutId: checkout.id,
			url: checkout.url,
			fileStatus: checkout.file_status ?? 'processing'
		});
	} catch (err) {
		if (err instanceof PrintlooperApiError) {
			return Response.json(
				{ error: err.message, code: err.code },
				{ status: err.httpStatus >= 500 ? 502 : err.httpStatus }
			);
		}
		return Response.json({ error: 'Could not create Printlooper checkout right now.' }, { status: 502 });
	}
};
