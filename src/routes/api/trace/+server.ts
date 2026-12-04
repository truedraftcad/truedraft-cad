import type { RequestHandler } from './$types';
import { resolveLicenseStatus } from '#lib/server/licenses.js';
import { db } from '#lib/server/platform.js';
import { executeTraceRequest } from '#lib/server/traceQuota.js';

export const POST: RequestHandler = async ({ request }) => {
	const database = db();
	return executeTraceRequest({
		request,
		database,
		resolveLicense: (req) => resolveLicenseStatus(req, null, database)
	});
};
