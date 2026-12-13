import { pointToSegment } from './geometry';
import type { Point2D, Wall, WallConstraint } from './types';

/** Endpoints closer than this are treated as one joint (matches the endpoint-drag link tolerance). */
const NODE_TOL = 0.025;
const MOVED_EPS = 1e-9;

type End = 'start' | 'end';

interface Node {
	pos: Point2D;
	members: Array<{ wallIdx: number; end: End }>;
	pinned: boolean;
}

function endPos(w: Wall, end: End): Point2D {
	return end === 'start' ? { x: w.x1, y: w.y1 } : { x: w.x2, y: w.y2 };
}

function isConstrained(w: Wall): boolean {
	return !!w.constraint || w.lockedLength !== undefined;
}

type Row =
	| { kind: 'h'; a: number; b: number }
	| { kind: 'v'; a: number; b: number }
	| { kind: 'len'; a: number; b: number; length: number }
	/** Joint `a` stays on the line through host joints `b`–`c` (a T-junction); only `a` moves. */
	| { kind: 'tee'; a: number; b: number; c: number };

interface Tee {
	wallId: string;
	end: End;
	hostId: string;
}

/**
 * Wall ends that meet another wall partway along it (T-junctions), found in the plan before an edit.
 * Ends at or near the host's own endpoints are ordinary corners, not T-junctions.
 */
export function findTeeJunctions(walls: Wall[]): Tee[] {
	const tees: Tee[] = [];
	for (const w of walls) {
		for (const end of ['start', 'end'] as const) {
			const p = endPos(w, end);
			for (const host of walls) {
				if (host.id === w.id) continue;
				const a = { x: host.x1, y: host.y1 };
				const b = { x: host.x2, y: host.y2 };
				if (Math.hypot(p.x - a.x, p.y - a.y) <= NODE_TOL || Math.hypot(p.x - b.x, p.y - b.y) <= NODE_TOL) continue;
				const res = pointToSegment(p, a, b);
				if (res.dist <= NODE_TOL && res.t > 0 && res.t < 1) {
					tees.push({ wallId: w.id, end, hostId: host.id });
					break;
				}
			}
		}
	}
	return tees;
}

/** Solve the square system A z = r in place (Gaussian elimination, partial pivoting). */
function solveLinear(A: number[][], r: number[]): number[] {
	const n = r.length;
	for (let c = 0; c < n; c++) {
		let piv = c;
		for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[piv][c])) piv = i;
		[A[c], A[piv]] = [A[piv], A[c]];
		[r[c], r[piv]] = [r[piv], r[c]];
		const d = A[c][c];
		if (Math.abs(d) < 1e-14) continue;
		for (let i = c + 1; i < n; i++) {
			const f = A[i][c] / d;
			if (f === 0) continue;
			for (let k = c; k < n; k++) A[i][k] -= f * A[c][k];
			r[i] -= f * r[c];
		}
	}
	const z = new Array<number>(n).fill(0);
	for (let i = n - 1; i >= 0; i--) {
		let s = r[i];
		for (let k = i + 1; k < n; k++) s -= A[i][k] * z[k];
		z[i] = Math.abs(A[i][i]) < 1e-14 ? 0 : s / A[i][i];
	}
	return z;
}

/**
 * Restore wall rules (horizontal / vertical / locked length) after an edit.
 *
 * Joints the edit moved (compared with `prev`) stay exactly where the user put them. All other
 * joints touched by a rule are free; we move them as little as possible (minimum-norm Gauss-Newton)
 * until every rule holds. If rules conflict, the result is the closest compromise.
 */
