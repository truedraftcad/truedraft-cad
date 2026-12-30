import { describe, expect, it, beforeEach, vi } from 'vitest';
import { verifyPrintlooperSignature } from './hooks.js';
import {
	clearPrintlooperCaches,
	createPrintlooperCheckout,
	getPrintlooperAccount,
	getPrintlooperCatalog,
	handlePrintlooperWebhookEvent,
	isValidPrintlooperId,
	quotePrintlooperFile,
	readBoundedBodyBytes,
	sanitizeHttpUrl,
	sanitizeStlFilename,
	selectPreferredOffer,
	uploadStlToPrintlooper,
	validateBinaryStl,
	validatePrintlooperCheckoutUrl,
	validateSignedUploadUrl,
	type PrintlooperQuoteOffer
} from './printlooper.js';

function makeBinaryStl(triangleCount: number): Uint8Array {
	const buf = new ArrayBuffer(84 + triangleCount * 50);
	const view = new DataView(buf);
	view.setUint32(80, triangleCount, true);
	return new Uint8Array(buf);
}

async function signPrintlooper(secret: string, timestamp: number, body: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${body}`));
	return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

describe('Printlooper validation & security helpers', () => {
	beforeEach(() => {
		clearPrintlooperCaches();
	});

	it('accepts valid binary STL buffers and rejects truncated or spoofed payloads', () => {
		const ok = validateBinaryStl(makeBinaryStl(12));
		expect(ok).toEqual({ ok: true, triangleCount: 12, byteLength: 84 + 600 });

		const tooSmall = validateBinaryStl(new Uint8Array(40));
		expect(tooSmall.ok).toBe(false);

		const mismatched = makeBinaryStl(12);
		const truncated = mismatched.slice(0, mismatched.byteLength - 4);
		expect(validateBinaryStl(truncated).ok).toBe(false);

		const asciiSpoof = new TextEncoder().encode('solid cube\nendsolid cube\n'.repeat(10));
		expect(validateBinaryStl(asciiSpoof).ok).toBe(false);
	});

	it('sanitizes filenames and validates Printlooper IDs and GCS upload URLs', () => {
		expect(sanitizeStlFilename('../My ADU Plan (v2)!!.STL')).toBe('my-adu-plan-v2.stl');
		expect(sanitizeStlFilename('')).toBe('truedraft-floor-plan-model.stl');

		expect(isValidPrintlooperId('file_abc123_XYZ', 'file')).toBe(true);
		expect(isValidPrintlooperId('file_../etc/passwd', 'file')).toBe(false);
		expect(isValidPrintlooperId('chk_0123456789', 'chk')).toBe(true);
		expect(isValidPrintlooperId('ord_0123456789', 'chk')).toBe(false);

		expect(
			validateSignedUploadUrl('https://storage.googleapis.com/printlooper-uploads/file_123.stl?X-Goog-Signature=abc')
		).toBe(true);
		expect(validateSignedUploadUrl('http://storage.googleapis.com/bucket/a.stl')).toBe(false);
		expect(validateSignedUploadUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
		expect(validateSignedUploadUrl('https://evil.example.com/upload')).toBe(false);
	});

	it('verifies Printlooper HMAC-SHA256 webhook signatures including rotated secrets', async () => {
		const secret = 'plwhsec_test_secret_12345';
		const now = Math.floor(Date.now() / 1000);
		const rawBody = JSON.stringify({ id: 'evt_abc123', type: 'checkout.completed', data: {} });
		const validHex = await signPrintlooper(secret, now, rawBody);

		const headers = new Headers({
			'printlooper-signature': `t=${now},v1=deadbeef,v1=${validHex}`,
			'printlooper-event-id': 'evt_abc123'
		});
		const verified = await verifyPrintlooperSignature(headers, rawBody, secret);
		expect(verified?.id).toBe('evt_abc123');

		// Tampered body must fail
		const tampered = await verifyPrintlooperSignature(headers, `${rawBody} `, secret);
		expect(tampered).toBeNull();

		// Expired timestamp must fail
		const staleTs = now - 600;
		const staleHex = await signPrintlooper(secret, staleTs, rawBody);
		const staleHeaders = new Headers({
			'printlooper-signature': `t=${staleTs},v1=${staleHex}`,
			'printlooper-event-id': 'evt_old'
		});
		expect(await verifyPrintlooperSignature(staleHeaders, rawBody, secret)).toBeNull();
	});

	it('selects preferred offer preferring non-listed_last shops that match color', () => {
		const makeOffer = (overrides: Partial<PrintlooperQuoteOffer>): PrintlooperQuoteOffer => ({
			supplier_id: 'sup_1',
			name: 'Shop 1',
			location: 'Austin, TX',
			lead_time_days: 3,
			unit_price_cents: 2500,
			total_cents: 2500,
			hardware_cents: 0,
			markup_cents: 575,
			total_with_markup_cents: 3075,
			unit_price_with_markup_cents: 3075,
			shipping_cents: null,
			shipping_is_estimate: null,
			estimated_delivery_days: null,
			delivered_total_cents: null,
			delivered_total_with_markup_cents: null,
			fits_build_volume: true,
			matches_color: false,
			accepting_orders: true,
			listed_last: false,
			...overrides
		});

		const best = selectPreferredOffer([
			makeOffer({ supplier_id: 'sup_cheap_mismatch', matches_color: false, listed_last: false }),
			makeOffer({ supplier_id: 'sup_last', matches_color: true, listed_last: true }),
			makeOffer({ supplier_id: 'sup_match', matches_color: true, listed_last: false })
		]);
		expect(best?.supplier_id).toBe('sup_match');
	});

	it('runs account, catalog, 3-step STL upload, quote, and checkout calls against API spec', async () => {
		const calls: Array<{ url: string; method: string; body?: unknown }> = [];
		const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
			const url = String(input);
			const method = init?.method ?? 'GET';
			calls.push({ url, method, body: init?.body });

			if (url.endsWith('/account')) {
				return Response.json({
					id: 'prt_1',
					status: 'approved',
					live_enabled: true,
					review_mode: false,
					setup: { ready_to_earn: true, next_step: null, steps: [] },
					markup: { enabled: true, default_percent: 15, default_fixed_cents: 200 }
				});
			}
			if (url.endsWith('/catalog')) {
				return Response.json({
					materials: [
						{ type: 'PLA', finishes: ['matte', 'standard'], supplier_count: 14 },
						{ type: 'ABS', finishes: [], supplier_count: 0 }
					],
					strengths: [{ id: 'display', infill: 15 }, { id: 'functional', infill: 40 }],
					shipping: { countries: ['US'], currency: 'usd' }
				});
			}
			if (url.includes('/catalog/colors')) {
				return Response.json({
					data: [
						{ material: 'PLA', finish: 'matte', name: 'Matte White', hex: '#f8f9fa', color_family: 'white', supplier_count: 10 },
						{ material: 'PLA', finish: 'standard', name: 'Out Of Stock', hex: '#000000', color_family: 'black', supplier_count: 0 }
					]
				});
			}
			if (url.endsWith('/files') && method === 'POST') {
				return Response.json({
					id: 'file_test_1',
					filename: 'plan.stl',
					size_bytes: 584,
					status: 'awaiting_upload',
					review_status: 'clear',
					needs_review: false,
					geometry: null,
					failure: null,
					upload: {
						method: 'PUT',
						url: 'https://storage.googleapis.com/printlooper-bucket/file_test_1.stl?sig=ok',
						headers: { 'Content-Type': 'model/stl', 'x-goog-if-generation-match': '0' },
						expires_at: '2026-12-31T00:00:00Z'
					}
				});
			}
			if (url.startsWith('https://storage.googleapis.com/') && method === 'PUT') {
				return new Response(null, { status: 200 });
			}
			if (url.endsWith('/files/file_test_1/complete') && method === 'POST') {
				return Response.json({
					id: 'file_test_1',
					filename: 'plan.stl',
					size_bytes: 584,
					status: 'processing',
					review_status: 'clear',
					needs_review: false,
					geometry: null,
					failure: null
				});
			}
			if (url.endsWith('/quotes') && method === 'POST') {
				return Response.json({
					file_id: 'file_test_1',
					material: 'PLA',
					color_hex: '#f8f9fa',
					finish: 'matte',
					strength: 'display',
					quantity: 1,
					postal_code: '94114',
					currency: 'usd',
					estimate: true,
					offers: [],
					generated_at: '2026-12-30T20:00:00Z'
				});
			}
			if (url.endsWith('/checkouts') && method === 'POST') {
				return Response.json({
					id: 'chk_test_1',
					status: 'open',
					url: 'https://printlooper.com/checkout/chk_test_1',
					file_id: 'file_test_1',
					file_status: 'processing',
					reference: 'td:sess:100',
					order_id: null,
					advice: []
				});
			}
			return new Response('Not found', { status: 404 });
		});

		const acc = await getPrintlooperAccount('plk_live_test', mockFetch as unknown as typeof fetch);
		expect(acc.approved).toBe(true);
		expect(acc.readyToEarn).toBe(true);

		const cat = await getPrintlooperCatalog('plk_live_test', 'PLA', mockFetch as unknown as typeof fetch);
		expect(cat.materials.map((m) => m.type)).toEqual(['PLA']);
		expect(cat.colors.map((c) => c.name)).toEqual(['Matte White']);

		const uploaded = await uploadStlToPrintlooper(
			'plk_live_test',
			{ filename: 'plan.stl', bytes: makeBinaryStl(10) },
			mockFetch as unknown as typeof fetch
		);
		expect(uploaded.id).toBe('file_test_1');
		expect(uploaded.status).toBe('processing');

		const quote = await quotePrintlooperFile(
			'plk_live_test',
			{
				fileId: 'file_test_1',
				material: 'PLA',
				colorHex: '#f8f9fa',
				finish: 'matte',
				strength: 'display',
				quantity: 1,
				postalCode: '94114'
			},
			mockFetch as unknown as typeof fetch
		);
		expect(quote.postal_code).toBe('94114');

		const chk = await createPrintlooperCheckout(
			'plk_live_test',
			{
				fileId: 'file_test_1',
				reference: 'td:sess:100',
				material: 'PLA',
				colorHex: '#f8f9fa',
				finish: 'matte',
				strength: 'display',
				quantity: 1
			},
			mockFetch as unknown as typeof fetch
		);
		expect(chk.url).toBe('https://printlooper.com/checkout/chk_test_1');
		expect(calls.some((c) => c.method === 'PUT' && c.url.includes('storage.googleapis.com'))).toBe(true);
	});

	it('ignores sample webhook events (test: true) without mutating database', async () => {
		const prepareSpy = vi.fn();
		const fakeDb = { prepare: prepareSpy } as unknown as import('@cloudflare/workers-types').D1Database;
		const res = await handlePrintlooperWebhookEvent(fakeDb, {
			id: 'evt_sample',
			type: 'checkout.completed',
			test: true,
			data: { object: { id: 'chk_00000000-0000-4000-8000-000000000000' } }
		});
		expect(res).toEqual({ ignoredTest: true, newlyCompleted: false, checkoutId: null });
		expect(prepareSpy).not.toHaveBeenCalled();
	});

	it('validates Printlooper checkout URLs, sanitizes tracking URLs, and bounds streaming upload bodies', async () => {
		expect(validatePrintlooperCheckoutUrl('https://printlooper.com/checkout/chk_123')).toBe(true);
		expect(validatePrintlooperCheckoutUrl('https://checkout.printlooper.com/chk_123')).toBe(true);
		expect(validatePrintlooperCheckoutUrl('https://evil-printlooper.com/chk_123')).toBe(false);
		expect(validatePrintlooperCheckoutUrl('javascript:alert(1)')).toBe(false);

		expect(sanitizeHttpUrl('https://tools.usps.com/go/TrackConfirmAction?tLabels=123')).toBe(
			'https://tools.usps.com/go/TrackConfirmAction?tLabels=123'
		);
		expect(sanitizeHttpUrl('javascript:alert(1)')).toBeNull();
		expect(sanitizeHttpUrl('data:text/html,<h1>x</h1>')).toBeNull();

		const reqSmall = new Request('https://example.com', {
			method: 'POST',
			body: new Uint8Array([1, 2, 3, 4])
		});
		const okBytes = await readBoundedBodyBytes(reqSmall, 10);
		expect(okBytes?.byteLength).toBe(4);

		const reqHuge = new Request('https://example.com', {
			method: 'POST',
			body: new Uint8Array(64)
		});
		expect(await readBoundedBodyBytes(reqHuge, 16)).toBeNull();
	});

	it('does not regress advanced order status on out-of-order checkout.completed webhook', async () => {
		const updateBinds: unknown[][] = [];
		const fakeDb = {
			prepare(sql: string) {
				return {
					bind(...args: unknown[]) {
						if (sql.startsWith('UPDATE printlooper_orders')) {
							updateBinds.push(args);
						}
						return {
							async first() {
								if (sql.startsWith('SELECT status FROM printlooper_orders')) {
									return { status: 'shipped' };
								}
								return null;
							},
							async run() {
								return { success: true };
							}
						};
					}
				};
			}
		} as unknown as import('@cloudflare/workers-types').D1Database;

		const outcome = await handlePrintlooperWebhookEvent(fakeDb, {
			id: 'evt_late_chk',
			type: 'checkout.completed',
			test: false,
			data: { object: { id: 'chk_abc12345', file_id: 'file_abc12345', order_id: 'ord_abc12345' } }
		});
		expect(outcome.newlyCompleted).toBe(false);
		expect(updateBinds[0]?.[1]).toBe('shipped');
	});
});
