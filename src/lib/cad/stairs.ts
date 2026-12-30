/**
 * Layout of the L-turn, U-turn and spiral staircases. The 2D symbol, the 3D view and the PDF, DXF, OBJ and STL
 * exports all draw them from here.
 *
 * Local plan space, as for every symbol: centered at 0,0, x -w/2..w/2, y -d/2..d/2.
 */

import type { Point2D } from './types';

export const L_TURN_STAIRS_ID = 'stairs_l_turn';
export const U_TURN_STAIRS_ID = 'stairs_u_turn';
export const SPIRAL_STAIRS_ID = 'stairs_spiral';

/** Width of the lower flight and depth of the upper one, as shares of the whole. */
const LOWER_WIDTH = 0.48;
const UPPER_DEPTH = 0.44;
const LOWER_TREADS = 6;
const UPPER_TREADS = 5;

/** U-turn landing depth share and treads per flight (7 lower + 1 landing + 7 upper = 15 rises). */
const U_LANDING_DEPTH = 0.34;
const U_FLIGHT_TREADS = 7;

/** Spiral staircase proportions and step count. */
const SPIRAL_OUTER_RATIO = 0.48;
const SPIRAL_INNER_RATIO = 0.14;
const SPIRAL_TREADS = 12;
const SPIRAL_OUTER_SEGMENTS = 24;
const SPIRAL_COLUMN_SEGMENTS = 12;
const SPIRAL_START_ANGLE = -Math.PI / 2;

/** A solid block from the floor to `height`. */
export interface StairBlock {
	x: number;
	y: number;
	width: number;
	depth: number;
	height: number;
}

/** A vertical prism extruded from `zBottom` to `zTop` over a CCW 2D polygon footprint. */
export interface StairPrism {
	footprint: Point2D[];
	zBottom: number;
	zTop: number;
	kind?: 'column' | 'tread';
}

export type StairLine = [Point2D, Point2D];

function corner(w: number, d: number): Point2D {
	return { x: -w / 2 + w * LOWER_WIDTH, y: -d / 2 + d * UPPER_DEPTH };
}

export function lTurnOutline(w: number, d: number): Point2D[] {
	const c = corner(w, d);
	return [
		{ x: -w / 2, y: -d / 2 },
		{ x: w / 2, y: -d / 2 },
		{ x: w / 2, y: c.y },
		{ x: c.x, y: c.y },
		{ x: c.x, y: d / 2 },
		{ x: -w / 2, y: d / 2 }
	];
}

/** The lines between treads, the two edges of the landing included. */
export function lTurnTreadLines(w: number, d: number): StairLine[] {
	const c = corner(w, d);
	const lines: StairLine[] = [];
	for (let i = 0; i < LOWER_TREADS; i++) {
		const y = c.y + ((d / 2 - c.y) * i) / LOWER_TREADS;
		lines.push([{ x: -w / 2, y }, { x: c.x, y }]);
	}
	for (let i = 0; i < UPPER_TREADS; i++) {
		const x = c.x + ((w / 2 - c.x) * i) / UPPER_TREADS;
		lines.push([{ x, y: -d / 2 }, { x, y: c.y }]);
	}
	return lines;
}

/** The walking line and its arrow head, pointing up the stairs. */
export function lTurnArrow(w: number, d: number): StairLine[] {
	const c = corner(w, d);
	const midX = (-w / 2 + c.x) / 2;
	const midY = (-d / 2 + c.y) / 2;
	const head = d * UPPER_DEPTH * 0.16;
	const tip = { x: w * 0.4, y: midY };
	return [
		[{ x: midX, y: d * 0.4 }, { x: midX, y: midY }],
		[{ x: midX, y: midY }, tip],
		[{ x: w * 0.32, y: midY - head }, tip],
		[{ x: w * 0.32, y: midY + head }, tip]
	];
}

/** The middle of the open corner of the L, where a label crosses no lines. */
export function lTurnLabelPoint(w: number, d: number): Point2D {
	const c = corner(w, d);
	return { x: (c.x + w / 2) / 2, y: (c.y + d / 2) / 2 };
}

