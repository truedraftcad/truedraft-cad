/**
 * Layout of the L-turn staircase: a lower flight going up the plan, a landing in the corner and an upper flight to the
 * right. The 2D symbol, the 3D view and the DXF, OBJ and STL exports all draw it from here.
 *
 * Local plan space, as for every symbol: centered at 0,0, x -w/2..w/2, y -d/2..d/2.
 */

import type { Point2D } from './types';

export const L_TURN_STAIRS_ID = 'stairs_l_turn';

/** Width of the lower flight and depth of the upper one, as shares of the whole. */
const LOWER_WIDTH = 0.48;
const UPPER_DEPTH = 0.44;
const LOWER_TREADS = 6;
const UPPER_TREADS = 5;

/** A solid block from the floor to `height`. */
export interface StairBlock {
	x: number;
	y: number;
	width: number;
	depth: number;
	height: number;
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