export function enforceWallConstraints(
	prev: Wall[],
	nextIn: Wall[],
	origin: Point2D | null = null,
	/** Hosts whose T-junctions should let go instead of following (e.g. a room being unsnapped). */
	opts: { ignoreTeeHosts?: Set<string> } = {}
): Wall[] {
	const next = origin ? resetOriginJoints(prev, nextIn, origin) : nextIn;
	const tees = findTeeJunctions(prev).filter((t) => !opts.ignoreTeeHosts?.has(t.hostId));
	if (!next.some(isConstrained) && tees.length === 0) return next;

	const prevById = new Map(prev.map((w) => [w.id, w]));
	const nodes: Node[] = [];
	const nodeIdx = new Map<string, number>(); // `${wallIdx}:${end}` -> node index
	let anyMoved = false;

	next.forEach((w, wallIdx) => {
		for (const end of ['start', 'end'] as const) {
			const p = endPos(w, end);
			const before = prevById.get(w.id);
			const bp = before ? endPos(before, end) : null;
			const moved = !bp || Math.hypot(bp.x - p.x, bp.y - p.y) > MOVED_EPS;
			let i = nodes.findIndex((n) => Math.hypot(n.pos.x - p.x, n.pos.y - p.y) <= NODE_TOL);
			if (i === -1) {
				nodes.push({ pos: { ...p }, members: [], pinned: false });
				i = nodes.length - 1;
			}
			if (moved && !nodes[i].pinned) {
				nodes[i].pinned = true;
				nodes[i].pos = { ...p }; // a directly edited endpoint defines the joint position
				anyMoved = true;
			}
			if (origin && Math.hypot(p.x - origin.x, p.y - origin.y) <= NODE_TOL) {
				nodes[i].pinned = true;
				nodes[i].pos = { ...origin };
			}
			nodes[i].members.push({ wallIdx, end });
			nodeIdx.set(`${wallIdx}:${end}`, i);
		}
	});
	if (!anyMoved) return next;

	const rows: Row[] = [];
	next.forEach((w, wallIdx) => {
		const a = nodeIdx.get(`${wallIdx}:start`)!;
		const b = nodeIdx.get(`${wallIdx}:end`)!;
		if (a === b || (nodes[a].pinned && nodes[b].pinned)) return;
		if (w.constraint === 'horizontal') rows.push({ kind: 'h', a, b });
		if (w.constraint === 'vertical') rows.push({ kind: 'v', a, b });
		if (w.lockedLength !== undefined && w.lockedLength > 0) {
			rows.push({ kind: 'len', a, b, length: w.lockedLength });
		}
	});
	// T-junctions: a wall end that sat partway along another wall stays on it when that wall moves.
	// If the user moved the end itself, it detaches instead of dragging the host along.
	const idxById = new Map(next.map((w, i) => [w.id, i]));
	for (const t of tees) {
		const wi = idxById.get(t.wallId);
		const hi = idxById.get(t.hostId);
		if (wi === undefined || hi === undefined) continue;
		const a = nodeIdx.get(`${wi}:${t.end}`)!;
		const b = nodeIdx.get(`${hi}:start`)!;
		const c = nodeIdx.get(`${hi}:end`)!;
		if (nodes[a].pinned || a === b || a === c || b === c) continue;
		rows.push({ kind: 'tee', a, b, c });
	}
	if (rows.length === 0) return next;

	// Free variables: x and y of each unpinned joint that a rule may move.
	const varOf = new Map<number, number>();
	for (const row of rows) {
		for (const n of row.kind === 'tee' ? [row.a] : [row.a, row.b]) {
			if (!nodes[n].pinned && !varOf.has(n)) varOf.set(n, varOf.size * 2);
		}
	}
	const nVars = varOf.size * 2;
	const start = nodes.map((n) => ({ ...n.pos }));
	const pos = nodes.map((n) => ({ ...n.pos }));

	for (let iter = 0; iter < 30; iter++) {
		const m = rows.length;
		const res = new Array<number>(m);
		const J: number[][] = Array.from({ length: m }, () => new Array<number>(nVars).fill(0));
		const add = (i: number, node: number, gx: number, gy: number) => {
			const v = varOf.get(node);
			if (v === undefined) return;
			J[i][v] += gx;
			J[i][v + 1] += gy;
		};
		let maxRes = 0;
		rows.forEach((row, i) => {
			const pa = pos[row.a];
			const pb = pos[row.b];
			if (row.kind === 'h') {
				res[i] = pa.y - pb.y;
				add(i, row.a, 0, 1);
				add(i, row.b, 0, -1);
			} else if (row.kind === 'v') {
				res[i] = pa.x - pb.x;
				add(i, row.a, 1, 0);
				add(i, row.b, -1, 0);
			} else if (row.kind === 'tee') {
				const pc = pos[row.c];
				const hx = pc.x - pb.x;
				const hy = pc.y - pb.y;
				const len = Math.hypot(hx, hy);
				if (len < 1e-9) {
					res[i] = 0;
					return;
				}
				res[i] = (hx * (pa.y - pb.y) - hy * (pa.x - pb.x)) / len;
				add(i, row.a, -hy / len, hx / len);
			} else {
				const dx = pa.x - pb.x;
				const dy = pa.y - pb.y;
				const d = Math.hypot(dx, dy);
				if (d < 1e-9) {
					res[i] = 0;
					return;
				}
				res[i] = d - row.length;
				add(i, row.a, dx / d, dy / d);
				add(i, row.b, -dx / d, -dy / d);
			}
			maxRes = Math.max(maxRes, Math.abs(res[i]));
		});
		if (maxRes < 1e-9) break;

		// Minimum-norm step: dx = -Jᵀ (J Jᵀ + λI)⁻¹ r
		const A: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
		for (let i = 0; i < m; i++) {
			for (let j = i; j < m; j++) {
				let s = 0;
				for (let k = 0; k < nVars; k++) s += J[i][k] * J[j][k];
				A[i][j] = s;
				A[j][i] = s;
			}
			A[i][i] += 1e-10;
		}
		const z = solveLinear(A, res.slice());
		for (const [node, v] of varOf) {
			let sx = 0;
			let sy = 0;
			for (let i = 0; i < m; i++) {
				sx += J[i][v] * z[i];
				sy += J[i][v + 1] * z[i];
			}
			pos[node].x -= sx;
			pos[node].y -= sy;
		}
	}

	const round = (v: number) => Math.round(v * 1e6) / 1e6;
	for (let i = 0; i < pos.length; i++) {
		if (varOf.has(i)) pos[i] = { x: round(pos[i].x), y: round(pos[i].y) };
	}
	const changed = (i: number) =>
		Math.hypot(pos[i].x - start[i].x, pos[i].y - start[i].y) > MOVED_EPS;
	if (!nodes.some((_, i) => changed(i))) return next;
	return next.map((w, wallIdx) => {
		const s = nodeIdx.get(`${wallIdx}:start`)!;
		const e = nodeIdx.get(`${wallIdx}:end`)!;
		if (!changed(s) && !changed(e)) return w;
		return {
			...w,
			...(changed(s) ? { x1: pos[s].x, y1: pos[s].y } : {}),
			...(changed(e) ? { x2: pos[e].x, y2: pos[e].y } : {})
		};
	});
}

