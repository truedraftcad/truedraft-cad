import { describe, expect, it } from 'vitest';
import { enforceWallConstraints, setWallConstraint, setWallLengthLock } from './constraints';
import { testWall } from './testFixtures';
import type { Wall, WallConstraint } from './types';

const wall = (id: string, x1: number, y1: number, x2: number, y2: number, constraint?: WallConstraint) =>
	testWall(id, x1, y1, x2, y2, constraint ? { constraint } : {});

/** 4x3 rectangle, every wall constrained. */
const rect = (): Wall[] => [
	wall('t', 0, 0, 4, 0, 'horizontal'),
	wall('r', 4, 0, 4, 3, 'vertical'),
	wall('b', 4, 3, 0, 3, 'horizontal'),
	wall('l', 0, 3, 0, 0, 'vertical')
];

const byId = (walls: Wall[]) => Object.fromEntries(walls.map((w) => [w.id, w]));

/** Approximate toMatchObject for wall coordinates (the solver is numeric). */
function expectCoords(w: Wall, c: Partial<Record<'x1' | 'y1' | 'x2' | 'y2', number>>): void {
	for (const [k, v] of Object.entries(c)) expect(w[k as 'x1'], k).toBeCloseTo(v as number, 6);
}

const len = (w: Wall) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);

describe('enforceWallConstraints', () => {
	it('keeps a fully constrained rectangle rectangular when a corner is dragged', () => {
		const prev = rect();
		// Drag the (4,3) corner to (5,4): the endpoint drag moves both walls meeting there.
		const next = prev.map((w) =>
			w.id === 'r' ? { ...w, x2: 5, y2: 4 } : w.id === 'b' ? { ...w, x1: 5, y1: 4 } : w
		);
		const out = byId(enforceWallConstraints(prev, next));
		expectCoords(out.t, { x1: 0, y1: 0, x2: 5, y2: 0 });
		expectCoords(out.r, { x1: 5, y1: 0, x2: 5, y2: 4 });
		expectCoords(out.b, { x1: 5, y1: 4, x2: 0, y2: 4 });
		expectCoords(out.l, { x1: 0, y1: 4, x2: 0, y2: 0 });
	});

	it('leaves unconstrained walls free to go diagonal', () => {
		const prev = [wall('a', 0, 0, 4, 0), wall('b', 4, 0, 4, 3)];
		const next = [prev[0], { ...prev[1], x2: 6, y2: 3 }];
		expect(enforceWallConstraints(prev, next)).toBe(next);
	});

	it('pulls the far end of a constrained neighbour when a joint is stretched', () => {
		// Neighbour's top wall gets its right end pushed down (as a room move would).
		const prev = [wall('top', 0, 0, 4, 0, 'horizontal'), wall('left', 0, 0, 0, 3)];
		const next = [{ ...prev[0], y2: 1 }, prev[1]];
		const out = byId(enforceWallConstraints(prev, next));
		expectCoords(out.top, { x1: 0, y1: 1, x2: 4, y2: 1 });
		expectCoords(out.left, { x1: 0, y1: 1, x2: 0, y2: 3 });
	});

	it('does not override a joint the user moved directly', () => {
		const prev = [wall('h', 0, 0, 4, 0, 'horizontal')];
		const next = [{ ...prev[0], y1: 1, y2: 2 }]; // both ends edited explicitly
		expect(enforceWallConstraints(prev, next)).toEqual(next);
	});
});

describe('setWallConstraint', () => {
	it('rotates a slightly-off wall about its start, keeping length, and drags attached joints', () => {
		const walls = [wall('a', 0, 0, 3, 4), wall('b', 3, 4, 3, 8)];
		const out = byId(setWallConstraint(walls, 'a', 'horizontal'));
		expect(out.a.constraint).toBe('horizontal');
		expectCoords(out.a, { x1: 0, y1: 0, x2: 5, y2: 0 });
		expectCoords(out.b, { x1: 5, y1: 0, x2: 3, y2: 8 });
	});

	it('clears a rule without moving anything', () => {
		const walls = [wall('a', 0, 0, 4, 0, 'horizontal')];
		const out = setWallConstraint(walls, 'a', null);
		expect(out[0].constraint).toBeUndefined();
		expect(out[0]).toMatchObject({ x1: 0, y1: 0, x2: 4, y2: 0 });
	});
});

