import { detectRooms, pointInPolygon, pointToSegment, wallLength } from './geometry';
import {
	JOINT_TOL,
	insideOrOn,
	isRoomWall,
	randomWallId,
	splitPartialWalls,
	wallOnBoundary,
	wallPointAt
} from './roomGeometry';
import type { FloorPlan, Point2D, Wall } from './types';

export interface MoveRoomOptions {
	makeId?: () => string;
	/** Collapse moved walls that land on top of other walls into a single wall. */
	mergeOverlaps?: boolean;
	/**
	 * Unsnap: walls the room shares with another room, or that are part of a longer wall, stay where
	 * they are and the room takes its own copy of them; nothing else is stretched.
	 */
	detach?: boolean;
}

export interface MoveRoomResult {
	plan: FloorPlan;
	/** Ids (from the original plan) of walls that moved with the room. */
	movedWallIds: Set<string>;
}

function samePolygon(a: Point2D[], b: Point2D[]): boolean {
	return (
		a.length === b.length &&
		a.every((p) => b.some((q) => Math.abs(p.x - q.x) < 1e-6 && Math.abs(p.y - q.y) < 1e-6))
	);
}

/**
 * Translate a detected room by (dx, dy) as a unit.
 *
 * Moves: walls on the room outline, free-standing walls inside it, fixtures / annotations /
 * dimensions / room overrides inside it. Openings ride along with their walls.
 * By default, neighbouring walls whose endpoints touch a moved wall are stretched so the plan stays
 * connected; with `detach` the room is cut loose instead (see MoveRoomOptions).
 */
export function moveRoom(
	plan: FloorPlan,
	roomPolygon: Point2D[],
	dx: number,
	dy: number,
	opts: MoveRoomOptions = {}
): MoveRoomResult {
	const makeId = opts.makeId ?? randomWallId;
	if (roomPolygon.length < 3 || (dx === 0 && dy === 0)) return { plan, movedWallIds: new Set() };
	const poly = roomPolygon;
	const shift = (p: Point2D): Point2D => ({ x: p.x + dx, y: p.y + dy });
	const translate = (w: Wall): Wall => ({ ...w, x1: w.x1 + dx, y1: w.y1 + dy, x2: w.x2 + dx, y2: w.y2 + dy });

	const split = splitPartialWalls(plan.walls, plan.openings, poly, makeId);
	let walls: Wall[];
	let openings = split.openings;
	let moved: Set<string>; // ids in `walls` that moved (for merging)
	let movedFromPlan: Set<string>; // ids from the original plan that moved

	if (opts.detach) {
		const original = new Map(plan.walls.map((w) => [w.id, w]));
		const isPiece = (w: Wall) => {
			const o = original.get(w.id);
			return !o || Math.abs(wallLength(o) - wallLength(w)) > 1e-6;
		};
		const roomWalls = split.walls.filter((w) => wallLength(w) >= 1e-6 && isRoomWall(w, poly));
		// Stretches of longer walls (e.g. an exterior wall) always stay. A whole wall stays only if a
		// neighbouring room would no longer be closed without the room's whole walls.
		const candidates = new Set(roomWalls.filter((w) => !isPiece(w)).map((w) => w.id));
		const neighbours = detectRooms(plan.walls, plan.rooms).filter((r) => !samePolygon(r.polygon, poly));
		const remaining = detectRooms(
			split.walls.filter((w) => !candidates.has(w.id)),
			[]
		);
		const lost = neighbours.filter((n) => !remaining.some((r) => pointInPolygon(n.centroid, r.polygon)));
		const stays = (w: Wall) => isPiece(w) || lost.some((n) => wallOnBoundary(w, n.polygon));
		movedFromPlan = new Set(roomWalls.filter((w) => !stays(w)).map((w) => w.id));
		const copies = roomWalls.filter(stays).map((w) => translate({ ...w, id: makeId() }));
		// The original walls are kept whole (unsplit) since nothing outside the room changes.
		walls = [...plan.walls.map((w) => (movedFromPlan.has(w.id) ? translate(w) : w)), ...copies];
		openings = plan.openings;
		moved = new Set([...movedFromPlan, ...copies.map((w) => w.id)]);
	} else {
		moved = new Set<string>();
		for (const w of split.walls) {
			if (wallLength(w) >= 1e-6 && isRoomWall(w, poly)) moved.add(w.id);
		}
		movedFromPlan = new Set([...moved].filter((id) => plan.walls.some((w) => w.id === id)));
		const movedOriginals = split.walls.filter((w) => moved.has(w.id));
		const touchesMoved = (p: Point2D): boolean =>
			movedOriginals.some(
				(m) => pointToSegment(p, { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }).dist <= JOINT_TOL
			);
		walls = split.walls.map((w) => {
			if (moved.has(w.id)) return translate(w);
			const s = { x: w.x1, y: w.y1 };
			const e = { x: w.x2, y: w.y2 };
			const ns = touchesMoved(s) ? shift(s) : s;
			const ne = touchesMoved(e) ? shift(e) : e;
			if (ns === s && ne === e) return w;
			return { ...w, x1: ns.x, y1: ns.y, x2: ne.x, y2: ne.y };
		});
	}

	const fixtures = plan.fixtures.map((f) =>
		pointInPolygon({ x: f.x, y: f.y }, poly) ? { ...f, x: f.x + dx, y: f.y + dy } : f
	);
	const annotations = plan.annotations.map((a) =>
		pointInPolygon({ x: a.x, y: a.y }, poly) ? { ...a, x: a.x + dx, y: a.y + dy } : a
	);
	const dimensions = plan.dimensions.map((d) =>
		insideOrOn({ x: d.x1, y: d.y1 }, poly) && insideOrOn({ x: d.x2, y: d.y2 }, poly)
			? { ...d, x1: d.x1 + dx, y1: d.y1 + dy, x2: d.x2 + dx, y2: d.y2 + dy }
			: d
	);
	const rooms = plan.rooms.map((r) =>
		pointInPolygon(r.anchor, poly) ? { ...r, anchor: shift(r.anchor) } : r
	);

	const result = { ...plan, walls, openings, fixtures, annotations, dimensions, rooms };
	return {
		plan: opts.mergeOverlaps ? mergeOverlappingWalls(result, moved, makeId) : result,
		movedWallIds: movedFromPlan
	};
}

