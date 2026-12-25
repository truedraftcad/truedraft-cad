import { describe, expect, it } from 'vitest';
import { compilePlanToDxf } from '#lib/exporters/dxf.js';
import { compilePlanToObj } from '#lib/exporters/obj.js';
import { compilePlanToStl } from '#lib/exporters/stl.js';
import { computePlan } from './geometry';
import { L_TURN_STAIRS_ID, lTurnBlocks, lTurnOutline, lTurnSvg } from './stairs';
import { STARTER_TEMPLATES } from './templates';
import type { FloorPlan } from './types';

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
