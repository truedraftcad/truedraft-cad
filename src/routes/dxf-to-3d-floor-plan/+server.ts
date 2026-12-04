import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	new Response(null, { status: 301, headers: { location: '/floor-plan-to-stl' } });

export const HEAD: RequestHandler = () =>
	new Response(null, { status: 301, headers: { location: '/floor-plan-to-stl' } });
