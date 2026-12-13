import { detectRooms } from './geometry';
import { isRoomWall, randomWallId, splitPartialWalls } from './roomGeometry';
import type { FloorPlan, Point2D, Wall, WallType } from './types';

export const DEFAULT_WALL_TYPES: WallType[] = [
	{ id: 'wt_exterior', name: 'Exterior 6"', thickness: 0.1524, material: 'drywall', exterior: true },
	{ id: 'wt_interior', name: 'Interior 4.5"', thickness: 0.1143, material: 'drywall', exterior: false }
];

const THICKNESS_EPS = 0.001;

/** Copy a type's properties onto a wall and link it. */
export function applyWallType(wall: Wall, type: WallType): Wall {
	return {
		...wall,
		typeId: type.id,
		thickness: type.thickness,
		material: type.material,
		exterior: type.exterior,
		...(type.height !== undefined ? { height: type.height } : {})
	};
}

/** The first type whose properties a wall already has (for linking existing / imported walls). */
export function findMatchingType(wall: Pick<Wall, 'thickness' | 'material' | 'exterior'>, types: WallType[]): WallType | null {
	return (
		types.find(
			(t) =>
				t.exterior === wall.exterior &&
				t.material === wall.material &&
				Math.abs(t.thickness - wall.thickness) < THICKNESS_EPS
		) ?? null
	);
}

/** Apply `fn` to the walls of every floor (the active floor's walls live at the plan's top level). */
function mapAllWalls(plan: FloorPlan, fn: (w: Wall) => Wall): FloorPlan {
	const mapList = (walls: Wall[]) => {
		let changed = false;
		const out = walls.map((w) => {
			const n = fn(w);
			if (n !== w) changed = true;
			return n;
		});
		return changed ? out : walls;
	};
	return {
		...plan,
		walls: mapList(plan.walls),
		...(plan.levels
			? {
					levels: plan.levels.map((lvl) =>
						lvl.id === plan.activeLevelId ? lvl : { ...lvl, walls: mapList(lvl.walls) }
					)
				}
			: {})
	};
}

/**
 * Give older plans a wall type list, linking walls that already match a default type.
 * Plans that already have types are returned unchanged.
 */
export function ensureWallTypes(plan: FloorPlan): FloorPlan {
	if (plan.wallTypes) return plan;
	const types = DEFAULT_WALL_TYPES.map((t) => ({ ...t }));
	const linked = mapAllWalls(plan, (w) => {
		if (w.typeId) return w;
		const match = findMatchingType(w, types);
		return match ? { ...w, typeId: match.id } : w;
	});
	return { ...linked, wallTypes: types };
}

/**
 * Link new walls (drawn, traced, imported) to a type: their own typeId, or a matching type. With
 * `byClassification`, walls that match nothing take the first type of the same classification
 * (exterior/interior), adopting its thickness and material.
 */
export function linkNewWalls(
	walls: Wall[],
	types: WallType[],
	opts: { byClassification?: boolean } = {}
): Wall[] {
	return walls.map((w) => {
		const own = w.typeId ? types.find((t) => t.id === w.typeId) : null;
		if (own) return applyWallType(w, own);
		const match = findMatchingType(w, types);
		if (match) return { ...w, typeId: match.id };
		const byClass = opts.byClassification ? types.find((t) => t.exterior === w.exterior) : null;
		if (byClass) return applyWallType(w, byClass);
		const { typeId: _drop, ...rest } = w;
		return rest;
	});
}

/** `stem`, or `stem (2)`, `stem (3)`… if a type already has that name. */
export function uniqueWallTypeName(stem: string, types: WallType[]): string {
	const taken = new Set(types.map((t) => t.name));
	let name = stem;
	for (let i = 2; taken.has(name); i++) name = `${stem} (${i})`;
	return name;
}

/** How many walls, on all floors, use a type. */
export function countWallTypeUsage(plan: FloorPlan, typeId: string): number {
	const levels = plan.levels?.length ? plan.levels : [{ id: plan.activeLevelId, walls: plan.walls }];
	let n = 0;
	for (const lvl of levels) {
		const walls = lvl.id === plan.activeLevelId ? plan.walls : lvl.walls;
		for (const w of walls) if (w.typeId === typeId) n++;
	}
	return n;
}

