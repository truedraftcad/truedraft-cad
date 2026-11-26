import { getSymbolById } from './symbols';
import {
	DEFAULT_LAYERS,
	METERS_PER_FOOT,
	type CustomDimension,
	type Fixture,
	type FloorMaterial,
	type FloorPlan,
	type Opening,
	type OpeningKind,
	type RoomOverride,
	type Wall
} from './types';

const FT = METERS_PER_FOOT;
const EXT_THICK = 0.1524; // 6"
const INT_THICK = 0.1143; // 4.5"
const WALL_H = 2.7432; // 9'-0"

function ft(n: number): number {
	return n * FT;
}

function makeWall(
	id: string,
	x1Ft: number,
	y1Ft: number,
	x2Ft: number,
	y2Ft: number,
	exterior = false
): Wall {
	return {
		id,
		x1: ft(x1Ft),
		y1: ft(y1Ft),
		x2: ft(x2Ft),
		y2: ft(y2Ft),
		thickness: exterior ? EXT_THICK : INT_THICK,
		height: WALL_H,
		exterior,
		material: 'drywall'
	};
}

function makeOpening(
	id: string,
	wallId: string,
	kind: OpeningKind,
	t: number,
	widthFt: number,
	opts?: { heightFt?: number; sillFt?: number; swingDir?: 1 | -1; swingSide?: 1 | -1; tag?: string }
): Opening {
	const isWindow = kind.startsWith('window_');
	return {
		id,
		wallId,
		kind,
		t,
		width: ft(widthFt),
		height: ft(opts?.heightFt ?? (isWindow ? 4.5 : 6.833)),
		sillHeight: ft(opts?.sillFt ?? (isWindow ? 3 : 0)),
		swingDir: opts?.swingDir ?? 1,
		swingSide: opts?.swingSide ?? 1,
		tag: opts?.tag
	};
}

function makeFixture(
	id: string,
	symbolId: string,
	xFt: number,
	yFt: number,
	rotationDeg = 0
): Fixture {
	const sym = getSymbolById(symbolId);
	return {
		id,
		symbolId,
		x: ft(xFt),
		y: ft(yFt),
		rotationDeg,
		width: sym?.defaultWidth ?? 0.9,
		depth: sym?.defaultDepth ?? 0.9,
		height: sym?.defaultHeight ?? 0.9,
		elevation: sym?.defaultElevation
	};
}

function makeRoom(
	key: string,
	anchorXFt: number,
	anchorYFt: number,
	name: string,
	floorMaterial: FloorMaterial
): RoomOverride {
	return {
		centroidKey: key,
		anchor: { x: ft(anchorXFt), y: ft(anchorYFt) },
		name,
		floorMaterial
	};
}

function makeDim(
	id: string,
	x1Ft: number,
	y1Ft: number,
	x2Ft: number,
	y2Ft: number,
	offsetFt: number
): CustomDimension {
	return {
		id,
		x1: ft(x1Ft),
		y1: ft(y1Ft),
		x2: ft(x2Ft),
		y2: ft(y2Ft),
		offset: ft(offsetFt)
	};
}

export function createBlankPlan(name = 'Untitled Floor Plan'): FloorPlan {
	const today = new Date().toISOString().slice(0, 10);
	return {
		version: 1,
		id: `plan_${Date.now().toString(36)}`,
		name,
		units: 'imperial',
		scale: '1/4"=1\'',
		sheetSize: 'tabloid',
		projectMeta: {
			address: '',
			clientName: '',
			drawnBy: 'TrueDraft CAD',
			firmName: '',
			sheetNumber: 'A1.0',
			revision: 'Rev 0',
			date: today,
			notes: 'All dimensions to wall centerlines unless noted. Verify field conditions prior to construction.',
			northAngleDeg: 0
		},
		walls: [],
		openings: [],
		fixtures: [],
		rooms: [],
		dimensions: [],
		annotations: [],
		underlay: null,
		layers: { ...DEFAULT_LAYERS }
	};
}

// ======================== TEMPLATE 1: 2-BR CRAFTSMAN COTTAGE ========================

