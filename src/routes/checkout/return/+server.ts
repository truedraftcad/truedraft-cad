import type { RequestHandler } from './$types';
import { handleCheckoutReturn } from '#lib/server/checkoutFlow.js';
import { db } from '#lib/server/platform.js';
import { fetchCheckoutSession } from '#lib/server/stripe.js';

// Server-only Stripe return handler: verifies checkout, exchanges for a single-use HttpOnly claim cookie,
// and redirects (303) to /studio without rendering HTML or firing GA4/Google Ads tags on session_id URLs.
export const GET: RequestHandler = async ({ request, url }) => {
	return handleCheckoutReturn({
		database: db(),
		request,
		sessionId: url.searchParams.get('session_id') ?? '',
		ref: url.searchParams.get('ref') ?? '',
		isHttps: url.protocol === 'https:',
		fetchSession: fetchCheckoutSession,
	});
};
