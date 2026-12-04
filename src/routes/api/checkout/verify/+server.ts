import type { RequestHandler } from './$types';
import { consumeCheckoutClaim } from '#lib/server/checkoutFlow.js';
import { db } from '#lib/server/platform.js';

// Unauthenticated GET replay with ?session_id=...&ref=... is disabled.
export const GET: RequestHandler = async () => {
	return Response.json(
		{
			ok: false,
			error:
				'Direct session_id verification is disabled. Complete checkout through /checkout/return or recover your license at /account.'
		},
		{
			status: 405,
			headers: {
				allow: 'POST',
				'cache-control': 'no-store, private'
			}
		}
	);
};

// Consumes the single-use HttpOnly checkout claim cookie set by /checkout/return.
export const POST: RequestHandler = async ({ request, url }) => {
	return consumeCheckoutClaim({
		database: db(),
		request,
		isHttps: url.protocol === 'https:'
	});
};
