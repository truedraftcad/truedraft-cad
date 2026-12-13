import { describe, expect, it } from 'vitest';
import { detectRooms } from './geometry';
import {
	deleteItemsFromPlan,
	deleteRoomsFromPlan,
	itemsInRect,
	moveSelection,
	selectionSnapInfo
} from './selectionOps';
import { planWith, testTwoRooms as twoRooms, testWall as wall } from './testFixtures';
import type { FloorPlan } from './types';

const fixture = (id: string, x: number, y: number) => ({
	id,
	symbolId: 'bed',
	x,
	y,
	rotationDeg: 0,
	width: 1,
	depth: 1,
	height: 1
});

function keyAt(plan: FloorPlan, x: number): string {
	return detectRooms(plan.walls, plan.rooms).find((r) => Math.abs(r.centroid.x - x) < 1)!.centroidKey;
}

describe('deleteRoomsFromPlan', () => {
	it('removes a free-standing room with everything in it', () => {
		const plan = planWith(
			[wall('a', 0, 0, 4, 0), wall('b', 4, 0, 4, 3), wall('c', 4, 3, 0, 3), wall('d', 0, 3, 0, 0)],
			{
				fixtures: [fixture('in', 2, 1.5), fixture('out', 9, 9)],
				rooms: [{ centroidKey: 'k', anchor: { x: 2, y: 1.5 }, name: 'Den', floorMaterial: 'tile' }],
				openings: [
					{ id: 'd1', wallId: 'a', kind: 'door_single', t: 0.5, width: 0.9, height: 2, sillHeight: 0, swingDir: 1, swingSide: 1 }
				]
			}
		);
		const next = deleteRoomsFromPlan(plan, ['k']);
		expect(next.walls).toEqual([]);
		expect(next.openings).toEqual([]);
		expect(next.fixtures.map((f) => f.id)).toEqual(['out']);
		expect(next.rooms).toEqual([]);
	});

	it('keeps the shared wall and the neighbour, removing only the deleted room’s stretch of long walls', () => {
		const plan = planWith(twoRooms(), { fixtures: [fixture('inL', 2, 1.5), fixture('inR', 6, 1.5)] });
		const next = deleteRoomsFromPlan(plan, [keyAt(plan, 6)]);
		const rooms = detectRooms(next.walls, next.rooms);
		expect(rooms).toHaveLength(1);
		expect(rooms[0].areaSqM).toBeCloseTo(12);
		expect(next.walls.find((w) => w.id === 'mid')).toBeTruthy();
		expect(next.walls.find((w) => w.id === 'right')).toBeUndefined();
		expect(next.walls.find((w) => w.id === 'top')).toMatchObject({ x1: 0, x2: 4 });
		expect(next.fixtures.map((f) => f.id)).toEqual(['inL']);
	});

	it('deleting both rooms removes the shared wall too', () => {
		const plan = planWith(twoRooms());
		const next = deleteRoomsFromPlan(plan, [keyAt(plan, 2), keyAt(plan, 6)]);
		expect(next.walls).toEqual([]);
	});
});

describe('itemsInRect', () => {
	const plan = planWith(twoRooms(), { fixtures: [fixture('inL', 2, 1.5)] });
	const rooms = detectRooms(plan.walls, plan.rooms);

	it('window mode only picks fully enclosed items', () => {
		const items = itemsInRect(plan, rooms, { minX: -1, minY: -1, maxX: 5, maxY: 4 }, 'window');
		const kinds = items.map((i) => `${i.kind}:${i.id}`);
		expect(kinds).toContain('wall:left');
		expect(kinds).toContain('wall:mid');
		expect(kinds).not.toContain('wall:top'); // spans to x=8
		expect(kinds).toContain('fixture:inL');
		expect(items.filter((i) => i.kind === 'room')).toHaveLength(1);
	});

	it('crossing mode also picks touched items', () => {
		const items = itemsInRect(plan, rooms, { minX: 3.5, minY: 1, maxX: 4.5, maxY: 2 }, 'crossing');
		const kinds = items.map((i) => `${i.kind}:${i.id}`);
		expect(kinds).toContain('wall:mid');
		expect(kinds).not.toContain('wall:left');
		expect(items.filter((i) => i.kind === 'room')).toHaveLength(2);
	});

	it('skips hidden layers', () => {
		const items = itemsInRect(plan, rooms, { minX: -1, minY: -1, maxX: 9, maxY: 4 }, 'window', {
			...plan.layers,
			walls: false
		});
		expect(items.some((i) => i.kind === 'wall')).toBe(false);
	});
});

describe('deleteItemsFromPlan', () => {
	it('deletes a mixed selection at once', () => {
		const plan = planWith(twoRooms(), { fixtures: [fixture('f', 20, 20)] });
		const next = deleteItemsFromPlan(plan, [
			{ kind: 'room', id: keyAt(plan, 6) },
			{ kind: 'wall', id: 'left' },
			{ kind: 'fixture', id: 'f' }
		]);
		expect(next.walls.find((w) => w.id === 'left')).toBeUndefined();
		expect(next.walls.find((w) => w.id === 'right')).toBeUndefined();
		expect(next.fixtures).toEqual([]);
	});
});

describe('moveSelection', () => {
	it('moves selected walls, rooms and their contents together, stretching attached walls', () => {
		const plan = planWith([...twoRooms(), wall('stub', 10, 0, 12, 0), wall('tail', 12, 0, 12, 2)], {
			fixtures: [fixture('inR', 6, 1.5), fixture('loose', 20, 20), fixture('far', 30, 30)]
		});
		const right = keyAt(plan, 6);
		let n = 0;
		const { plan: next, movedWallIds } = moveSelection(
			plan,
			[
				{ kind: 'room', id: right },
				{ kind: 'wall', id: 'stub' },
				{ kind: 'fixture', id: 'loose' }
			],
			0,
			2,
			() => `p${n++}`
		);
		expect(movedWallIds.has('right')).toBe(true);
		expect(movedWallIds.has('stub')).toBe(true);
		expect(next.walls.find((w) => w.id === 'stub')).toMatchObject({ y1: 2, y2: 2 });
		// 'tail' is attached to the stub: its top end follows.
		expect(next.walls.find((w) => w.id === 'tail')).toMatchObject({ y1: 2, y2: 2 });
		expect(next.fixtures.map((f) => [f.id, f.y])).toEqual([
			['inR', 3.5],
			['loose', 22],
			['far', 30]
		]);
		// The left room's stretch of the long top wall stays, its end following the shared wall.
		expect(next.walls.find((w) => w.id === 'top')).toMatchObject({ x1: 0, y1: 0, x2: 4, y2: 2 });
	});

	it('reports corner points and excludes attached walls from snap targets', () => {
		const plan = planWith([wall('a', 0, 0, 4, 0), wall('b', 4, 0, 4, 3), wall('far', 10, 0, 10, 5)]);
		const info = selectionSnapInfo(plan, [{ kind: 'wall', id: 'a' }]);
		expect(info.points).toEqual([
			{ x: 0, y: 0 },
			{ x: 4, y: 0 }
		]);
		expect(info.targets.map((w) => w.id)).toEqual(['far']);
	});
});
