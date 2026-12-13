import { pointToSegment } from './geometry';
import { JOINT_TOL, wallEnds } from './roomGeometry';
import type { FloorPlan, Point2D, Wall } from './types';

/** Pick which end of a measured segment stays put: the left one, or the top one if vertical-ish. */
export function orderDimensionEnds(a: Point2D, b: Point2D): { fixed: Point2D; moving: Point2D } {
	const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
	const aFirst = horizontal ? a.x <= b.x : a.y <= b.y;
	return aFirst ? { fixed: a, moving: b } : { fixed: b, moving: a };
}

/**
 * Like orderDimensionEnds, but if the plan's origin is part of the walls being stretched and sits on
 * the moving side, swap ends so the origin's side stays put.
 */
function orderEndsRespectingOrigin(
	plan: FloorPlan,
	a: Point2D,
	b: Point2D,
	seedWallIds: string[]
): { fixed: Point2D; moving: Point2D } {
	const ordered = orderDimensionEnds(a, b);
	const o = plan.origin;
	if (!o) return ordered;
	const group = connectedWallIds(plan.walls, seedWallIds);
	const originInGroup = plan.walls.some(
		(w) =>
			group.has(w.id) &&
			(Math.hypot(w.x1 - o.x, w.y1 - o.y) <= JOINT_TOL || Math.hypot(w.x2 - o.x, w.y2 - o.y) <= JOINT_TOL)
	);
	if (!originInGroup) return ordered;
	const { fixed, moving } = ordered;
	const len = Math.hypot(moving.x - fixed.x, moving.y - fixed.y) || 1;
	const along = ((o.x - moving.x) * (moving.x - fixed.x) + (o.y - moving.y) * (moving.y - fixed.y)) / len;
	return along >= -JOINT_TOL ? { fixed: moving, moving: fixed } : ordered;
}

function wallsTouch(a: Wall, b: Wall): boolean {
	const [a1, a2] = wallEnds(a);
	const [b1, b2] = wallEnds(b);
	return (
		[a1, a2].some((p) => pointToSegment(p, b1, b2).dist <= JOINT_TOL) ||
		[b1, b2].some((p) => pointToSegment(p, a1, a2).dist <= JOINT_TOL)
	);
}

/** Walls connected (by shared endpoints or T-junctions) to any seed wall. */
export function connectedWallIds(walls: Wall[], seedIds: string[]): Set<string> {
	const result = new Set(seedIds.filter((id) => walls.some((w) => w.id === id)));
	const queue = [...result];
	while (queue.length > 0) {
		const id = queue.pop()!;
		const w = walls.find((x) => x.id === id)!;
		for (const other of walls) {
			if (result.has(other.id)) continue;
			if (wallsTouch(w, other)) {
				result.add(other.id);
				queue.push(other.id);
			}
		}
	}
	return result;
}

/**
 * Change the measured distance from `fixed` to `moving` to `newLength` by stretching the plan along
 * that direction: every point of the connected wall group at or beyond `moving` shifts, together with
 * the openings, fixtures, labels, dimensions and room anchors that sit in that region.
 */