/** Every step from the lowest to the highest, `height` being the top of the last one. */
export function lTurnBlocks(w: number, d: number, height: number): StairBlock[] {
	const c = corner(w, d);
	const rise = height / (LOWER_TREADS + 1 + UPPER_TREADS);
	const lowerWidth = c.x + w / 2;
	const upperDepth = c.y + d / 2;
	const tread = (d / 2 - c.y) / LOWER_TREADS;
	const upperTread = (w / 2 - c.x) / UPPER_TREADS;
	const blocks: StairBlock[] = [];
	for (let i = 0; i < LOWER_TREADS; i++) {
		blocks.push({
			x: (-w / 2 + c.x) / 2,
			y: d / 2 - tread * (i + 0.5),
			width: lowerWidth,
			depth: tread,
			height: rise * (i + 1)
		});
	}
	blocks.push({
		x: (-w / 2 + c.x) / 2,
		y: (-d / 2 + c.y) / 2,
		width: lowerWidth,
		depth: upperDepth,
		height: rise * (LOWER_TREADS + 1)
	});
	for (let i = 0; i < UPPER_TREADS; i++) {
		blocks.push({
			x: c.x + upperTread * (i + 0.5),
			y: (-d / 2 + c.y) / 2,
			width: upperTread,
			depth: upperDepth,
			height: rise * (LOWER_TREADS + 2 + i)
		});
	}
	return blocks;
}

/** The symbol in the 0..100 box of `ArchitecturalSymbol.svgPath`, inset so that its outline is not cut off. */
export function lTurnSvg(): string {
	const n = (v: number) => Number((v + 50).toFixed(2));
	const points = lTurnOutline(92, 92).map((p) => `${n(p.x)},${n(p.y)}`);
	const lines = [...lTurnTreadLines(92, 92), ...lTurnArrow(92, 92)];
	return (
		`<polygon points="${points.join(' ')}" fill="none"/>` +
		lines.map(([a, b]) => `<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}"/>`).join('')
	);
}

/* ─────────────────────────── U-TURN STAIRCASE ─────────────────────────── */

export function uTurnOutline(w: number, d: number): Point2D[] {
	return [
		{ x: -w / 2, y: -d / 2 },
		{ x: w / 2, y: -d / 2 },
		{ x: w / 2, y: d / 2 },
		{ x: -w / 2, y: d / 2 }
	];
}

/** Mid-landing edge, center stringer divider, and interior tread dividers for both flights. */
export function uTurnTreadLines(w: number, d: number): StairLine[] {
	const landH = d * U_LANDING_DEPTH;
	const landY = -d / 2 + landH;
	const flightDepth = d - landH;
	const lines: StairLine[] = [
		[{ x: -w / 2, y: landY }, { x: w / 2, y: landY }],
		[{ x: 0, y: landY }, { x: 0, y: d / 2 }]
	];
	for (let i = 1; i < U_FLIGHT_TREADS; i++) {
		const y = landY + (flightDepth * i) / U_FLIGHT_TREADS;
		lines.push([{ x: -w / 2, y }, { x: 0, y }]);
		lines.push([{ x: 0, y }, { x: w / 2, y }]);
	}
	return lines;
}

/** U-shaped walking line rising up the left flight, across the landing, and down the right return flight. */
export function uTurnArrow(w: number, d: number): StairLine[] {
	const landMidY = -d / 2 + (d * U_LANDING_DEPTH) / 2;
	const botY = d * 0.4;
	const leftX = -w * 0.25;
	const rightX = w * 0.25;
	const headX = w * 0.1;
	const headY = d * 0.1;
	const tip: Point2D = { x: rightX, y: botY };
	return [
		[{ x: leftX, y: botY }, { x: leftX, y: landMidY }],
		[{ x: leftX, y: landMidY }, { x: rightX, y: landMidY }],
		[{ x: rightX, y: landMidY }, tip],
		[{ x: rightX - headX, y: botY - headY }, tip],
		[{ x: rightX + headX, y: botY - headY }, tip]
	];
}

/** Center of the clear mid-landing, where a label does not cross the flight divider. */
export function uTurnLabelPoint(_w: number, d: number): Point2D {
	return { x: 0, y: -d / 2 + (d * U_LANDING_DEPTH) / 2 };
}

