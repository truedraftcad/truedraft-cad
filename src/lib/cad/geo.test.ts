import { describe, expect, it } from 'vitest';
import {
	latLonToWorldPx,
	metersPerPixel,
	planToLatLon,
	planToWorldPx,
	tileZoomFor,
	tilesCovering,
	worldPxToLatLon,
	worldPxToPlanTransform,
	wrapTileX,
	type GeoPlacement
} from './geo';

const munich: GeoPlacement = { lat: 48.137, lon: 11.575, anchor: { x: 2, y: 3 } };

function applyTransform(t: number[], p: { x: number; y: number }) {
	return { x: t[0] * p.x + t[2] * p.y + t[4], y: t[1] * p.x + t[3] * p.y + t[5] };
}

describe('web mercator', () => {
	it('round-trips lat/lon through world pixels', () => {
		const px = latLonToWorldPx(48.137, 11.575, 15);
		const back = worldPxToLatLon(px, 15);
		expect(back.lat).toBeCloseTo(48.137, 9);
		expect(back.lon).toBeCloseTo(11.575, 9);
	});

	it('places (0,0) at the top-left and the equator/meridian at the centre', () => {
		expect(latLonToWorldPx(0, 0, 0)).toEqual({ x: 128, y: 128 });
		expect(latLonToWorldPx(0, -180, 1).x).toBe(0);
	});

	it('meters per pixel halves with every zoom level and shrinks with latitude', () => {
		expect(metersPerPixel(0, 0)).toBeCloseTo(156543.03, 1);
		expect(metersPerPixel(0, 1)).toBeCloseTo(metersPerPixel(0, 0) / 2, 6);
		expect(metersPerPixel(60, 10)).toBeCloseTo(metersPerPixel(0, 10) / 2, 6);
	});
});

describe('plan placement', () => {
	it('puts the anchor at the chosen lat/lon', () => {
		const ll = planToLatLon(munich, 37, munich.anchor);
		expect(ll.lat).toBeCloseTo(munich.lat, 9);
		expect(ll.lon).toBeCloseTo(munich.lon, 9);
	});

	it('with north up, plan up is north and plan right is east, at true scale', () => {
		// 100 m up (−y) from the anchor
		const north = planToLatLon(munich, 0, { x: 2, y: 3 - 100 });
		expect(north.lon).toBeCloseTo(munich.lon, 9);
		// 1° latitude ≈ 111.2 km
		expect((north.lat - munich.lat) * 111195).toBeCloseTo(100, 0);
		const east = planToLatLon(munich, 0, { x: 2 + 100, y: 3 });
		expect(east.lat).toBeCloseTo(munich.lat, 7);
		expect(east.lon).toBeGreaterThan(munich.lon);
	});

	it('rotates with the north angle (north 90° clockwise = plan right points north)', () => {
		const p = planToLatLon(munich, 90, { x: 2 + 100, y: 3 });
		expect(p.lon).toBeCloseTo(munich.lon, 7);
		expect((p.lat - munich.lat) * 111195).toBeCloseTo(100, 0);
	});

	it('the canvas transform is the inverse of planToWorldPx', () => {
		const t = worldPxToPlanTransform(munich, 23, 18);
		for (const p of [
			{ x: 0, y: 0 },
			{ x: 12.5, y: -7 },
			{ x: -30, y: 44 }
		]) {
			const back = applyTransform(t, planToWorldPx(munich, 23, 18, p));
			expect(back.x).toBeCloseTo(p.x, 6);
			expect(back.y).toBeCloseTo(p.y, 6);
		}
	});
});

describe('tiles', () => {
	it('picks a zoom where tile pixels roughly match screen pixels', () => {
		// At the equator, zoom 18 is ~0.6 m/px, so ~1.7 screen px per meter matches z18.
		expect(tileZoomFor(1 / metersPerPixel(0, 18), 0, 0, 19)).toBe(18);
		expect(tileZoomFor(1000, 0, 0, 19)).toBe(19); // clamped to the provider maximum
	});

	it('covers the visible area and lowers the zoom when too many tiles are needed', () => {
		const corners = [
			{ x: -50, y: -50 },
			{ x: 50, y: -50 },
			{ x: 50, y: 50 },
			{ x: -50, y: 50 }
		];
		const tiles = tilesCovering(munich, 0, corners, 18);
		expect(tiles.length).toBeGreaterThan(0);
		expect(tiles.every((t) => t.z === 18)).toBe(true);
		const few = tilesCovering(munich, 0, corners, 19, 4);
		expect(few.length).toBeLessThanOrEqual(4);
		expect(few[0].z).toBeLessThan(19);
	});

	it('wraps tile columns for requests', () => {
		expect(wrapTileX(-1, 2)).toBe(3);
		expect(wrapTileX(5, 2)).toBe(1);
	});
});
