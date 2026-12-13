import { detectRooms, pointInPolygon, pointToSegment, wallLength } from './geometry';
import { mergeOverlappingWalls } from './roomMove';
import {
	JOINT_TOL,
	insideOrOn,
	isRoomWall,
	randomWallId,
	splitPartialWalls,
	wallOnBoundary,
	wallPointAt
} from './roomGeometry';
import type { DetectedRoom, FloorPlan, LayerId, Point2D, Wall } from './types';

export type SelectableKind = 'wall' | 'opening' | 'fixture' | 'room' | 'dimension' | 'annotation';

export interface SelectedItem {
	kind: SelectableKind;
	/** Element id; for rooms this is the room's centroidKey (as used by the editor's selection). */
	id: string;
}

export interface Rect {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
}

/** 'window' selects what is fully inside the box; 'crossing' also selects what the box touches. */
export type MarqueeMode = 'window' | 'crossing';

function inRect(p: Point2D, r: Rect): boolean {
	return p.x >= r.minX && p.x <= r.maxX && p.y >= r.minY && p.y <= r.maxY;
}

function segmentsIntersect(a: Point2D, b: Point2D, c: Point2D, d: Point2D): boolean {
	const cross = (o: Point2D, p: Point2D, q: Point2D) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
	const d1 = cross(c, d, a);
	const d2 = cross(c, d, b);
	const d3 = cross(a, b, c);
	const d4 = cross(a, b, d);
	return d1 * d2 <= 0 && d3 * d4 <= 0 && !(d1 === 0 && d2 === 0 && d3 === 0 && d4 === 0);
}

function segmentTouchesRect(a: Point2D, b: Point2D, r: Rect): boolean {
	if (inRect(a, r) || inRect(b, r)) return true;
	const c = [
		{ x: r.minX, y: r.minY },
		{ x: r.maxX, y: r.minY },
		{ x: r.maxX, y: r.maxY },
		{ x: r.minX, y: r.maxY }
	];
	return c.some((p, i) => segmentsIntersect(a, b, p, c[(i + 1) % 4]));
}

/** Points must all be inside (window), or the outline must touch the box (crossing). */
function shapeHit(points: Point2D[], closed: boolean, r: Rect, mode: MarqueeMode): boolean {
	if (mode === 'window') return points.every((p) => inRect(p, r));
	if (points.some((p) => inRect(p, r))) return true;
	const n = closed ? points.length : points.length - 1;
	for (let i = 0; i < n; i++) {
		if (segmentTouchesRect(points[i], points[(i + 1) % points.length], r)) return true;
	}
	return false;
}

/** Everything on visible layers that a drag-selection box picks up. */
export function itemsInRect(
	plan: FloorPlan,
	rooms: DetectedRoom[],
	rect: Rect,
	mode: MarqueeMode,
	layers: Record<LayerId, boolean> = plan.layers
): SelectedItem[] {
	const out: SelectedItem[] = [];

	if (layers.walls) {
		for (const w of plan.walls) {
			const pts = [
				{ x: w.x1, y: w.y1 },
				{ x: w.x2, y: w.y2 }
			];
			if (shapeHit(pts, false, rect, mode)) out.push({ kind: 'wall', id: w.id });
		}
	}
	if (layers.openings) {
		for (const o of plan.openings) {
			const w = plan.walls.find((x) => x.id === o.wallId);
			if (w && inRect(wallPointAt(w, o.t), rect)) out.push({ kind: 'opening', id: o.id });
		}
	}
	if (layers.fixtures) {
		for (const f of plan.fixtures) {
			const rad = (f.rotationDeg * Math.PI) / 180;
			const cos = Math.cos(rad);
			const sin = Math.sin(rad);
			const corners = [
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1]
			].map(([sx, sy]) => {
				const lx = (sx * f.width) / 2;
				const ly = (sy * f.depth) / 2;
				return { x: f.x + lx * cos - ly * sin, y: f.y + lx * sin + ly * cos };
			});
			if (shapeHit(corners, true, rect, mode)) out.push({ kind: 'fixture', id: f.id });
		}
	}
	if (layers.dimensions) {
		for (const d of plan.dimensions) {
			const pts = [
				{ x: d.x1, y: d.y1 },
				{ x: d.x2, y: d.y2 }
			];
			if (shapeHit(pts, false, rect, mode)) out.push({ kind: 'dimension', id: d.id });
		}
	}
	if (layers.annotations) {
		for (const a of plan.annotations) {
			if (inRect({ x: a.x, y: a.y }, rect)) out.push({ kind: 'annotation', id: a.id });
		}
	}
	if (layers.rooms) {
		for (const r of rooms) {
			if (shapeHit(r.polygon, true, rect, mode)) out.push({ kind: 'room', id: r.centroidKey });
		}
	}
	return out;
}