/** 15 solid ascending blocks: 7 left lower treads, 1 full-width mid-landing, 7 right upper return treads. */
export function uTurnBlocks(w: number, d: number, height: number): StairBlock[] {
	const landH = d * U_LANDING_DEPTH;
	const landY = -d / 2 + landH;
	const flightDepth = d - landH;
	const tread = flightDepth / U_FLIGHT_TREADS;
	const halfW = w / 2;
	const totalSteps = U_FLIGHT_TREADS * 2 + 1;
	const rise = height / totalSteps;
	const blocks: StairBlock[] = [];

	// 7 ascending lower-flight blocks on the left (-w/2..0), climbing from y = d/2 toward landY
	for (let i = 0; i < U_FLIGHT_TREADS; i++) {
		blocks.push({
			x: -w / 4,
			y: d / 2 - tread * (i + 0.5),
			width: halfW,
			depth: tread,
			height: rise * (i + 1)
		});
	}

	// 1 full-width mid-landing block spanning -w/2..w/2
	blocks.push({
		x: 0,
		y: -d / 2 + landH / 2,
		width: w,
		depth: landH,
		height: rise * (U_FLIGHT_TREADS + 1)
	});

	// 7 ascending upper-return-flight blocks on the right (0..w/2), climbing from landY back toward y = d/2
	for (let i = 0; i < U_FLIGHT_TREADS; i++) {
		blocks.push({
			x: w / 4,
			y: landY + tread * (i + 0.5),
			width: halfW,
			depth: tread,
			height: rise * (U_FLIGHT_TREADS + 2 + i)
		});
	}

	return blocks;
}

/** The U-turn staircase icon in the 0..100 box of `ArchitecturalSymbol.svgPath`. */
export function uTurnSvg(): string {
	const n = (v: number) => Number((v + 50).toFixed(2));
	const points = uTurnOutline(80, 88).map((p) => `${n(p.x)},${n(p.y)}`);
	const lines = [...uTurnTreadLines(80, 88), ...uTurnArrow(80, 88)];
	return (
		`<polygon points="${points.join(' ')}" fill="none"/>` +
		lines.map(([a, b]) => `<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}"/>`).join('')
	);
}

/* ─────────────────────────── SPIRAL STAIRCASE ─────────────────────────── */

function regularPolygonCCW(radius: number, segments: number, startAngle = SPIRAL_START_ANGLE): Point2D[] {
	const pts: Point2D[] = [];
	for (let i = 0; i < segments; i++) {
		const a = startAngle + (i * Math.PI * 2) / segments;
		pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
	}
	return pts;
}

function spiralRadii(w: number, d: number): { r: number; innerR: number } {
	const r = Math.min(w, d) * SPIRAL_OUTER_RATIO;
	return { r, innerR: r * SPIRAL_INNER_RATIO };
}

/** Regular 24-gon approximating the outer circle (CCW winding in standard math coordinates). */
export function spiralOutline(w: number, d: number): Point2D[] {
	const { r } = spiralRadii(w, d);
	return regularPolygonCCW(r, SPIRAL_OUTER_SEGMENTS);
}

/** Regular 12-gon approximating the central steel column (CCW winding in standard math coordinates). */
export function spiralColumnOutline(w: number, d: number): Point2D[] {
	const { innerR } = spiralRadii(w, d);
	return regularPolygonCCW(innerR, SPIRAL_COLUMN_SEGMENTS);
}

/** 12 radial tread lines from the central column out to the outer radius. */
export function spiralTreadLines(w: number, d: number): StairLine[] {
	const { r, innerR } = spiralRadii(w, d);
	const lines: StairLine[] = [];
	for (let i = 0; i < SPIRAL_TREADS; i++) {
		const a = SPIRAL_START_ANGLE + (i * Math.PI * 2) / SPIRAL_TREADS;
		const cos = Math.cos(a);
		const sin = Math.sin(a);
		lines.push([
			{ x: cos * innerR, y: sin * innerR },
			{ x: cos * r, y: sin * r }
		]);
	}
	return lines;
}

