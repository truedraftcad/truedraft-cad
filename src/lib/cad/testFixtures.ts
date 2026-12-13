/** Shared builders for the cad unit tests. */
import { detectRooms } from './geometry';
import { createBlankPlan } from './templates';
import type { FloorPlan, Wall } from './types';

/** A 6" exterior drywall wall (matches the default "Exterior 6"" wall type). */
export function testWall(
	id: string,
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	over: Partial<Wall> = {}
): Wall {
	return {
		id,
		x1,
		y1,
		x2,
		y2,
		thickness: 0.1524,
		height: 2.7432,
		exterior: true,
		material: 'drywall',
		...over
	};
}

export function planWith(walls: Wall[], extra: Partial<FloorPlan> = {}): FloorPlan {
	return { ...createBlankPlan('t'), walls, ...extra };
}

/** Closed 4x3 m rectangle with its top-left corner at (ox, 0); wall ids are `${p}t/r/b/l`. */
export function testBox(ox: number, p: string): Wall[] {
	return [
		testWall(`${p}t`, ox, 0, ox + 4, 0),
		testWall(`${p}r`, ox + 4, 0, ox + 4, 3),
		testWall(`${p}b`, ox + 4, 3, ox, 3),
		testWall(`${p}l`, ox, 3, ox, 0)
	];
}

/** Two 4x3 m rooms side by side; 'top'/'bot' span both rooms and 'mid' is shared. */
export function testTwoRooms(): Wall[] {
	return [
		testWall('top', 0, 0, 8, 0),
		testWall('bot', 0, 3, 8, 3),
		testWall('left', 0, 0, 0, 3),
		testWall('mid', 4, 0, 4, 3),
		testWall('right', 8, 0, 8, 3)
	];
}

/** The detected room whose bounding box contains (x, y). */
export function roomAt(plan: FloorPlan, x: number, y: number) {
	const room = detectRooms(plan.walls, plan.rooms).find((r) => {
		const xs = r.polygon.map((p) => p.x);
		const ys = r.polygon.map((p) => p.y);
		return x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys);
	});
	if (!room) throw new Error(`no room at ${x},${y}`);
	return room;
}
