import { pointInPolygon, pointToSegment } from './geometry';
import type { Opening, Point2D, Wall } from './types';

/**
 * Shared helpers for reasoning about walls relative to a detected room's outline.
 *
 * Distances are in meters. JOINT_TOL matches the room detector's vertex-merge tolerance, so
 * "on the outline" here agrees with which rooms the detector finds.
 */
export const JOINT_TOL = 0.06;
const EPS_T = 1e-4;

/** Random id for walls created by splitting; callers in the app pass their own generator. */
export const randomWallId = (): string => `w_${Math.random().toString(36).slice(2, 10)}`;

export function wallEnds(w: Wall): [Point2D, Point2D] {
	return [
		{ x: w.x1, y: w.y1 },
		{ x: w.x2, y: w.y2 }
	];
}

/** Point at parameter t (0 = start, 1 = end) along a wall's centerline. */
export function wallPointAt(w: Wall, t: number): Point2D {
	return { x: w.x1 + (w.x2 - w.x1) * t, y: w.y1 + (w.y2 - w.y1) * t };
}

function distToPolygonEdges(p: Point2D, poly: Point2D[]): number {
	let best = Infinity;
	for (let i = 0; i < poly.length; i++) {
		best = Math.min(best, pointToSegment(p, poly[i], poly[(i + 1) % poly.length]).dist);
	}
	return best;
}

export function onBoundary(p: Point2D, poly: Point2D[]): boolean {
	return distToPolygonEdges(p, poly) <= JOINT_TOL;
}

export function strictlyInside(p: Point2D, poly: Point2D[]): boolean {
	return pointInPolygon(p, poly) && !onBoundary(p, poly);
}

export function insideOrOn(p: Point2D, poly: Point2D[]): boolean {
	return pointInPolygon(p, poly) || onBoundary(p, poly);
}

/** True if the polygon has a corner within JOINT_TOL of `p`. */
export function polygonHasVertexNear(poly: Point2D[], p: Point2D): boolean {
	return poly.some((v) => Math.hypot(v.x - p.x, v.y - p.y) <= JOINT_TOL);
}

/** A straight wall lies along the room outline if sampled points along it all sit on the outline. */
export function wallOnBoundary(w: Wall, poly: Point2D[]): boolean {
	return [0, 0.25, 0.5, 0.75, 1].every((t) => onBoundary(wallPointAt(w, t), poly));
}

/** A free-standing wall inside the room (both ends inside or on the outline, middle strictly inside). */
export function isInteriorStub(w: Wall, poly: Point2D[]): boolean {
	const [a, b] = wallEnds(w);
	return insideOrOn(a, poly) && insideOrOn(b, poly) && strictlyInside(wallPointAt(w, 0.5), poly);
}

/** A wall that belongs to the room: on its outline, or free-standing inside it. */
export function isRoomWall(w: Wall, poly: Point2D[]): boolean {
	return wallOnBoundary(w, poly) || isInteriorStub(w, poly);
}

/**
 * Split walls that are only partly on the room outline at the room's corners, so the room's
 * portion can move independently of the neighbour's portion. Openings are re-homed onto the piece
 * that contains their centre.
 */
export function splitPartialWalls(
	walls: Wall[],
	openings: Opening[],
	poly: Point2D[],
	makeId: () => string
): { walls: Wall[]; openings: Opening[] } {
	const outWalls: Wall[] = [];
	let outOpenings = openings;

	for (const w of walls) {
		const ts: number[] = [];
		for (const v of poly) {
			const res = pointToSegment(v, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
			if (res.dist <= JOINT_TOL && res.t > EPS_T && res.t < 1 - EPS_T) ts.push(res.t);
		}
		if (ts.length === 0) {
			outWalls.push(w);
			continue;
		}
		ts.sort((a, b) => a - b);
		const cuts = [0, ...ts, 1];
		const pieces: Array<{ wall: Wall; t0: number; t1: number }> = [];
		for (let i = 0; i < cuts.length - 1; i++) {
			const t0 = cuts[i];
			const t1 = cuts[i + 1];
			if (t1 - t0 < EPS_T) continue;
			const a = wallPointAt(w, t0);
			const b = wallPointAt(w, t1);
			pieces.push({ wall: { ...w, x1: a.x, y1: a.y, x2: b.x, y2: b.y }, t0, t1 });
		}
		const flags = pieces.map((p) => wallOnBoundary(p.wall, poly));
		if (flags.every((f) => f === flags[0])) {
			// Entirely on or entirely off the outline: no split needed.
			outWalls.push(w);
			continue;
		}
		pieces.forEach((p, i) => {
			p.wall = { ...p.wall, id: i === 0 ? w.id : makeId() };
			outWalls.push(p.wall);
		});
		outOpenings = outOpenings.map((o) => {
			if (o.wallId !== w.id) return o;
			const piece =
				pieces.find((p) => o.t >= p.t0 && o.t <= p.t1) ?? pieces[pieces.length - 1];
			const span = piece.t1 - piece.t0 || 1;
			return { ...o, wallId: piece.wall.id, t: (o.t - piece.t0) / span };
		});
	}

	return { walls: outWalls, openings: outOpenings };
}
