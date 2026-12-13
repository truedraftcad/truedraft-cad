import { wrapTileX, type TileId } from '#lib/cad/geo.js';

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
