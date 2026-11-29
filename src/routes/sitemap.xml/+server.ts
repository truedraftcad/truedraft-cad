import type { RequestHandler } from './$types';

const ROUTES = [
	'/',
	'/studio',
	'/sketch-to-cad',
	'/floor-plan-to-dxf',
	'/adu-floor-plan-maker',
	'/blueprint-to-3d',
	'/open-source',
	'/refunds',
	'/account',
	'/legal'
];

export const GET: RequestHandler = () => {
	const urls = ROUTES.map(
		(path) => `  <url><loc>https://www.truedraftcad.com${path}</loc></url>`
	).join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
