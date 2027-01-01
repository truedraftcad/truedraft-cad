import { describe, expect, it } from 'vitest';
import { computePlan } from './geometry';
import { STARTER_TEMPLATES } from './templates';
import { ARCHITECTURAL_SYMBOLS, SYMBOL_CATEGORIES, getSymbolById } from './symbols';
import { parseDxfToFloorPlan } from './dxfImport';
import { compilePlanToDxf } from '#lib/exporters/dxf.js';

function wallBounds(walls: Array<{ x1: number; y1: number; x2: number; y2: number }>) {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const w of walls) {
		minX = Math.min(minX, w.x1, w.x2);
		minY = Math.min(minY, w.y1, w.y2);
		maxX = Math.max(maxX, w.x1, w.x2);
		maxY = Math.max(maxY, w.y1, w.y2);
	}
	return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

describe('AutoCAD .DXF Floor Plan Importer', () => {
	it('round-trips compilePlanToDxf -> parseDxfToFloorPlan on craftsman-2br imperial template', () => {
		const tpl = STARTER_TEMPLATES.find((t) => t.id === 'craftsman-2br')!;
		const origPlan = tpl.build();
		const origComputed = computePlan(origPlan);
		const origBounds = wallBounds(origPlan.walls);

		const dxf = compilePlanToDxf(origPlan, origComputed);
		const result = parseDxfToFloorPlan(dxf, { name: 'Craftsman Roundtrip' });

		expect(result.stats.detectedUnit).toBe('inches');
		expect(result.plan.units).toBe('imperial');
		expect(result.stats.wallCount).toBeGreaterThanOrEqual(8);
		expect(result.stats.wallCount).toBeLessThanOrEqual(60);
		expect(result.stats.collapsedPairs).toBeGreaterThan(0);

		const impBounds = wallBounds(result.plan.walls);
		// Bounding box starts near (1.0, 1.0)
		expect(impBounds.minX).toBeCloseTo(1.0, 2);
		expect(impBounds.minY).toBeCloseTo(1.0, 2);

		// Width and height within 2% of original
		expect(Math.abs(impBounds.width - origBounds.width) / origBounds.width).toBeLessThan(0.02);
		expect(Math.abs(impBounds.height - origBounds.height) / origBounds.height).toBeLessThan(0.02);

		// Room labels preserved and geometric rooms detected
		expect(result.stats.roomLabelCount).toBeGreaterThanOrEqual(4);
		expect(result.stats.roomCount).toBeGreaterThanOrEqual(2);
		const roomNames = result.plan.rooms.map((r) => r.name.toLowerCase());
		expect(roomNames.some((n) => n.includes('living'))).toBe(true);
		expect(roomNames.some((n) => n.includes('bedroom'))).toBe(true);
	});

	it('round-trips compilePlanToDxf -> parseDxfToFloorPlan in metric (mm) with dimensions within 2%', () => {
		const tpl = STARTER_TEMPLATES.find((t) => t.id === 'craftsman-2br')!;
		const origPlan = tpl.build();
		origPlan.units = 'metric';
		const origComputed = computePlan(origPlan);
		const origBounds = wallBounds(origPlan.walls);

		const dxf = compilePlanToDxf(origPlan, origComputed);
		const result = parseDxfToFloorPlan(dxf);

		expect(result.stats.detectedUnit).toBe('mm');
		expect(result.plan.units).toBe('metric');

		const impBounds = wallBounds(result.plan.walls);
		expect(Math.abs(impBounds.width - origBounds.width) / origBounds.width).toBeLessThan(0.02);
		expect(Math.abs(impBounds.height - origBounds.height) / origBounds.height).toBeLessThan(0.02);
	});

	it('parses raw AutoCAD LWPOLYLINE + LINE + MTEXT DXF in feet ($INSUNITS=2) and collapses double-line walls', () => {
		// 20' x 16' outer wall shell (0.5' = 6" thick) drawn as concentric LWPOLYLINEs + double-line interior partition LINEs
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '2',
			'9', '$MEASUREMENT',
			'70', '0',
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// Outer face LWPOLYLINE (0,0 -> 20,0 -> 20,16 -> 0,16)
			'0', 'LWPOLYLINE',
			'8', 'A-WALL',
			'70', '1',
			'10', '0', '20', '0',
			'10', '20', '20', '0',
			'10', '20', '20', '16',
			'10', '0', '20', '16',
			// Inner face LWPOLYLINE (0.5,0.5 -> 19.5,0.5 -> 19.5,15.5 -> 0.5,15.5)
			'0', 'LWPOLYLINE',
			'8', 'A-WALL',
			'70', '1',
			'10', '0.5', '20', '0.5',
			'10', '19.5', '20', '0.5',
			'10', '19.5', '20', '15.5',
			'10', '0.5', '20', '15.5',
			// Double-line interior wall at x = 10 (9.8 and 10.2 => 0.4ft = 0.1219m thick)
			'0', 'LINE',
			'8', 'A-WALL-INTR',
			'10', '9.8', '20', '0.5',
			'11', '9.8', '21', '15.5',
			'0', 'LINE',
			'8', 'A-WALL-INTR',
			'10', '10.2', '20', '0.5',
			'11', '10.2', '21', '15.5',
			// Room MTEXT with formatting + area line
			'0', 'MTEXT',
			'8', 'A-AREA',
			'10', '5', '20', '8',
			'1', '{\\fArial;Living Room}\\P150 sq ft',
			'0', 'MTEXT',
			'8', 'ROOMS',
			'10', '15', '20', '8',
			'1', 'Primary Bedroom',
			// Dimension text that should be ignored as a room label
			'0', 'TEXT',
			'8', 'A-ANNO-DIMS',
			'10', '10', '20', '17',
			'1', "20'-0\"",
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\r\n');

		const result = parseDxfToFloorPlan(rawDxf, { name: 'Raw AutoCAD Feet Plan' });

		expect(result.stats.detectedUnit).toBe('feet');
		expect(result.plan.units).toBe('imperial');
		expect(result.stats.collapsedPairs).toBe(5);
		expect(result.stats.wallCount).toBe(5);

		// Verify collapsed thicknesses (~0.1524m exterior, ~0.1219m interior)
		const extWalls = result.plan.walls.filter((w) => w.exterior);
		const intWalls = result.plan.walls.filter((w) => !w.exterior);
		expect(extWalls.length).toBe(4);
		expect(intWalls.length).toBe(1);
		expect(extWalls[0].thickness).toBeCloseTo(0.1524, 2);
		expect(intWalls[0].thickness).toBeCloseTo(0.1219, 2);

		// Room labels extracted cleanly without formatting codes or dimension strings
		const names = result.plan.rooms.map((r) => r.name);
		expect(names).toContain('Living Room');
		expect(names).toContain('Primary Bedroom');
		expect(names.some((n) => n.includes("20'-0"))).toBe(false);

		// T-junctions close cleanly onto exterior centerlines so both rooms are detected
		expect(result.stats.roomLabelCount).toBe(2);
		expect(result.stats.roomCount).toBe(2);
		expect(computePlan(result.plan).rooms.length).toBe(2);
	});

	it('throws a clear user-friendly Error on empty, garbage, or binary DXF input and handles leading blank lines', () => {
		expect(() => parseDxfToFloorPlan('')).toThrow(/empty|unreadable/i);
		expect(() => parseDxfToFloorPlan('not a dxf file at all\njust random text')).toThrow(
			/valid ASCII \.DXF|No wall geometry/i
		);
		expect(() => parseDxfToFloorPlan('AutoCAD Binary DXF\r\n\x1a\x00')).toThrow(/Binary DXF/i);

		const withLeadingBlank = [
			'',
			'0',
			'SECTION',
			'2',
			'HEADER',
			'9',
			'$INSUNITS',
			'70',
			'2',
			'0',
			'ENDSEC',
			'0',
			'SECTION',
			'2',
			'ENTITIES',
			'0',
			'LWPOLYLINE',
			'8',
			'A-WALL',
			'90',
			'4',
			'70',
			'1',
			'10',
			'0',
			'20',
			'0',
			'10',
			'20',
			'20',
			'0',
			'10',
			'20',
			'20',
			'15',
			'10',
			'0',
			'20',
			'15',
			'0',
			'ENDSEC',
			'0',
			'EOF'
		].join('\n');
		const parsed = parseDxfToFloorPlan(withLeadingBlank);
		expect(parsed.stats.wallCount).toBe(4);
		expect(computePlan(parsed.plan).rooms.length).toBe(1);
	});

	it('imports more than 400 walls intact (500 walls without capping at 400)', () => {
		const lines: string[] = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6', // meters
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES'
		];
		// Generate 500 distinct non-collinear, non-overlapping wall segments spaced 1m apart
		for (let i = 0; i < 500; i++) {
			const row = Math.floor(i / 25);
			const col = i % 25;
			const x1 = col * 3;
			const y1 = row * 3;
			const x2 = x1 + 1.5;
			const y2 = y1;
			lines.push(
				'0', 'LINE',
				'8', 'A-WALL',
				'10', String(x1), '20', String(y1),
				'11', String(x2), '21', String(y2)
			);
		}
		lines.push('0', 'ENDSEC', '0', 'EOF');

		const start = performance.now();
		const res = parseDxfToFloorPlan(lines.join('\n'), { name: 'Large 500-Wall Metric Plan' });
		const elapsedMs = performance.now() - start;

		expect(res.stats.detectedUnit).toBe('meters');
		expect(res.stats.wallCount).toBe(500);
		expect(res.stats.truncatedWallCount).toBe(0);
		expect(elapsedMs).toBeLessThan(1000);
	});

	it('reports layerSummaries for multiple layers and filters strictly via includeLayers', () => {
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6',
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// 2 wall segments on A-WALL
			'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '11', '10', '21', '0',
			'0', 'LINE', '8', 'A-WALL', '10', '10', '20', '0', '11', '10', '21', '8',
			// 1 interior wall on A-WALL-INTR
			'0', 'LINE', '8', 'A-WALL-INTR', '10', '5', '20', '0', '11', '5', '21', '8',
			// 2 furniture segments on A-FURN (non-wall layer by default)
			'0', 'LINE', '8', 'A-FURN', '10', '1', '20', '2', '11', '3', '21', '2',
			'0', 'LINE', '8', 'A-FURN', '10', '1', '20', '4', '11', '3', '21', '4',
			// 1 site line on SITE-BOUNDARY
			'0', 'LINE', '8', 'SITE-BOUNDARY', '10', '0', '20', '12', '11', '12', '21', '12',
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\n');

		const defaultRes = parseDxfToFloorPlan(rawDxf);
		expect(defaultRes.stats.layerSummaries).toHaveLength(4);
		const byName = new Map(defaultRes.stats.layerSummaries.map((l) => [l.name, l]));
		expect(byName.get('A-WALL')).toMatchObject({ segmentCount: 2, isWallLayer: true, selected: true });
		expect(byName.get('A-WALL-INTR')).toMatchObject({ segmentCount: 1, isWallLayer: true, selected: true });
		expect(byName.get('A-FURN')).toMatchObject({ segmentCount: 2, isWallLayer: false, selected: false });
		expect(byName.get('SITE-BOUNDARY')).toMatchObject({ segmentCount: 1, isWallLayer: false, selected: false });
		expect(defaultRes.stats.wallCount).toBe(3);

		// Filter strictly to A-WALL only
		const wallOnlyRes = parseDxfToFloorPlan(rawDxf, { includeLayers: ['A-WALL'] });
		expect(wallOnlyRes.stats.wallCount).toBe(2);
		expect(wallOnlyRes.stats.layerSummaries.filter((l) => l.selected).map((l) => l.name)).toEqual(['A-WALL']);

		// Filter strictly to A-FURN + SITE-BOUNDARY (overrides default non-wall skip)
		const customRes = parseDxfToFloorPlan(rawDxf, { includeLayers: ['A-FURN', 'SITE-BOUNDARY'] });
		expect(customRes.stats.wallCount).toBe(3);
		expect(
			customRes.stats.layerSummaries
				.filter((l) => l.selected)
				.map((l) => l.name)
				.sort()
		).toEqual(['A-FURN', 'SITE-BOUNDARY']);
	});

	it('closes double-line 8-inch butt-jointed L-corners and 6-inch T-junctions into 2 closed rooms', () => {
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6', // meters
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// Bottom 0.20m exterior wall (butt-jointed between x=0.20 and x=10.00)
			'0', 'LINE', '8', 'A-WALL', '10', '0.20', '20', '0.00', '11', '10.00', '21', '0.00',
			'0', 'LINE', '8', 'A-WALL', '10', '0.20', '20', '0.20', '11', '10.00', '21', '0.20',
			// Top 0.20m exterior wall (butt-jointed between x=0.20 and x=10.00)
			'0', 'LINE', '8', 'A-WALL', '10', '0.20', '20', '6.00', '11', '10.00', '21', '6.00',
			'0', 'LINE', '8', 'A-WALL', '10', '0.20', '20', '6.20', '11', '10.00', '21', '6.20',
			// Left 0.20m exterior wall (butt-jointed between y=0.20 and y=6.00)
			'0', 'LINE', '8', 'A-WALL', '10', '0.00', '20', '0.20', '11', '0.00', '21', '6.00',
			'0', 'LINE', '8', 'A-WALL', '10', '0.20', '20', '0.20', '11', '0.20', '21', '6.00',
			// Right 0.20m exterior wall (butt-jointed between y=0.20 and y=6.00)
			'0', 'LINE', '8', 'A-WALL', '10', '10.00', '20', '0.20', '11', '10.00', '21', '6.00',
			'0', 'LINE', '8', 'A-WALL', '10', '10.20', '20', '0.20', '11', '10.20', '21', '6.00',
			// Interior 0.15m (6") partition stopping at inner faces y=0.20..6.00 (0.10m short of centerlines)
			'0', 'LINE', '8', 'A-WALL-INTR', '10', '5.025', '20', '0.20', '11', '5.025', '21', '6.00',
			'0', 'LINE', '8', 'A-WALL-INTR', '10', '5.175', '20', '0.20', '11', '5.175', '21', '6.00',
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\n');

		const result = parseDxfToFloorPlan(rawDxf, { name: 'Butt-Jointed L+T Plan' });
		expect(result.stats.collapsedPairs).toBe(5);
		expect(result.stats.wallCount).toBe(5);
		expect(result.stats.roomCount).toBe(2);
		expect(computePlan(result.plan).rooms.length).toBe(2);
	});

	it('re-pairs leftover exterior face spans against split interior faces across multiple passes without t/2 step break', () => {
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6', // meters
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// Continuous 10m outer wall face at y=0
			'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '11', '10', '21', '0',
			// Two split interior faces at y=0.20 (0..4m and 4..10m)
			'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0.20', '11', '4', '21', '0.20',
			'0', 'LINE', '8', 'A-WALL', '10', '4', '20', '0.20', '11', '10', '21', '0.20',
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\n');

		const result = parseDxfToFloorPlan(rawDxf);
		expect(result.stats.collapsedPairs).toBe(2);
		expect(result.stats.wallCount).toBe(1);
		const wall = result.plan.walls[0];
		expect(Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1)).toBeCloseTo(10, 2);
		expect(Math.abs(wall.y2 - wall.y1)).toBeLessThan(1e-4);
		expect(wall.thickness).toBeCloseTo(0.2, 2);
	});

	it('bridges a 0.90m collinear doorway gap into a continuous wall with door_single opening while leaving a 2.40m opening unbridged', () => {
		const buildRoomWithGap = (gapWidth: number) => {
			const leftEnd = (6 - gapWidth) / 2;
			const rightStart = leftEnd + gapWidth;
			return [
				'0', 'SECTION',
				'2', 'HEADER',
				'9', '$INSUNITS',
				'70', '6',
				'0', 'ENDSEC',
				'0', 'SECTION',
				'2', 'ENTITIES',
				// Bottom wall split by gap
				'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '11', String(leftEnd), '21', '0',
				'0', 'LINE', '8', 'A-WALL', '10', String(rightStart), '20', '0', '11', '6', '21', '0',
				// Right, top, left walls
				'0', 'LINE', '8', 'A-WALL', '10', '6', '20', '0', '11', '6', '21', '4',
				'0', 'LINE', '8', 'A-WALL', '10', '6', '20', '4', '11', '0', '21', '4',
				'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '4', '11', '0', '21', '0',
				'0', 'ENDSEC',
				'0', 'EOF'
			].join('\n');
		};

		const doorRes = parseDxfToFloorPlan(buildRoomWithGap(0.9));
		expect(doorRes.stats.bridgedDoorways).toBe(1);
		expect(doorRes.stats.wallCount).toBe(4);
		expect(doorRes.plan.openings).toHaveLength(1);
		expect(doorRes.plan.openings[0]).toMatchObject({
			kind: 'door_single',
			height: 2.032,
			sillHeight: 0,
			swingDir: 1,
			swingSide: 1
		});
		expect(doorRes.plan.openings[0].width).toBeCloseTo(0.9, 2);
		expect(doorRes.plan.openings[0].t).toBeCloseTo(0.5, 2);
		expect(doorRes.stats.roomCount).toBe(1);
		expect(computePlan(doorRes.plan).rooms.length).toBe(1);

		const wideRes = parseDxfToFloorPlan(buildRoomWithGap(2.4));
		expect(wideRes.stats.bridgedDoorways).toBe(0);
		expect(wideRes.plan.openings).toHaveLength(0);
		expect(wideRes.stats.roomCount).toBe(0);
		expect(computePlan(wideRes.plan).rooms.length).toBe(0);
	});

	it('uses alignment point (11/21) for centered TEXT and preserves Unicode room labels', () => {
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6',
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// 8m x 8m room from (2,4) to (10,12) so (0,0) is outside the bounding box margin
			'0', 'LWPOLYLINE', '8', 'A-WALL', '70', '1',
			'10', '2', '20', '4',
			'10', '10', '20', '4',
			'10', '10', '20', '12',
			'10', '2', '20', '12',
			// Centered TEXT with (10,20)=(0,0) and (11,21)=(5,8)
			'0', 'TEXT', '8', 'A-AREA',
			'10', '0', '20', '0',
			'72', '1', '73', '2',
			'11', '5', '21', '8',
			'1', 'Küche',
			// Second Unicode label (CJK)
			'0', 'TEXT', '8', 'A-AREA',
			'10', '0', '20', '0',
			'72', '1',
			'11', '8', '21', '8',
			'1', '客厅',
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\n');

		const result = parseDxfToFloorPlan(rawDxf);
		const names = result.plan.rooms.map((r) => r.name);
		expect(names).toContain('Küche');
		expect(names).toContain('客厅');
		expect(result.stats.roomLabelCount).toBe(2);
		expect(result.stats.roomCount).toBe(1);

		// Verify Küche anchor came from (5,8), which after Y-flip (-8) and shift (+1 - 2 = -1, +1 - (-12) = +13) is (4, 5)
		const kuche = result.plan.rooms.find((r) => r.name === 'Küche')!;
		expect(kuche.anchor.x).toBeCloseTo(4, 2);
		expect(kuche.anchor.y).toBeCloseTo(5, 2);
	});

	it('auto-detects metric $MEASUREMENT=1 28m building without $INSUNITS as meters and resists far-off outliers', () => {
		const rawDxf = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$MEASUREMENT',
			'70', '1', // metric, no $INSUNITS
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES',
			// 28m x 14m building with 11 segments (22 coordinate samples)
			'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '11', '7', '21', '0',
			'0', 'LINE', '8', 'A-WALL', '10', '7', '20', '0', '11', '14', '21', '0',
			'0', 'LINE', '8', 'A-WALL', '10', '14', '20', '0', '11', '21', '21', '0',
			'0', 'LINE', '8', 'A-WALL', '10', '21', '20', '0', '11', '28', '21', '0',
			'0', 'LINE', '8', 'A-WALL', '10', '28', '20', '0', '11', '28', '21', '14',
			'0', 'LINE', '8', 'A-WALL', '10', '28', '20', '14', '11', '21', '21', '14',
			'0', 'LINE', '8', 'A-WALL', '10', '21', '20', '14', '11', '14', '21', '14',
			'0', 'LINE', '8', 'A-WALL', '10', '14', '20', '14', '11', '7', '21', '14',
			'0', 'LINE', '8', 'A-WALL', '10', '7', '20', '14', '11', '0', '21', '14',
			'0', 'LINE', '8', 'A-WALL', '10', '0', '20', '14', '11', '0', '21', '0',
			'0', 'LINE', '8', 'A-WALL-INTR', '10', '14', '20', '0', '11', '14', '21', '14',
			// Stray far-off titleblock/origin outlier at 50,000
			'0', 'LINE', '8', 'A-WALL', '10', '50000', '20', '50000', '11', '50005', '21', '50000',
			'0', 'ENDSEC',
			'0', 'EOF'
		].join('\n');

		const result = parseDxfToFloorPlan(rawDxf);
		expect(result.stats.detectedUnit).toBe('meters');
		expect(result.plan.units).toBe('metric');
		expect(result.stats.roomCount).toBe(2);
	});

	it('bridges 120 collinear 0.90m doorway gaps (240 wall segments) well under 500ms', () => {
		const lines: string[] = [
			'0', 'SECTION',
			'2', 'HEADER',
			'9', '$INSUNITS',
			'70', '6', // meters
			'0', 'ENDSEC',
			'0', 'SECTION',
			'2', 'ENTITIES'
		];
		for (let i = 0; i < 120; i++) {
			const y = i * 3;
			// Left wall segment (0..2.0m) + 0.90m doorway gap + right wall segment (2.9..4.9m)
			lines.push(
				'0', 'LINE', '8', 'A-WALL', '10', '0', '20', String(y), '11', '2', '21', String(y),
				'0', 'LINE', '8', 'A-WALL', '10', '2.9', '20', String(y), '11', '4.9', '21', String(y)
			);
		}
		lines.push('0', 'ENDSEC', '0', 'EOF');

		const start = performance.now();
		const res = parseDxfToFloorPlan(lines.join('\n'), { name: '120 Doorway Perf Test' });
		const elapsedMs = performance.now() - start;

		expect(res.stats.bridgedDoorways).toBeGreaterThanOrEqual(100);
		expect(res.stats.bridgedDoorways).toBe(120);
		expect(res.stats.wallCount).toBe(120);
		expect(res.plan.openings).toHaveLength(120);
		expect(elapsedMs).toBeLessThan(500);
	});
});