function buildCraftsman2BR(): FloorPlan {
	const plan = createBlankPlan('2-Bedroom Craftsman Cottage');
	plan.id = 'tpl_craftsman_2br';
	plan.projectMeta.sheetNumber = 'A1.1';
	plan.projectMeta.notes = '2-Bedroom Craftsman Cottage — approx. 1,176 sq ft net living area.';

	plan.walls = [
		// Exterior perimeter (42' x 28')
		makeWall('w_ext_n', 0, 0, 42, 0, true),
		makeWall('w_ext_e', 42, 0, 42, 28, true),
		makeWall('w_ext_s', 42, 28, 0, 28, true),
		makeWall('w_ext_w', 0, 28, 0, 0, true),
		// Main horizontal spine at y = 14
		makeWall('w_int_spine', 0, 14, 42, 14, false),
		// Living / Kitchen divider (x = 18, y: 0..14)
		makeWall('w_int_lk', 18, 0, 18, 14, false),
		// Primary Bed east wall (x = 14, y: 14..28)
		makeWall('w_int_pb_e', 14, 14, 14, 28, false),
		// Hallway south wall (y = 18, x: 14..28)
		makeWall('w_int_hall_s', 14, 18, 28, 18, false),
		// Bath divider (x = 22, y: 18..28)
		makeWall('w_int_baths', 22, 18, 22, 28, false),
		// Bedroom 2 west wall (x = 28, y: 14..28)
		makeWall('w_int_b2_w', 28, 14, 28, 28, false),
		// Bedroom 2 closet wall (y = 25, x: 28..42)
		makeWall('w_int_closet', 28, 25, 42, 25, false)
	];

	plan.openings = [
		// Doors
		makeOpening('op_d1', 'w_ext_n', 'door_single', 0.12, 3.0, { tag: 'D1' }),
		makeOpening('op_d2', 'w_int_lk', 'opening_arch', 0.5, 8.0, { tag: 'D2' }),
		makeOpening('op_d3', 'w_int_spine', 'opening_arch', 0.5, 4.0, { tag: 'D3' }),
		makeOpening('op_d4', 'w_int_pb_e', 'door_single', 0.16, 2.67, { tag: 'D4' }),
		makeOpening('op_d5', 'w_int_pb_e', 'door_pocket', 0.65, 2.5, { tag: 'D5' }),
		makeOpening('op_d6', 'w_int_hall_s', 'door_single', 0.78, 2.5, { tag: 'D6' }),
		makeOpening('op_d7', 'w_int_b2_w', 'door_single', 0.16, 2.67, { tag: 'D7' }),
		makeOpening('op_d8', 'w_int_closet', 'door_bifold', 0.5, 5.0, { tag: 'D8' }),
		makeOpening('op_d9', 'w_ext_e', 'door_sliding', 0.28, 6.0, { tag: 'D9' }),
		// Windows
		makeOpening('op_w1', 'w_ext_n', 'window_picture', 0.3, 5.0, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_n', 'window_double', 0.68, 4.0, { tag: 'W2' }),
		makeOpening('op_w3', 'w_ext_w', 'window_double', 0.25, 4.0, { tag: 'W3' }),
		makeOpening('op_w4', 'w_ext_w', 'window_double', 0.75, 4.0, { tag: 'W4' }),
		makeOpening('op_w5', 'w_ext_s', 'window_double', 0.18, 4.0, { tag: 'W5' }),
		makeOpening('op_w6', 'w_ext_e', 'window_double', 0.7, 4.0, { tag: 'W6' })
	];

	plan.fixtures = [
		// Living Room
		makeFixture('fx_sofa', 'sofa_3seat', 9, 9.5, 180),
		makeFixture('fx_ctable', 'coffee_table', 9, 6.5, 0),
		makeFixture('fx_chair', 'armchair', 3.5, 7, 90),
		makeFixture('fx_fp', 'fireplace', 9, 1.4, 0),
		// Kitchen & Dining
		makeFixture('fx_sink', 'kitchen_sink_double', 28.5, 1.3, 0),
		makeFixture('fx_dw', 'dishwasher', 31.2, 1.3, 0),
		makeFixture('fx_range', 'range_30', 24, 1.4, 0),
		makeFixture('fx_fridge', 'fridge_36', 20.5, 1.6, 0),
		makeFixture('fx_island', 'island_6ft', 26, 6.5, 0),
		makeFixture('fx_dining', 'dining_table_6', 36, 7, 90),
		// Primary Bedroom
		makeFixture('fx_bed1', 'bed_queen', 6.5, 21, 90),
		makeFixture('fx_ns1', 'nightstand', 2.2, 17, 90),
		makeFixture('fx_ns2', 'nightstand', 2.2, 25, 90),
		makeFixture('fx_dress1', 'dresser_6drawer', 10.5, 15.5, 0),
		// Primary Bath
		makeFixture('fx_van1', 'vanity_double_60', 18, 19.3, 0),
		makeFixture('fx_shw1', 'shower_60x36', 18, 26.2, 0),
		makeFixture('fx_wc1', 'toilet', 15.5, 22.8, 90),
		// Hall Bath
		makeFixture('fx_tub2', 'bathtub_60', 25, 26.2, 0),
		makeFixture('fx_van2', 'vanity_single_36', 25, 19.3, 0),
		makeFixture('fx_wc2', 'toilet', 23.4, 22.5, 90),
		// Bedroom 2
		makeFixture('fx_bed2', 'bed_full', 36, 19.5, 270),
		makeFixture('fx_ns3', 'nightstand', 40, 15.8, 270)
	];

	plan.rooms = [
		makeRoom('living', 9, 7, 'Living Room', 'hardwood'),
		makeRoom('kitchen', 30, 7, 'Kitchen & Dining', 'hardwood'),
		makeRoom('hall', 21, 16, 'Hallway', 'hardwood'),
		makeRoom('primary_bed', 7, 21, 'Primary Bedroom', 'carpet'),
		makeRoom('primary_bath', 18, 23, 'Primary Bath', 'tile'),
		makeRoom('hall_bath', 25, 23, 'Hall Bath', 'tile'),
		makeRoom('bed2', 35, 19.5, 'Bedroom 2', 'carpet'),
		makeRoom('closet2', 35, 26.5, 'Walk-In Closet', 'carpet')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 42, 0, -2.5),
		makeDim('dim_w', 0, 0, 0, 28, -2.5)
	];

	return plan;
}