/**
 * Delete rooms: their own walls (walls shared with a remaining room stay; long walls are split so
 * only the deleted room's stretch goes), free-standing walls inside them, openings on removed walls,
 * and furniture / labels / dimensions / name overrides inside them.
 */
export function deleteRoomsFromPlan(
	plan: FloorPlan,
	roomKeys: string[],
	makeId: () => string = randomWallId
): FloorPlan {
	const all = detectRooms(plan.walls, plan.rooms);
	const keys = new Set(roomKeys);
	const doomed = all.filter((r) => keys.has(r.centroidKey) || keys.has(r.id));
	if (doomed.length === 0) return plan;
	const kept = all.filter((r) => !doomed.includes(r));

	let walls = plan.walls;
	let openings = plan.openings;
	for (const r of doomed) {
		const split = splitPartialWalls(walls, openings, r.polygon, makeId);
		walls = split.walls;
		openings = split.openings;
	}

	const removeWall = new Set<string>();
	for (const w of walls) {
		const ofDoomed = doomed.some((r) => isRoomWall(w, r.polygon));
		const onKept = kept.some((r) => wallOnBoundary(w, r.polygon));
		if (ofDoomed && !onKept) removeWall.add(w.id);
	}

	const inDoomed = (p: Point2D) => doomed.some((r) => pointInPolygon(p, r.polygon));
	const insideOrOnDoomed = (p: Point2D) => doomed.some((r) => insideOrOn(p, r.polygon));

	return {
		...plan,
		walls: walls.filter((w) => !removeWall.has(w.id)),
		openings: openings.filter((o) => !removeWall.has(o.wallId)),
		fixtures: plan.fixtures.filter((f) => !inDoomed({ x: f.x, y: f.y })),
		annotations: plan.annotations.filter((a) => !inDoomed({ x: a.x, y: a.y })),
		dimensions: plan.dimensions.filter(
			(d) => !(insideOrOnDoomed({ x: d.x1, y: d.y1 }) && insideOrOnDoomed({ x: d.x2, y: d.y2 }))
		),
		rooms: plan.rooms.filter(
			(ov) => !doomed.some((r) => r.centroidKey === ov.centroidKey || pointInPolygon(ov.anchor, r.polygon))
		)
	};
}

/** Delete a mixed selection in one go (rooms first, so their walls are resolved as a group). */
export function deleteItemsFromPlan(plan: FloorPlan, items: SelectedItem[], makeId?: () => string): FloorPlan {
	const ids = (k: SelectableKind) => new Set(items.filter((i) => i.kind === k).map((i) => i.id));
	const roomKeys = [...ids('room')];
	let next = roomKeys.length > 0 ? deleteRoomsFromPlan(plan, roomKeys, makeId) : plan;

	const walls = ids('wall');
	const openings = ids('opening');
	const fixtures = ids('fixture');
	const dims = ids('dimension');
	const anns = ids('annotation');
	next = {
		...next,
		walls: next.walls.filter((w) => !walls.has(w.id)),
		openings: next.openings.filter((o) => !openings.has(o.id) && !walls.has(o.wallId)),
		fixtures: next.fixtures.filter((f) => !fixtures.has(f.id)),
		dimensions: next.dimensions.filter((d) => !dims.has(d.id)),
		annotations: next.annotations.filter((a) => !anns.has(a.id))
	};
	// Openings whose wall disappeared (e.g. split pieces removed) go too.
	const wallIds = new Set(next.walls.map((w) => w.id));
	return { ...next, openings: next.openings.filter((o) => wallIds.has(o.wallId)) };
}

interface SelectionMovePrep {
	/** Plan walls/openings with long walls split at the selected rooms' corners. */
	walls: Wall[];
	openings: FloorPlan['openings'];
	/** Ids in `walls` that move with the selection. */
	moving: Set<string>;
	roomPolygons: Point2D[][];
}

function prepareSelectionMove(plan: FloorPlan, items: SelectedItem[], makeId: () => string): SelectionMovePrep {
	const wallIds = new Set(items.filter((i) => i.kind === 'wall').map((i) => i.id));
	const roomKeys = new Set(items.filter((i) => i.kind === 'room').map((i) => i.id));
	const roomPolygons = detectRooms(plan.walls, plan.rooms)
		.filter((r) => roomKeys.has(r.centroidKey) || roomKeys.has(r.id))
		.map((r) => r.polygon);

	// Split only walls that aren't selected outright, so a selected wall moves whole.
	let walls = plan.walls.filter((w) => !wallIds.has(w.id));
	let openings = plan.openings;
	for (const poly of roomPolygons) {
		const split = splitPartialWalls(walls, openings, poly, makeId);
		walls = split.walls;
		openings = split.openings;
	}
	walls = [...walls, ...plan.walls.filter((w) => wallIds.has(w.id))];
	const moving = new Set(wallIds);
	for (const w of walls) {
		if (wallLength(w) >= 1e-6 && roomPolygons.some((poly) => isRoomWall(w, poly))) moving.add(w.id);
	}
	return { walls, openings, moving, roomPolygons };
}