/** Convenience wrapper around moveRoom that returns only the plan. */
export function moveRoomInPlan(
	plan: FloorPlan,
	roomPolygon: Point2D[],
	dx: number,
	dy: number,
	opts: MoveRoomOptions = {}
): FloorPlan {
	return moveRoom(plan, roomPolygon, dx, dy, opts).plan;
}

/** Walls closer than this to another wall's centerline (and parallel) count as overlapping. */
const OVERLAP_TOL = 0.01;
const MIN_OVERLAP = 0.01;

/**
 * Where a moving wall lies on top of a stationary wall (collinear and overlapping), keep only the
 * stationary wall: the moving wall is removed, or trimmed to the parts that don't overlap. Openings
 * on the removed part are transferred to the kept wall at the same world position.
 */
export function mergeOverlappingWalls(
	plan: FloorPlan,
	movingIds: Set<string>,
	makeId: () => string
): FloorPlan {
	const stationary = plan.walls.filter((w) => !movingIds.has(w.id));
	const queue = plan.walls.filter((w) => movingIds.has(w.id));
	if (queue.length === 0 || stationary.length === 0) return plan;

	let openings = plan.openings;
	const keptMoving = new Map<string, Wall>();
	let changed = false;

	while (queue.length > 0) {
		const m = queue.shift()!;
		const mLen = wallLength(m);
		if (mLen < 1e-6) {
			keptMoving.set(m.id, m);
			continue;
		}
		let handled = false;
		for (const st of stationary) {
			const sLen = wallLength(st);
			if (sLen < 1e-6) continue;
			const ux = (st.x2 - st.x1) / sLen;
			const uy = (st.y2 - st.y1) / sLen;
			const off = (p: Point2D) => Math.abs((p.x - st.x1) * -uy + (p.y - st.y1) * ux);
			const along = (p: Point2D) => (p.x - st.x1) * ux + (p.y - st.y1) * uy;
			const a = { x: m.x1, y: m.y1 };
			const b = { x: m.x2, y: m.y2 };
			if (off(a) > OVERLAP_TOL || off(b) > OVERLAP_TOL) continue;
			const ta = along(a);
			const tb = along(b);
			const lo = Math.min(ta, tb);
			const hi = Math.max(ta, tb);
			const ovLo = Math.max(lo, 0);
			const ovHi = Math.min(hi, sLen);
			if (ovHi - ovLo < MIN_OVERLAP) continue;

			// Remaining parts of m outside the stationary wall, in m's own direction.
			const onLine = (t: number): Point2D => ({ x: st.x1 + ux * t, y: st.y1 + uy * t });
			const spans: Array<[number, number]> = [];
			if (ovLo - lo > MIN_OVERLAP) spans.push([lo, ovLo]);
			if (hi - ovHi > MIN_OVERLAP) spans.push([ovHi, hi]);
			const forward = tb >= ta;
			const pieces = spans.map(([t0, t1], i) => {
				const [p, q] = forward ? [onLine(t0), onLine(t1)] : [onLine(t1), onLine(t0)];
				return {
					wall: { ...m, id: i === 0 ? m.id : makeId(), x1: p.x, y1: p.y, x2: q.x, y2: q.y },
					t0,
					t1
				};
			});

			openings = openings.map((o) => {
				if (o.wallId !== m.id) return o;
				const c = wallPointAt(m, o.t);
				const tc = along(c);
				const piece = pieces.find((p) => tc >= p.t0 - 1e-9 && tc <= p.t1 + 1e-9);
				if (piece) {
					const pw = piece.wall;
					return { ...o, wallId: pw.id, t: pointToSegment(c, { x: pw.x1, y: pw.y1 }, { x: pw.x2, y: pw.y2 }).t };
				}
				return { ...o, wallId: st.id, t: Math.min(1, Math.max(0, tc / sLen)) };
			});

			for (const p of pieces) queue.push(p.wall); // pieces may overlap other walls too
			changed = true;
			handled = true;
			break;
		}
		if (!handled) keptMoving.set(m.id, m);
	}

	if (!changed) return plan;
	// Preserve the original wall order; append newly created pieces.
	const walls: Wall[] = [];
	for (const w of plan.walls) {
		if (!movingIds.has(w.id)) walls.push(w);
		else if (keptMoving.has(w.id)) {
			walls.push(keptMoving.get(w.id)!);
			keptMoving.delete(w.id);
		}
	}
	walls.push(...keptMoving.values());
	return { ...plan, walls, openings };
}

