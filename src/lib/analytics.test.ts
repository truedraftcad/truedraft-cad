import { describe, expect, it } from 'vitest';
import { extractReferrerSource } from './analytics.js';

describe('extractReferrerSource', () => {
	it('extracts normalized external hostnames without www prefix', () => {
		expect(extractReferrerSource('https://www.thingiverse.com/thing:7445729', 'www.truedraftcad.com')).toBe(
			'thingiverse.com'
		);
		expect(extractReferrerSource('https://dev.to/truedraftcad/article', 'www.truedraftcad.com')).toBe(
			'dev.to'
		);
		expect(extractReferrerSource('https://www.google.com/search?q=floor+plan+dxf', 'www.truedraftcad.com')).toBe(
			'google.com'
		);
		expect(extractReferrerSource('https://makerworld.com/en/models/123', 'www.truedraftcad.com')).toBe(
			'makerworld.com'
		);
	});

	it('ignores self-referrals, localhost, and invalid/non-http URLs', () => {
		expect(extractReferrerSource('https://www.truedraftcad.com/pricing', 'www.truedraftcad.com')).toBeUndefined();
		expect(extractReferrerSource('https://staging.example.com/studio', 'staging.example.com')).toBeUndefined();
		expect(extractReferrerSource('http://localhost:5173/', 'localhost')).toBeUndefined();
		expect(extractReferrerSource('javascript:alert(1)', 'www.truedraftcad.com')).toBeUndefined();
		expect(extractReferrerSource('', 'www.truedraftcad.com')).toBeUndefined();
	});
});
