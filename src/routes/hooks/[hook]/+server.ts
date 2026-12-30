import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { claimHookEvent, completeHookEvent } from '#lib/server/hook-events.js';
import {
	HookSecretError,
	PLATFORM_HOOK,
	readPlatformEvent,
	verifyPrintlooperSignature,
	verifyStandardWebhook,
	type VerifiedHook
} from '#lib/server/hooks.js';
import { fulfillPaidOrder } from '#lib/server/licenses.js';
import { db } from '#lib/server/platform.js';
import {
	handlePrintlooperWebhookEvent,
	type PrintlooperWebhookEnvelope
} from '#lib/server/printlooper.js';

const PRINTLOOPER_HOOK = 'printlooper';

interface PlatformEventPayload {
	type?: unknown;
	sample?: unknown;
	data?: {
		id?: unknown;
		client_reference_id?: unknown;
		payment_status?: unknown;
		amount_total?: unknown;
		currency?: unknown;
		customer_email?: unknown;
		customer_details?: { email?: unknown } | null;
		payment_intent?: unknown;
	};
}

export const POST: RequestHandler = async ({ request, params }) => {
	const rawBody = await request.text();
	const check = await verifyHook(params.hook, request.headers, rawBody);
	if (!check.ok) {
		return Response.json({ error: check.message }, { status: check.status });
	}
	const verified = check.verified;
	let parsedBody: unknown;
	try {
		parsedBody = JSON.parse(rawBody);
	} catch {
		return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const owed = await claimHookEvent(params.hook, verified.id, rawBody);
	if (!owed) return Response.json({ ok: true, duplicate: true });

	if (params.hook === PRINTLOOPER_HOOK) {
		const envelope = parsedBody as PrintlooperWebhookEnvelope;
		const outcome = await handlePrintlooperWebhookEvent(db(), envelope);
		console.log(
			JSON.stringify({
				hook: params.hook,
				id: verified.id,
				type: envelope.type,
				test: outcome.ignoredTest,
				checkoutId: outcome.checkoutId,
				newlyCompleted: outcome.newlyCompleted
			})
		);
		if (outcome.newlyCompleted) {
		}
		await completeHookEvent(params.hook, verified.id);
		return Response.json({ ok: true, test: outcome.ignoredTest });
	}

	const payload = parsedBody as PlatformEventPayload;
	const isSample = params.hook === PLATFORM_HOOK && payload.sample === true;
	console.log(
		JSON.stringify({ hook: params.hook, id: verified.id, type: payload.type, sample: isSample })
	);

	if (
		params.hook === PLATFORM_HOOK &&
		!isSample &&
		payload.type === 'stripe.checkout_session.completed' &&
		payload.data
	) {
		const data = payload.data;
		const paymentStatus = typeof data.payment_status === 'string' ? data.payment_status : '';
		const orderId = typeof data.client_reference_id === 'string' ? data.client_reference_id : '';
		const amountTotal = typeof data.amount_total === 'number' ? data.amount_total : -1;
		const currency = typeof data.currency === 'string' ? data.currency : '';
		const detailsEmail =
			data.customer_details && typeof data.customer_details.email === 'string'
				? data.customer_details.email
				: '';
		const customerEmail =
			detailsEmail || (typeof data.customer_email === 'string' ? data.customer_email : '');

		if (paymentStatus === 'paid' && orderId) {
			const result = await fulfillPaidOrder({
				orderId,
				stripeSessionId: typeof data.id === 'string' ? data.id : undefined,
				stripePaymentIntent:
					typeof data.payment_intent === 'string' ? data.payment_intent : undefined,
				customerEmail,
				amountTotal,
				currency
			});
			if (result.newlyPaid) {
			}
		}
	}

	await completeHookEvent(params.hook, verified.id);
	return Response.json({ ok: true });
};

type VerifyOutcome =
	| { ok: true; verified: VerifiedHook }
	| { ok: false; status: 401 | 404 | 503; message: string };

async function verifyHook(
	hook: string,
	headers: Headers,
	rawBody: string
): Promise<VerifyOutcome> {
	if (hook === PLATFORM_HOOK) {
		const event = readPlatformEvent(headers, rawBody);
		if (event === null) return { ok: false, status: 401, message: 'Not a platform delivery' };
		return { ok: true, verified: event };
	}
	if (hook === PRINTLOOPER_HOOK) {
		const secret = env.PRINTLOOPER_WEBHOOK_SECRET;
		if (!secret) {
			return { ok: false, status: 503, message: 'Printlooper webhook secret is not configured yet' };
		}
		try {
			const verified = await verifyPrintlooperSignature(headers, rawBody, secret);
			if (verified === null) return { ok: false, status: 401, message: 'Bad signature' };
			return { ok: true, verified };
		} catch (failure) {
			if (failure instanceof HookSecretError) {
				return { ok: false, status: 503, message: failure.message };
			}
			throw failure;
		}
	}
	if (!Object.hasOwn(HOOK_SECRETS, hook)) return { ok: false, status: 404, message: 'Not found' };
	const secret = HOOK_SECRETS[hook]();
	if (!secret) return { ok: false, status: 503, message: 'This hook has no secret configured yet' };
	try {
		const verified = await verifyStandardWebhook(headers, rawBody, secret);
		if (verified === null) return { ok: false, status: 401, message: 'Bad signature' };
		return { ok: true, verified };
	} catch (failure) {
		if (failure instanceof HookSecretError) {
			return { ok: false, status: 503, message: failure.message };
		}
		throw failure;
	}
}

const HOOK_SECRETS: Record<string, () => string | undefined> = {
	example: () => env.EXAMPLE_HOOK_SECRET
};