describe('v1.2 Electrical & MEP Symbols and New ADU Templates', () => {
	it('registers Electrical & MEP category with all 10 symbols and routes DXF export to A-ELEC / A-PLMB', () => {
		expect(SYMBOL_CATEGORIES).toContain('Electrical & MEP');
		const mepIds = [
			'elec_duplex_outlet',
			'elec_gfci_outlet',
			'elec_switch',
			'elec_recessed_light',
			'elec_ceiling_fan',
			'elec_smoke_detector',
			'elec_panel_200a',
			'mep_water_heater',
			'mep_minisplit',
			'mep_floor_drain'
		];
		for (const id of mepIds) {
			const sym = getSymbolById(id);
			expect(sym, `missing symbol ${id}`).toBeDefined();
			expect(sym!.category).toBe('Electrical & MEP');
			expect(sym!.svgPath.length).toBeGreaterThan(10);
		}
		expect(ARCHITECTURAL_SYMBOLS.filter((s) => s.category === 'Electrical & MEP')).toHaveLength(10);

		// Verify DXF exporter emits A-ELEC and A-PLMB layers for elec_ / mep_ fixtures
		const adu2br = STARTER_TEMPLATES.find((t) => t.id === 'adu-2br-960')!.build();
		const dxf = compilePlanToDxf(adu2br, computePlan(adu2br));
		expect(dxf).toContain('A-ELEC');
		expect(dxf).toContain('A-PLMB');
	});

	it('builds valid garage-conversion-adu and adu-2br-960 templates with detected rooms', () => {
		const garageTpl = STARTER_TEMPLATES.find((t) => t.id === 'garage-conversion-adu');
		const adu2brTpl = STARTER_TEMPLATES.find((t) => t.id === 'adu-2br-960');
		expect(garageTpl).toBeDefined();
		expect(adu2brTpl).toBeDefined();

		const garageComputed = computePlan(garageTpl!.build());
		expect(garageComputed.rooms.length).toBe(2);
		expect(garageComputed.takeoff.totalNetAreaSqM * 10.7639).toBeGreaterThan(400);
		expect(garageComputed.takeoff.totalNetAreaSqM * 10.7639).toBeLessThan(480);

		const adu2brComputed = computePlan(adu2brTpl!.build());
		expect(adu2brComputed.rooms.length).toBe(6);
		expect(adu2brComputed.takeoff.totalNetAreaSqM * 10.7639).toBeGreaterThan(900);
		expect(adu2brComputed.takeoff.totalNetAreaSqM * 10.7639).toBeLessThan(1000);
	});
});
