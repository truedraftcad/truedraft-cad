import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { getPrintlooperAccount } from '#lib/server/printlooper.js';

export const GET: RequestHandler = async () => {
	try {
		const account = await getPrintlooperAccount(env.PRINTLOOPER_API_KEY);
		return Response.json(
			{
				configured: account.configured,
				approved: account.approved,
				readyToEarn: account.readyToEarn,
				reviewMode: account.reviewMode
			},
			{
				headers: { 'Cache-Control': 'public, max-age=60' }
			}
		);
	} catch {
		return Response.json({
			configured: Boolean(env.PRINTLOOPER_API_KEY),
			approved: false,
			readyToEarn: false,
			reviewMode: false
		});
	}
};