// ======================== TEMPLATE 2: MODERN KITCHEN REMODEL ========================

function buildKitchenRemodel(): FloorPlan {
	const plan = createBlankPlan('Modern Kitchen & Island Remodel');
	plan.id = 'tpl_kitchen_remodel';
	plan.projectMeta.sheetNumber = 'A1.2';
	plan.projectMeta.notes = 'Kitchen & Island Remodel — 338 sq ft total footprint.';

	plan.walls = [
		// Exterior (26' x 13')
		makeWall('w_ext_n', 0, 0, 26, 0, true),
		makeWall('w_ext_e', 26, 0, 26, 13, true),
		makeWall('w_ext_s', 26, 13, 0, 13, true),
		makeWall('w_ext_w', 0, 13, 0, 0, true),
		// Pantry / Coffee Bar divider from Main Kitchen (x = 6)
		makeWall('w_int_pantry_e', 6, 0, 6, 13, false),
		// Pantry / Coffee Bar horizontal divider (y = 7, x: 0..6)
		makeWall('w_int_pantry_s', 0, 7, 6, 7, false),
		// Kitchen / Breakfast Nook cased opening wall (x = 19)
		makeWall('w_int_nook_w', 19, 0, 19, 13, false)
	];

	plan.openings = [
		makeOpening('op_d1', 'w_int_pantry_e', 'door_pocket', 0.28, 2.5, { tag: 'D1' }),
		makeOpening('op_d2', 'w_int_pantry_e', 'opening_arch', 0.77, 4.0, { tag: 'D2' }),
		makeOpening('op_d3', 'w_int_nook_w', 'opening_arch', 0.5, 9.0, { tag: 'D3' }),
		makeOpening('op_d4', 'w_ext_s', 'door_sliding', 0.85, 5.0, { tag: 'D4' }),
		makeOpening('op_w1', 'w_ext_n', 'window_double', 0.5, 5.0, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_e', 'window_picture', 0.5, 6.0, { tag: 'W2' })
	];

	plan.fixtures = [
		// Main Kitchen L-perimeter
		makeFixture('fx_corner', 'cabinet_corner', 7.8, 1.8, 0),
		makeFixture('fx_sink', 'kitchen_sink_double', 12.5, 1.3, 0),
		makeFixture('fx_dw', 'dishwasher', 15.2, 1.3, 0),
		makeFixture('fx_cab1', 'cabinet_base_36', 17.5, 1.3, 0),
		makeFixture('fx_range', 'range_36', 7.4, 5.5, 90),
		makeFixture('fx_fridge', 'fridge_36', 7.5, 9.5, 90),
		// 8ft Island + Bar Stools
		makeFixture('fx_island', 'island_8ft', 13.5, 7.5, 0),
		makeFixture('fx_stool1', 'bar_stool', 11.2, 10.2, 0),
		makeFixture('fx_stool2', 'bar_stool', 13.5, 10.2, 0),
		makeFixture('fx_stool3', 'bar_stool', 15.8, 10.2, 0),
		// Pantry & Bar
		makeFixture('fx_pan1', 'pantry_cabinet', 1.5, 2.2, 90),
		makeFixture('fx_pan2', 'pantry_cabinet', 1.5, 5.0, 90),
		makeFixture('fx_barcab', 'cabinet_base_36', 3.0, 11.6, 180),
		// Breakfast Nook
		makeFixture('fx_nook_tbl', 'dining_table_round', 22.5, 6.5, 0)
	];

	plan.rooms = [
		makeRoom('pantry', 3, 3.5, 'Walk-In Pantry', 'tile'),
		makeRoom('coffee', 3, 10, 'Butler Pantry', 'tile'),
		makeRoom('kitchen', 12.5, 6.5, 'Main Kitchen', 'hardwood'),
		makeRoom('nook', 22.5, 6.5, 'Breakfast Nook', 'hardwood')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 26, 0, -2.0),
		makeDim('dim_w', 0, 0, 0, 13, -2.0)
	];

	return plan;
}

