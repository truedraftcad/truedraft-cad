import { describe, expect, it } from 'vitest';
import { TRUEDRAFT_SAME_AS, TRUEDRAFT_VERSION } from './entity.js';

describe('SEO entity metadata', () => {
	it('exposes valid unique HTTPS official profile URLs', () => {
		expect(TRUEDRAFT_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
		expect(TRUEDRAFT_SAME_AS.length).toBeGreaterThanOrEqual(15);

		const unique = new Set(TRUEDRAFT_SAME_AS);
		expect(unique.size).toBe(TRUEDRAFT_SAME_AS.length);

		for (const url of TRUEDRAFT_SAME_AS) {
			const parsed = new URL(url);
			expect(parsed.protocol).toBe('https:');
			expect(parsed.hostname.includes('.')).toBe(true);
		}
	});
});

