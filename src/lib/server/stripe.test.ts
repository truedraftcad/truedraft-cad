import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCheckoutSession } from '#lib/server/stripe.js';

describe('createCheckoutSession', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('includes product brand icon on HTTPS origins and omits it on HTTP localhost', async () => {
		const capturedBodies: URLSearchParams[] = [];
		vi.stubGlobal(
			'fetch',
			vi.fn(async (_url: string, init?: RequestInit) => {
				capturedBodies.push(new URLSearchParams(String(init?.body ?? '')));
				return new Response(JSON.stringify({ id: 'cs_test_123', url: 'https://checkout.stripe.com/test' }), {
					status: 200,
					headers: { 'content-type': 'application/json' }
				});
			})
		);

		await createCheckoutSession({
			orderId: 'ord_https_1',
			tier: 'single',
			origin: 'https://www.truedraftcad.com'
		});

		await createCheckoutSession({
			orderId: 'ord_http_2',
			tier: 'pro',
			promoCode: 'GABLE20',
			promoPercentOff: 20,
			amountCents: 2320,
			origin: 'http://localhost:4173'
		});

		await createCheckoutSession({
			orderId: 'ord_studio_3',
			tier: 'studio',
			origin: 'https://www.truedraftcad.com'
		});

		expect(capturedBodies).toHaveLength(3);
		expect(capturedBodies[0].get('line_items[0][price_data][product_data][images][0]')).toBe(
			'https://www.truedraftcad.com/icon-512.png'
		);
		expect(capturedBodies[0].get('line_items[0][price_data][unit_amount]')).toBe('900');
		expect(capturedBodies[0].get('custom_text[submit][message]')).toContain('5 AI sketch traces');

		expect(capturedBodies[1].get('line_items[0][price_data][product_data][images][0]')).toBeNull();
		expect(capturedBodies[1].get('line_items[0][price_data][unit_amount]')).toBe('2320');
		expect(capturedBodies[1].get('line_items[0][price_data][product_data][name]')).toContain('GABLE20');
		expect(capturedBodies[1].get('custom_text[submit][message]')).toContain('25 AI sketch traces');

		expect(capturedBodies[2].get('line_items[0][price_data][unit_amount]')).toBe('7900');
		expect(capturedBodies[2].get('custom_text[submit][message]')).toContain('500 AI sketch traces');
	});
});
