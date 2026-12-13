import { describe, expect, it } from 'vitest';
import { detectRooms, generateRoomBoxWalls } from './geometry';
import { moveRoom, moveRoomInPlan, roomSnapTargets, snapRoomDelta } from './roomMove';
import { planWith, roomAt, testBox, testWall as wall } from './testFixtures';

describe('moveRoomInPlan', () => {
	it('translates a free-standing room with its fixtures, openings and override', () => {
		let n = 0;
		const walls = generateRoomBoxWalls({
			shape: 'rectangle',
			originX: 0,
			originY: 0,
			widthM: 4,
			depthM: 3,
			exterior: true
		}).map((w) => ({ ...w, id: w.id || `w${n++}` }));
		const plan = planWith(walls, {
			openings: [
				{
					id: 'd1',
					wallId: walls[0].id,
					kind: 'door_single',
					t: 0.5,
					width: 0.9,
					height: 2,
					sillHeight: 0,
					swingDir: 1,
					swingSide: 1
				}
			],
			fixtures: [
				{ id: 'f1', symbolId: 'bed', x: 2, y: 1.5, rotationDeg: 0, width: 1, depth: 2, height: 0.5 },
				{ id: 'f2', symbolId: 'bed', x: 10, y: 10, rotationDeg: 0, width: 1, depth: 2, height: 0.5 }
			],
			rooms: [{ centroidKey: 'k', anchor: { x: 2, y: 1.5 }, name: 'Den', floorMaterial: 'tile' }]
		});
		const room = roomAt(plan, 2, 1.5);
		const next = moveRoomInPlan(plan, room.polygon, 5, 1);

		next.walls.forEach((w, i) => {
			expect(w.x1).toBeCloseTo(plan.walls[i].x1 + 5);
			expect(w.y2).toBeCloseTo(plan.walls[i].y2 + 1);
		});
		expect(next.openings).toEqual(plan.openings);
		expect(next.fixtures[0]).toMatchObject({ x: 7, y: 2.5 });
		expect(next.fixtures[1]).toMatchObject({ x: 10, y: 10 });
		expect(next.rooms[0].anchor).toEqual({ x: 7, y: 2.5 });

		const moved = detectRooms(next.walls, next.rooms);
		expect(moved).toHaveLength(1);
		expect(moved[0].name).toBe('Den');
		expect(moved[0].areaSqM).toBeCloseTo(room.areaSqM);
	});

	it('splits a shared long wall and stretches the neighbour so both rooms survive', () => {
		// Two 4x3 rooms side by side; top and bottom walls span both rooms.
		const plan = planWith([
			wall('top', 0, 0, 8, 0),
			wall('bot', 0, 3, 8, 3),
			wall('left', 0, 0, 0, 3),
			wall('mid', 4, 0, 4, 3),
			wall('right', 8, 0, 8, 3)
		]);
		const right = roomAt(plan, 6, 1.5);
		const next = moveRoomInPlan(plan, right.polygon, 0, 1, { makeId: () => `new${Math.random()}` });

		// Neighbour room keeps area-ish shape; moved room keeps exact area.
		const rooms = detectRooms(next.walls, next.rooms);
		expect(rooms).toHaveLength(2);
		const movedRoom = rooms.find((r) => r.centroid.x > 4)!;
		expect(movedRoom.areaSqM).toBeCloseTo(12);
		expect(movedRoom.centroid.y).toBeCloseTo(right.centroid.y + 1);

		// The left room's portion of the top wall stays anchored at its far end and stretches
		// to stay attached to the moved shared wall.
		const top = next.walls.find((w) => w.id === 'top')!;
		expect([top.x1, top.y1, top.x2, top.y2]).toEqual([0, 0, 4, 1]);
		// The left wall is untouched.
		expect(next.walls.find((w) => w.id === 'left')).toEqual(plan.walls[2]);
	});

	it('re-homes an opening onto the split piece that contains it', () => {
		const plan = planWith(
			[
				wall('top', 0, 0, 8, 0),
				wall('bot', 0, 3, 8, 3),
				wall('left', 0, 0, 0, 3),
				wall('mid', 4, 0, 4, 3),
				wall('right', 8, 0, 8, 3)
			],
			{
				openings: [
					{
						id: 'win',
						wallId: 'top',
						kind: 'window_double',
						t: 0.75, // x = 6, in the right room
						width: 1,
						height: 1,
						sillHeight: 0.9,
						swingDir: 1,
						swingSide: 1
					}
				]
			}
		);
		const right = roomAt(plan, 6, 1.5);
		const next = moveRoomInPlan(plan, right.polygon, 2, 0, { makeId: () => 'piece2' });
		const win = next.openings[0];
		expect(win.wallId).toBe('piece2');
		expect(win.t).toBeCloseTo(0.5);
		const host = next.walls.find((w) => w.id === 'piece2')!;
		expect(host.x1 + (host.x2 - host.x1) * win.t).toBeCloseTo(8);
	});

	it('returns the same plan for a zero move', () => {
		const plan = planWith([wall('a', 0, 0, 1, 0), wall('b', 1, 0, 1, 1), wall('c', 1, 1, 0, 0)]);
		expect(moveRoomInPlan(plan, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], 0, 0)).toBe(plan);
	});
});

