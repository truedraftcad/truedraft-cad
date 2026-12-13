import { describe, expect, it } from 'vitest';
import { parseLatLon } from './geocode';

describe('parseLatLon', () => {
	it('reads typed coordinates', () => {
		expect(parseLatLon('48.137, 11.575')).toEqual({ lat: 48.137, lon: 11.575 });
		expect(parseLatLon('-33.86 151.21')).toEqual({ lat: -33.86, lon: 151.21 });
	});

	it('rejects addresses and out-of-range values', () => {
		expect(parseLatLon('Marienplatz 1, München')).toBeNull();
		expect(parseLatLon('95, 10')).toBeNull();
	});
});
