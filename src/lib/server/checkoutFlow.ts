import type { D1Database } from '@cloudflare/workers-types';
import {
	CHECKOUT_BIND_COOKIE,
	CHECKOUT_CLAIM_COOKIE,
	generateOpaqueToken,
	getSignedInUser,
	readCookie,
	serializeHttpOnlyCookie,
	sha256Hex,
	timingSafeEqualStrings
} from '#lib/server/auth.js';
import {
	findActiveLicenseByKey,
	fulfillPaidOrder,
	licenseRowToStatus,
	type OrderRow,
	type PaidTier
} from '#lib/server/licenses.js';
import type { StripeCheckoutSession } from '#lib/server/stripe.js';

const CLAIM_TTL_SECONDS = 10 * 60; // 10 minutes
export const BIND_COOKIE_TTL_SECONDS = 24 * 60 * 60; // 24 hours

interface CheckoutClaimRow {
	token_hash: string;
	order_id: string;
	license_key: string;
	tier: PaidTier;
	amount_cents: number;
	email: string | null;
	newly_paid: number;
	expires_at: string;
	consumed_at: string | null;
	created_at: string;
}

export async function createCheckoutBindToken(): Promise<{ rawToken: string; tokenHash: string }> {
	const rawToken = generateOpaqueToken(32);
	const tokenHash = await sha256Hex(rawToken);
	return { rawToken, tokenHash };
}

function buildRedirectResponse(
	location: string,
	cookies: string[] = []
): Response {
	const headers = new Headers({
		location,
		'cache-control': 'no-store, private',
		'referrer-policy': 'no-referrer'
	});
	for (const cookie of cookies) {
		headers.append('set-cookie', cookie);
	}
	return new Response(null, { status: 303, headers });
}

export async function handleCheckoutReturn(params: {
	database: D1Database;
	request: Request;
	sessionId: string;
	ref: string;
	isHttps: boolean;
	fetchSession: (sessionId: string) => Promise<StripeCheckoutSession>;
	onNewlyPaid?: () => Promise<void>;
}): Promise<Response> {
	const sessionId = params.sessionId.trim();
	const ref = params.ref.trim();
	const clearBindCookie = serializeHttpOnlyCookie(CHECKOUT_BIND_COOKIE, '', {
		maxAge: 0,
		secure: params.isHttps
	});

	if (!sessionId || !ref || !sessionId.startsWith('cs_')) {
		return buildRedirectResponse('/studio?checkout=error');
	}

	const order = await params.database
		.prepare('SELECT * FROM orders WHERE id = ? LIMIT 1')
		.bind(ref)
		.first<OrderRow>();

	if (!order) {
		return buildRedirectResponse('/studio?checkout=error');
	}

	// Strictly require stored stripe_session_id match so arbitrary sessions cannot be substituted
	if (!order.stripe_session_id || order.stripe_session_id !== sessionId) {
		return buildRedirectResponse('/studio?checkout=error');
	}

	// Fast-path replay rejection: if this paid order was already claimed once, never re-issue a key
	if (order.status === 'paid' && order.key_claimed_at) {
		return buildRedirectResponse('/studio?checkout=claimed', [clearBindCookie]);
	}

	if (order.status === 'refunded' || order.status === 'expired') {
		return buildRedirectResponse('/studio?checkout=error', [clearBindCookie]);
	}

	let paidOrder = order;
	let licenseKey = order.license_key;
	let newlyPaid = false;

	// If not yet marked paid (e.g. webhook hasn't arrived yet), verify directly with Stripe
	if (order.status !== 'paid' || !order.license_key) {
		let session: StripeCheckoutSession;
		try {
			session = await params.fetchSession(sessionId);
		} catch {
			return buildRedirectResponse('/studio?checkout=error');
		}

		if (session.client_reference_id !== order.id) {
			return buildRedirectResponse('/studio?checkout=error');
		}

		if (session.payment_status !== 'paid') {
			return buildRedirectResponse('/studio?checkout=pending');
		}

		if (
			typeof session.amount_total !== 'number' ||
			typeof session.currency !== 'string' ||
			session.currency.toLowerCase() !== 'usd' ||
			session.amount_total !== order.amount_cents
		) {
			return buildRedirectResponse('/studio?checkout=error');
		}

		const customerEmail =
			session.customer_details?.email || session.customer_email || order.customer_email || '';

		const fulfilled = await fulfillPaidOrder(
			{
				orderId: order.id,
				stripeSessionId: session.id,
				customerEmail,
				amountTotal: session.amount_total,
				currency: session.currency
			},
			params.database
		);

		if (!fulfilled.fulfilled || !fulfilled.licenseKey || !fulfilled.order) {
			return buildRedirectResponse('/studio?checkout=error');
		}

		paidOrder = fulfilled.order;
		licenseKey = fulfilled.licenseKey;
		newlyPaid = fulfilled.newlyPaid;

		if (newlyPaid && params.onNewlyPaid) {
			await params.onNewlyPaid().catch(() => {});
		}
	}

	// Authorize claiming ONLY for:
	// (a) the originating browser presenting the matching HttpOnly checkout bind cookie, OR
	// (b) a verified signed-in user whose email matches the paid order's customer_email.
	const rawBindCookie = readCookie(params.request, CHECKOUT_BIND_COOKIE);
	const presentedBindHash = rawBindCookie ? await sha256Hex(rawBindCookie) : null;
	const cookieMatches = Boolean(
		paidOrder.checkout_token_hash &&
			presentedBindHash &&
			timingSafeEqualStrings(paidOrder.checkout_token_hash, presentedBindHash)
	);

	const signedInUser = getSignedInUser(params.request);
	const orderEmail = (paidOrder.customer_email || '').trim().toLowerCase();
	const signedInMatches = Boolean(signedInUser && orderEmail && signedInUser.email === orderEmail);

	if (!cookieMatches && !signedInMatches) {
		// Payment is safely recorded, but an unbound/unauthenticated caller cannot claim the key
		return buildRedirectResponse('/studio?checkout=signin_required');
	}

	// Atomically mark this paid order as claimed ONCE (blocks concurrent & repeat replays)
	const claimedOrder = await params.database
		.prepare(
			`UPDATE orders
			 SET key_claimed_at = CURRENT_TIMESTAMP
			 WHERE id = ? AND status = 'paid' AND key_claimed_at IS NULL
			 RETURNING id`
		)
		.bind(paidOrder.id)
		.first<{ id: string }>();

	if (!claimedOrder || !licenseKey) {
		return buildRedirectResponse('/studio?checkout=claimed', [clearBindCookie]);
	}

	// Create a short-lived single-use opaque claim cookie (raw token never touches URL or DB)
	const rawClaimToken = generateOpaqueToken(32);
	const claimTokenHash = await sha256Hex(rawClaimToken);

	try {
		await params.database
			.prepare(
				`INSERT INTO checkout_claims (
					token_hash, order_id, license_key, tier, amount_cents, email, newly_paid, expires_at
				) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', '+10 minutes'))`
			)
			.bind(
				claimTokenHash,
				paidOrder.id,
				licenseKey,
				paidOrder.tier,
				paidOrder.amount_cents,
				orderEmail || null,
				newlyPaid ? 1 : 0
			)
			.run();
	} catch {
		// Unique constraint on order_id prevents any second claim row from ever being created
		return buildRedirectResponse('/studio?checkout=claimed', [clearBindCookie]);
	}

	const claimCookie = serializeHttpOnlyCookie(CHECKOUT_CLAIM_COOKIE, rawClaimToken, {
		maxAge: CLAIM_TTL_SECONDS,
		secure: params.isHttps,
		path: '/api/checkout/verify',
		sameSite: 'Strict'
	});

	return buildRedirectResponse('/studio?checkout=complete', [claimCookie, clearBindCookie]);
}