export function stretchPlanAlong(
	plan: FloorPlan,
	fixed: Point2D,
	moving: Point2D,
	newLength: number,
	seedWallIds: string[]
): FloorPlan {
	const len = Math.hypot(moving.x - fixed.x, moving.y - fixed.y);
	if (len < 1e-6 || !(newLength > 0)) return plan;
	const delta = newLength - len;
	if (Math.abs(delta) < 1e-6) return plan;
	const ux = (moving.x - fixed.x) / len;
	const uy = (moving.y - fixed.y) / len;
	const sx = ux * delta;
	const sy = uy * delta;

	const beyond = (p: Point2D) => (p.x - moving.x) * ux + (p.y - moving.y) * uy >= -JOINT_TOL;
	const shift = <T extends Point2D>(p: T): T => (beyond(p) ? { ...p, x: p.x + sx, y: p.y + sy } : p);

	const group = connectedWallIds(plan.walls, seedWallIds);
	const groupWalls = plan.walls.filter((w) => group.has(w.id));

	// Region of influence: the group's bounding box (plus a margin), so unrelated geometry elsewhere
	// on the sheet is left alone. Without walls, only the explicitly measured point moves.
	let inRegion: (p: Point2D) => boolean = () => false;
	if (groupWalls.length > 0) {
		const xs = groupWalls.flatMap((w) => [w.x1, w.x2]);
		const ys = groupWalls.flatMap((w) => [w.y1, w.y2]);
		const m = 0.5;
		const [minX, maxX, minY, maxY] = [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...ys) - m, Math.max(...ys) + m];
		inRegion = (p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
	}
	const shiftInRegion = <T extends Point2D>(p: T): T => (inRegion(p) ? shift(p) : p);

	const walls = plan.walls.map((w) => {
		if (!group.has(w.id)) return w;
		const [a, b] = wallEnds(w).map(shift);
		return { ...w, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
	});
	const wallById = new Map(walls.map((w) => [w.id, w]));

	// Openings keep their world position (or ride along if they sit beyond the stretch line).
	const openings = plan.openings.map((o) => {
		if (!group.has(o.wallId)) return o;
		const before = plan.walls.find((w) => w.id === o.wallId)!;
		const center = shift({
			x: before.x1 + (before.x2 - before.x1) * o.t,
			y: before.y1 + (before.y2 - before.y1) * o.t
		});
		const after = wallById.get(o.wallId)!;
		const t = pointToSegment(center, { x: after.x1, y: after.y1 }, { x: after.x2, y: after.y2 }).t;
		return t === o.t ? o : { ...o, t };
	});

	const fixtures = plan.fixtures.map(shiftInRegion);
	const annotations = plan.annotations.map(shiftInRegion);
	const rooms = plan.rooms.map((r) => ({ ...r, anchor: shiftInRegion(r.anchor) }));
	const dimensions = plan.dimensions.map((d) => {
		const a = shiftInRegion({ x: d.x1, y: d.y1 });
		const b = shiftInRegion({ x: d.x2, y: d.y2 });
		return a.x === d.x1 && a.y === d.y1 && b.x === d.x2 && b.y === d.y2
			? d
			: { ...d, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
	});

	return { ...plan, walls, openings, fixtures, annotations, rooms, dimensions };
}

/** Set a wall's length, keeping its left/top end fixed and pushing connected geometry along. */
export function setWallLength(plan: FloorPlan, wallId: string, newLength: number): FloorPlan {
	const w = plan.walls.find((x) => x.id === wallId);
	if (!w) return plan;
	const [a, b] = wallEnds(w);
	const { fixed, moving } = orderEndsRespectingOrigin(plan, a, b, [wallId]);
	return stretchPlanAlong(plan, fixed, moving, newLength, [wallId]);
}

/** Set a custom dimension's measured length, stretching any walls attached at its ends. */
export function setDimensionLength(plan: FloorPlan, dimensionId: string, newLength: number): FloorPlan {
	const d = plan.dimensions.find((x) => x.id === dimensionId);
	if (!d) return plan;
	const seeds = plan.walls
		.filter((w) => {
			const [a, b] = wallEnds(w);
			return [{ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 }].some(
				(p) => pointToSegment(p, a, b).dist <= JOINT_TOL
			);
		})
		.map((w) => w.id);
	const { fixed, moving } = orderEndsRespectingOrigin(
		plan,
		{ x: d.x1, y: d.y1 },
		{ x: d.x2, y: d.y2 },
		seeds
	);
	let next = stretchPlanAlong(plan, fixed, moving, newLength, seeds);
	// Guarantee the dimension itself reflects the typed value (even if no walls are attached).
	const len = Math.hypot(moving.x - fixed.x, moving.y - fixed.y);
	if (len < 1e-6 || !(newLength > 0)) return next;
	const ux = (moving.x - fixed.x) / len;
	const uy = (moving.y - fixed.y) / len;
	const target = { x: fixed.x + ux * newLength, y: fixed.y + uy * newLength };
	const fixedIsStart = fixed.x === d.x1 && fixed.y === d.y1;
	next = {
		...next,
		dimensions: next.dimensions.map((x) =>
			x.id !== dimensionId
				? x
				: fixedIsStart
					? { ...x, x1: d.x1, y1: d.y1, x2: target.x, y2: target.y, label: undefined }
					: { ...x, x1: target.x, y1: target.y, x2: d.x2, y2: d.y2, label: undefined }
		)
	};
	return next;
}