// ======================== TEMPLATE 3: PRIMARY BATHROOM SUITE ========================

function buildPrimaryBath(): FloorPlan {
	const plan = createBlankPlan('Primary Bathroom Suite');
	plan.id = 'tpl_primary_bath';
	plan.projectMeta.sheetNumber = 'A1.3';
	plan.projectMeta.notes = 'Primary Bathroom Suite — 168 sq ft with wet-zone shower & water closet.';

	plan.walls = [
		// Exterior (16' x 10.5')
		makeWall('w_ext_n', 0, 0, 16, 0, true),
		makeWall('w_ext_e', 16, 0, 16, 10.5, true),
		makeWall('w_ext_s', 16, 10.5, 0, 10.5, true),
		makeWall('w_ext_w', 0, 10.5, 0, 0, true),
		// Walk-In Closet east wall (x = 4.5)
		makeWall('w_int_wic', 4.5, 0, 4.5, 10.5, false),
		// Wet zone west wall (x = 12.5)
		makeWall('w_int_wet', 12.5, 0, 12.5, 10.5, false),
		// Shower / Water Closet divider (y = 5.5, x: 12.5..16)
		makeWall('w_int_wc_n', 12.5, 5.5, 16, 5.5, false)
	];

	plan.openings = [
		makeOpening('op_d1', 'w_ext_s', 'door_single', 0.45, 2.67, { tag: 'D1' }),
		makeOpening('op_d2', 'w_int_wic', 'door_pocket', 0.5, 2.5, { tag: 'D2' }),
		makeOpening('op_d3', 'w_int_wet', 'door_single', 0.26, 2.33, { tag: 'D3' }),
		makeOpening('op_d4', 'w_int_wet', 'door_pocket', 0.76, 2.33, { tag: 'D4' }),
		makeOpening('op_w1', 'w_ext_n', 'window_casement', 0.52, 4.0, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_e', 'window_casement', 0.75, 2.5, { tag: 'W2' })
	];

	plan.fixtures = [
		makeFixture('fx_vanity', 'vanity_double_72', 8.5, 1.3, 0),
		makeFixture('fx_tub', 'freestanding_tub', 8.5, 8.2, 0),
		makeFixture('fx_linen', 'linen_tower', 5.6, 8.8, 90),
		makeFixture('fx_shower', 'shower_36x36', 14.2, 2.7, 0),
		makeFixture('fx_toilet', 'toilet', 14.5, 8.2, 270),
		makeFixture('fx_ward', 'wardrobe', 1.3, 5.2, 90)
	];

	plan.rooms = [
		makeRoom('wic', 2.25, 5.25, 'Walk-In Closet', 'carpet'),
		makeRoom('main_bath', 8.5, 5.25, 'Primary Bath', 'tile'),
		makeRoom('shower', 14.25, 2.75, 'Walk-In Shower', 'tile'),
		makeRoom('wc', 14.25, 8, 'Water Closet', 'tile')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 16, 0, -1.8),
		makeDim('dim_w', 0, 0, 0, 10.5, -1.8)
	];

	return plan;
}

// ======================== TEMPLATE 4: BACKYARD ADU STUDIO ========================

