import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import {
	getPrintlooperAccount,
	getPrintlooperCatalog,
	PrintlooperApiError
} from '#lib/server/printlooper.js';

export const GET: RequestHandler = async ({ request, url }) => {
	const apiKey = env.PRINTLOOPER_API_KEY;
	if (!apiKey) {
		return Response.json({ error: '3D print ordering is not active yet.' }, { status: 503 });
	}

	try {
		const account = await getPrintlooperAccount(apiKey);
		const isPreview = request.headers.get('x-printlooper-preview') === '1';
		if (!account.approved && !isPreview) {
			return Response.json(
				{ error: '3D print ordering is currently in partner preview.' },
				{ status: 403 }
			);
		}

		const material = url.searchParams.get('material');
		const catalog = await getPrintlooperCatalog(apiKey, material);
		return Response.json(catalog, {
			headers: { 'Cache-Control': 'public, max-age=120' }
		});
	} catch (err) {
		if (err instanceof PrintlooperApiError) {
			return Response.json({ error: err.message, code: err.code }, { status: err.httpStatus >= 500 ? 502 : err.httpStatus });
		}
		return Response.json({ error: 'Unable to load 3D printing materials right now.' }, { status: 502 });
	}
};