export type RoomSnapKind = 'corner' | 'wall' | 'none';

export interface RoomSnapResult {
	dx: number;
	dy: number;
	kind: RoomSnapKind;
	/** World points where the moved room locked on (for drawing snap markers). */
	points: Point2D[];
}

/**
 * Walls a moving room may snap to: everything except walls that move or stretch with the room
 * (any endpoint on or inside the room outline). When unsnapping (`detach`), walls the room leaves
 * behind are valid targets too, so it can be dropped back against them.
 */
export function roomSnapTargets(plan: FloorPlan, roomPolygon: Point2D[], detach = false): Wall[] {
	if (detach) return plan.walls.filter((w) => wallLength(w) > 1e-6 && !isRoomWall(w, roomPolygon));
	return plan.walls.filter(
		(w) =>
			wallLength(w) > 1e-6 &&
			!insideOrOn({ x: w.x1, y: w.y1 }, roomPolygon) &&
			!insideOrOn({ x: w.x2, y: w.y2 }, roomPolygon)
	);
}

function roundTo(v: number, step: number): number {
	return Math.round(v / step) * step;
}

/**
 * Snap a raw room drag offset so room corners lock onto nearby wall corners, or failing that onto
 * nearby walls. If a second corner is close to a non-parallel wall, both snaps are honoured.
 * Without any snap the offset is rounded to `gridStep` (if given).
 */