function buildBackyardADU(): FloorPlan {
	const plan = createBlankPlan('Backyard ADU Studio');
	plan.id = 'tpl_backyard_adu';
	plan.projectMeta.sheetNumber = 'A1.4';
	plan.projectMeta.notes = 'Detached Backyard ADU Studio — 540 sq ft.';

	plan.walls = [
		// Exterior (30' x 18')
		makeWall('w_ext_n', 0, 0, 30, 0, true),
		makeWall('w_ext_e', 30, 0, 30, 18, true),
		makeWall('w_ext_s', 30, 18, 0, 18, true),
		makeWall('w_ext_w', 0, 18, 0, 0, true),
		// Studio / Service vertical wall (x = 18)
		makeWall('w_int_mid', 18, 0, 18, 18, false),
		// Kitchenette / Bath horizontal wall (y = 9, x: 18..30)
		makeWall('w_int_kb', 18, 9, 30, 9, false),
		// Bath / Laundry divider (x = 26, y: 9..18)
		makeWall('w_int_bl', 26, 9, 26, 18, false)
	];

	plan.openings = [
		makeOpening('op_d1', 'w_ext_s', 'door_sliding', 0.68, 6.0, { tag: 'D1' }),
		makeOpening('op_d2', 'w_int_mid', 'opening_arch', 0.25, 6.0, { tag: 'D2' }),
		makeOpening('op_d3', 'w_int_mid', 'door_single', 0.72, 2.5, { tag: 'D3' }),
		makeOpening('op_d4', 'w_int_kb', 'door_bifold', 0.83, 3.0, { tag: 'D4' }),
		makeOpening('op_w1', 'w_ext_n', 'window_picture', 0.3, 5.0, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_w', 'window_double', 0.5, 4.0, { tag: 'W2' }),
		makeOpening('op_w3', 'w_ext_e', 'window_double', 0.25, 3.5, { tag: 'W3' })
	];

	plan.fixtures = [
		// Studio Living / Sleeping
		makeFixture('fx_bed', 'bed_queen', 5, 5, 90),
		makeFixture('fx_ns', 'nightstand', 1.8, 1.8, 90),
		makeFixture('fx_sofa', 'sofa_loveseat', 11, 13.5, 180),
		makeFixture('fx_ct', 'coffee_table', 11, 10.5, 0),
		makeFixture('fx_desk', 'desk_60', 4, 15.5, 180),
		makeFixture('fx_ochair', 'office_chair', 4, 13.2, 0),
		// Kitchenette
		makeFixture('fx_ksink', 'kitchen_sink_single', 23, 1.3, 0),
		makeFixture('fx_krange', 'range_30', 26, 1.4, 0),
		makeFixture('fx_kfridge', 'fridge_30', 28.5, 1.6, 0),
		makeFixture('fx_ktbl', 'dining_table_round', 24, 5.8, 0),
		// Full Bath
		makeFixture('fx_shw', 'shower_60x36', 22, 16.2, 0),
		makeFixture('fx_van', 'vanity_single_36', 22, 10.3, 0),
		makeFixture('fx_wc', 'toilet', 19.5, 13.5, 90),
		// Laundry Closet
		makeFixture('fx_wash', 'washer', 28, 11.5, 270),
		makeFixture('fx_dry', 'dryer', 28, 14.2, 270),
		makeFixture('fx_wh', 'water_heater', 28, 16.6, 0)
	];

	plan.rooms = [
		makeRoom('studio', 9, 9, 'Living & Sleeping Studio', 'hardwood'),
		makeRoom('kitchenette', 24, 4.5, 'Kitchenette', 'tile'),
		makeRoom('bath', 22, 13.5, 'Full Bath', 'tile'),
		makeRoom('laundry', 28, 13.5, 'Laundry Closet', 'tile')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 30, 0, -2.0),
		makeDim('dim_w', 0, 0, 0, 18, -2.0)
	];

	return plan;
}

// ======================== TEMPLATE 5: 3-BEDROOM RANCH HOME ========================

