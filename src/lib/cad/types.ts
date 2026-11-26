export type UnitSystem = 'imperial' | 'metric';

export type ArchitecturalScale = '1/4"=1\'' | '1/8"=1\'' | '3/16"=1\'' | '1:50' | '1:100';

export type SheetSize = 'letter' | 'tabloid' | 'arch_d';

export type WallMaterial = 'drywall' | 'brick' | 'concrete' | 'wood';

export type FloorMaterial = 'hardwood' | 'tile' | 'carpet' | 'concrete' | 'stone' | 'grass';

export type OpeningKind =
	| 'door_single'
	| 'door_double'
	| 'door_sliding'
	| 'door_pocket'
	| 'door_bifold'
	| 'opening_arch'
	| 'window_single'
	| 'window_double'
	| 'window_picture'
	| 'window_bay'
	| 'window_casement';

export type LayerId =
	| 'walls'
	| 'openings'
	| 'fixtures'
	| 'dimensions'
	| 'rooms'
	| 'annotations'
	| 'grid'
	| 'underlay';

export type LicenseTier = 'free' | 'single' | 'pro' | 'studio';

export interface Point2D {
	x: number; // meters
	y: number; // meters
}

export interface Wall {
	id: string;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	thickness: number; // meters (default exterior 0.1524m = 6", interior 0.1143m = 4.5")
	height: number; // meters (default 2.7432m = 9'-0")
	exterior: boolean;
	material: WallMaterial;
}

export interface Opening {
	id: string;
	wallId: string;
	kind: OpeningKind;
	/** Normalized position (0..1) of opening center along wall from (x1,y1) to (x2,y2) */
	t: number;
	width: number; // meters
	height: number; // meters
	sillHeight: number; // meters (0 for doors, ~0.9144m = 36" for standard windows)
	/** 1 = hinge on start side, -1 = hinge on end side */
	swingDir: 1 | -1;
	/** 1 = swings to left normal of wall vector, -1 = swings to right normal */
	swingSide: 1 | -1;
	tag?: string; // e.g. D1, W1
}

export interface Fixture {
	id: string;
	symbolId: string;
	x: number; // center x in meters
	y: number; // center y in meters
	rotationDeg: number; // clockwise degrees in 2D plan
	width: number; // meters (local X)
	depth: number; // meters (local Y)
	height: number; // meters (3D height)
	elevation?: number; // height off floor in meters (for wall cabinets, mirrors, etc.)
	label?: string;
	color?: string;
}

export interface RoomOverride {
	/** Stable key derived from rounded centroid or user room id */
	centroidKey: string;
	/** Point inside the room to survive slight wall shifts */
	anchor: Point2D;
	name: string;
	floorMaterial: FloorMaterial;
	color?: string;
}

export interface CustomDimension {
	id: string;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	offset: number; // perpendicular offset in meters
	label?: string;
}

export interface TextAnnotation {
	id: string;
	x: number;
	y: number;
	text: string;
	fontSize: number; // world scale multiplier (default 1)
	rotationDeg: number;
}

export interface UnderlayImage {
	dataUrl: string;
	name: string;
	widthPx: number;
	heightPx: number;
	metersPerPixel: number;
	offsetX: number; // top-left world X in meters
	offsetY: number; // top-left world Y in meters
	opacity: number; // 0..1
	visible: boolean;
	locked: boolean;
}

export interface ProjectMetadata {
	address: string;
	clientName: string;
	drawnBy: string;
	firmName: string;
	sheetNumber: string;
	revision: string;
	date: string;
	notes: string;
	northAngleDeg: number;
}

export interface FloorPlan {
	version: 1;
	id: string;
	name: string;
	units: UnitSystem;
	scale: ArchitecturalScale;
	sheetSize: SheetSize;
	projectMeta: ProjectMetadata;
	walls: Wall[];
	openings: Opening[];
	fixtures: Fixture[];
	rooms: RoomOverride[];
	dimensions: CustomDimension[];
	annotations: TextAnnotation[];
	underlay: UnderlayImage | null;
	layers: Record<LayerId, boolean>;
}

export interface DetectedRoom {
	id: string;
	centroidKey: string;
	name: string;
	polygon: Point2D[];
	areaSqM: number;
	perimeterM: number;
	centroid: Point2D;
	floorMaterial: FloorMaterial;
	fillColor: string;
}

export interface WallPolygon {
	wallId: string;
	exterior: boolean;
	/** 4-point mitered polygon corners in meters */
	corners: [Point2D, Point2D, Point2D, Point2D];
	lengthM: number;
	angleRad: number;
}

export interface DoorScheduleItem {
	tag: string;
	openingId: string;
	kind: OpeningKind;
	typeLabel: string;
	widthM: number;
	heightM: number;
	wallId: string;
}

export interface WindowScheduleItem {
	tag: string;
	openingId: string;
	kind: OpeningKind;
	typeLabel: string;
	widthM: number;
	heightM: number;
	sillHeightM: number;
	wallId: string;
}

