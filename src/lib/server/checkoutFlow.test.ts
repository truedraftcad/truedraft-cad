import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { D1Database } from '@cloudflare/workers-types';
import { describe, expect, it, vi } from 'vitest';
import { CHECKOUT_BIND_COOKIE, CHECKOUT_CLAIM_COOKIE } from '#lib/server/auth.js';
import {
	consumeCheckoutClaim,
	createCheckoutBindToken,
	handleCheckoutReturn
} from '#lib/server/checkoutFlow.js';
import type { StripeCheckoutSession } from '#lib/server/stripe.js';

// Mock Cloudflare runtime binding only so importing licenses.ts/routes in Node does not fail
vi.mock('#lib/server/platform.js', () => ({
	db: () => {
		throw new Error('Tests must pass explicit D1 test double');
	}
}));

function createSqliteD1(): { d1: D1Database; raw: DatabaseSync } {
	const raw = new DatabaseSync(':memory:');
	const m4 = readFileSync(resolve(process.cwd(), 'migrations/0004_truedraft.sql'), 'utf8');
	const m5 = readFileSync(resolve(process.cwd(), 'migrations/0005_security_hardening.sql'), 'utf8');
	raw.exec(m4);
	raw.exec(m5);

	const d1 = {
		prepare(sql: string) {
			let params: unknown[] = [];
			const stmt = {
				bind(...args: unknown[]) {
					params = args.map((v) => (v === undefined ? null : v));
					return stmt;
				},
				async first<T = unknown>() {
					const row = raw.prepare(sql).get(...(params as never[]));
					return (row ?? null) as T | null;
				},
				async all<T = unknown>() {
					const results = raw.prepare(sql).all(...(params as never[])) as T[];
					return { results, success: true, meta: {} };
				},
				async run() {
					const info = raw.prepare(sql).run(...(params as never[]));
					return { success: true, meta: { changes: Number(info.changes) } };
				}
			};
			return stmt;
		}
	} as unknown as D1Database;

	return { d1, raw };
}

function getSetCookies(res: Response): string[] {
	const headers = res.headers as Headers & { getSetCookie?: () => string[] };
	if (typeof headers.getSetCookie === 'function') {
		return headers.getSetCookie();
	}
	const single = res.headers.get('set-cookie');
	return single ? [single] : [];
}

function extractCookieValue(cookies: string[], name: string): string | null {
	for (const line of cookies) {
		const first = line.split(';')[0] ?? '';
		const eq = first.indexOf('=');
		if (eq === -1) continue;
		if (first.slice(0, eq).trim() === name) {
			const val = first.slice(eq + 1).trim();
			return val ? decodeURIComponent(val) : '';
		}
	}
	return null;
}

function makeSyntheticSession(overrides: Partial<StripeCheckoutSession> = {}): StripeCheckoutSession {
	return {
		id: 'cs_test_synthetic_001',
		url: 'https://checkout.stripe.com/c/pay/cs_test_synthetic_001',
		payment_status: 'paid',
		status: 'complete',
		amount_total: 2900,
		currency: 'usd',
		customer_email: 'buyer@example.com',
		customer_details: { email: 'buyer@example.com' },
		client_reference_id: 'ord_synthetic_001',
		metadata: { order_id: 'ord_synthetic_001', tier: 'pro' },
		...overrides
	};
}

async function seedPendingOrder(
	d1: D1Database,
	opts: {
		orderId?: string;
		sessionId?: string;
		tier?: 'single' | 'pro' | 'studio';
		amountCents?: number;
		tokenHash?: string | null;
	} = {}
) {
	const orderId = opts.orderId ?? 'ord_synthetic_001';
	const sessionId = opts.sessionId ?? 'cs_test_synthetic_001';
	const tier = opts.tier ?? 'pro';
	const amountCents = opts.amountCents ?? 2900;
	await d1
		.prepare(
			`INSERT INTO orders (
				id, tier, amount_cents, currency, status, stripe_session_id, checkout_token_hash
			) VALUES (?, ?, ?, 'usd', 'pending', ?, ?)`
		)
		.bind(orderId, tier, amountCents, sessionId, opts.tokenHash ?? null)
		.run();
	return { orderId, sessionId };
}