describe('snapRoomDelta', () => {
	// Fixed 4x3 room at origin; moving unit square room starting at (10, 0).
	const fixed = [
		wall('a', 0, 0, 4, 0),
		wall('b', 4, 0, 4, 3),
		wall('c', 4, 3, 0, 3),
		wall('d', 0, 3, 0, 0)
	];
	const square = [
		{ x: 10, y: 0 },
		{ x: 11, y: 0 },
		{ x: 11, y: 1 },
		{ x: 10, y: 1 }
	];
	const targets = roomSnapTargets(planWith(fixed), square);

	it('snaps a corner exactly onto a nearby wall corner', () => {
		// Square's top-left corner lands near (4, 0) after moving by about (-6, 0).
		const r = snapRoomDelta(square, targets, -5.97, 0.04, 0.1, 0.1524);
		expect(r.kind).toBe('corner');
		expect(r.dx).toBeCloseTo(-6);
		expect(r.dy).toBeCloseTo(0);
	});

	it('snaps a corner onto a wall when no corner is close', () => {
		// Square's left edge near x=4, its corner y around 1.3 (mid-wall).
		const r = snapRoomDelta(square, targets, -5.95, 1.31, 0.1, null);
		expect(r.kind).toBe('wall');
		expect(r.dx).toBeCloseTo(-6);
		expect(r.dy).toBeCloseTo(1.31);
	});

	it('rounds along the wall to the grid on a single wall snap', () => {
		const r = snapRoomDelta(square, targets, -5.95, 1.31, 0.1, 0.25);
		expect(r.dx).toBeCloseTo(-6);
		expect(r.dy).toBeCloseTo(1.25);
	});

	it('locks onto two non-parallel walls at once', () => {
		// Square inside the fixed room: corner (10,0)+d near wall d (x=0) and corner near wall a (y=0)
		// but not within corner tolerance of (0,0)... use a wider target set: an inner L.
		const walls = [wall('v', 2, -5, 2, 5), wall('h', -5, 2, 5, 2)];
		const t = roomSnapTargets(planWith(walls), square);
		// Corner (10,0) -> near (2.05, 2.06): close to both lines but corner (2,2) is 0.078 away > tol 0.07.
		const r = snapRoomDelta(square, t, -7.95, 2.06, 0.07, null);
		expect(r.kind).toBe('wall');
		expect(r.points).toHaveLength(2);
		expect(r.dx).toBeCloseTo(-8);
		expect(r.dy).toBeCloseTo(2);
	});

	it('falls back to grid rounding when nothing is near', () => {
		const r = snapRoomDelta(square, targets, 2.07, 3.2, 0.1, 0.25);
		expect(r).toEqual({ dx: 2, dy: 3.25, kind: 'none', points: [] });
	});

	it('excludes walls attached to the moving room', () => {
		const plan = planWith([...fixed, wall('stub', 4, 1, 6, 1)]);
		const room = roomAt(plan, 2, 1.5);
		const ids = roomSnapTargets(plan, room.polygon).map((w) => w.id);
		expect(ids).toEqual([]);
	});
});

describe('merging overlapping walls when rooms snap together', () => {
	const box = testBox;

	it('keeps only the stationary wall where two equal walls coincide', () => {
		// Room B (starting at x=5) is moved left by 1 so its left wall lands on A's right wall.
		const plan = planWith([...box(0, 'a'), ...box(5, 'b')], {
			openings: [
				{ id: 'door', wallId: 'bl', kind: 'door_single', t: 0.5, width: 0.9, height: 2, sillHeight: 0, swingDir: 1, swingSide: 1 }
			]
		});
		const b = roomAt(plan, 7, 1.5);
		const next = moveRoomInPlan(plan, b.polygon, -1, 0, { mergeOverlaps: true });
		expect(next.walls.find((w) => w.id === 'bl')).toBeUndefined();
		expect(next.walls.find((w) => w.id === 'ar')).toEqual(plan.walls[1]);
		const door = next.openings[0];
		expect(door.wallId).toBe('ar');
		expect(door.t).toBeCloseTo(0.5);
		expect(detectRooms(next.walls, next.rooms)).toHaveLength(2);
	});

	it('trims a longer moved wall to the part that sticks out', () => {
		// B is 4 wide x 5 deep; its left wall (x=5, y 0..5) lands on A's right wall (y 0..3).
		const tall = [
			wall('bt', 5, 0, 9, 0),
			wall('br', 9, 0, 9, 5),
			wall('bb', 9, 5, 5, 5),
			wall('bl', 5, 5, 5, 0)
		];
		const plan = planWith([...box(0, 'a'), ...tall]);
		const b = roomAt(plan, 7, 2.5);
		const next = moveRoomInPlan(plan, b.polygon, -1, 0, { mergeOverlaps: true });
		const bl = next.walls.find((w) => w.id === 'bl')!;
		expect([bl.x1, bl.y1, bl.x2, bl.y2].map((v) => +v.toFixed(6))).toEqual([4, 5, 4, 3]);
		const rooms = detectRooms(next.walls, next.rooms);
		expect(rooms).toHaveLength(2);
		expect(rooms.map((r) => +r.areaSqM.toFixed(3)).sort()).toEqual([12, 20]);
	});

	it('leaves walls alone when merging is off or nothing overlaps', () => {
		const plan = planWith([...box(0, 'a'), ...box(5, 'b')]);
		const b = roomAt(plan, 7, 1.5);
		expect(moveRoomInPlan(plan, b.polygon, -1, 0).walls).toHaveLength(8);
		expect(moveRoomInPlan(plan, b.polygon, -0.5, 0, { mergeOverlaps: true }).walls).toHaveLength(8);
	});
});

