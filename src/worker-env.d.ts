declare module 'cloudflare:workers' {
	export const env: {
		DB: import('@cloudflare/workers-types').D1Database;
		EXAMPLE_HOOK_SECRET?: string;
		PRINTLOOPER_API_KEY?: string;
		PRINTLOOPER_WEBHOOK_SECRET?: string;
	};
}
