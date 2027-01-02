import type { RequestHandler } from './$types';

const ROUTES: Array<{ path: string; priority: string; lastmod?: string }> = [
	{ path: '/', priority: '1.0' },
	{ path: '/studio', priority: '0.9' },
	{ path: '/pricing', priority: '0.9' },
	{ path: '/templates', priority: '0.9' },
	{ path: '/free-blueprint-maker', priority: '0.85' },
	{ path: '/3d-house-plan-maker', priority: '0.85' },
		{ path: '/sketch-to-cad', priority: '0.85' },
		{ path: '/floor-plan-to-dxf', priority: '0.85' },
		{ path: '/pdf-floor-plan-to-dxf', priority: '0.85' },
			{ path: '/dxf-to-3d-floor-plan', priority: '0.85', lastmod: '2026-12-30' },
			{ path: '/pdf-to-3d-floor-plan', priority: '0.85', lastmod: '2026-12-30' },
			{ path: '/dxf-to-pdf-floor-plan', priority: '0.85', lastmod: '2026-12-30' },
			{ path: '/image-to-dxf-floor-plan', priority: '0.85', lastmod: '2026-12-31' },
			{ path: '/floor-plan-to-obj', priority: '0.85', lastmod: '2026-12-31' },
				{ path: '/floor-plan-to-svg', priority: '0.85', lastmod: '2026-12-31' },
				{ path: '/dxf-to-stl-floor-plan', priority: '0.85', lastmod: '2027-01-02' },
				{ path: '/pdf-floor-plan-to-stl', priority: '0.85', lastmod: '2027-01-02' },
				{ path: '/dxf-to-svg-floor-plan', priority: '0.85', lastmod: '2027-01-02' },
				{ path: '/free-dxf-floor-plan-editor', priority: '0.85' },
	{ path: '/two-story-house-plan-maker', priority: '0.85' },
	{ path: '/adu-floor-plan-maker', priority: '0.85' },
	{ path: '/garage-conversion-adu-floor-plan', priority: '0.85' },
	{ path: '/home-addition-floor-plan-maker', priority: '0.85' },
	{ path: '/tiny-house-floor-plan-maker', priority: '0.85' },
	{ path: '/barndominium-floor-plan-maker', priority: '0.85' },
	{ path: '/basement-floor-plan-maker', priority: '0.85' },
	{ path: '/garage-floor-plan-maker', priority: '0.85' },
	{ path: '/kitchen-floor-plan-maker', priority: '0.85' },
	{ path: '/bathroom-floor-plan-maker', priority: '0.85' },
	{ path: '/duplex-floor-plan-maker', priority: '0.85' },
		{ path: '/office-floor-plan-maker', priority: '0.85' },
		{ path: '/as-built-floor-plan-maker', priority: '0.85' },
			{ path: '/blueprint-to-3d', priority: '0.85' },
		{ path: '/floor-plan-to-stl', priority: '0.85' },
		{ path: '/material-takeoff-calculator', priority: '0.85' },
			{ path: '/floor-plan-software-no-subscription', priority: '0.85' },
			{ path: '/floor-plan-software-for-mac', priority: '0.85' },
			{ path: '/roomsketcher-alternative', priority: '0.85' },
			{ path: '/chief-architect-alternative', priority: '0.85' },
			{ path: '/floorplanner-alternative', priority: '0.85' },
			{ path: '/sweet-home-3d-alternative', priority: '0.85' },
			{ path: '/sketchup-alternative', priority: '0.85' },
			{ path: '/autocad-floor-plan-alternative', priority: '0.85' },
				{ path: '/planner-5d-alternative', priority: '0.85' },
				{ path: '/magicplan-alternative', priority: '0.85' },
				{ path: '/cedreo-alternative', priority: '0.85' },
				{ path: '/smartdraw-alternative', priority: '0.85' },
					{ path: '/homestyler-alternative', priority: '0.85' },
					{ path: '/homebyme-alternative', priority: '0.85' },
						{ path: '/visio-floor-plan-alternative', priority: '0.85' },
						{ path: '/lucidchart-floor-plan-alternative', priority: '0.85' },
						{ path: '/rayon-alternative', priority: '0.85' },
						{ path: '/live-home-3d-alternative', priority: '0.85' },
						{ path: '/coohom-alternative', priority: '0.85' },
							{ path: '/home-designer-alternative', priority: '0.85', lastmod: '2026-12-31' },
							{ path: '/draftsight-alternative', priority: '0.85', lastmod: '2026-12-31' },
							{ path: '/librecad-alternative', priority: '0.85', lastmod: '2026-12-31' },
							{ path: '/qcad-alternative', priority: '0.85', lastmod: '2027-01-01' },
							{ path: '/freecad-alternative', priority: '0.85', lastmod: '2027-01-01' },
							{ path: '/revit-floor-plan-alternative', priority: '0.85', lastmod: '2027-01-01' },
				{ path: '/about', priority: '0.7' },
	{ path: '/open-source', priority: '0.6' },
	{ path: '/refunds', priority: '0.5' },
	{ path: '/account', priority: '0.5' },
	{ path: '/legal', priority: '0.4' }
];

export const GET: RequestHandler = () => {
	const urls = ROUTES.map(
		({ path, priority, lastmod }) =>
			`  <url><loc>https://www.truedraftcad.com${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>${priority}</priority></url>`
	).join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
