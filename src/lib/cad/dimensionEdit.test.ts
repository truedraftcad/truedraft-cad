import { describe, expect, it } from 'vitest';
import { setDimensionLength, setWallLength } from './dimensionEdit';
import { detectRooms } from './geometry';
import { planWith, testBox as box } from './testFixtures';

describe('setWallLength', () => {
	it('widens a rectangular room by pushing the far wall, keeping it rectangular', () => {
		const plan = planWith(box(0, 'a'));
		const next = setWallLength(plan, 'at', 5);
		const byId = Object.fromEntries(next.walls.map((w) => [w.id, w]));
		expect(byId.at).toMatchObject({ x1: 0, x2: 5 });
		expect(byId.ar).toMatchObject({ x1: 5, x2: 5, y1: 0, y2: 3 });
		expect(byId.ab).toMatchObject({ x1: 5, x2: 0 });
		expect(byId.al).toEqual(plan.walls[3]);
		expect(detectRooms(next.walls, [])[0].areaSqM).toBeCloseTo(15);
	});

	it('keeps the left end fixed regardless of drawing direction', () => {
		const plan = planWith(box(0, 'a'));
		const next = setWallLength(plan, 'ab', 2); // drawn right-to-left
		const byId = Object.fromEntries(next.walls.map((w) => [w.id, w]));
		expect(byId.ab).toMatchObject({ x1: 2, x2: 0 });
		expect(byId.ar).toMatchObject({ x1: 2, x2: 2 });
	});

	it('pushes a snapped neighbour room along and leaves unconnected geometry alone', () => {
		const plan = planWith([...box(0, 'a'), ...box(4, 'b'), ...box(20, 'c')], {
			fixtures: [
				{ id: 'inA', symbolId: 'bed', x: 1, y: 1, rotationDeg: 0, width: 1, depth: 1, height: 1 },
				{ id: 'inB', symbolId: 'bed', x: 6, y: 1, rotationDeg: 0, width: 1, depth: 1, height: 1 },
				{ id: 'inC', symbolId: 'bed', x: 22, y: 1, rotationDeg: 0, width: 1, depth: 1, height: 1 }
			]
		});
		const next = setWallLength(plan, 'at', 5);
		const byId = Object.fromEntries(next.walls.map((w) => [w.id, w]));
		expect(byId.bt).toMatchObject({ x1: 5, x2: 9 });
		expect(byId.ct).toEqual(plan.walls.find((w) => w.id === 'ct'));
		expect(next.fixtures.map((f) => f.x)).toEqual([1, 7, 22]);
		expect(detectRooms(next.walls, [])).toHaveLength(3);
	});

	it('keeps door world positions on stretched walls', () => {
		const plan = planWith(box(0, 'a'), {
			openings: [
				{
					id: 'd',
					wallId: 'ab', // from (4,3) to (0,3); t=0.75 -> x=1
					kind: 'door_single',
					t: 0.75,
					width: 0.9,
					height: 2,
					sillHeight: 0,
					swingDir: 1,
					swingSide: 1
				}
			]
		});
		const next = setWallLength(plan, 'at', 6);
		const ab = next.walls.find((w) => w.id === 'ab')!;
		const t = next.openings[0].t;
		expect(ab.x1 + (ab.x2 - ab.x1) * t).toBeCloseTo(1);
	});
});

describe('setDimensionLength', () => {
	it('moves a free dimension end and clears a label override', () => {
		const plan = planWith([], {
			dimensions: [{ id: 'd', x1: 3, y1: 0, x2: 0, y2: 0, offset: 0.5, label: 'X' }]
		});
		const next = setDimensionLength(plan, 'd', 5);
		expect(next.dimensions[0]).toMatchObject({ x1: 5, y1: 0, x2: 0, y2: 0, label: undefined });
	});

	it('stretches walls attached to the dimension', () => {
		const plan = planWith(box(0, 'a'), {
			dimensions: [{ id: 'd', x1: 0, y1: 0, x2: 0, y2: 3, offset: -0.5 }]
		});
		const next = setDimensionLength(plan, 'd', 4);
		const byId = Object.fromEntries(next.walls.map((w) => [w.id, w]));
		expect(byId.ab).toMatchObject({ y1: 4, y2: 4 });
		expect(next.dimensions[0]).toMatchObject({ y1: 0, y2: 4 });
	});
});

describe('origin-aware dimension edits', () => {
	it('keeps the origin side fixed when the origin is on the default moving end', () => {
		const plan = planWith(box(0, 'a'), { origin: { x: 4, y: 0 } });
		const next = setWallLength(plan, 'at', 5);
		const byId = Object.fromEntries(next.walls.map((w) => [w.id, w]));
		expect(byId.at).toMatchObject({ x1: -1, x2: 4 });
		expect(byId.ar).toEqual(plan.walls[1]);
		expect(byId.al).toMatchObject({ x1: -1, x2: -1 });
	});

	it('ignores an origin that belongs to unconnected walls', () => {
		const plan = planWith([...box(0, 'a'), ...box(20, 'c')], { origin: { x: 24, y: 0 } });
		const next = setWallLength(plan, 'at', 5);
		expect(next.walls.find((w) => w.id === 'at')).toMatchObject({ x1: 0, x2: 5 });
	});
});