/** Segmented walking arc at radius `r * 0.62` matching the climb direction, plus a 2-segment arrowhead. */
export function spiralArrow(w: number, d: number): StairLine[] {
	const { r } = spiralRadii(w, d);
	const arcR = r * 0.62;
	const stepAngle = (Math.PI * 2) / SPIRAL_TREADS;
	const aStart = SPIRAL_START_ANGLE + stepAngle * 0.5;
	const aEnd = SPIRAL_START_ANGLE + stepAngle * (SPIRAL_TREADS - 1.5);
	const segs = 16;
	const lines: StairLine[] = [];

	for (let i = 0; i < segs; i++) {
		const a0 = aStart + ((aEnd - aStart) * i) / segs;
		const a1 = aStart + ((aEnd - aStart) * (i + 1)) / segs;
		lines.push([
			{ x: Math.cos(a0) * arcR, y: Math.sin(a0) * arcR },
			{ x: Math.cos(a1) * arcR, y: Math.sin(a1) * arcR }
		]);
	}

	const tip: Point2D = { x: Math.cos(aEnd) * arcR, y: Math.sin(aEnd) * arcR };
	const tx = -Math.sin(aEnd);
	const ty = Math.cos(aEnd);
	const rx = Math.cos(aEnd);
	const ry = Math.sin(aEnd);
	const headLen = r * 0.14;
	const headHalfW = r * 0.08;

	lines.push([
		{ x: tip.x - tx * headLen + rx * headHalfW, y: tip.y - ty * headLen + ry * headHalfW },
		tip
	]);
	lines.push([
		{ x: tip.x - tx * headLen - rx * headHalfW, y: tip.y - ty * headLen - ry * headHalfW },
		tip
	]);

	return lines;
}

/** Readable label offset away from the central column. */
export function spiralLabelPoint(w: number, d: number): Point2D {
	const { r } = spiralRadii(w, d);
	return { x: 0, y: r * 0.45 };
}

/**
 * 1 central column prism + 12 convex radial wedge step prisms climbing around 2*PI.
 * Pass `{ solidToFloor: true }` for FDM 3D-printable STL output with zero floating overhangs.
 */
export function spiralPrisms(
	w: number,
	d: number,
	height: number,
	options?: { solidToFloor?: boolean }
): StairPrism[] {
	const { r, innerR } = spiralRadii(w, d);
	const rIn = innerR * 0.85;
	const stepAngle = (Math.PI * 2) / SPIRAL_TREADS;
	const rise = height / SPIRAL_TREADS;
	const solidToFloor = options?.solidToFloor === true;

	const prisms: StairPrism[] = [
		{
			footprint: spiralColumnOutline(w, d),
			zBottom: 0,
			zTop: height,
			kind: 'column'
		}
	];

	for (let i = 0; i < SPIRAL_TREADS; i++) {
		const a0 = SPIRAL_START_ANGLE + i * stepAngle;
		const a1 = SPIRAL_START_ANGLE + (i + 1) * stepAngle;
		const c0 = Math.cos(a0);
		const s0 = Math.sin(a0);
		const c1 = Math.cos(a1);
		const s1 = Math.sin(a1);

		const zTop = rise * (i + 1);
		const zBottom = solidToFloor ? 0 : Math.max(0, zTop - Math.max(rise * 0.65, 0.045));

		// Convex 4-vertex radial wedge in strictly CCW order (positive signed area)
		const footprint: Point2D[] = [
			{ x: c0 * rIn, y: s0 * rIn },
			{ x: c0 * r, y: s0 * r },
			{ x: c1 * r, y: s1 * r },
			{ x: c1 * rIn, y: s1 * rIn }
		];

		prisms.push({ footprint, zBottom, zTop, kind: 'tread' });
	}

	return prisms;
}

/** The spiral staircase icon in the 0..100 box of `ArchitecturalSymbol.svgPath`. */
export function spiralSvg(): string {
	const n = (v: number) => Number((v + 50).toFixed(2));
	const poly = (pts: Point2D[]) =>
		`<polygon points="${pts.map((p) => `${n(p.x)},${n(p.y)}`).join(' ')}" fill="none"/>`;
	const lines = [...spiralTreadLines(92, 92), ...spiralArrow(92, 92)];
	return (
		poly(spiralOutline(92, 92)) +
		poly(spiralColumnOutline(92, 92)) +
		lines.map(([a, b]) => `<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}"/>`).join('')
	);
}