describe('Checkout return cookie exchange & single-use license claim security', () => {
	it('exchanges bound return URL for clean 303 redirect + single-use HttpOnly claim cookie and blocks all replays', async () => {
		const { d1 } = createSqliteD1();
		const { rawToken, tokenHash } = await createCheckoutBindToken();
		const { orderId, sessionId } = await seedPendingOrder(d1, { tokenHash });

		let stripeCalls = 0;
		const fetchSession = async () => {
			stripeCalls++;
			return makeSyntheticSession({ id: sessionId, client_reference_id: orderId });
		};

		// 1. Legitimate buyer returns from Stripe with their HttpOnly td_checkout_bind cookie
		const returnReq = new Request(
			`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
			{ headers: { cookie: `${CHECKOUT_BIND_COOKIE}=${rawToken}` } }
		);
		const returnRes = await handleCheckoutReturn({
			database: d1,
			request: returnReq,
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});

		expect(returnRes.status).toBe(303);
		expect(returnRes.headers.get('location')).toBe('/studio?checkout=complete');
		expect(returnRes.headers.get('cache-control')).toContain('no-store');
		expect(returnRes.headers.get('referrer-policy')).toBe('no-referrer');
		expect(await returnRes.text()).toBe(''); // Zero HTML or analytics tags rendered
		expect(stripeCalls).toBe(1);

		const cookies = getSetCookies(returnRes);
		const claimToken = extractCookieValue(cookies, CHECKOUT_CLAIM_COOKIE);
		expect(claimToken).toBeTruthy();
		expect(
			cookies.some(
				(c) =>
					c.startsWith(`${CHECKOUT_CLAIM_COOKIE}=`) &&
					c.includes('HttpOnly') &&
					c.includes('Secure') &&
					c.includes('SameSite=Strict') &&
					c.includes('Path=/api/checkout/verify')
			)
		).toBe(true);
		expect(cookies.some((c) => c.startsWith(`${CHECKOUT_BIND_COOKIE}=`) && c.includes('Max-Age=0'))).toBe(true);

		// 2. Client redeems single-use cookie via POST /api/checkout/verify
		const claimReq = new Request('https://www.truedraftcad.com/api/checkout/verify', {
			method: 'POST',
			headers: { cookie: `${CHECKOUT_CLAIM_COOKIE}=${claimToken}` }
		});
		const claimRes = await consumeCheckoutClaim({
			database: d1,
			request: claimReq,
			isHttps: true
		});
		expect(claimRes.status).toBe(200);
		expect(claimRes.headers.get('cache-control')).toContain('no-store');
		const claimBody = (await claimRes.json()) as {
			ok: boolean;
			licenseKey: string;
			tier: string;
			amountUsd: number;
			transactionId: string;
		};
		expect(claimBody.ok).toBe(true);
		expect(claimBody.licenseKey).toMatch(/^TD-PRO-/);
		expect(claimBody.amountUsd).toBe(29);
		expect(claimBody.transactionId).toBe(orderId);

		// 3. Replaying the same claim cookie MUST fail (410 Gone)
		const replayClaimRes = await consumeCheckoutClaim({
			database: d1,
			request: new Request('https://www.truedraftcad.com/api/checkout/verify', {
				method: 'POST',
				headers: { cookie: `${CHECKOUT_CLAIM_COOKIE}=${claimToken}` }
			}),
			isHttps: true
		});
		expect(replayClaimRes.status).toBe(410);
		const replayBody = (await replayClaimRes.json()) as { ok: boolean; licenseKey?: string };
		expect(replayBody.ok).toBe(false);
		expect(replayBody.licenseKey).toBeUndefined();

		// 4. Replaying /checkout/return?session_id=...&ref=... (even with original bind cookie!) MUST fail with /studio?checkout=claimed and ZERO new claim cookie
		const replayReturnRes = await handleCheckoutReturn({
			database: d1,
			request: returnReq,
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(replayReturnRes.status).toBe(303);
		expect(replayReturnRes.headers.get('location')).toBe('/studio?checkout=claimed');
		expect(extractCookieValue(getSetCookies(replayReturnRes), CHECKOUT_CLAIM_COOKIE)).toBeNull();
		expect(stripeCalls).toBe(1); // Fast-path rejected before touching Stripe
	});

	it('blocks unauthenticated replay of a leaked return URL without exposing the license key or DoSing the legitimate buyer', async () => {
		const { d1 } = createSqliteD1();
		const { rawToken, tokenHash } = await createCheckoutBindToken();
		const { orderId, sessionId } = await seedPendingOrder(d1, { tokenHash });

		const fetchSession = async () =>
			makeSyntheticSession({ id: sessionId, client_reference_id: orderId });

		// Attacker replays leaked URL from another browser (no bind cookie, not signed in)
		const attackerRes = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`
			),
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});

		expect(attackerRes.status).toBe(303);
		expect(attackerRes.headers.get('location')).toBe('/studio?checkout=signin_required');
		expect(extractCookieValue(getSetCookies(attackerRes), CHECKOUT_CLAIM_COOKIE)).toBeNull();

		// Attacker with a forged/wrong bind cookie is also rejected
		const forgedCookieRes = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
				{ headers: { cookie: `${CHECKOUT_BIND_COOKIE}=forged_token_value` } }
			),
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(forgedCookieRes.status).toBe(303);
		expect(forgedCookieRes.headers.get('location')).toBe('/studio?checkout=signin_required');
		expect(extractCookieValue(getSetCookies(forgedCookieRes), CHECKOUT_CLAIM_COOKIE)).toBeNull();

		// Legitimate buyer arriving with their original bind cookie can still claim ONCE
		const buyerRes = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
				{ headers: { cookie: `${CHECKOUT_BIND_COOKIE}=${rawToken}` } }
			),
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(buyerRes.status).toBe(303);
		expect(buyerRes.headers.get('location')).toBe('/studio?checkout=complete');
		expect(extractCookieValue(getSetCookies(buyerRes), CHECKOUT_CLAIM_COOKIE)).toBeTruthy();
	});

	it('allows a verified signed-in buyer to claim once when cookies were blocked, then rejects repeats', async () => {
		const { d1 } = createSqliteD1();
		const { tokenHash } = await createCheckoutBindToken();
		const { orderId, sessionId } = await seedPendingOrder(d1, { tokenHash });

		const fetchSession = async () =>
			makeSyntheticSession({
				id: sessionId,
				client_reference_id: orderId,
				customer_email: 'buyer@example.com',
				customer_details: { email: 'buyer@example.com' }
			});

		// Signed in as a DIFFERENT user -> rejected
		const wrongUserRes = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
				{
					headers: {
						'x-auth-user': JSON.stringify({ id: 'u2', email: 'other@example.com' })
					}
				}
			),
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(wrongUserRes.headers.get('location')).toBe('/studio?checkout=signin_required');

		// Signed in as the verified buyer email -> succeeds ONCE
		const verifiedUserReq = new Request(
			`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
			{
				headers: {
					'x-auth-user': JSON.stringify({ id: 'u1', email: 'buyer@example.com' })
				}
			}
		);
		const firstRes = await handleCheckoutReturn({
			database: d1,
			request: verifiedUserReq,
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(firstRes.headers.get('location')).toBe('/studio?checkout=complete');

		// Second attempt even by the same verified user -> claimed
		const secondRes = await handleCheckoutReturn({
			database: d1,
			request: verifiedUserReq,
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession
		});
		expect(secondRes.headers.get('location')).toBe('/studio?checkout=claimed');
	});

	it('allows only one concurrent POST /api/checkout/verify to consume a claim cookie', async () => {
		const { d1 } = createSqliteD1();
		const { rawToken, tokenHash } = await createCheckoutBindToken();
		const { orderId, sessionId } = await seedPendingOrder(d1, { tokenHash });

		const returnRes = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				`https://www.truedraftcad.com/checkout/return?session_id=${sessionId}&ref=${orderId}`,
				{ headers: { cookie: `${CHECKOUT_BIND_COOKIE}=${rawToken}` } }
			),
			sessionId,
			ref: orderId,
			isHttps: true,
			fetchSession: async () => makeSyntheticSession({ id: sessionId, client_reference_id: orderId })
		});
		const claimToken = extractCookieValue(getSetCookies(returnRes), CHECKOUT_CLAIM_COOKIE)!;

		const responses = await Promise.all(
			Array.from({ length: 6 }, () =>
				consumeCheckoutClaim({
					database: d1,
					request: new Request('https://www.truedraftcad.com/api/checkout/verify', {
						method: 'POST',
						headers: { cookie: `${CHECKOUT_CLAIM_COOKIE}=${claimToken}` }
					}),
					isHttps: true
				})
			)
		);

		const statuses = responses.map((r) => r.status).sort();
		expect(statuses).toEqual([200, 410, 410, 410, 410, 410]);
	});

	it('blocks replay on historical already-paid orders marked claimed by migration 0005', async () => {
		const raw = new DatabaseSync(':memory:');
		raw.exec(readFileSync(resolve(process.cwd(), 'migrations/0004_truedraft.sql'), 'utf8'));
		// Insert a historical paid order BEFORE migration 0005 runs
		raw
			.prepare(
				`INSERT INTO orders (id, tier, amount_cents, currency, status, stripe_session_id, customer_email, license_key, paid_at)
				 VALUES ('ord_legacy_1', 'single', 900, 'usd', 'paid', 'cs_live_legacy_1', 'old@example.com', 'TD-SGL-LEGACY-1111', '2026-11-20 10:00:00')`
			)
			.run();
		// Apply migration 0005
		raw.exec(
			readFileSync(resolve(process.cwd(), 'migrations/0005_security_hardening.sql'), 'utf8')
		);

		const d1 = {
			prepare(sql: string) {
				let params: unknown[] = [];
				const stmt = {
					bind(...args: unknown[]) {
						params = args.map((v) => (v === undefined ? null : v));
						return stmt;
					},
					async first<T = unknown>() {
						return (raw.prepare(sql).get(...(params as never[])) ?? null) as T | null;
					},
					async all<T = unknown>() {
						return { results: raw.prepare(sql).all(...(params as never[])) as T[], success: true, meta: {} };
					},
					async run() {
						const info = raw.prepare(sql).run(...(params as never[]));
						return { success: true, meta: { changes: Number(info.changes) } };
					}
				};
				return stmt;
			}
		} as unknown as D1Database;

		let stripeCalls = 0;
		const res = await handleCheckoutReturn({
			database: d1,
			request: new Request(
				'https://www.truedraftcad.com/checkout/return?session_id=cs_live_legacy_1&ref=ord_legacy_1'
			),
			sessionId: 'cs_live_legacy_1',
			ref: 'ord_legacy_1',
			isHttps: true,
			fetchSession: async () => {
				stripeCalls++;
				return makeSyntheticSession();
			}
		});

		expect(res.status).toBe(303);
		expect(res.headers.get('location')).toBe('/studio?checkout=claimed');
		expect(stripeCalls).toBe(0);
	});

	it('disables GET /api/checkout/verify and redirects /studio?session_id=... before rendering HTML', async () => {
		const { GET } = await import('../../routes/api/checkout/verify/+server.js');
		const getRes = await GET({} as never);
		expect(getRes.status).toBe(405);
		expect(getRes.headers.get('cache-control')).toContain('no-store');

		const { load } = await import('../../routes/studio/+page.server.js');
		const capturedHeaders: Record<string, string> = {};
		let thrown: unknown = null;
		try {
			load({
				url: new URL(
					'https://www.truedraftcad.com/studio?checkout=success&session_id=cs_test_123&ref=ord_1'
				),
				setHeaders: (h: Record<string, string>) => Object.assign(capturedHeaders, h)
			} as never);
		} catch (e) {
			thrown = e;
		}
		expect(thrown).toMatchObject({
			status: 303,
			location: '/checkout/return?session_id=cs_test_123&ref=ord_1'
		});
		expect(capturedHeaders['cache-control']).toContain('no-store');
		expect(capturedHeaders['referrer-policy']).toBe('no-referrer');

		// Arbitrary ?session_id without checkout=success is stripped cleanly before HTML/GA4
		let stripped: unknown = null;
		try {
			load({
				url: new URL('https://www.truedraftcad.com/studio?session_id=cs_test_999&template=adu'),
				setHeaders: () => {}
			} as never);
		} catch (e) {
			stripped = e;
		}
		expect(stripped).toMatchObject({
			status: 303,
			location: '/studio?template=adu'
		});
	});
});