/** What a dragged selection can snap with: its moving wall corners, and walls it may snap to. */
export function selectionSnapInfo(plan: FloorPlan, items: SelectedItem[]): { points: Point2D[]; targets: Wall[] } {
	const prep = prepareSelectionMove(plan, items, randomWallId);
	const movingWalls = prep.walls.filter((w) => prep.moving.has(w.id));
	const points = movingWalls.flatMap((w) => [
		{ x: w.x1, y: w.y1 },
		{ x: w.x2, y: w.y2 }
	]);
	const touches = (p: Point2D) =>
		movingWalls.some((m) => pointToSegment(p, { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }).dist <= JOINT_TOL);
	// Walls attached to the selection stretch along, so they can't be snap targets.
	const targets = prep.walls.filter(
		(w) => !prep.moving.has(w.id) && !touches({ x: w.x1, y: w.y1 }) && !touches({ x: w.x2, y: w.y2 })
	);
	return { points, targets };
}

/**
 * Move a multi-selection by (dx, dy): selected walls, the walls of selected rooms (long walls are
 * split so only the room's stretch moves), selected fixtures/labels/dimensions, and everything inside
 * the selected rooms. Walls attached to moving walls stretch to stay connected; where moving walls
 * land on other walls, a single wall is kept.
 */
export function moveSelection(
	plan: FloorPlan,
	items: SelectedItem[],
	dx: number,
	dy: number,
	makeId: () => string = randomWallId
): { plan: FloorPlan; movedWallIds: Set<string> } {
	if (dx === 0 && dy === 0) return { plan, movedWallIds: new Set() };
	const prep = prepareSelectionMove(plan, items, makeId);
	const ids = (k: SelectableKind) => new Set(items.filter((i) => i.kind === k).map((i) => i.id));
	const fixtureIds = ids('fixture');
	const annIds = ids('annotation');
	const dimIds = ids('dimension');
	const inRoom = (p: Point2D) => prep.roomPolygons.some((poly) => pointInPolygon(p, poly));
	const inOrOnRoom = (p: Point2D) => prep.roomPolygons.some((poly) => insideOrOn(p, poly));
	const shift = <T extends Point2D>(p: T): T => ({ ...p, x: p.x + dx, y: p.y + dy });

	const movingWalls = prep.walls.filter((w) => prep.moving.has(w.id));
	const touches = (p: Point2D) =>
		movingWalls.some((m) => pointToSegment(p, { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }).dist <= JOINT_TOL);
	const walls = prep.walls.map((w) => {
		if (prep.moving.has(w.id)) return { ...w, x1: w.x1 + dx, y1: w.y1 + dy, x2: w.x2 + dx, y2: w.y2 + dy };
		const s = touches({ x: w.x1, y: w.y1 });
		const e = touches({ x: w.x2, y: w.y2 });
		if (!s && !e) return w;
		return {
			...w,
			...(s ? { x1: w.x1 + dx, y1: w.y1 + dy } : {}),
			...(e ? { x2: w.x2 + dx, y2: w.y2 + dy } : {})
		};
	});

	const moved: FloorPlan = {
		...plan,
		walls,
		openings: prep.openings,
		fixtures: plan.fixtures.map((f) => (fixtureIds.has(f.id) || inRoom(f) ? shift(f) : f)),
		annotations: plan.annotations.map((a) => (annIds.has(a.id) || inRoom(a) ? shift(a) : a)),
		dimensions: plan.dimensions.map((d) =>
			dimIds.has(d.id) || (inOrOnRoom({ x: d.x1, y: d.y1 }) && inOrOnRoom({ x: d.x2, y: d.y2 }))
				? { ...d, x1: d.x1 + dx, y1: d.y1 + dy, x2: d.x2 + dx, y2: d.y2 + dy }
				: d
		),
		rooms: plan.rooms.map((r) => (inRoom(r.anchor) ? { ...r, anchor: shift(r.anchor) } : r))
	};
	const original = new Set(plan.walls.map((w) => w.id));
	return {
		plan: mergeOverlappingWalls(moved, prep.moving, makeId),
		movedWallIds: new Set([...prep.moving].filter((id) => original.has(id)))
	};
}
