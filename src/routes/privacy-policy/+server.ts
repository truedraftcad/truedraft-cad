import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	new Response(null, { status: 301, headers: { location: '/legal#privacy' } });

export const HEAD: RequestHandler = () =>
	new Response(null, { status: 301, headers: { location: '/legal#privacy' } });