describe('unsnapping (detach)', () => {
	it('moves an interior corner room out while the exterior walls stay put', () => {
		// 10x8 exterior box with a 3x3 bathroom in the top-left corner (two interior walls).
		const plan = planWith([
			wall('top', 0, 0, 10, 0),
			wall('right', 10, 0, 10, 8),
			wall('bottom', 10, 8, 0, 8),
			wall('left', 0, 8, 0, 0),
			wall('bathR', 3, 0, 3, 3, { exterior: false }),
			wall('bathB', 3, 3, 0, 3, { exterior: false })
		], {
			openings: [
				{ id: 'win', wallId: 'top', kind: 'window_double', t: 0.15, width: 0.8, height: 1, sillHeight: 0.9, swingDir: 1, swingSide: 1 },
				{ id: 'door', wallId: 'bathB', kind: 'door_single', t: 0.5, width: 0.8, height: 2, sillHeight: 0, swingDir: 1, swingSide: 1 }
			]
		});
		const bath = roomAt(plan, 1.5, 1.5);
		let n = 0;
		const { plan: next, movedWallIds } = moveRoom(plan, bath.polygon, 5, 4, { detach: true, makeId: () => `c${n++}` });

		// Exterior walls are untouched and keep their window.
		for (const id of ['top', 'right', 'bottom', 'left']) {
			expect(next.walls.find((w) => w.id === id)).toEqual(plan.walls.find((w) => w.id === id));
		}
		expect(next.openings.find((o) => o.id === 'win')).toEqual(plan.openings[0]);
		// The bathroom's own walls moved (with their door); it got copies of the two exterior stretches.
		expect([...movedWallIds].sort()).toEqual(['bathB', 'bathR']);
		expect(next.walls.find((w) => w.id === 'bathR')).toMatchObject({ x1: 8, y1: 4, x2: 8, y2: 7 });
		expect(next.walls.filter((w) => w.id.startsWith('c'))).toHaveLength(2);
		const rooms = detectRooms(next.walls, next.rooms);
		expect(rooms.map((r) => +r.areaSqM.toFixed(3)).sort((a, b) => a - b)).toEqual([9, 80]); // the detector does not subtract a free-floating room from the room around it
	});

	it('leaves a shared wall with the neighbour when two snapped rooms are pulled apart', () => {
		// Room B was snapped onto A, so B's left side is A's right wall 'ar'.
		const plan = planWith([
			...testBox(0, 'a'),
			wall('bt', 4, 0, 8, 0),
			wall('br', 8, 0, 8, 3),
			wall('bb', 8, 3, 4, 3)
		]);
		const b = roomAt(plan, 6, 1.5);
		const { plan: next, movedWallIds } = moveRoom(plan, b.polygon, 3, 0, { detach: true });
		expect(next.walls.find((w) => w.id === 'ar')).toEqual(plan.walls[1]);
		expect([...movedWallIds].sort()).toEqual(['bb', 'br', 'bt']);
		const rooms = detectRooms(next.walls, next.rooms);
		expect(rooms).toHaveLength(2);
		expect(rooms.every((r) => Math.abs(r.areaSqM - 12) < 1e-6)).toBe(true);
	});

	it('without detach, the shared wall is dragged along (default attached move)', () => {
		const plan = planWith([
			...testBox(0, 'a'),
			wall('bt', 4, 0, 8, 0),
			wall('br', 8, 0, 8, 3),
			wall('bb', 8, 3, 4, 3)
		]);
		const b = roomAt(plan, 6, 1.5);
		const next = moveRoomInPlan(plan, b.polygon, 3, 0);
		expect(next.walls.find((w) => w.id === 'ar')).toMatchObject({ x1: 7, x2: 7 });
	});
});
