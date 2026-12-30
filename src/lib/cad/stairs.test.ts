import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { compilePlanToDxf } from '#lib/exporters/dxf.js';
import { compilePlanToObj } from '#lib/exporters/obj.js';
import { compilePlanToPdf } from '#lib/exporters/pdf.js';
import { compilePlanToStl } from '#lib/exporters/stl.js';
import { computePlan } from './geometry';
import {
	L_TURN_STAIRS_ID,
	SPIRAL_STAIRS_ID,
	U_TURN_STAIRS_ID,
	lTurnBlocks,
	lTurnOutline,
	lTurnSvg,
	spiralArrow,
	spiralColumnOutline,
	spiralOutline,
	spiralPrisms,
	spiralSvg,
	spiralTreadLines,
	uTurnArrow,
	uTurnBlocks,
	uTurnOutline,
	uTurnSvg,
	uTurnTreadLines
} from './stairs';
import { STARTER_TEMPLATES } from './templates';
import type { FloorPlan, Point2D } from './types';

const W = 2;
const D = 3;
const H = 2.4;

/** Only a staircase, standing at 10,10. */
function stairPlan(rotationDeg = 0, symbolId = L_TURN_STAIRS_ID): FloorPlan {
	return {
		...STARTER_TEMPLATES[0].build(),
		walls: [],
		openings: [],
		rooms: [],
		dimensions: [],
		annotations: [],
		levels: undefined,
		fixtures: [{ id: 's', symbolId, x: 10, y: 10, rotationDeg, width: W, depth: D, height: H }]
	};
}

/** [x, up, y] of every vertex, relative to the middle of the staircase. */
function objVertices(plan: FloorPlan): number[][] {
	return compilePlanToObj(plan, computePlan(plan))
		.split('\n')
		.filter((l) => l.startsWith('v '))
		.map((l) => l.split(/\s+/).slice(1, 4).map(Number))
		.map(([x, up, y]) => [x - 10, up, y - 10]);
}