export async function consumeCheckoutClaim(params: {
	database: D1Database;
	request: Request;
	isHttps: boolean;
}): Promise<Response> {
	const clearClaimCookie = serializeHttpOnlyCookie(CHECKOUT_CLAIM_COOKIE, '', {
		maxAge: 0,
		secure: params.isHttps,
		path: '/api/checkout/verify',
		sameSite: 'Strict'
	});
	const baseHeaders = new Headers({
		'cache-control': 'no-store, private',
		'set-cookie': clearClaimCookie
	});

	const rawClaimToken = readCookie(params.request, CHECKOUT_CLAIM_COOKIE);
	if (!rawClaimToken) {
		return Response.json(
			{ ok: false, error: 'No active checkout claim cookie found.' },
			{ status: 401, headers: baseHeaders }
		);
	}

	const claimTokenHash = await sha256Hex(rawClaimToken);

	// Atomically consume the claim token ONCE before returning the license key
	const claim = await params.database
		.prepare(
			`UPDATE checkout_claims
			 SET consumed_at = CURRENT_TIMESTAMP
			 WHERE token_hash = ? AND consumed_at IS NULL AND expires_at > CURRENT_TIMESTAMP
			 RETURNING *`
		)
		.bind(claimTokenHash)
		.first<CheckoutClaimRow>();

	if (!claim) {
		return Response.json(
			{
				ok: false,
				error:
					'Checkout claim has expired or was already used. Sign in at /account with your checkout email to view your license key.'
			},
			{ status: 410, headers: baseHeaders }
		);
	}

	const user = getSignedInUser(params.request);
	const licenseRow = await findActiveLicenseByKey(claim.license_key, params.database);
	if (!licenseRow) {
		return Response.json(
			{ ok: false, error: 'License is no longer active.' },
			{ status: 410, headers: baseHeaders }
		);
	}

	const includeEmail = Boolean(user && user.email === licenseRow.email.toLowerCase());
	const license = licenseRowToStatus(licenseRow, includeEmail);

	return Response.json(
		{
			ok: true,
			newlyPaid: claim.newly_paid === 1,
			licenseKey: claim.license_key,
			tier: claim.tier,
			email: includeEmail ? license.email : null,
			amountUsd: claim.amount_cents / 100,
			transactionId: claim.order_id,
			license
		},
		{ status: 200, headers: baseHeaders }
	);
}