function buildRanch3BR(): FloorPlan {
	const plan = createBlankPlan('3-Bedroom Ranch Home');
	plan.id = 'tpl_ranch_3br';
	plan.projectMeta.sheetNumber = 'A1.5';
	plan.projectMeta.notes = 'Single-Story 3-Bedroom Ranch Home with 2-Car Garage — 1,740 sq ft.';

	plan.walls = [
		// Exterior perimeter (58' x 30')
		makeWall('w_ext_n', 0, 0, 58, 0, true),
		makeWall('w_ext_e', 58, 0, 58, 30, true),
		makeWall('w_ext_s', 58, 30, 0, 30, true),
		makeWall('w_ext_w', 0, 30, 0, 0, true),
		// Left wing vertical wall (x = 14)
		makeWall('w_int_left', 14, 0, 14, 30, false),
		// Primary Suite / Bath divider (y = 13, x: 0..14)
		makeWall('w_int_pb_n', 0, 13, 14, 13, false),
		// Primary Bath / Bed 2 divider (y = 20, x: 0..14)
		makeWall('w_int_pb_s', 0, 20, 14, 20, false),
		// Great Room / South service spine (y = 16, x: 14..38)
		makeWall('w_int_gr_s', 14, 16, 38, 16, false),
		// Kitchen / Hall Bath-Laundry divider (x = 26, y: 16..30)
		makeWall('w_int_kit_e', 26, 16, 26, 30, false),
		// Hall Bath / Laundry divider (y = 24, x: 26..38)
		makeWall('w_int_hb_s', 26, 24, 38, 24, false),
		// Garage & Bed 3 west wall (x = 38)
		makeWall('w_int_gar_w', 38, 0, 38, 30, false),
		// Garage / Bed 3 horizontal wall (y = 20, x: 38..58)
		makeWall('w_int_gar_s', 38, 20, 58, 20, false)
	];

	plan.openings = [
		// Doors
		makeOpening('op_d1', 'w_ext_n', 'door_single', 0.44, 3.0, { tag: 'D1' }),
		makeOpening('op_d2', 'w_ext_n', 'door_double', 0.83, 16.0, { heightFt: 7.0, tag: 'D2' }),
		makeOpening('op_d3', 'w_int_left', 'door_single', 0.25, 2.67, { tag: 'D3' }),
		makeOpening('op_d4', 'w_int_pb_n', 'door_pocket', 0.72, 2.5, { tag: 'D4' }),
		makeOpening('op_d5', 'w_int_left', 'door_single', 0.8, 2.67, { tag: 'D5' }),
		makeOpening('op_d6', 'w_int_gr_s', 'opening_arch', 0.25, 8.0, { tag: 'D6' }),
		makeOpening('op_d7', 'w_int_gr_s', 'door_single', 0.75, 2.5, { tag: 'D7' }),
		makeOpening('op_d8', 'w_int_kit_e', 'door_single', 0.78, 2.5, { tag: 'D8' }),
		makeOpening('op_d9', 'w_int_gar_w', 'door_single', 0.5, 2.67, { tag: 'D9' }),
		makeOpening('op_d10', 'w_int_gar_w', 'door_single', 0.82, 2.67, { tag: 'D10' }),
		// Windows
		makeOpening('op_w1', 'w_ext_n', 'window_double', 0.12, 4.5, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_n', 'window_picture', 0.34, 6.0, { tag: 'W2' }),
		makeOpening('op_w3', 'w_ext_w', 'window_double', 0.22, 4.0, { tag: 'W3' }),
		makeOpening('op_w4', 'w_ext_w', 'window_double', 0.83, 4.0, { tag: 'W4' }),
		makeOpening('op_w5', 'w_ext_s', 'window_double', 0.34, 4.5, { tag: 'W5' }),
		makeOpening('op_w6', 'w_ext_s', 'window_double', 0.82, 4.5, { tag: 'W6' })
	];

	plan.fixtures = [
		// Primary Suite & Bath
		makeFixture('fx_king', 'bed_king', 6.5, 6.5, 90),
		makeFixture('fx_pvan', 'vanity_double_60', 6, 14.3, 0),
		makeFixture('fx_pshw', 'shower_60x36', 2.8, 18.2, 0),
		makeFixture('fx_pwc', 'toilet', 12, 16.5, 270),
		// Bedroom 2
		makeFixture('fx_bed2', 'bed_queen', 6, 25, 90),
		// Great Room
		makeFixture('fx_sec', 'sofa_sectional_l', 25, 9, 180),
		makeFixture('fx_fp', 'fireplace', 26, 1.4, 0),
		makeFixture('fx_dtbl', 'dining_table_8', 33, 8, 90),
		// Kitchen
		makeFixture('fx_ksink', 'kitchen_sink_double', 20, 28.7, 180),
		makeFixture('fx_krange', 'range_36', 15.5, 23, 90),
		makeFixture('fx_kfridge', 'fridge_36', 15.6, 19, 90),
		makeFixture('fx_island', 'island_6ft', 21, 22, 90),
		// Hall Bath & Laundry
		makeFixture('fx_htub', 'bathtub_60', 32, 22.3, 0),
		makeFixture('fx_hvan', 'vanity_single_36', 32, 17.3, 0),
		makeFixture('fx_hwc', 'toilet', 27.6, 20, 90),
		makeFixture('fx_wash', 'washer', 30, 28.4, 180),
		makeFixture('fx_dry', 'dryer', 32.8, 28.4, 180),
		makeFixture('fx_hvac', 'hvac_unit', 36, 28.2, 0),
		// 2-Car Garage
		makeFixture('fx_car1', 'car_sedan', 44, 10, 0),
		makeFixture('fx_car2', 'car_suv', 52, 10, 0),
		makeFixture('fx_wb', 'workbench', 48, 18.4, 180),
		// Bedroom 3
		makeFixture('fx_bed3', 'bed_queen', 49, 25, 180),
		makeFixture('fx_dress3', 'dresser_6drawer', 41.5, 22, 90)
	];

	plan.rooms = [
		makeRoom('primary_suite', 7, 6.5, 'Primary Suite', 'carpet'),
		makeRoom('primary_bath', 7, 16.5, 'Primary Bath', 'tile'),
		makeRoom('bed2', 7, 25, 'Bedroom 2', 'carpet'),
		makeRoom('great_room', 26, 8, 'Great Room', 'hardwood'),
		makeRoom('kitchen', 20, 23, 'Kitchen', 'hardwood'),
		makeRoom('hall_bath', 32, 20, 'Hall Bath', 'tile'),
		makeRoom('laundry', 32, 27, 'Laundry', 'tile'),
		makeRoom('garage', 48, 10, '2-Car Garage', 'concrete'),
		makeRoom('bed3', 48, 25, 'Bedroom 3', 'carpet')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 58, 0, -2.5),
		makeDim('dim_w', 0, 0, 0, 30, -2.5)
	];

	return plan;
}

