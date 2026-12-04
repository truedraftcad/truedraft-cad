import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { D1Database } from '@cloudflare/workers-types';
import { describe, expect, it, vi } from 'vitest';
import type { LicenseStatus } from '#lib/cad/types.js';
import {
	executeTraceRequest,
	validateImageDataUrl,
	type TraceQuotaCaps
} from '#lib/server/traceQuota.js';

vi.mock('#lib/server/platform.js', () => ({
	db: () => {
		throw new Error('Tests must pass explicit D1 test double');
	}
}));

function createSqliteD1(): { d1: D1Database; raw: DatabaseSync } {
	const raw = new DatabaseSync(':memory:');
	raw.exec(readFileSync(resolve(process.cwd(), 'migrations/0004_truedraft.sql'), 'utf8'));
	raw.exec(readFileSync(resolve(process.cwd(), 'migrations/0005_security_hardening.sql'), 'utf8'));

	const d1 = {
		prepare(sql: string) {
			let params: unknown[] = [];
			const stmt = {
				bind(...args: unknown[]) {
					params = args.map((v) => (v === undefined ? null : v));
					return stmt;
				},
				async first<T = unknown>() {
					return (raw.prepare(sql).get(...(params as never[])) ?? null) as T | null;
				},
				async all<T = unknown>() {
					return {
						results: raw.prepare(sql).all(...(params as never[])) as T[],
						success: true,
						meta: {}
					};
				},
				async run() {
					const info = raw.prepare(sql).run(...(params as never[]));
					return { success: true, meta: { changes: Number(info.changes) } };
				}
			};
			return stmt;
		}
	} as unknown as D1Database;

	return { d1, raw };
}

function makeValidPngDataUrl(extraBytes = 128): string {
	const bytes = new Uint8Array(8 + extraBytes);
	// PNG magic header
	bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
	for (let i = 8; i < bytes.length; i++) bytes[i] = i & 0xff;
	let bin = '';
	for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
	return `data:image/png;base64,${btoa(bin)}`;
}

function makeFreeLicense(): LicenseStatus {
	return {
		licensed: false,
		tier: 'free',
		licenseKey: null,
		email: null,
		allowedProjectId: null,
		aiTracesLimit: 2,
		aiTracesUsed: 0,
		firmName: ''
	};
}

const VALID_PLAN_JSON = JSON.stringify({
	walls: [
		{ x1: 0.1, y1: 0.1, x2: 0.9, y2: 0.1, exterior: true },
		{ x1: 0.9, y1: 0.1, x2: 0.9, y2: 0.9, exterior: true },
		{ x1: 0.9, y1: 0.9, x2: 0.1, y2: 0.9, exterior: true },
		{ x1: 0.1, y1: 0.9, x2: 0.1, y2: 0.1, exterior: true }
	],
	openings: [],
	rooms: [{ name: 'Living Room', x: 0.5, y: 0.5 }]
});

function makeTraceRequest(
	body: unknown,
	headers: Record<string, string> = {}
): Request {
	return new Request('https://www.truedraftcad.com/api/trace', {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			'cf-connecting-ip': '203.0.113.42',
			'user-agent': 'Mozilla/5.0 TestAgent',
			...headers
		},
		body: typeof body === 'string' ? body : JSON.stringify(body)
	});
}