/** Put back any wall endpoint that sat on the origin before the edit. */
export function resetOriginJoints(prev: Wall[], next: Wall[], origin: Point2D): Wall[] {
	const prevById = new Map(prev.map((w) => [w.id, w]));
	const atOrigin = (x: number, y: number) => Math.hypot(x - origin.x, y - origin.y) <= NODE_TOL;
	let changed = false;
	const out = next.map((w) => {
		const before = prevById.get(w.id);
		if (!before) return w;
		const fixS = atOrigin(before.x1, before.y1) && (w.x1 !== origin.x || w.y1 !== origin.y);
		const fixE = atOrigin(before.x2, before.y2) && (w.x2 !== origin.x || w.y2 !== origin.y);
		if (!fixS && !fixE) return w;
		changed = true;
		return {
			...w,
			...(fixS ? { x1: origin.x, y1: origin.y } : {}),
			...(fixE ? { x2: origin.x, y2: origin.y } : {})
		};
	});
	return changed ? out : next;
}

/** Lock (or unlock) a wall's current length. */
export function setWallLengthLock(walls: Wall[], wallId: string, locked: boolean): Wall[] {
	return walls.map((w) => {
		if (w.id !== wallId) return w;
		const { lockedLength: _drop, ...rest } = w;
		return locked ? { ...rest, lockedLength: Math.hypot(w.x2 - w.x1, w.y2 - w.y1) } : rest;
	});
}

/**
 * Set (or clear, with `null`) a wall's orientation rule. A wall that isn't aligned yet is rotated
 * about its start point, keeping its length; joints attached at its end follow, and other
 * constrained walls are re-satisfied.
 */
export function setWallConstraint(walls: Wall[], wallId: string, constraint: WallConstraint | null): Wall[] {
	const idx = walls.findIndex((w) => w.id === wallId);
	if (idx === -1) return walls;
	const w = walls[idx];
	const withRule = walls.slice();
	const { constraint: _drop, ...rest } = w;
	withRule[idx] = constraint ? { ...rest, constraint } : rest;
	if (!constraint) return withRule;

	const dx = w.x2 - w.x1;
	const dy = w.y2 - w.y1;
	const len = Math.hypot(dx, dy);
	const newEnd =
		constraint === 'horizontal'
			? { x: w.x1 + (dx >= 0 ? len : -len), y: w.y1 }
			: { x: w.x1, y: w.y1 + (dy >= 0 ? len : -len) };
	if (Math.hypot(newEnd.x - w.x2, newEnd.y - w.y2) <= MOVED_EPS) return withRule;

	const oldEnd = { x: w.x2, y: w.y2 };
	const near = (x: number, y: number) => Math.hypot(x - oldEnd.x, y - oldEnd.y) <= NODE_TOL;
	const moved = withRule.map((o) => {
		const s = near(o.x1, o.y1);
		const e = near(o.x2, o.y2);
		if (!s && !e) return o;
		return {
			...o,
			...(s ? { x1: newEnd.x, y1: newEnd.y } : {}),
			...(e ? { x2: newEnd.x, y2: newEnd.y } : {})
		};
	});
	return enforceWallConstraints(withRule, moved);
}