// ======================== TEMPLATE 6: OPEN STUDIO / SMALL OFFICE ========================

function buildStudioOffice(): FloorPlan {
	const plan = createBlankPlan('Open Studio / Small Office');
	plan.id = 'tpl_studio_office';
	plan.projectMeta.sheetNumber = 'A1.6';
	plan.projectMeta.notes = 'Open Studio & Small Office Suite — 1,250 sq ft.';

	plan.walls = [
		// Exterior (50' x 25')
		makeWall('w_ext_n', 0, 0, 50, 0, true),
		makeWall('w_ext_e', 50, 0, 50, 25, true),
		makeWall('w_ext_s', 50, 25, 0, 25, true),
		makeWall('w_ext_w', 0, 25, 0, 0, true),
		// Open Workspace east wall (x = 30)
		makeWall('w_int_ws_e', 30, 0, 30, 25, false),
		// Conference / Reception-Kitchenette horizontal wall (y = 13, x: 30..50)
		makeWall('w_int_conf_s', 30, 13, 50, 13, false),
		// Reception / Service vertical wall (x = 40, y: 13..25)
		makeWall('w_int_rec_e', 40, 13, 40, 25, false),
		// Kitchenette / Restroom horizontal wall (y = 19, x: 40..50)
		makeWall('w_int_kr', 40, 19, 50, 19, false)
	];

	plan.openings = [
		// Doors
		makeOpening('op_d1', 'w_ext_s', 'door_double', 0.3, 5.0, { tag: 'D1' }),
		makeOpening('op_d2', 'w_int_ws_e', 'door_double', 0.26, 5.0, { tag: 'D2' }),
		makeOpening('op_d3', 'w_int_ws_e', 'opening_arch', 0.76, 6.0, { tag: 'D3' }),
		makeOpening('op_d4', 'w_int_rec_e', 'opening_arch', 0.25, 4.0, { tag: 'D4' }),
		makeOpening('op_d5', 'w_int_rec_e', 'door_single', 0.75, 2.67, { tag: 'D5' }),
		// Windows
		makeOpening('op_w1', 'w_ext_n', 'window_picture', 0.2, 8.0, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_n', 'window_picture', 0.45, 8.0, { tag: 'W2' }),
		makeOpening('op_w3', 'w_ext_n', 'window_picture', 0.8, 10.0, { tag: 'W3' }),
		makeOpening('op_w4', 'w_ext_w', 'window_picture', 0.5, 8.0, { tag: 'W4' })
	];

	plan.fixtures = [
		// Open Workspace
		makeFixture('fx_d1', 'desk_60', 8, 6, 0),
		makeFixture('fx_c1', 'office_chair', 8, 8.6, 180),
		makeFixture('fx_d2', 'desk_60', 18, 6, 0),
		makeFixture('fx_c2', 'office_chair', 18, 8.6, 180),
		makeFixture('fx_d3', 'desk_60', 8, 16, 180),
		makeFixture('fx_c3', 'office_chair', 8, 13.4, 0),
		makeFixture('fx_d4', 'desk_l_shape', 20, 17, 0),
		makeFixture('fx_c4', 'office_chair', 19, 19.2, 180),
		makeFixture('fx_book', 'bookshelf', 1.2, 12, 90),
		makeFixture('fx_plant', 'potted_plant', 27.5, 22.5, 0),
		// Conference Room
		makeFixture('fx_conf', 'conference_table', 40, 6.5, 0),
		// Reception
		makeFixture('fx_rec_desk', 'desk_60', 35, 16, 180),
		makeFixture('fx_rec_sofa', 'sofa_loveseat', 35, 22.5, 180),
		// Kitchenette
		makeFixture('fx_ksink', 'kitchen_sink_single', 45, 14.3, 0),
		makeFixture('fx_kfridge', 'fridge_30', 48.2, 14.6, 0),
		makeFixture('fx_kcab', 'cabinet_base_36', 42, 14.3, 0),
		// Restroom
		makeFixture('fx_wc', 'toilet', 48, 22.5, 270),
		makeFixture('fx_sink', 'pedestal_sink', 44, 20.2, 0)
	];

	plan.rooms = [
		makeRoom('workspace', 15, 12.5, 'Open Workspace', 'concrete'),
		makeRoom('conference', 40, 6.5, 'Glass Conference Room', 'carpet'),
		makeRoom('reception', 35, 19, 'Reception', 'hardwood'),
		makeRoom('kitchenette', 45, 16, 'Kitchenette', 'tile'),
		makeRoom('restroom', 45, 22, 'Restroom', 'tile')
	];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 50, 0, -2.5),
		makeDim('dim_w', 0, 0, 0, 25, -2.5)
	];

	return plan;
}