export function snapRoomDelta(
	/** Corners of whatever is being dragged (a room outline, or a selection's wall endpoints). */
	corners: Point2D[],
	targets: Wall[],
	rawDx: number,
	rawDy: number,
	tol: number,
	gridStep: number | null
): RoomSnapResult {
	const verts = corners;

	// 1. Corner onto corner (highest priority).
	let best: { d: number; dx: number; dy: number; pt: Point2D } | null = null;
	for (const v of verts) {
		const px = v.x + rawDx;
		const py = v.y + rawDy;
		for (const w of targets) {
			for (const e of [
				{ x: w.x1, y: w.y1 },
				{ x: w.x2, y: w.y2 }
			]) {
				const d = Math.hypot(px - e.x, py - e.y);
				if (d <= tol && (!best || d < best.d)) {
					best = { d, dx: e.x - v.x, dy: e.y - v.y, pt: e };
				}
			}
		}
	}
	if (best) return { dx: best.dx, dy: best.dy, kind: 'corner', points: [best.pt] };

	// 2. Corner onto wall.
	interface WallHit {
		d: number;
		vi: number;
		wall: Wall;
		ux: number;
		uy: number;
		cx: number;
		cy: number;
	}
	let first: WallHit | null = null;
	for (let vi = 0; vi < verts.length; vi++) {
		const p = { x: verts[vi].x + rawDx, y: verts[vi].y + rawDy };
		for (const w of targets) {
			const res = pointToSegment(p, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
			if (res.dist > tol || (first && res.dist >= first.d)) continue;
			const len = wallLength(w);
			first = {
				d: res.dist,
				vi,
				wall: w,
				ux: (w.x2 - w.x1) / len,
				uy: (w.y2 - w.y1) / len,
				cx: res.closest.x - p.x,
				cy: res.closest.y - p.y
			};
		}
	}
	if (!first) {
		if (!gridStep) return { dx: rawDx, dy: rawDy, kind: 'none', points: [] };
		return { dx: roundTo(rawDx, gridStep), dy: roundTo(rawDy, gridStep), kind: 'none', points: [] };
	}

	let dx = rawDx + first.cx;
	let dy = rawDy + first.cy;
	const { ux, uy } = first;

	// 3. Try a second snap that slides along the first wall onto a non-parallel wall.
	let second: { t: number; pt: Point2D } | null = null;
	for (let vj = 0; vj < verts.length; vj++) {
		const p = { x: verts[vj].x + dx, y: verts[vj].y + dy };
		for (const w2 of targets) {
			if (w2 === first.wall && vj === first.vi) continue;
			const len2 = wallLength(w2);
			const nx = -(w2.y2 - w2.y1) / len2;
			const ny = (w2.x2 - w2.x1) / len2;
			const denom = nx * ux + ny * uy;
			if (Math.abs(denom) < 0.1) continue; // parallel to the first wall
			const t = -(nx * (p.x - w2.x1) + ny * (p.y - w2.y1)) / denom;
			if (Math.abs(t) > tol || (second && Math.abs(t) >= Math.abs(second.t))) continue;
			const q = { x: p.x + ux * t, y: p.y + uy * t };
			if (pointToSegment(q, { x: w2.x1, y: w2.y1 }, { x: w2.x2, y: w2.y2 }).dist > 1e-6) continue;
			second = { t, pt: q };
		}
	}

	const firstPoint = () => ({ x: verts[first.vi].x + dx, y: verts[first.vi].y + dy });
	if (second) {
		dx += ux * second.t;
		dy += uy * second.t;
		return { dx, dy, kind: 'wall', points: [firstPoint(), second.pt] };
	}

	// Single wall snap: keep the grid feel along the wall direction.
	if (gridStep) {
		const along = dx * ux + dy * uy;
		const adj = roundTo(along, gridStep) - along;
		dx += ux * adj;
		dy += uy * adj;
	}
	return { dx, dy, kind: 'wall', points: [firstPoint()] };
}
