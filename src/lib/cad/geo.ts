import type { GeoLocation, Point2D } from './types';

/**
 * Web Mercator math for placing a plan on a slippy map.
 *
 * "World pixels" are Web Mercator pixel coordinates at a zoom level z (the world is 256·2^z pixels
 * wide, x grows east, y grows south), as used by standard {z}/{x}/{y} tile servers.
 *
 * A plan is placed by a geo location: plan point `anchor` (meters, y down) sits at `lat`/`lon`,
 * and the plan is rotated so true north points `northDeg` degrees clockwise from plan "up" (the
 * same convention as the plan's north arrow, `projectMeta.northAngleDeg`).
 */

export const TILE_SIZE = 256;
const EARTH_CIRCUMFERENCE_M = 40075016.686;
const MAX_LAT = 85.05112878;

export type GeoPlacement = GeoLocation;

export interface TileId {
	z: number;
	x: number;
	y: number;
}

export function clampLat(lat: number): number {
	return Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
}

export function latLonToWorldPx(lat: number, lon: number, z: number): Point2D {
	const scale = TILE_SIZE * 2 ** z;
	const sin = Math.sin((clampLat(lat) * Math.PI) / 180);
	return {
		x: ((lon + 180) / 360) * scale,
		y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale
	};
}

export function worldPxToLatLon(p: Point2D, z: number): { lat: number; lon: number } {
	const scale = TILE_SIZE * 2 ** z;
	const lon = (p.x / scale) * 360 - 180;
	const n = Math.PI - (2 * Math.PI * p.y) / scale;
	const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
	return { lat, lon };
}

/** Ground meters per world pixel at a latitude and zoom. */
export function metersPerPixel(lat: number, z: number): number {
	return (EARTH_CIRCUMFERENCE_M * Math.cos((clampLat(lat) * Math.PI) / 180)) / (TILE_SIZE * 2 ** z);
}

/**
 * The similarity transform taking world pixels (zoom z) to plan meters, as canvas transform
 * arguments [a, b, c, d, e, f]: plan = (a·x + c·y + e, b·x + d·y + f).
 */
export function worldPxToPlanTransform(
	geo: GeoPlacement,
	northDeg: number,
	z: number
): [number, number, number, number, number, number] {
	const m = metersPerPixel(geo.lat, z);
	const t = (northDeg * Math.PI) / 180;
	const cos = Math.cos(t);
	const sin = Math.sin(t);
	const p0 = latLonToWorldPx(geo.lat, geo.lon, z);
	// plan = anchor + m · R(t) · (px − p0)
	const a = m * cos;
	const b = m * sin;
	const c = -m * sin;
	const d = m * cos;
	return [a, b, c, d, geo.anchor.x - (a * p0.x + c * p0.y), geo.anchor.y - (b * p0.x + d * p0.y)];
}

export function planToWorldPx(geo: GeoPlacement, northDeg: number, z: number, p: Point2D): Point2D {
	const m = metersPerPixel(geo.lat, z);
	const t = (northDeg * Math.PI) / 180;
	const cos = Math.cos(t);
	const sin = Math.sin(t);
	const p0 = latLonToWorldPx(geo.lat, geo.lon, z);
	const vx = (p.x - geo.anchor.x) / m;
	const vy = (p.y - geo.anchor.y) / m;
	// inverse rotation R(−t)
	return { x: p0.x + vx * cos + vy * sin, y: p0.y - vx * sin + vy * cos };
}

/** Latitude/longitude of a plan point under a placement. */
export function planToLatLon(geo: GeoPlacement, northDeg: number, p: Point2D): { lat: number; lon: number } {
	const z = 20; // any zoom works; a high one keeps the math well-conditioned
	return worldPxToLatLon(planToWorldPx(geo, northDeg, z, p), z);
}

/**
 * Tile zoom whose pixels best match the screen: about one tile pixel per device pixel, clamped to
 * the provider's range.
 */
export function tileZoomFor(screenPxPerMeter: number, lat: number, minZoom: number, maxZoom: number): number {
	const z0 = Math.log2((screenPxPerMeter * EARTH_CIRCUMFERENCE_M * Math.cos((clampLat(lat) * Math.PI) / 180)) / TILE_SIZE);
	return Math.max(minZoom, Math.min(maxZoom, Math.round(z0)));
}

/**
 * Tiles covering a plan-space quadrilateral (e.g. the visible canvas corners). If more than
 * `maxTiles` would be needed, the zoom is lowered until it fits.
 */
export function tilesCovering(
	geo: GeoPlacement,
	northDeg: number,
	corners: Point2D[],
	z: number,
	maxTiles = 64
): TileId[] {
	for (let zz = z; zz >= 0; zz--) {
		const px = corners.map((c) => planToWorldPx(geo, northDeg, zz, c));
		const n = 2 ** zz;
		const x0 = Math.floor(Math.min(...px.map((p) => p.x)) / TILE_SIZE);
		const x1 = Math.floor(Math.max(...px.map((p) => p.x)) / TILE_SIZE);
		const y0 = Math.max(0, Math.floor(Math.min(...px.map((p) => p.y)) / TILE_SIZE));
		const y1 = Math.min(n - 1, Math.floor(Math.max(...px.map((p) => p.y)) / TILE_SIZE));
		const count = (x1 - x0 + 1) * Math.max(0, y1 - y0 + 1);
		if (count > maxTiles && zz > 0) continue;
		const tiles: TileId[] = [];
		for (let x = x0; x <= x1; x++) {
			for (let y = y0; y <= y1; y++) tiles.push({ z: zz, x, y });
		}
		return tiles;
	}
	return [];
}

/** Tile column wrapped into [0, 2^z) for requesting from a server (the drawn position stays unwrapped). */
export function wrapTileX(x: number, z: number): number {
	const n = 2 ** z;
	return ((x % n) + n) % n;
}
