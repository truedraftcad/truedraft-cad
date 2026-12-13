import {
	TILE_SIZE,
	tileZoomFor,
	tilesCovering,
	worldPxToPlanTransform,
	wrapTileX,
	type GeoPlacement,
	type TileId
} from '#lib/cad/geo.js';

export type BasemapStyle = 'map' | 'satellite';

export interface BasemapProvider {
	label: string;
	/** Tile URL template with {z}, {x}, {y}. */
	url: string;
	minZoom: number;
	maxZoom: number;
	/** Required on-screen credit (text + link). */
	attribution: { text: string; href: string };
}

/**
 * Public tile sources. Both require visible attribution, and both have usage policies: OSM tiles
 * are for light use (heavy/commercial traffic should move to a tile provider), and Esri World
 * Imagery's terms govern commercial use. Swap the URLs here to use another provider.
 */
export const BASEMAP_PROVIDERS: Record<BasemapStyle, BasemapProvider> = {
	map: {
		label: 'Map',
		url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
		minZoom: 0,
		maxZoom: 19,
		attribution: { text: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' }
	},
	satellite: {
		label: 'Satellite',
		url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
		minZoom: 0,
		maxZoom: 19,
		attribution: {
			text: 'Imagery © Esri, Maxar, Earthstar Geographics, GIS User Community',
			href: 'https://www.esri.com/en-us/legal/terms/full-master-agreement'
		}
	}
};

export function tileUrl(provider: BasemapProvider, t: TileId): string {
	return provider.url
		.replace('{z}', String(t.z))
		.replace('{x}', String(wrapTileX(t.x, t.z)))
		.replace('{y}', String(t.y));
}

/**
 * Small LRU cache of tile images. Images load with CORS so drawing them never taints the canvas.
 * `onLoad` fires whenever a tile finishes loading, so the canvas can redraw.
 */
export class TileCache {
	#images = new Map<string, HTMLImageElement>();
	#max: number;
	#onLoad: () => void;

	constructor(onLoad: () => void, max = 400) {
		this.#onLoad = onLoad;
		this.#max = max;
	}

	/** A loaded image for a URL if it's already cached; never starts a download. */
	peek(url: string): HTMLImageElement | null {
		const img = this.#images.get(url);
		return img && img.complete && img.naturalWidth > 0 ? img : null;
	}

	/** The loaded image for a URL, or null while it is loading (or if it failed). */
	get(url: string): HTMLImageElement | null {
		let img = this.#images.get(url);
		if (img) {
			// refresh LRU position
			this.#images.delete(url);
			this.#images.set(url, img);
		} else {
			img = new Image();
			img.crossOrigin = 'anonymous';
			img.decoding = 'async';
			img.onload = () => this.#onLoad();
			img.src = url;
			this.#images.set(url, img);
			while (this.#images.size > this.#max) {
				const oldest = this.#images.keys().next().value as string;
				this.#images.delete(oldest);
			}
		}
		return img.complete && img.naturalWidth > 0 ? img : null;
	}
}

/** A square region of the plan, in meters. */
export interface PlanSquare {
	minX: number;
	minY: number;
	size: number;
}

/**
 * Paint the map for a square plan region onto a canvas (e.g. a 3D ground texture): canvas pixel
 * (0, 0) is plan (minX, minY) and the canvas spans `size` meters. Tiles that haven't loaded yet are
 * skipped (the cache's onLoad callback should trigger another call). Returns true once every tile
 * was drawn.
 */
export function paintBasemapSquare(
	ctx: CanvasRenderingContext2D,
	cache: TileCache,
	provider: BasemapProvider,
	geo: GeoPlacement,
	northDeg: number,
	area: PlanSquare
): boolean {
	const px = ctx.canvas.width;
	const k = px / area.size; // canvas px per meter
	const corners = [
		{ x: area.minX, y: area.minY },
		{ x: area.minX + area.size, y: area.minY },
		{ x: area.minX + area.size, y: area.minY + area.size },
		{ x: area.minX, y: area.minY + area.size }
	];
	const z = tileZoomFor(k, geo.lat, provider.minZoom, provider.maxZoom);
	const tiles = tilesCovering(geo, northDeg, corners, z, 100);
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, px, ctx.canvas.height);
	if (tiles.length === 0) {
		ctx.restore();
		return true;
	}
	ctx.setTransform(k, 0, 0, k, -area.minX * k, -area.minY * k);
	ctx.transform(...worldPxToPlanTransform(geo, northDeg, tiles[0].z));
	let complete = true;
	for (const t of tiles) {
		const img = cache.get(tileUrl(provider, t));
		if (img) ctx.drawImage(img, t.x * TILE_SIZE, t.y * TILE_SIZE, TILE_SIZE + 0.5, TILE_SIZE + 0.5);
		else complete = false;
	}
	ctx.restore();
	return complete;
}
