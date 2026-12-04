import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Prevent session_id or ref checkout query params from ever rendering HTML or initializing analytics tags.
export const load: PageServerLoad = ({ url, setHeaders }) => {
	const sessionId = url.searchParams.get('session_id');
	const ref = url.searchParams.get('ref');
	const checkout = url.searchParams.get('checkout');

	if (sessionId) {
		setHeaders({
			'cache-control': 'no-store, private',
			'referrer-policy': 'no-referrer'
		});
		if (checkout === 'success' && ref) {
			throw redirect(
				303,
				`/checkout/return?session_id=${encodeURIComponent(sessionId)}&ref=${encodeURIComponent(ref)}`
			);
		}
		const clean = new URLSearchParams(url.searchParams);
		clean.delete('session_id');
		clean.delete('ref');
		if (checkout === 'success') clean.delete('checkout');
		const qs = clean.toString();
		throw redirect(303, `${url.pathname}${qs ? `?${qs}` : ''}`);
	}

	return {};
};