export function addWallType(plan: FloorPlan, type: WallType): FloorPlan {
	return { ...plan, wallTypes: [...(plan.wallTypes ?? []), type] };
}

/** Change a type and push the new configuration into every wall of that type, on all floors. */
export function updateWallType(
	plan: FloorPlan,
	typeId: string,
	patch: Partial<Omit<WallType, 'id'>>
): FloorPlan {
	const types = plan.wallTypes ?? [];
	const idx = types.findIndex((t) => t.id === typeId);
	if (idx === -1) return plan;
	const updated: WallType = { ...types[idx], ...patch, id: typeId };
	if ('height' in patch && patch.height === undefined) delete updated.height;
	const nextTypes = types.slice();
	nextTypes[idx] = updated;
	const withWalls = mapAllWalls(plan, (w) => (w.typeId === typeId ? applyWallType(w, updated) : w));
	return { ...withWalls, wallTypes: nextTypes };
}

/** Remove a type. Its walls keep their current properties but become custom (untyped) walls. */
export function deleteWallType(plan: FloorPlan, typeId: string): FloorPlan {
	const withWalls = mapAllWalls(plan, (w) => {
		if (w.typeId !== typeId) return w;
		const { typeId: _drop, ...rest } = w;
		return rest;
	});
	return { ...withWalls, wallTypes: (plan.wallTypes ?? []).filter((t) => t.id !== typeId) };
}

/** Set one wall's type (or make it custom with null, keeping its current properties). */
export function setWallTypeOnWall(plan: FloorPlan, wallId: string, typeId: string | null): FloorPlan {
	return setWallTypeOnWalls(plan, [wallId], typeId);
}

/** Set several walls' type at once (null makes them custom walls). */
export function setWallTypeOnWalls(plan: FloorPlan, wallIds: string[], typeId: string | null): FloorPlan {
	const type = typeId ? (plan.wallTypes ?? []).find((t) => t.id === typeId) : null;
	if (typeId && !type) return plan;
	const ids = new Set(wallIds);
	return {
		...plan,
		walls: plan.walls.map((w) => {
			if (!ids.has(w.id)) return w;
			if (type) return applyWallType(w, type);
			const { typeId: _drop, ...rest } = w;
			return rest;
		})
	};
}


/**
 * The wall type currently used by a room's walls: a type id, `null` if they are custom walls, or
 * 'mixed'. Long walls only count for the stretch along this room.
 */
export function roomWallTypeId(plan: FloorPlan, roomPolygon: Point2D[]): string | null | 'mixed' {
	const { walls } = splitPartialWalls(plan.walls, [], roomPolygon, () => '__piece__');
	const ids = new Set(walls.filter((w) => isRoomWall(w, roomPolygon)).map((w) => w.typeId ?? null));
	if (ids.size === 0) return null;
	return ids.size === 1 ? [...ids][0] : 'mixed';
}

/**
 * Apply a wall type to explicit walls plus every wall of the given rooms. Long walls that run past
 * a room are split so only that room's stretch changes; walls shared by two rooms change for both.
 */
export function setWallTypeForSelection(
	plan: FloorPlan,
	wallIds: string[],
	roomKeys: string[],
	typeId: string | null,
	makeId: () => string = randomWallId
): FloorPlan {
	const keys = new Set(roomKeys);
	const rooms = detectRooms(plan.walls, plan.rooms).filter((r) => keys.has(r.centroidKey) || keys.has(r.id));
	let walls = plan.walls;
	let openings = plan.openings;
	for (const r of rooms) {
		const split = splitPartialWalls(walls, openings, r.polygon, makeId);
		walls = split.walls;
		openings = split.openings;
	}
	const target = new Set(wallIds);
	for (const w of walls) {
		if (rooms.some((r) => isRoomWall(w, r.polygon))) target.add(w.id);
	}
	return setWallTypeOnWalls({ ...plan, walls, openings }, [...target], typeId);
}
