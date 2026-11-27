import { describe, expect, it } from 'vitest';
import { PRICING_TIERS } from './types.js';

describe('PRICING_TIERS invariants', () => {
	it('preserves exact launch pricing, compare-at anchors, and badges for all 3 tiers', () => {
		expect(PRICING_TIERS.map((t) => t.tier)).toEqual(['single', 'pro', 'studio']);

		const single = PRICING_TIERS.find((t) => t.tier === 'single')!;
		const pro = PRICING_TIERS.find((t) => t.tier === 'pro')!;
		const studio = PRICING_TIERS.find((t) => t.tier === 'studio')!;

		expect(single.priceUsd).toBe(9);
		expect(single.compareAtUsd).toBe(29);
		expect(single.badge).toBeTruthy();

		expect(pro.priceUsd).toBe(29);
		expect(pro.compareAtUsd).toBe(99);
		expect(pro.badge).toContain('Most Popular');

		expect(studio.priceUsd).toBe(79);
		expect(studio.compareAtUsd).toBe(199);
		expect(studio.badge).toBeTruthy();
	});
});