export interface MaterialTakeoff {
	totalNetAreaSqM: number;
	totalGrossAreaSqM: number;
	exteriorWallLengthM: number;
	interiorWallLengthM: number;
	totalWallLengthM: number;
	drywallAreaSqM: number;
	drywallSheets4x8: number;
	paintGallonsTwoCoats: number;
	baseboardLengthM: number;
	flooringSqMWithWaste: number;
	roomCount: number;
	doorCount: number;
	windowCount: number;
	fixtureCount: number;
	doorSchedule: DoorScheduleItem[];
	windowSchedule: WindowScheduleItem[];
}

export interface PlanBounds {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
	width: number;
	height: number;
	centerX: number;
	centerY: number;
}

export interface ComputedPlan {
	rooms: DetectedRoom[];
	wallPolygons: WallPolygon[];
	takeoff: MaterialTakeoff;
	bounds: PlanBounds;
}

export type SymbolCategory =
	| 'Kitchen'
	| 'Bath'
	| 'Living'
	| 'Bedroom'
	| 'Dining & Office'
	| 'Structural & Stairs'
	| 'Garage & Outdoor';

export interface ArchitecturalSymbol {
	id: string;
	name: string;
	category: SymbolCategory;
	defaultWidth: number; // meters
	defaultDepth: number; // meters
	defaultHeight: number; // meters
	defaultElevation?: number;
	/** Default color for 3D rendering */
	color3d: string;
	/** 3D geometry hint for procedural mesh builder */
	meshKind:
		| 'box'
		| 'bed'
		| 'sofa'
		| 'chair'
		| 'table_rect'
		| 'table_round'
		| 'toilet'
		| 'tub'
		| 'shower'
		| 'vanity'
		| 'counter'
		| 'stove'
		| 'fridge'
		| 'sink'
		| 'stairs'
		| 'car'
		| 'plant'
		| 'desk'
		| 'washer'
		| 'fireplace'
		| 'column';
	/** Normalized vector drawing primitives in local space [-0.5..0.5, -0.5..0.5] */
	draw2d: (ctx: CanvasRenderingContext2D, w: number, d: number) => void;
	/** SVG markup in normalized [0..100, 0..100] box for crisp PDF/SVG/palette preview */
	svgPath: string;
}

export interface LicenseStatus {
	licensed: boolean;
	tier: LicenseTier;
	licenseKey: string | null;
	email: string | null;
	allowedProjectId: string | null;
	aiTracesLimit: number;
	aiTracesUsed: number;
	firmName: string;
}

export interface PricingTierInfo {
	tier: 'single' | 'pro' | 'studio';
	name: string;
	priceUsd: number;
	compareAtUsd?: number;
	badge?: string;
	summary: string;
	features: string[];
	aiTraces: number;
	unlimitedProjects: boolean;
	includesDxfObj: boolean;
}

export const PRICING_TIERS: PricingTierInfo[] = [
	{
		tier: 'single',
		name: 'Single Project Blueprint Pack',
		priceUsd: 9,
		compareAtUsd: 29,
		badge: 'Launch Special · 69% Off',
		summary: 'One-time payment for a single floor plan project.',
		features: [
			'Unwatermarked True-to-Scale PDF (Letter, 11×17, Arch D 24×36)',
			'Exact 1/4"=1\', 1/8"=1\', 1:50 & 1:100 architectural scales',
			'Sheet 2 Room Area, Door/Window & Material Takeoff PDF + CSV',
			'4K 2D Plan & 3D Perspective PNG + Clean Vector SVG',
			'5 AI Sketch/Photo-to-CAD Traces',
			'14-day 100% money-back guarantee'
		],
		aiTraces: 5,
		unlimitedProjects: false,
		includesDxfObj: false
	},
	{
		tier: 'pro',
		name: 'Pro Lifetime License',
		priceUsd: 29,
		compareAtUsd: 99,
		badge: 'Most Popular · 70% Off',
		summary: 'Pay once. Unlimited projects & full CAD exports forever.',
		features: [
			'Everything in Single Project — for unlimited projects forever',
			'Layered AutoCAD .DXF (R12, AIA layers A-WALL, A-DOOR, A-GLAZ)',
			'3D .OBJ mesh export for SketchUp, Blender & Revit',
			'25 AI Sketch/Photo-to-CAD Traces included',
			'Custom Blueprint Title Block & Commercial Use License',
			'Zero subscription · 14-day 100% money-back guarantee'
		],
		aiTraces: 25,
		unlimitedProjects: true,
		includesDxfObj: true
	},
	{
		tier: 'studio',
		name: 'Studio & Contractor License',
		priceUsd: 79,
		compareAtUsd: 199,
		badge: '60% Launch Off',
		summary: 'Built for remodelers, real estate pros, and small studios.',
		features: [
			'Everything in Pro Lifetime for up to 5 team members',
			'Unlimited AI Sketch/Photo-to-CAD Traces (fair use: 500)',
			'Custom Firm Branding & Client Title Blocks on every sheet',
			'Full Commercial Client Deliverable Rights',
			'Priority support + 14-day 100% money-back guarantee'
		],
		aiTraces: 500,
		unlimitedProjects: true,
		includesDxfObj: true
	}
];

export const DEFAULT_LAYERS: Record<LayerId, boolean> = {
	walls: true,
	openings: true,
	fixtures: true,
	dimensions: true,
	rooms: true,
	annotations: true,
	grid: true,
	underlay: true
};

export const METERS_PER_FOOT = 0.3048;
export const SQ_FEET_PER_SQ_METER = 10.7639104167;