describe('locked lengths', () => {
	it('keeps a locked wall length when its joint is dragged (wall follows, rotating)', () => {
		const prev = setWallLengthLock([wall('a', 0, 0, 4, 0), wall('b', 4, 0, 4, 3)], 'a', true);
		// Drag the far joint of b (not touching a): nothing to enforce.
		expect(enforceWallConstraints(prev, [prev[0], { ...prev[1], x2: 6 }])[0]).toEqual(prev[0]);
		// Drag the shared joint (4,0) to (5,1): a's other end follows to keep length 4.
		const next = [
			{ ...prev[0], x2: 5, y2: 1 },
			{ ...prev[1], x1: 5, y1: 1 }
		];
		const out = byId(enforceWallConstraints(prev, next));
		expect(len(out.a)).toBeCloseTo(4, 6);
		expectCoords(out.a, { x2: 5, y2: 1 });
	});

	it('shifts a fully ruled rectangle sideways instead of resizing a locked side', () => {
		const prev = setWallLengthLock(rect(), 't', true);
		// Drag corner (4,3) to (5,3).
		const next = prev.map((w) =>
			w.id === 'r' ? { ...w, x2: 5 } : w.id === 'b' ? { ...w, x1: 5 } : w
		);
		const out = byId(enforceWallConstraints(prev, next));
		expect(len(out.t)).toBeCloseTo(4, 6);
		expectCoords(out.t, { x1: 1, y1: 0, x2: 5, y2: 0 });
		expectCoords(out.l, { x1: 1, y1: 3, x2: 1, y2: 0 });
		expectCoords(out.b, { x1: 5, y1: 3, x2: 1, y2: 3 });
	});

	it('locks and unlocks', () => {
		const locked = setWallLengthLock([wall('a', 0, 0, 3, 4)], 'a', true);
		expect(locked[0].lockedLength).toBeCloseTo(5);
		expect(setWallLengthLock(locked, 'a', false)[0].lockedLength).toBeUndefined();
	});
});

describe('origin', () => {
	const origin = { x: 0, y: 0 };

	it('puts back a joint at the origin when it is dragged', () => {
		const prev = [wall('a', 0, 0, 4, 0), wall('b', 0, 3, 0, 0)];
		const next = [
			{ ...prev[0], x1: 1, y1: 1 },
			{ ...prev[1], x2: 1, y2: 1 }
		];
		expect(enforceWallConstraints(prev, next, origin)).toEqual(prev);
	});

	it('keeps the origin fixed and solves rules around it', () => {
		// Ruled rectangle with locked top; dragging corner (4,3) right cannot shift the room
		// (origin pins (0,0)), so the closest compromise keeps the origin exactly in place.
		const prev = setWallLengthLock(rect(), 't', true);
		const next = prev.map((w) =>
			w.id === 'r' ? { ...w, x2: 5 } : w.id === 'b' ? { ...w, x1: 5 } : w
		);
		const out = byId(enforceWallConstraints(prev, next, origin));
		expectCoords(out.t, { x1: 0, y1: 0 });
		expectCoords(out.l, { x2: 0, y2: 0 });
	});

	it('does nothing when the edit did not move anything', () => {
		const prev = [wall('a', 0, 0, 4, 0, 'horizontal')];
		expect(enforceWallConstraints(prev, prev, origin)).toBe(prev);
	});
});

describe('T-junctions', () => {
	// Exterior top wall 0..8 with an interior wall hanging from its middle (4,0) down to (4,3).
	const plan = () => [wall('top', 0, 0, 8, 0), wall('int', 4, 0, 4, 3)];

	it('keeps a wall end on its host when the host moves', () => {
		const prev = plan();
		const next = [{ ...prev[0], y1: 1, y2: 1 }, prev[1]]; // host dragged down by 1
		const out = byId(enforceWallConstraints(prev, next));
		expectCoords(out.int, { x1: 4, y1: 1, x2: 4, y2: 3 });
	});

	it('lets the end detach when it is dragged itself, without moving the host', () => {
		const prev = plan();
		const next = [prev[0], { ...prev[1], x1: 5, y1: 1 }];
		expect(enforceWallConstraints(prev, next)).toEqual(next);
	});

	it('can ignore chosen hosts (unsnapping)', () => {
		const prev = plan();
		const next = [{ ...prev[0], y1: 1, y2: 1 }, prev[1]];
		expect(enforceWallConstraints(prev, next, null, { ignoreTeeHosts: new Set(['top']) })).toEqual(next);
	});

	it('works together with orientation rules', () => {
		const prev = [wall('top', 0, 0, 8, 0), wall('int', 4, 0, 4, 3, 'vertical')];
		// Host rotates about its left end: the T end slides onto it and the vertical rule pulls the far end.
		const next = [{ ...prev[0], y2: 2 }, prev[1]];
		const out = byId(enforceWallConstraints(prev, next));
		const t = out.int;
		expect(Math.abs(t.x1 - t.x2)).toBeLessThan(1e-6);
		// T end lies on the host line y = x / 4
		expect(t.y1).toBeCloseTo(t.x1 / 4, 6);
	});
});
