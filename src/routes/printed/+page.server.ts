import { env } from 'cloudflare:workers';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/platform.js';
import {
	getPrintlooperPublicOrderStatus,
	isValidPrintlooperId
} from '#lib/server/printlooper.js';

export const load: PageServerLoad = async ({ url }) => {
	const checkoutId = url.searchParams.get('checkout_id')?.trim() ?? '';
	if (!isValidPrintlooperId(checkoutId, 'chk')) {
		return {
			checkoutId: null,
			order: null
		};
	}

	const order = await getPrintlooperPublicOrderStatus(
		env.PRINTLOOPER_API_KEY,
		db(),
		checkoutId
	);

	return {
		checkoutId,
		order
	};
};