describe('L-turn staircase', () => {
	it('rises by one equal step at a time to its full height', () => {
		const heights = lTurnBlocks(W, D, H).map((b) => b.height);
		heights.forEach((h, i) => expect(h).toBeCloseTo((H * (i + 1)) / heights.length));
	});

	it('fills the outline exactly: the blocks have its area and stay inside the footprint', () => {
		const outline = lTurnOutline(W, D);
		const area = Math.abs(
			outline.reduce((sum, p, i) => {
				const q = outline[(i + 1) % outline.length];
				return sum + p.x * q.y - q.x * p.y;
			}, 0) / 2
		);
		const blocks = lTurnBlocks(W, D, H);
		expect(blocks.reduce((sum, b) => sum + b.width * b.depth, 0)).toBeCloseTo(area);
		for (const b of blocks) {
			expect(Math.abs(b.x) + b.width / 2).toBeLessThanOrEqual(W / 2 + 1e-9);
			expect(Math.abs(b.y) + b.depth / 2).toBeLessThanOrEqual(D / 2 + 1e-9);
		}
	});

	it('climbs up the plan, then to the right', () => {
		const blocks = lTurnBlocks(W, D, H);
		const last = blocks[blocks.length - 1];
		expect(blocks[0].x).toBeLessThan(0);
		expect(blocks[0].y).toBeGreaterThan(0);
		expect(last.x).toBeGreaterThan(0);
		expect(last.y).toBeLessThan(0);
	});

	it('draws its symbol inside the 0..100 box', () => {
		const numbers = [...lTurnSvg().matchAll(/-?\d+(?:\.\d+)?(?=[",\s])/g)].map((m) => Number(m[0]));
		expect(numbers.length).toBeGreaterThan(40);
		expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...numbers)).toBeLessThanOrEqual(100);
	});

	it('is stepped in OBJ, with nothing in the open corner of the L', () => {
		const vertices = objVertices(stairPlan());
		expect(vertices.length).toBeGreaterThan(8);
		expect(Math.max(...vertices.map((v) => v[1]))).toBeCloseTo(H, 3);
		expect(vertices.filter(([x, , y]) => x > 0.01 && y > 0.01)).toEqual([]);
	});

	it('turns with the fixture in OBJ', () => {
		// A quarter turn clockwise brings the open corner from bottom right to bottom left
		const vertices = objVertices(stairPlan(90));
		expect(vertices.filter(([x, , y]) => x < -0.01 && y > 0.01)).toEqual([]);
		expect(vertices.some(([x, , y]) => x > 0.01 && y > 0.01)).toBe(true);
		expect(Math.max(...vertices.map((v) => Math.abs(v[0])))).toBeCloseTo(D / 2, 3);
	});

	it('has 12 triangles for each step in STL', () => {
		const triangles = (symbolId: string) => {
			const plan = stairPlan(0, symbolId);
			const stl = compilePlanToStl(plan, computePlan(plan), { scaleDenominator: 100, includeFixtures: true });
			return new DataView(stl.buffer, stl.byteOffset).getUint32(80, true);
		};
		const steps = lTurnBlocks(W, D, H).length;
		expect(triangles(L_TURN_STAIRS_ID) - triangles('stairs_straight')).toBe(12 * (steps - 1));
	});

	it('is an L with tread lines in DXF', () => {
		const count = (symbolId: string, entity: string) => {
			const plan = stairPlan(0, symbolId);
			return compilePlanToDxf(plan, computePlan(plan))
				.split(/\r?\n/)
				.filter((l) => l.trim() === entity).length;
		};
		expect(count(L_TURN_STAIRS_ID, 'VERTEX') - count('stairs_straight', 'VERTEX')).toBe(2);
		expect(count(L_TURN_STAIRS_ID, 'LINE') - count('stairs_straight', 'LINE')).toBe(15);
	});
});

function signedArea(pts: Point2D[]): number {
	return (
		pts.reduce((sum, p, i) => {
			const q = pts[(i + 1) % pts.length];
			return sum + p.x * q.y - q.x * p.y;
		}, 0) / 2
	);
}

function validateObj(obj: string): { vertexCount: number; faceCount: number } {
	expect(obj).not.toContain('NaN');
	expect(obj).not.toContain('Infinity');
	const lines = obj.split('\n');
	const vLines = lines.filter((l) => l.startsWith('v '));
	const fLines = lines.filter((l) => l.startsWith('f '));
	expect(vLines.length).toBeGreaterThan(0);
	expect(fLines.length).toBeGreaterThan(0);
	for (const fLine of fLines) {
		const parts = fLine.trim().split(/\s+/).slice(1);
		expect(parts.length).toBe(3);
		for (const p of parts) {
			const idx = Number(p);
			expect(Number.isInteger(idx)).toBe(true);
			expect(idx).toBeGreaterThanOrEqual(1);
			expect(idx).toBeLessThanOrEqual(vLines.length);
		}
	}
	return { vertexCount: vLines.length, faceCount: fLines.length };
}

function validateBinaryStl(stl: Uint8Array): number {
	const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength);
	const triCount = view.getUint32(80, true);
	expect(stl.byteLength).toBe(84 + triCount * 50);
	for (let i = 0; i < triCount; i++) {
		const off = 84 + i * 50;
		const nx = view.getFloat32(off, true);
		const ny = view.getFloat32(off + 4, true);
		const nz = view.getFloat32(off + 8, true);
		const len = Math.hypot(nx, ny, nz);
		expect(len).toBeCloseTo(1, 3);
	}
	return triCount;
}

function pdfContentText(buf: ArrayBuffer): string {
	const bytes = Buffer.from(buf);
	const raw = bytes.toString('latin1');
	const parts: string[] = [];
	let from = 0;
	for (;;) {
		const start = raw.indexOf('stream\n', from);
		if (start < 0) break;
		const dataStart = start + 'stream\n'.length;
		const end = raw.indexOf('\nendstream', dataStart);
		if (end < 0) break;
		try {
			parts.push(inflateSync(bytes.subarray(dataStart, end)).toString('latin1'));
		} catch {
			// Skip non-deflated stream
		}
		from = end;
	}
	return parts.join('\n');
}

function dxfEntityCount(symbolId: string, entity: string, rotationDeg = 0): number {
	const plan = stairPlan(rotationDeg, symbolId);
	return compilePlanToDxf(plan, computePlan(plan))
		.split(/\r?\n/)
		.filter((l) => l.trim() === entity).length;
}

describe('U-turn staircase', () => {
	it('has 15 strictly monotonic steps reaching full height', () => {
		const blocks = uTurnBlocks(W, D, H);
		expect(blocks).toHaveLength(15);
		blocks.forEach((b, i) => {
			expect(b.height).toBeCloseTo((H * (i + 1)) / 15);
			if (i > 0) expect(b.height).toBeGreaterThan(blocks[i - 1].height);
		});
		expect(blocks[blocks.length - 1].height).toBeCloseTo(H);
	});

	it('fills its rectangular footprint exactly and stays within bounds', () => {
		const outline = uTurnOutline(W, D);
		expect(Math.abs(signedArea(outline))).toBeCloseTo(W * D);
		const blocks = uTurnBlocks(W, D, H);
		expect(blocks.reduce((sum, b) => sum + b.width * b.depth, 0)).toBeCloseTo(W * D);
		for (const b of blocks) {
			expect(Math.abs(b.x) + b.width / 2).toBeLessThanOrEqual(W / 2 + 1e-9);
			expect(Math.abs(b.y) + b.depth / 2).toBeLessThanOrEqual(D / 2 + 1e-9);
		}
	});

	it('climbs up the left flight, crosses full-width landing, and returns down the right flight', () => {
		const blocks = uTurnBlocks(W, D, H);
		// Left lower flight (0..6): x < 0, y decreases toward landing
		for (let i = 0; i < 7; i++) {
			expect(blocks[i].x).toBeLessThan(0);
			if (i > 0) expect(blocks[i].y).toBeLessThan(blocks[i - 1].y);
		}
		// Full-width mid-landing (7)
		expect(blocks[7].x).toBeCloseTo(0);
		expect(blocks[7].width).toBeCloseTo(W);
		expect(blocks[7].y).toBeLessThan(0);
		// Right upper return flight (8..14): x > 0, y increases back toward bottom
		for (let i = 8; i < 15; i++) {
			expect(blocks[i].x).toBeGreaterThan(0);
			if (i > 8) expect(blocks[i].y).toBeGreaterThan(blocks[i - 1].y);
		}
	});

	it('draws its SVG symbol strictly inside the 0..100 box', () => {
		const svg = uTurnSvg();
		expect(svg).toContain('<polygon');
		const numbers = [...svg.matchAll(/-?\d+(?:\.\d+)?(?=[",\s])/g)].map((m) => Number(m[0]));
		expect(numbers.length).toBeGreaterThan(60);
		expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...numbers)).toBeLessThanOrEqual(100);
	});

	it('emits 15 stepped blocks in OBJ and rotates cleanly', () => {
		const plan0 = stairPlan(0, U_TURN_STAIRS_ID);
		const obj0 = compilePlanToObj(plan0, computePlan(plan0));
		const stats = validateObj(obj0);
		expect(stats.vertexCount).toBe(15 * 8);
		expect(stats.faceCount).toBe(15 * 12);

		const verts0 = objVertices(plan0);
		expect(Math.max(...verts0.map((v) => v[1]))).toBeCloseTo(H, 3);
		expect(Math.max(...verts0.map((v) => Math.abs(v[0])))).toBeCloseTo(W / 2, 3);

		const verts90 = objVertices(stairPlan(90, U_TURN_STAIRS_ID));
		expect(Math.max(...verts90.map((v) => Math.abs(v[0])))).toBeCloseTo(D / 2, 3);
		expect(Math.max(...verts90.map((v) => Math.abs(v[2])))).toBeCloseTo(W / 2, 3);
	});

	it('emits 12 triangles per step in valid binary STL', () => {
		const triCount = (symbolId: string) => {
			const plan = stairPlan(0, symbolId);
			const stl = compilePlanToStl(plan, computePlan(plan), { scaleDenominator: 100, includeFixtures: true });
			return validateBinaryStl(stl);
		};
		const steps = uTurnBlocks(W, D, H).length;
		expect(triCount(U_TURN_STAIRS_ID) - triCount('stairs_straight')).toBe(12 * (steps - 1));
	});

	it('emits closed outline + tread and arrow lines in DXF', () => {
		const expectedLines = uTurnTreadLines(W, D).length + uTurnArrow(W, D).length;
		expect(dxfEntityCount(U_TURN_STAIRS_ID, 'VERTEX') - dxfEntityCount('stairs_straight', 'VERTEX')).toBe(0);
		expect(dxfEntityCount(U_TURN_STAIRS_ID, 'LINE') - dxfEntityCount('stairs_straight', 'LINE')).toBe(expectedLines);
	});

	it('emits U-turn treads and arrow in PDF without NaN', () => {
		const planU = stairPlan(0, U_TURN_STAIRS_ID);
		const planS = stairPlan(0, 'stairs_straight');
		const textU = pdfContentText(compilePlanToPdf(planU, computePlan(planU), { includeScheduleSheet: false }).pdf.output('arraybuffer'));
		const textS = pdfContentText(compilePlanToPdf(planS, computePlan(planS), { includeScheduleSheet: false }).pdf.output('arraybuffer'));
		expect(textU).not.toContain('NaN');
		const strokeOps = (t: string) => (t.match(/\bS\b/g) ?? []).length;
		expect(strokeOps(textU)).toBeGreaterThan(strokeOps(textS));
	});
});

describe('Spiral staircase', () => {
	const SW = 1.524; // 60"
	const SD = 1.524;

	it('emits 1 column + 12 strictly monotonic radial treads reaching full height', () => {
		const cantilevered = spiralPrisms(SW, SD, H, { solidToFloor: false });
		expect(cantilevered).toHaveLength(13);
		expect(cantilevered[0].kind).toBe('column');
		expect(cantilevered[0].zBottom).toBe(0);
		expect(cantilevered[0].zTop).toBeCloseTo(H);

		const treads = cantilevered.slice(1);
		expect(treads).toHaveLength(12);
		treads.forEach((p, i) => {
			expect(p.kind).toBe('tread');
			expect(p.zTop).toBeCloseTo((H * (i + 1)) / 12);
			expect(p.zBottom).toBeGreaterThanOrEqual(0);
			expect(p.zBottom).toBeLessThan(p.zTop);
			if (i > 0) {
				expect(p.zTop).toBeGreaterThan(treads[i - 1].zTop);
				expect(p.zBottom).toBeGreaterThan(0);
			}
		});

		const solid = spiralPrisms(SW, SD, H, { solidToFloor: true });
		expect(solid).toHaveLength(13);
		for (const p of solid) {
			expect(p.zBottom).toBe(0);
		}
	});

	it('has strictly CCW footprints staying within [-w/2..w/2, -d/2..d/2]', () => {
		const outer = spiralOutline(SW, SD);
		const col = spiralColumnOutline(SW, SD);
		expect(outer).toHaveLength(24);
		expect(col).toHaveLength(12);
		expect(signedArea(outer)).toBeGreaterThan(0);
		expect(signedArea(col)).toBeGreaterThan(0);

		for (const poly of [outer, col, ...spiralPrisms(SW, SD, H).map((p) => p.footprint)]) {
			expect(signedArea(poly)).toBeGreaterThan(0);
			for (const pt of poly) {
				expect(Math.abs(pt.x)).toBeLessThanOrEqual(SW / 2 + 1e-9);
				expect(Math.abs(pt.y)).toBeLessThanOrEqual(SD / 2 + 1e-9);
			}
		}
	});

	it('draws its SVG symbol strictly inside the 0..100 box', () => {
		const svg = spiralSvg();
		expect((svg.match(/<polygon/g) ?? []).length).toBe(2);
		const numbers = [...svg.matchAll(/-?\d+(?:\.\d+)?(?=[",\s])/g)].map((m) => Number(m[0]));
		expect(numbers.length).toBeGreaterThan(100);
		expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...numbers)).toBeLessThanOrEqual(100);
	});

	it('emits valid cantilevered column + 12 wedge prisms in OBJ and rotates cleanly', () => {
		const plan0 = stairPlan(0, SPIRAL_STAIRS_ID);
		const obj0 = compilePlanToObj(plan0, computePlan(plan0));
		const stats = validateObj(obj0);
		// 12-gon column (24 verts, 44 faces) + 12 * 4-gon treads (96 verts, 144 faces)
		expect(stats.vertexCount).toBe(24 + 12 * 8);
		expect(stats.faceCount).toBe(44 + 12 * 12);

		const verts0 = objVertices(plan0);
		const r = Math.min(W, D) * 0.48;
		expect(Math.max(...verts0.map((v) => v[1]))).toBeCloseTo(H, 3);
		for (const [x, , y] of verts0) {
			expect(Math.hypot(x, y)).toBeLessThanOrEqual(r + 1e-4);
		}

		const plan90 = stairPlan(90, SPIRAL_STAIRS_ID);
		validateObj(compilePlanToObj(plan90, computePlan(plan90)));
		const verts90 = objVertices(plan90);
		expect(Math.max(...verts90.map((v) => v[1]))).toBeCloseTo(H, 3);
	});

	it('emits solid-to-floor watertight triangles in binary STL', () => {
		const triCount = (symbolId: string) => {
			const plan = stairPlan(0, symbolId);
			const stl = compilePlanToStl(plan, computePlan(plan), { scaleDenominator: 100, includeFixtures: true });
			return validateBinaryStl(stl);
		};
		// Column (12-gon -> 44 tris) + 12 wedges (4-gon -> 12*12 = 144 tris) = 188 tris vs 12 for box
		expect(triCount(SPIRAL_STAIRS_ID) - triCount('stairs_straight')).toBe(188 - 12);
	});

	it('emits outer + column polylines and radial treads + walking arc in DXF', () => {
		const expectedVertices = spiralOutline(W, D).length + spiralColumnOutline(W, D).length;
		const expectedLines = spiralTreadLines(W, D).length + spiralArrow(W, D).length;
		expect(dxfEntityCount(SPIRAL_STAIRS_ID, 'VERTEX') - dxfEntityCount('stairs_straight', 'VERTEX')).toBe(
			expectedVertices - 4
		);
		expect(dxfEntityCount(SPIRAL_STAIRS_ID, 'LINE') - dxfEntityCount('stairs_straight', 'LINE')).toBe(expectedLines);
	});

	it('emits outer + column polygons and treads/arrow in PDF without NaN', () => {
		const planSp = stairPlan(0, SPIRAL_STAIRS_ID);
		const planSt = stairPlan(0, 'stairs_straight');
		const textSp = pdfContentText(compilePlanToPdf(planSp, computePlan(planSp), { includeScheduleSheet: false }).pdf.output('arraybuffer'));
		const textSt = pdfContentText(compilePlanToPdf(planSt, computePlan(planSt), { includeScheduleSheet: false }).pdf.output('arraybuffer'));
		expect(textSp).not.toContain('NaN');
		const strokeOps = (t: string) => (t.match(/\bS\b/g) ?? []).length;
		expect(strokeOps(textSp)).toBeGreaterThan(strokeOps(textSt));
	});
});
