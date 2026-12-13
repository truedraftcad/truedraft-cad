export interface GeocodeResult {
	label: string;
	lat: number;
	lon: number;
}

/**
 * Look up an address with OpenStreetMap Nominatim. Its usage policy allows at most one request per
 * second and no search-as-you-type, so call this only on an explicit search (Enter / button).
 * The browser sends the page's Referer, which identifies the app as the policy requires.
 */
export async function geocodeAddress(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
	const q = query.trim();
	if (!q) return [];
	const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`;
	const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
	if (!res.ok) throw new Error(`Address search failed (${res.status})`);
	const rows = (await res.json()) as Array<{ display_name: string; lat: string; lon: string }>;
	return rows
		.map((r) => ({ label: r.display_name, lat: Number(r.lat), lon: Number(r.lon) }))
		.filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
}

/** Parse "48.137, 11.575" style coordinates typed into the search box. */
export function parseLatLon(text: string): { lat: number; lon: number } | null {
	const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
	if (!m) return null;
	const lat = Number(m[1]);
	const lon = Number(m[2]);
	if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
	return { lat, lon };
}
