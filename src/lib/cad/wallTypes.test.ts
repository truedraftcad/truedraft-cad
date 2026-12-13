import { describe, expect, it } from 'vitest';
import { detectRooms } from './geometry';
import { planWith, testTwoRooms, testWall } from './testFixtures';
import type { FloorLevel, Wall } from './types';
import {
	addWallType,
	countWallTypeUsage,
	deleteWallType,
	ensureWallTypes,
	linkNewWalls,
	roomWallTypeId,
	setWallTypeForSelection,
	setWallTypeOnWall,
	uniqueWallTypeName,
	updateWallType
} from './wallTypes';

const wall = (id: string, over: Partial<Wall> = {}) => testWall(id, 0, 0, 4, 0, over);

describe('wall types', () => {
	it('adds default types to older plans and links matching walls only', () => {
		const plan = planWith([
			wall('ext'),
			wall('int', { exterior: false, thickness: 0.1143 }),
			wall('odd', { thickness: 0.3 })
		]);
		const out = ensureWallTypes(plan);
		expect(out.wallTypes?.map((t) => t.id)).toEqual(['wt_exterior', 'wt_interior']);
		expect(out.walls.map((w) => w.typeId)).toEqual(['wt_exterior', 'wt_interior', undefined]);
		expect(ensureWallTypes(out)).toBe(out);
	});

	it('updates every wall of a type, on every floor, when the type changes', () => {
		const other: FloorLevel = {
			id: 'L2',
			name: 'Upper',
			elevationM: 3,
			slabThicknessM: 0.3,
			ceilingHeightM: 2.7,
			walls: [wall('up', { typeId: 'wt_exterior' })],
			openings: [],
			fixtures: [],
			rooms: [],
			dimensions: [],
			annotations: [],
			underlay: null
		};
		const plan = ensureWallTypes(
			planWith([wall('a'), wall('b', { exterior: false, thickness: 0.1143 })], {
				activeLevelId: 'L1',
				levels: [other]
			})
		);
		const out = updateWallType(plan, 'wt_exterior', { thickness: 0.2, material: 'brick', height: 3 });
		expect(out.walls[0]).toMatchObject({ thickness: 0.2, material: 'brick', height: 3 });
		expect(out.walls[1]).toEqual(plan.walls[1]);
		expect(out.levels![0].walls[0]).toMatchObject({ thickness: 0.2, material: 'brick', height: 3 });
		expect(out.wallTypes![0]).toMatchObject({ thickness: 0.2, material: 'brick', height: 3 });
	});

	it('switches classification when a type becomes interior', () => {
		const plan = ensureWallTypes(planWith([wall('a')]));
		const out = updateWallType(plan, 'wt_exterior', { exterior: false });
		expect(out.walls[0].exterior).toBe(false);
	});

	it('assigns a wall to a new custom type and back to custom', () => {
		let plan = ensureWallTypes(planWith([wall('a')]));
		plan = addWallType(plan, {
			id: 'wt_party',
			name: 'Party wall 8"',
			thickness: 0.2032,
			material: 'concrete',
			exterior: true
		});
		plan = setWallTypeOnWall(plan, 'a', 'wt_party');
		expect(plan.walls[0]).toMatchObject({ typeId: 'wt_party', thickness: 0.2032, material: 'concrete' });
		plan = setWallTypeOnWall(plan, 'a', null);
		expect(plan.walls[0].typeId).toBeUndefined();
		expect(plan.walls[0].thickness).toBe(0.2032);
	});

	it('deleting a type keeps its walls as custom walls', () => {
		const plan = ensureWallTypes(planWith([wall('a')]));
		const out = deleteWallType(plan, 'wt_exterior');
		expect(out.wallTypes!.map((t) => t.id)).toEqual(['wt_interior']);
		expect(out.walls[0].typeId).toBeUndefined();
		expect(out.walls[0].thickness).toBe(0.1524);
	});

	it('links new walls by explicit type or by matching properties', () => {
		const types = ensureWallTypes(planWith([])).wallTypes!;
		const out = linkNewWalls(
			[
				wall('drawn', { typeId: 'wt_interior' }),
				wall('traced'),
				wall('odd', { thickness: 0.5, typeId: 'gone' })
			],
			types
		);
		expect(out[0]).toMatchObject({ typeId: 'wt_interior', exterior: false, thickness: 0.1143 });
		expect(out[1].typeId).toBe('wt_exterior');
		expect(out[2].typeId).toBeUndefined();
	});
});

describe('wall types for rooms', () => {
	it('applies a type to one room’s walls, splitting long walls so the neighbour keeps its type', () => {
		const plan = ensureWallTypes(planWith(testTwoRooms())); // all walls match the exterior default
		const right = detectRooms(plan.walls, plan.rooms).find((r) => r.centroid.x > 4)!;
		const left = detectRooms(plan.walls, plan.rooms).find((r) => r.centroid.x < 4)!;
		expect(roomWallTypeId(plan, right.polygon)).toBe('wt_exterior');

		let n = 0;
		const next = setWallTypeForSelection(plan, [], [right.centroidKey], 'wt_interior', () => `p${n++}`);
		expect(roomWallTypeId(next, right.polygon)).toBe('wt_interior');
		// The left room keeps exterior walls except the shared 'mid' wall.
		expect(roomWallTypeId(next, left.polygon)).toBe('mixed');
		expect(next.walls.find((w) => w.id === 'left')!.typeId).toBe('wt_exterior');
		expect(next.walls.find((w) => w.id === 'top')).toMatchObject({ x2: 4, typeId: 'wt_exterior' });
		expect(next.walls.find((w) => w.id === 'right')).toMatchObject({ typeId: 'wt_interior', thickness: 0.1143 });
	});
});

describe('wall type helpers', () => {
	it('makes names unique and counts usage across floors', () => {
		const plan = ensureWallTypes(planWith([wall('a'), wall('b')]));
		expect(uniqueWallTypeName('Exterior 6"', plan.wallTypes!)).toBe('Exterior 6" (2)');
		expect(uniqueWallTypeName('Brand new', plan.wallTypes!)).toBe('Brand new');
		expect(countWallTypeUsage(plan, 'wt_exterior')).toBe(2);
	});
});