describe('/api/trace atomic pre-call quota reservation & cost protection', () => {
	it('rejects invalid payloads and fake image headers before consuming quota or calling any AI model', async () => {
		const { d1, raw } = createSqliteD1();
		let modelCalls = 0;
		const fetcher: typeof fetch = async () => {
			modelCalls++;
			return new Response(JSON.stringify({ text: VALID_PLAN_JSON }), { status: 200 });
		};

		// Fake text bytes claiming to be PNG
		const fakePng = `data:image/png;base64,${btoa('not-a-real-png-image-payload-just-plain-ascii-text-1234567890-padding-bytes-here')}`;
		expect(validateImageDataUrl(fakePng).ok).toBe(false);
		expect(validateImageDataUrl('data:image/png;base64,!!!invalid!!!').ok).toBe(false);
		expect(validateImageDataUrl(makeValidPngDataUrl()).ok).toBe(true);

		const badPayloads = [
			'not-json',
			{},
			{ imageDataUrl: 'data:text/plain;base64,SGVsbG8=' },
			{ imageDataUrl: fakePng },
			{ imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=' } // too small (< 64B)
		];

		for (const payload of badPayloads) {
			const res = await executeTraceRequest({
				request: makeTraceRequest(payload),
				database: d1,
				resolveLicense: async () => ({ license: makeFreeLicense() }),
				fetcher,
				now: new Date('2026-12-04T12:00:00Z')
			});
			expect(res.status).toBe(400);
		}

		expect(modelCalls).toBe(0);
		const quotaRows = raw.prepare('SELECT * FROM ai_trace_quotas').all();
		expect(quotaRows).toHaveLength(0);
	});

	it('counts empty-wall responses against quota and does NOT invoke a second model call', async () => {
		const { d1 } = createSqliteD1();
		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const emptyFetcher: typeof fetch = async () => {
			modelCalls++;
			return new Response(
				JSON.stringify({ text: JSON.stringify({ walls: [], openings: [], rooms: [] }) }),
				{ status: 200 }
			);
		};

		const fixedNow = new Date('2026-12-04T12:00:00Z');
		const r1 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: emptyFetcher,
			now: fixedNow
		});
		expect(r1.status).toBe(422);
		expect(modelCalls).toBe(1); // Strictly 1 model attempt — no hidden fallback on <2 walls

		const r2 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: emptyFetcher,
			now: fixedNow
		});
		expect(r2.status).toBe(422);
		expect(modelCalls).toBe(2);

		// 3rd attempt MUST be blocked before calling any model
		const r3 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: emptyFetcher,
			now: fixedNow
		});
		expect(r3.status).toBe(402);
		expect(modelCalls).toBe(2);
	});

	it('counts failing model attempts and gated fallback attempts against per-IP free cap', async () => {
		const { d1 } = createSqliteD1();
		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const failingFetcher: typeof fetch = async () => {
			modelCalls++;
			return new Response('upstream 503', { status: 503 });
		};

		const fixedNow = new Date('2026-12-04T12:00:00Z');
		// Request 1 fails on model 1 (attempt 1) and atomically reserves fallback model 2 (attempt 2) -> both fail -> 2/2 free IP cap used!
		const r1 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: failingFetcher,
			now: fixedNow
		});
		expect(r1.status).toBe(502);
		expect(modelCalls).toBe(2);

		// Request 2 from same IP MUST be rejected with 402 and ZERO additional model calls
		const r2 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: failingFetcher,
			now: fixedNow
		});
		expect(r2.status).toBe(402);
		expect(modelCalls).toBe(2);
	});

	it('enforces pure per-IP quota even when User-Agent rotates on every request', async () => {
		const { d1 } = createSqliteD1();
		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const okFetcher: typeof fetch = async () => {
			modelCalls++;
			return new Response(JSON.stringify({ text: VALID_PLAN_JSON }), { status: 200 });
		};

		const fixedNow = new Date('2026-12-04T12:00:00Z');
		const statuses: number[] = [];
		for (let i = 0; i < 4; i++) {
			const res = await executeTraceRequest({
				request: makeTraceRequest(
					{ imageDataUrl: validPng },
					{
						'cf-connecting-ip': '198.51.100.77',
						'user-agent': `RotatingBot/${i}.0`
					}
				),
				database: d1,
				resolveLicense: async () => ({ license: makeFreeLicense() }),
				fetcher: okFetcher,
				now: fixedNow
			});
			statuses.push(res.status);
		}

		expect(statuses).toEqual([200, 200, 402, 402]);
		expect(modelCalls).toBe(2);
	});

	it('prevents concurrent race storms from exceeding free per-IP cap', async () => {
		const { d1 } = createSqliteD1();
		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const slowFetcher: typeof fetch = async () => {
			modelCalls++;
			await new Promise((r) => setTimeout(r, 25));
			return new Response(JSON.stringify({ text: VALID_PLAN_JSON }), { status: 200 });
		};

		const fixedNow = new Date('2026-12-04T12:00:00Z');
		const responses = await Promise.all(
			Array.from({ length: 10 }, (_, i) =>
				executeTraceRequest({
					request: makeTraceRequest(
						{ imageDataUrl: validPng },
						{ 'cf-connecting-ip': '192.0.2.55', 'user-agent': `Storm/${i}` }
					),
					database: d1,
					resolveLicense: async () => ({ license: makeFreeLicense() }),
					fetcher: slowFetcher,
					now: fixedNow
				})
			)
		);

		const okCount = responses.filter((r) => r.status === 200).length;
		const quotaCount = responses.filter((r) => r.status === 402).length;
		expect(okCount).toBe(2);
		expect(quotaCount).toBe(8);
		expect(modelCalls).toBe(2);
	});

	it('prevents concurrent race storms from exceeding licensed credit limit', async () => {
		const { d1, raw } = createSqliteD1();
		raw
			.prepare(
				`INSERT INTO licenses (id, email, tier, status, order_id, ai_traces_limit, ai_traces_used)
				 VALUES ('TD-SGL-TEST-0001', 'pro@example.com', 'single', 'active', 'ord_1', 3, 0)`
			)
			.run();

		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const slowFetcher: typeof fetch = async () => {
			modelCalls++;
			await new Promise((r) => setTimeout(r, 20));
			return new Response(JSON.stringify({ text: VALID_PLAN_JSON }), { status: 200 });
		};

		const licensedStatus: LicenseStatus = {
			licensed: true,
			tier: 'single',
			licenseKey: 'TD-SGL-TEST-0001',
			email: 'pro@example.com',
			allowedProjectId: null,
			aiTracesLimit: 3,
			aiTracesUsed: 0,
			firmName: ''
		};

		const responses = await Promise.all(
			Array.from({ length: 8 }, () =>
				executeTraceRequest({
					request: makeTraceRequest(
						{ imageDataUrl: validPng },
						{ 'cf-connecting-ip': '192.0.2.88', 'x-license-key': 'TD-SGL-TEST-0001' }
					),
					database: d1,
					resolveLicense: async () => ({ license: licensedStatus }),
					fetcher: slowFetcher,
					now: new Date('2026-12-04T12:00:00Z')
				})
			)
		);

		expect(responses.filter((r) => r.status === 200)).toHaveLength(3);
		expect(responses.filter((r) => r.status === 402)).toHaveLength(5);
		expect(modelCalls).toBe(3);

		const row = raw
			.prepare("SELECT ai_traces_used FROM licenses WHERE id = 'TD-SGL-TEST-0001'")
			.get() as { ai_traces_used: number };
		expect(row.ai_traces_used).toBe(3);
	});

	it('enforces global daily cap across rotating IPs and prevents uncounted fallback calls', async () => {
		const { d1 } = createSqliteD1();
		const validPng = makeValidPngDataUrl();
		let modelCalls = 0;
		const flakyFetcher: typeof fetch = async () => {
			modelCalls++;
			// First call fails so fallback attempts to run; later calls succeed
			if (modelCalls === 1) return new Response('err', { status: 503 });
			return new Response(JSON.stringify({ text: VALID_PLAN_JSON }), { status: 200 });
		};

		const tightCaps: TraceQuotaCaps = {
			freeDailyPerIp: 2,
			licensedDailyPerIp: 10,
			globalDaily: 3
		};
		const fixedNow = new Date('2026-12-04T12:00:00Z');

		// IP 1: model 1 fails (global 1/3) -> fallback succeeds (global 2/3)
		const r1 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }, { 'cf-connecting-ip': '198.51.100.1' }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: flakyFetcher,
			now: fixedNow,
			caps: tightCaps
		});
		expect(r1.status).toBe(200);
		expect(modelCalls).toBe(2);

		// IP 2: succeeds (global 3/3)
		const r2 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }, { 'cf-connecting-ip': '198.51.100.2' }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: flakyFetcher,
			now: fixedNow,
			caps: tightCaps
		});
		expect(r2.status).toBe(200);
		expect(modelCalls).toBe(3);

		// IP 3: global cap reached -> 429 GLOBAL_LIMIT_EXCEEDED with ZERO model calls
		const r3 = await executeTraceRequest({
			request: makeTraceRequest({ imageDataUrl: validPng }, { 'cf-connecting-ip': '198.51.100.3' }),
			database: d1,
			resolveLicense: async () => ({ license: makeFreeLicense() }),
			fetcher: flakyFetcher,
			now: fixedNow,
			caps: tightCaps
		});
		expect(r3.status).toBe(429);
		const body3 = (await r3.json()) as { code: string };
		expect(body3.code).toBe('GLOBAL_LIMIT_EXCEEDED');
		expect(modelCalls).toBe(3);
	});
});