// ======================== TEMPLATE 7: LIVING & DINING ROOM LAYOUT ========================

function buildLivingRoom(): FloorPlan {
	const plan = createBlankPlan('Living & Dining Room Layout');
	plan.id = 'tpl_living_room';
	plan.projectMeta.sheetNumber = 'A1.7';
	plan.projectMeta.notes = 'Open Living & Dining Room Layout (22ft x 16ft, approx. 352 sq ft).';

	plan.walls = [
		// Exterior perimeter (22' x 16')
		makeWall('w_ext_n', 0, 0, 22, 0, true),
		makeWall('w_ext_e', 22, 0, 22, 16, true),
		makeWall('w_ext_s', 22, 16, 0, 16, true),
		makeWall('w_ext_w', 0, 16, 0, 0, true)
	];

	plan.openings = [
		// Entry door & sliding patio door
		makeOpening('op_d1', 'w_ext_s', 'door_single', 0.86, 3.0, { tag: 'D1' }),
		makeOpening('op_d2', 'w_ext_n', 'door_sliding', 0.74, 6.0, { tag: 'D2' }),
		// 2 front windows
		makeOpening('op_w1', 'w_ext_s', 'window_double', 0.52, 4.5, { tag: 'W1' }),
		makeOpening('op_w2', 'w_ext_s', 'window_double', 0.22, 4.5, { tag: 'W2' })
	];

	plan.fixtures = [
		// Living area (west half)
		makeFixture('fx_rug', 'area_rug_8x10', 6.5, 7.5, 0),
		makeFixture('fx_media', 'media_console', 6.5, 1.3, 0),
		makeFixture('fx_sectional', 'sofa_sectional_l', 6.2, 8.2, 180),
		makeFixture('fx_coffee', 'coffee_table', 6.5, 5.2, 0),
		makeFixture('fx_chair', 'armchair', 11.4, 6.2, 270),
		makeFixture('fx_side', 'side_table', 11.4, 9.2, 0),
		makeFixture('fx_plant_nw', 'potted_plant', 1.6, 1.6, 0),
		// Dining area (east half)
		makeFixture('fx_dining', 'dining_table_6', 17.0, 8.0, 90),
		makeFixture('fx_sideboard', 'bookshelf', 21.0, 8.0, 270),
		makeFixture('fx_plant_ne', 'potted_plant', 20.6, 1.6, 0)
	];

	plan.rooms = [makeRoom('living_dining', 11, 8, 'Living & Dining Room', 'hardwood')];

	plan.dimensions = [
		makeDim('dim_n', 0, 0, 22, 0, -2.5),
		makeDim('dim_w', 0, 0, 0, 16, 2.5)
	];

	return plan;
}

export const STARTER_TEMPLATES: Array<{
	id: string;
	name: string;
	subtitle: string;
	approxSqFt: number;
	category: string;
	build: () => FloorPlan;
}> = [
	{
		id: 'craftsman-2br',
		name: '2-Bedroom Craftsman Cottage',
		subtitle: 'Open living/kitchen, 2 full baths, walk-in closet & patio slider',
		approxSqFt: 1180,
		category: 'Residential',
		build: buildCraftsman2BR
	},
	{
		id: 'kitchen-remodel',
		name: 'Modern Kitchen & Island Remodel',
		subtitle: '8ft island, walk-in pantry, butler bar & breakfast nook',
		approxSqFt: 340,
		category: 'Remodel',
		build: buildKitchenRemodel
	},
	{
		id: 'primary-bath',
		name: 'Primary Bathroom Suite',
		subtitle: 'Double vanity, freestanding tub, walk-in shower & private WC',
		approxSqFt: 165,
		category: 'Remodel',
		build: buildPrimaryBath
	},
	{
		id: 'backyard-adu',
		name: 'Backyard ADU Studio',
		subtitle: 'Efficient studio layout with full kitchen, bath & laundry closet',
		approxSqFt: 540,
		category: 'ADU',
		build: buildBackyardADU
	},
	{
		id: 'ranch-3br',
		name: '3-Bedroom Ranch Home',
		subtitle: 'Single-story split-bedroom plan with great room & 2-car garage',
		approxSqFt: 1740,
		category: 'Residential',
		build: buildRanch3BR
	},
	{
		id: 'studio-office',
		name: 'Open Studio / Small Office',
		subtitle: 'Open desk bays, glass conference room, reception & kitchenette',
		approxSqFt: 1250,
		category: 'Commercial',
		build: buildStudioOffice
	},
	{
		id: 'living-room',
		name: 'Living & Dining Room Layout',
		subtitle: '22ft x 16ft open living and dining plan with sectional, media console & patio slider',
		approxSqFt: 352,
		category: 'Room Layout',
		build: buildLivingRoom
	}
];
