<script lang="ts">
	import { onMount } from 'svelte';
	import type {
		DetectedRoom,
		Fixture,
		FloorMaterial,
		FloorPlan,
		Opening,
		OpeningKind,
		Point2D,
		Wall
	} from '#lib/cad/types.js';
	import { formatArea, formatLength, parseLength } from '#lib/cad/units.js';
	import { getSymbolById } from '#lib/cad/symbols.js';
	import {
		generateRoomBoxWalls,
		isDoorKind,
		isWindowKind,
		pointInPolygon,
		pointToSegment,
		wallAngle,
		wallLength
	} from '#lib/cad/geometry.js';
	import { roomSnapTargets, snapRoomDelta, type RoomSnapKind } from '#lib/cad/roomMove.js';
	import { itemsInRect, selectionSnapInfo, type MarqueeMode } from '#lib/cad/selectionOps.js';
	import {
		TILE_SIZE,
		planToLatLon,
		tileZoomFor,
		tilesCovering,
		worldPxToPlanTransform,
		type TileId
	} from '#lib/cad/geo.js';
	import { BASEMAP_PROVIDERS, TileCache, tileUrl } from './basemap.js';
	import type { GeoLocation } from '#lib/cad/types.js';
	import type { Selection } from './store.svelte.js';
	import type { StudioStore } from './store.svelte.js';

	interface Props {
		store: StudioStore;
		onRequestCalibrate?: (pixelDist: number, p1: Point2D, p2: Point2D) => void;
	}

	let { store, onRequestCalibrate }: Props = $props();

	const RULER_SIZE = 24;
	const MIN_ZOOM = 15;
	const MAX_ZOOM = 500;

	const FLOOR_FILLS: Record<FloorMaterial, string> = {
		hardwood: '#F6F2EA',
		tile: '#F0F4F8',
		carpet: '#F3F2F0',
		concrete: '#EFEFEF',
		stone: '#ECEAE4',
		grass: '#EEF5EC'
	};

	let containerEl = $state<HTMLDivElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let viewportW = $state(960);
	let viewportH = $state(640);

	// Camera state: world coords (meters) at top-left of drafting area (below/right of rulers)
	let camX = $state(-2);
	let camY = $state(-2);
	let zoom = $state(55); // px per meter

	// Cursor & interactive state
	let cursorScreen = $state<Point2D | null>(null);
	let cursorWorld = $state<Point2D>({ x: 0, y: 0 });
	let snappedWorld = $state<Point2D>({ x: 0, y: 0 });
	let snapKind = $state<'none' | 'endpoint' | 'grid' | 'ortho'>('none');
	let snapGuides = $state<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);

	// Drawing tool state
	let wallStart = $state<Point2D | null>(null);
	let typedLengthBuf = $state('');
	let roomDragStart = $state<Point2D | null>(null);
	let fixturePreviewRot = $state(0);
	let dimStep = $state<0 | 1 | 2>(0);
	let dimP1 = $state<Point2D | null>(null);
	let dimP2 = $state<Point2D | null>(null);
	let calibrateP1 = $state<Point2D | null>(null);

	// Inline text input popup
	let inlineTextPos = $state<{ world: Point2D; screen: Point2D } | null>(null);
	let inlineTextVal = $state('');
	let inlineInputEl = $state<HTMLInputElement | null>(null);

	// Inline dimension value editor
	type DimTarget = { kind: 'wall' | 'dimension'; id: string };
	let dimEdit = $state<{ target: DimTarget; screen: Point2D; value: string } | null>(null);
	let dimEditInputEl = $state<HTMLInputElement | null>(null);
	let dimEditWall = $derived(
		dimEdit?.target.kind === 'wall'
			? store.plan.walls.find((w) => w.id === dimEdit?.target.id) ?? null
			: null
	);

	// Pan / drag state
	let spaceHeld = $state(false);
	let spaceDragged = false;
	let isPanning = $state(false);
	let panStartScreen = { x: 0, y: 0 };
	let panStartCam = { x: 0, y: 0 };

	type DragState =
		| {
				kind: 'wall_endpoint';
				linked: Array<{ wallId: string; end: 'start' | 'end' }>;
				historyPushed: boolean;
		  }
		| {
				kind: 'wall_move';
				wallId: string;
				origWall: Wall;
				startWorld: Point2D;
				historyPushed: boolean;
		  }
		| {
				kind: 'opening_slide';
				openingId: string;
				wall: Wall;
				historyPushed: boolean;
		  }
		| {
				kind: 'fixture_move';
				fixtureId: string;
				offsetX: number;
				offsetY: number;
				historyPushed: boolean;
		  }
		| {
				kind: 'fixture_rotate';
				fixtureId: string;
				center: Point2D;
				historyPushed: boolean;
		  }
		| {
				kind: 'room_move';
				room: DetectedRoom;
				base: FloorPlan;
				/** Snap targets for an attached move and for an unsnapped (Alt) move. */
				targets: Wall[];
				detachTargets: Wall[];
				startWorld: Point2D;
				historyPushed: boolean;
				/** Shown the "can't move" hint once already. */
				warned: boolean;
		  }
		| {
				kind: 'multi_move';
				items: Selection[];
				base: FloorPlan;
				/** Moving wall corners and the walls they may snap to. */
				points: Point2D[];
				targets: Wall[];
				startWorld: Point2D;
				historyPushed: boolean;
				warned: boolean;
		  }
		| {
				/** Sliding (or, with Shift, rotating) the map background under the plan. */
				kind: 'map_align';
				startWorld: Point2D;
				geo0: GeoLocation;
				north0: number;
				rotate: boolean;
				historyPushed: boolean;
		  }
		| {
				kind: 'marquee';
				start: Point2D;
				additive: boolean;
				historyPushed: boolean;
		  }
		| {
				kind: 'annotation_move';
				annotationId: string;
				offsetX: number;
				offsetY: number;
				historyPushed: boolean;
		  };

	let dragState: DragState | null = null;

	// Map background tiles: bump `tileTick` when a tile arrives so the canvas redraws.
	let tileTick = $state(0);
	let tileCache: TileCache | null = null;
	/** Set per frame: room fills are drawn see-through so the map shows under the plan. */
	let mapUnderPlan = false;
	/** Drag-select box being drawn (world coords); crossing = right-to-left. */
	let marquee = $state<{ a: Point2D; b: Point2D; mode: MarqueeMode } | null>(null);
	let roomSnap = $state<{ kind: RoomSnapKind; points: Point2D[] }>({ kind: 'none', points: [] });

	// Underlay image cache
	let underlayImg = $state<HTMLImageElement | null>(null);
	let lastUnderlayUrl = '';

	$effect(() => {
		const url = store.plan.underlay?.dataUrl ?? '';
		if (url === lastUnderlayUrl) return;
		lastUnderlayUrl = url;
		if (!url) {
			underlayImg = null;
			return;
		}
		const img = new Image();
		img.onload = () => {
			underlayImg = img;
		};
		img.src = url;
	});

	function screenToWorld(sx: number, sy: number): Point2D {
		return {
			x: (sx - RULER_SIZE) / zoom + camX,
			y: (sy - RULER_SIZE) / zoom + camY
		};
	}

	function worldToScreen(wx: number, wy: number): Point2D {
		return {
			x: RULER_SIZE + (wx - camX) * zoom,
			y: RULER_SIZE + (wy - camY) * zoom
		};
	}

	function computeSnappedPoint(raw: Point2D, anchor: Point2D | null): {
		pt: Point2D;
		kind: 'none' | 'endpoint' | 'grid' | 'ortho';
		guides: Array<{ x1: number; y1: number; x2: number; y2: number }>;
	} {
		let x = raw.x;
		let y = raw.y;
		let kind: 'none' | 'endpoint' | 'grid' | 'ortho' = 'none';
		const guides: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
		const tolWorld = 12 / zoom;

		// 1. Endpoint snap (highest priority)
		if (store.snap.endpoint) {
			let bestDist = tolWorld;
			let bestPt: Point2D | null = null;
			for (const w of store.plan.walls) {
				const d1 = Math.hypot(raw.x - w.x1, raw.y - w.y1);
				if (d1 < bestDist) {
					bestDist = d1;
					bestPt = { x: w.x1, y: w.y1 };
				}
				const d2 = Math.hypot(raw.x - w.x2, raw.y - w.y2);
				if (d2 < bestDist) {
					bestDist = d2;
					bestPt = { x: w.x2, y: w.y2 };
				}
			}
			if (bestPt) {
				return { pt: bestPt, kind: 'endpoint', guides };
			}

			// Axis alignment guides to existing wall endpoints
			let alignX: number | null = null;
			let alignY: number | null = null;
			let alignXRef: Point2D | null = null;
			let alignYRef: Point2D | null = null;
			const alignTol = 7 / zoom;
			for (const w of store.plan.walls) {
				for (const ep of [
					{ x: w.x1, y: w.y1 },
					{ x: w.x2, y: w.y2 }
				]) {
					if (alignX === null && Math.abs(raw.x - ep.x) < alignTol) {
						alignX = ep.x;
						alignXRef = ep;
					}
					if (alignY === null && Math.abs(raw.y - ep.y) < alignTol) {
						alignY = ep.y;
						alignYRef = ep;
					}
				}
			}
			if (alignX !== null && alignXRef) {
				x = alignX;
				kind = 'ortho';
				guides.push({ x1: alignXRef.x, y1: alignXRef.y, x2: alignX, y2: raw.y });
			}
			if (alignY !== null && alignYRef) {
				y = alignY;
				kind = 'ortho';
				guides.push({ x1: alignYRef.x, y1: alignYRef.y, x2: raw.x, y2: alignY });
			}
		}

		// 2. Ortho snap relative to anchor
		if (anchor && store.snap.ortho) {
			const dx = x - anchor.x;
			const dy = y - anchor.y;
			const dist = Math.hypot(dx, dy);
			if (dist > 0.01) {
				const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
				const snapped90 = Math.round(angleDeg / 90) * 90;
				const snapped45 = Math.round(angleDeg / 45) * 45;
				if (Math.abs(angleDeg - snapped90) <= 6) {
					const rad = (snapped90 * Math.PI) / 180;
					x = anchor.x + Math.cos(rad) * dist;
					y = anchor.y + Math.sin(rad) * dist;
					kind = 'ortho';
				} else if (Math.abs(angleDeg - snapped45) <= 3.5) {
					const rad = (snapped45 * Math.PI) / 180;
					x = anchor.x + Math.cos(rad) * dist;
					y = anchor.y + Math.sin(rad) * dist;
					kind = 'ortho';
				}
			}
		}

		// 3. Grid snap
		if (store.snap.grid) {
			const step = store.snap.gridStepM || 0.1524;
			if (guides.length === 0) {
				x = Math.round(x / step) * step;
				y = Math.round(y / step) * step;
				if (kind === 'none') kind = 'grid';
			}
		}

		return { pt: { x, y }, kind, guides };
	}

	function findClosestWallForOpening(pt: Point2D, maxDistM = 0.5): {
		wall: Wall;
		t: number;
		dist: number;
	} | null {
		let best: { wall: Wall; t: number; dist: number } | null = null;
		for (const w of store.plan.walls) {
			const res = pointToSegment(pt, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
			const threshold = Math.max(maxDistM, w.thickness * 1.5);
			if (res.dist <= threshold && (!best || res.dist < best.dist)) {
				best = { wall: w, t: Math.min(0.92, Math.max(0.08, res.t)), dist: res.dist };
			}
		}
		return best;
	}

	function defaultOpeningDimensions(kind: OpeningKind): {
		width: number;
		height: number;
		sillHeight: number;
	} {
		switch (kind) {
			case 'door_double':
				return { width: 1.524, height: 2.032, sillHeight: 0 };
			case 'door_sliding':
				return { width: 1.8288, height: 2.032, sillHeight: 0 };
			case 'door_pocket':
				return { width: 0.8128, height: 2.032, sillHeight: 0 };
			case 'door_bifold':
				return { width: 1.2192, height: 2.032, sillHeight: 0 };
			case 'opening_arch':
				return { width: 1.2192, height: 2.1336, sillHeight: 0 };
			case 'window_single':
				return { width: 0.9144, height: 1.2192, sillHeight: 0.9144 };
			case 'window_double':
				return { width: 1.524, height: 1.2192, sillHeight: 0.9144 };
			case 'window_picture':
				return { width: 1.8288, height: 1.3716, sillHeight: 0.762 };
			case 'window_bay':
				return { width: 2.1336, height: 1.3716, sillHeight: 0.762 };
			case 'window_casement':
				return { width: 1.0668, height: 1.2192, sillHeight: 0.9144 };
			case 'door_single':
			default:
				return { width: 0.9144, height: 2.032, sillHeight: 0 };
		}
	}

	// ==================== PUBLIC API ====================

	export function fitToPlan(): void {
		const b = store.computed.bounds;
		const usableW = Math.max(200, viewportW - RULER_SIZE);
		const usableH = Math.max(200, viewportH - RULER_SIZE);
		if (store.plan.walls.length === 0 && store.plan.fixtures.length === 0) {
			zoom = 55;
			camX = -usableW / (2 * zoom);
			camY = -usableH / (2 * zoom);
			return;
		}
		const pad = 1.6;
		const planW = Math.max(2, b.width + pad * 2);
		const planH = Math.max(2, b.height + pad * 2);
		const nextZoom = Math.min(260, Math.max(MIN_ZOOM, Math.min(usableW / planW, usableH / planH)));
		zoom = nextZoom;
		camX = b.centerX - usableW / (2 * nextZoom);
		camY = b.centerY - usableH / (2 * nextZoom);
	}

	export function zoomBy(factor: number): void {
		const cx = RULER_SIZE + (viewportW - RULER_SIZE) / 2;
		const cy = RULER_SIZE + (viewportH - RULER_SIZE) / 2;
		zoomAtScreenPoint(cx, cy, factor);
	}

	function zoomAtScreenPoint(sx: number, sy: number, factor: number): void {
		const before = screenToWorld(sx, sy);
		const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
		zoom = nextZoom;
		camX = before.x - (sx - RULER_SIZE) / nextZoom;
		camY = before.y - (sy - RULER_SIZE) / nextZoom;
	}

	export function renderHighResPng(
		widthPx: number,
		heightPx: number,
		watermarked: boolean
	): string {
		const off = document.createElement('canvas');
		off.width = widthPx;
		off.height = heightPx;
		const ctx = off.getContext('2d');
		if (!ctx) return '';

		const b = store.computed.bounds;
		const marginPx = Math.round(Math.min(widthPx, heightPx) * 0.08);
		const drawW = widthPx - marginPx * 2;
		const drawH = heightPx - marginPx * 2;
		const planW = Math.max(2, b.width + 2.4);
		const planH = Math.max(2, b.height + 2.4);
		const expZoom = Math.min(drawW / planW, drawH / planH);
		const expCamX = b.centerX - widthPx / (2 * expZoom);
		const expCamY = b.centerY - heightPx / (2 * expZoom);

		drawScene(ctx, {
			width: widthPx,
			height: heightPx,
			camX: expCamX,
			camY: expCamY,
			zoom: expZoom,
			rulerSize: 0,
			interactive: false,
			bgColor: '#FFFFFF',
			watermarked
		});

		return off.toDataURL('image/png');
	}

	// ==================== RENDERING ENGINE ====================

	interface RenderOpts {
		width: number;
		height: number;
		camX: number;
		camY: number;
		zoom: number;
		rulerSize: number;
		interactive: boolean;
		bgColor: string;
		watermarked: boolean;
	}

	function drawScene(ctx: CanvasRenderingContext2D, opts: RenderOpts): void {
		const { width, height, camX: cx, camY: cy, zoom: z, rulerSize, interactive, bgColor } = opts;
		const plan = store.plan;
		const computed = store.computed;
		const layers = plan.layers;

		ctx.save();
		ctx.fillStyle = bgColor;
		ctx.fillRect(0, 0, width, height);

		// Clip to drafting region
		ctx.save();
		ctx.beginPath();
		ctx.rect(rulerSize, rulerSize, width - rulerSize, height - rulerSize);
		ctx.clip();

		// 0. Map / satellite background (editor only, never in exports)
		mapUnderPlan = interactive && store.basemap.visible && !!plan.geo;
		if (mapUnderPlan && plan.geo) {
			ctx.save();
			ctx.translate(rulerSize - cx * z, rulerSize - cy * z);
			ctx.scale(z, z);
			drawBasemap(ctx, opts, plan.geo, plan.projectMeta.northAngleDeg);
			ctx.restore();
		}

		// 1. Grid
		if (interactive && layers.grid) {
			drawGrid(ctx, opts);
		}

		// World transform
		ctx.save();
		ctx.translate(rulerSize - cx * z, rulerSize - cy * z);
		ctx.scale(z, z);

		// 2. Underlay image
		if (layers.underlay && plan.underlay && plan.underlay.visible && underlayImg) {
			const u = plan.underlay;
			ctx.save();
			ctx.globalAlpha = u.opacity;
			ctx.drawImage(
				underlayImg,
				u.offsetX,
				u.offsetY,
				u.widthPx * u.metersPerPixel,
				u.heightPx * u.metersPerPixel
			);
			ctx.restore();
		}

		// 3. Rooms
		if (layers.rooms) {
			for (const room of computed.rooms) {
				const isSelected =
					interactive && (store.isSelected('room', room.centroidKey) || store.isSelected('room', room.id));
				drawRoom(ctx, room, z, isSelected);
			}
		}

			// 4. Fixtures
			if (layers.fixtures) {
				for (const fx of plan.fixtures) {
					const isSelected =
						interactive && store.isSelected('fixture', fx.id);
					drawFixture(ctx, fx, z, isSelected);
				}
			}

			// 4.5. Onion-skin ghost reference of the floor directly below
			if (interactive && store.showGhostBelow && store.belowLevel) {
				drawGhostBelow(ctx, store.belowLevel, z);
			}

			// 5. Walls
			if (layers.walls) {
			for (const wp of computed.wallPolygons) {
				const isSelected =
					interactive && store.isSelected('wall', wp.wallId);
				drawWallPolygon(ctx, wp.corners, wp.exterior, z, isSelected);
			}
			// Selected wall endpoint handles
			if (interactive && store.selection?.kind === 'wall') {
				const selWall = plan.walls.find((w) => w.id === store.selection?.id);
				if (selWall) {
					drawEndpointHandle(ctx, selWall.x1, selWall.y1, z);
					drawEndpointHandle(ctx, selWall.x2, selWall.y2, z);
				}
			}
		}

		// 6. Openings (doors & windows)
		if (layers.openings) {
			for (const op of plan.openings) {
				const wall = plan.walls.find((w) => w.id === op.wallId);
				if (!wall) continue;
				const isSelected =
					interactive && store.isSelected('opening', op.id);
				drawOpening(ctx, wall, op, z, bgColor, isSelected);
			}
		}

			// Orientation rule badges (editor only)
			if (interactive && layers.walls) {
				for (const w of plan.walls) {
					if (w.constraint) drawConstraintBadge(ctx, w, z);
				}
			}

			// 7. Automatic wall dimensions + custom dimensions
			if (layers.dimensions) {
				for (const d of dimensionLabels(z, interactive)) {
					drawDimensionLine(ctx, d.p1, d.p2, d.offset, d.label, z, d.color, bgColor);
				}
			}

			// Fixed origin marker (editor only)
			if (interactive && plan.origin) {
				drawOriginMarker(ctx, plan.origin, z);
			}

		// 8. Text annotations
		if (layers.annotations) {
			for (const ann of plan.annotations) {
				const isSelected = interactive && store.isSelected('annotation', ann.id);
				drawAnnotation(ctx, ann, z, isSelected);
			}
		}

		// 9. Interactive tool previews & snap guides
		if (interactive) {
			drawInteractiveOverlays(ctx, z, bgColor);
		}

		ctx.restore(); // end world transform
		ctx.restore(); // end clip

		// 10. Architectural rulers
		if (interactive && rulerSize > 0) {
			drawRulers(ctx, opts);
		}

		// 11. Watermark (for preview PNG export)
		if (opts.watermarked) {
			drawWatermark(ctx, width, height);
		}

		ctx.restore();
	}

	function drawGrid(ctx: CanvasRenderingContext2D, opts: RenderOpts): void {
		const { width, height, camX: cx, camY: cy, zoom: z, rulerSize } = opts;
		let minorStep = store.snap.gridStepM || (store.plan.units === 'metric' ? 0.25 : 0.1524);
		while (minorStep * z < 12) {
			minorStep *= 2;
		}
		const majorStep = minorStep * 4;

		const startX = Math.floor(cx / minorStep) * minorStep;
		const endX = cx + (width - rulerSize) / z;
		const startY = Math.floor(cy / minorStep) * minorStep;
		const endY = cy + (height - rulerSize) / z;

		// Minor grid
		ctx.strokeStyle = '#E8EBF0';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let x = startX; x <= endX; x += minorStep) {
			const sx = Math.round(rulerSize + (x - cx) * z) + 0.5;
			ctx.moveTo(sx, rulerSize);
			ctx.lineTo(sx, height);
		}
		for (let y = startY; y <= endY; y += minorStep) {
			const sy = Math.round(rulerSize + (y - cy) * z) + 0.5;
			ctx.moveTo(rulerSize, sy);
			ctx.lineTo(width, sy);
		}
		ctx.stroke();

		// Major grid
		const majStartX = Math.floor(cx / majorStep) * majorStep;
		const majStartY = Math.floor(cy / majorStep) * majorStep;
		ctx.strokeStyle = '#D4D9E1';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let x = majStartX; x <= endX; x += majorStep) {
			const sx = Math.round(rulerSize + (x - cx) * z) + 0.5;
			ctx.moveTo(sx, rulerSize);
			ctx.lineTo(sx, height);
		}
		for (let y = majStartY; y <= endY; y += majorStep) {
			const sy = Math.round(rulerSize + (y - cy) * z) + 0.5;
			ctx.moveTo(rulerSize, sy);
			ctx.lineTo(width, sy);
		}
		ctx.stroke();
	}

	/** Draw map tiles in plan space (ctx is in the world transform). */
	function drawBasemap(
		ctx: CanvasRenderingContext2D,
		opts: RenderOpts,
		geo: GeoLocation,
		northDeg: number
	): void {
		if (typeof window === 'undefined') return;
		tileCache ??= new TileCache(() => tileTick++);
		const provider = BASEMAP_PROVIDERS[store.basemap.style];
		const dpr = window.devicePixelRatio || 1;
		const zWanted = tileZoomFor(opts.zoom * dpr, geo.lat, provider.minZoom, provider.maxZoom);
		const toWorld = (sx: number, sy: number) => ({
			x: (sx - opts.rulerSize) / opts.zoom + opts.camX,
			y: (sy - opts.rulerSize) / opts.zoom + opts.camY
		});
		const corners = [
			toWorld(opts.rulerSize, opts.rulerSize),
			toWorld(opts.width, opts.rulerSize),
			toWorld(opts.width, opts.height),
			toWorld(opts.rulerSize, opts.height)
		];
		const tiles = tilesCovering(geo, northDeg, corners, zWanted);
		if (tiles.length === 0) return;
		const tz = tiles[0].z;
		ctx.save();
		ctx.globalAlpha = store.basemap.opacity;
		ctx.transform(...worldPxToPlanTransform(geo, northDeg, tz));
		for (const t of tiles) {
			const img = tileCache.get(tileUrl(provider, t));
			if (img) {
				// Overlap by half a pixel to hide seams between rotated tiles.
				ctx.drawImage(img, t.x * TILE_SIZE, t.y * TILE_SIZE, TILE_SIZE + 0.5, TILE_SIZE + 0.5);
			} else {
				drawParentTile(ctx, provider, t);
			}
		}
		ctx.restore();
	}

	/** While a tile loads, stretch an already-loaded lower-zoom tile over its area. */
	function drawParentTile(
		ctx: CanvasRenderingContext2D,
		provider: (typeof BASEMAP_PROVIDERS)[keyof typeof BASEMAP_PROVIDERS],
		t: TileId
	): void {
		for (let up = 1; up <= 4 && t.z - up >= provider.minZoom; up++) {
			const f = 2 ** up;
			const parent = { z: t.z - up, x: Math.floor(t.x / f), y: Math.floor(t.y / f) };
			const img = tileCache?.peek(tileUrl(provider, parent));
			if (!img) continue;
			const sub = TILE_SIZE / f;
			ctx.drawImage(
				img,
				(t.x - parent.x * f) * sub,
				(t.y - parent.y * f) * sub,
				sub,
				sub,
				t.x * TILE_SIZE,
				t.y * TILE_SIZE,
				TILE_SIZE + 0.5,
				TILE_SIZE + 0.5
			);
			return;
		}
	}

	function drawRoom(
		ctx: CanvasRenderingContext2D,
		room: DetectedRoom,
		z: number,
		isSelected: boolean
	): void {
		if (room.polygon.length < 3) return;
		ctx.save();
		ctx.beginPath();
		ctx.moveTo(room.polygon[0].x, room.polygon[0].y);
		for (let i = 1; i < room.polygon.length; i++) {
			ctx.lineTo(room.polygon[i].x, room.polygon[i].y);
		}
		ctx.closePath();

		ctx.fillStyle = FLOOR_FILLS[room.floorMaterial] ?? room.fillColor ?? '#F6F2EA';
		if (mapUnderPlan) ctx.globalAlpha = 0.45;
		ctx.fill();
		ctx.globalAlpha = 1;

		// Subtle architectural floor texture hint when zoomed in
		if (z >= 35 && (room.floorMaterial === 'tile' || room.floorMaterial === 'hardwood')) {
			ctx.save();
			ctx.clip();
			let minX = Infinity,
				minY = Infinity,
				maxX = -Infinity,
				maxY = -Infinity;
			for (const p of room.polygon) {
				if (p.x < minX) minX = p.x;
				if (p.y < minY) minY = p.y;
				if (p.x > maxX) maxX = p.x;
				if (p.y > maxY) maxY = p.y;
			}
			ctx.strokeStyle = 'rgba(17, 20, 24, 0.045)';
			ctx.lineWidth = 1 / z;
			ctx.beginPath();
			if (room.floorMaterial === 'tile') {
				const step = 0.3048;
				for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
					ctx.moveTo(x, minY);
					ctx.lineTo(x, maxY);
				}
				for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
					ctx.moveTo(minX, y);
					ctx.lineTo(maxX, y);
				}
			} else {
				const plank = 0.15;
				for (let y = Math.floor(minY / plank) * plank; y <= maxY; y += plank) {
					ctx.moveTo(minX, y);
					ctx.lineTo(maxX, y);
				}
			}
			ctx.stroke();
			ctx.restore();
		}

		if (isSelected) {
			ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
			ctx.fill();
			ctx.strokeStyle = '#1D4ED8';
			ctx.lineWidth = 1.5 / z;
			ctx.setLineDash([6 / z, 4 / z]);
			ctx.stroke();
			ctx.setLineDash([]);
		}

			// Room label + area rendered in crisp screen pixels (never sub-pixel font scaling)
			const labelPx = Math.min(12.5, Math.max(9.5, z * 0.22));
			const areaPx = Math.min(10.5, Math.max(8.5, z * 0.18));
			const nameText = room.name.toUpperCase();
			const areaText = formatArea(room.areaSqM, store.plan.units);

			ctx.save();
			ctx.translate(room.centroid.x, room.centroid.y);
			ctx.scale(1 / z, 1 / z);
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';

			ctx.font = `600 ${labelPx}px "Inter", system-ui, sans-serif`;
			const nameW = ctx.measureText(nameText).width;
			ctx.font = `500 ${areaPx}px "JetBrains Mono", monospace`;
			const areaW = ctx.measureText(areaText).width;

			const padX = 6;
			const padY = 4;
			const boxW = Math.max(nameW, areaW) + padX * 2;
			const boxH = labelPx + areaPx + 4 + padY * 2;
			ctx.fillStyle = isSelected ? 'rgba(239, 244, 255, 0.94)' : 'rgba(255, 255, 255, 0.88)';
			ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);

			ctx.font = `600 ${labelPx}px "Inter", system-ui, sans-serif`;
			ctx.fillStyle = isSelected ? '#1D4ED8' : '#111418';
			ctx.fillText(nameText, 0, -(areaPx * 0.62));

			ctx.font = `500 ${areaPx}px "JetBrains Mono", monospace`;
			ctx.fillStyle = '#525B66';
			ctx.fillText(areaText, 0, labelPx * 0.62);
			ctx.restore();

			ctx.restore();
	}

		function drawGhostBelow(
			ctx: CanvasRenderingContext2D,
			below: NonNullable<StudioStore['belowLevel']>,
			z: number
		): void {
			ctx.save();
			try {
				// Dashed translucent blueprint lines for walls on the level below
				ctx.strokeStyle = 'rgba(29, 78, 216, 0.24)';
				ctx.lineCap = 'square';
				ctx.setLineDash([6 / z, 4 / z]);
				for (const w of below.walls) {
					ctx.lineWidth = Math.max(2 / z, Math.min(w.thickness * 0.55, 4 / z));
					ctx.beginPath();
					ctx.moveTo(w.x1, w.y1);
					ctx.lineTo(w.x2, w.y2);
					ctx.stroke();
				}

				// Dashed alignment boxes + subtle tag for stair fixtures on the level below
				for (const fx of below.fixtures) {
					if (!fx.symbolId.toLowerCase().includes('stair')) continue;
					ctx.save();
					ctx.translate(fx.x, fx.y);
					ctx.rotate((fx.rotationDeg * Math.PI) / 180);

					ctx.fillStyle = 'rgba(29, 78, 216, 0.06)';
					ctx.fillRect(-fx.width / 2, -fx.depth / 2, fx.width, fx.depth);

					ctx.strokeStyle = 'rgba(29, 78, 216, 0.36)';
					ctx.lineWidth = 1.5 / z;
					ctx.setLineDash([5 / z, 3 / z]);
					ctx.strokeRect(-fx.width / 2, -fx.depth / 2, fx.width, fx.depth);

					ctx.setLineDash([]);
					const fontPx = Math.max(8, Math.min(10.5, z * 0.14));
					ctx.font = `600 ${fontPx / z}px "JetBrains Mono", ui-monospace, monospace`;
					ctx.fillStyle = 'rgba(29, 78, 216, 0.52)';
					ctx.textAlign = 'center';
					ctx.textBaseline = 'middle';
					ctx.fillText('STAIRS (BELOW)', 0, 0);
					ctx.restore();
				}
			} finally {
				ctx.restore();
			}
		}

		function drawWallPolygon(
		ctx: CanvasRenderingContext2D,
		corners: [Point2D, Point2D, Point2D, Point2D],
		exterior: boolean,
		z: number,
		isSelected: boolean
	): void {
		ctx.save();
		ctx.beginPath();
		ctx.moveTo(corners[0].x, corners[0].y);
		ctx.lineTo(corners[1].x, corners[1].y);
		ctx.lineTo(corners[2].x, corners[2].y);
		ctx.lineTo(corners[3].x, corners[3].y);
		ctx.closePath();

		if (isSelected) {
			ctx.fillStyle = '#1D4ED8';
			ctx.strokeStyle = '#1E40AF';
			ctx.lineWidth = 1.6 / z;
		} else if (exterior) {
			ctx.fillStyle = '#1C222B';
			ctx.strokeStyle = '#0B0E12';
			ctx.lineWidth = 1.2 / z;
		} else {
			ctx.fillStyle = '#64707D';
			ctx.strokeStyle = '#1C222B';
			ctx.lineWidth = 1 / z;
		}
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	function drawEndpointHandle(ctx: CanvasRenderingContext2D, x: number, y: number, z: number): void {
		const r = 5.5 / z;
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fillStyle = '#FFFFFF';
		ctx.fill();
		ctx.strokeStyle = '#1D4ED8';
		ctx.lineWidth = 2 / z;
		ctx.stroke();
		ctx.restore();
	}

	function drawOpening(
		ctx: CanvasRenderingContext2D,
		wall: Wall,
		op: Opening,
		z: number,
		bgColor: string,
		isSelected: boolean
	): void {
		const len = wallLength(wall);
		if (len < 1e-4) return;
		const ang = wallAngle(wall);
		const cx = wall.x1 + (wall.x2 - wall.x1) * op.t;
		const cy = wall.y1 + (wall.y2 - wall.y1) * op.t;
		const halfW = op.width / 2;
		const halfT = wall.thickness / 2;
		const strokeCol = isSelected ? '#1D4ED8' : '#111418';

		ctx.save();
		ctx.translate(cx, cy);
		ctx.rotate(ang);

		// Clean wall cutout
		ctx.fillStyle = bgColor;
		ctx.fillRect(-halfW, -halfT - 0.01, op.width, wall.thickness + 0.02);

		// Jamb caps
		ctx.strokeStyle = strokeCol;
		ctx.lineWidth = (isSelected ? 1.8 : 1.2) / z;
		ctx.beginPath();
		ctx.moveTo(-halfW, -halfT);
		ctx.lineTo(-halfW, halfT);
		ctx.moveTo(halfW, -halfT);
		ctx.lineTo(halfW, halfT);
		ctx.stroke();

		if (isDoorKind(op.kind)) {
			const side = op.swingSide; // 1 or -1 (local Y direction)
			const dir = op.swingDir; // 1 = hinge at -halfW, -1 = hinge at +halfW

			if (op.kind === 'door_single') {
				const hingeX = dir === 1 ? -halfW : halfW;
				const hingeY = side * halfT;
				// Door leaf
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = (isSelected ? 2.4 : 2) / z;
				ctx.beginPath();
				ctx.moveTo(hingeX, hingeY);
				ctx.lineTo(hingeX, hingeY + side * op.width);
				ctx.stroke();

				// Quarter-circle dashed swing arc
				ctx.lineWidth = 1 / z;
				ctx.strokeStyle = isSelected ? '#1D4ED8' : '#525B66';
				ctx.setLineDash([4 / z, 3 / z]);
				ctx.beginPath();
				const startAngle = dir === 1 ? 0 : Math.PI;
				const endAngle = side === 1 ? Math.PI / 2 : -Math.PI / 2;
				const anticlockwise = (dir === 1 && side === -1) || (dir === -1 && side === 1);
				ctx.arc(hingeX, hingeY, op.width, startAngle, endAngle, anticlockwise);
				ctx.stroke();
				ctx.setLineDash([]);
			} else if (op.kind === 'door_double') {
				const leafW = op.width / 2;
				const hingeY = side * halfT;
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = (isSelected ? 2.2 : 1.8) / z;
				ctx.beginPath();
				ctx.moveTo(-halfW, hingeY);
				ctx.lineTo(-halfW, hingeY + side * leafW);
				ctx.moveTo(halfW, hingeY);
				ctx.lineTo(halfW, hingeY + side * leafW);
				ctx.stroke();

				ctx.lineWidth = 1 / z;
				ctx.strokeStyle = isSelected ? '#1D4ED8' : '#525B66';
				ctx.setLineDash([4 / z, 3 / z]);
				ctx.beginPath();
				ctx.arc(-halfW, hingeY, leafW, 0, side === 1 ? Math.PI / 2 : -Math.PI / 2, side === -1);
				ctx.stroke();
				ctx.beginPath();
				ctx.arc(
					halfW,
					hingeY,
					leafW,
					Math.PI,
					side === 1 ? Math.PI / 2 : -Math.PI / 2,
					side === 1
				);
				ctx.stroke();
				ctx.setLineDash([]);
			} else if (op.kind === 'door_sliding') {
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = 1.6 / z;
				ctx.strokeRect(-halfW, -halfT * 0.45, op.width * 0.55, halfT * 0.4);
				ctx.strokeRect(-halfW + op.width * 0.45, halfT * 0.05, op.width * 0.55, halfT * 0.4);
			} else if (op.kind === 'door_pocket') {
				// Dashed pocket inside wall
				ctx.strokeStyle = '#525B66';
				ctx.lineWidth = 1 / z;
				ctx.setLineDash([3 / z, 3 / z]);
				ctx.strokeRect(halfW, -halfT * 0.35, op.width * 0.85, halfT * 0.7);
				ctx.setLineDash([]);
				// Half-open leaf
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = 2 / z;
				ctx.beginPath();
				ctx.moveTo(-halfW * 0.2, 0);
				ctx.lineTo(halfW + op.width * 0.25, 0);
				ctx.stroke();
			} else if (op.kind === 'door_bifold') {
				const hingeY = side * halfT;
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = 1.8 / z;
				ctx.beginPath();
				ctx.moveTo(-halfW, hingeY);
				ctx.lineTo(-halfW * 0.5, hingeY + side * op.width * 0.35);
				ctx.lineTo(0, hingeY);
				ctx.lineTo(halfW * 0.5, hingeY + side * op.width * 0.35);
				ctx.lineTo(halfW, hingeY);
				ctx.stroke();
			} else {
				// opening_arch
				ctx.strokeStyle = '#525B66';
				ctx.lineWidth = 1 / z;
				ctx.setLineDash([4 / z, 4 / z]);
				ctx.beginPath();
				ctx.moveTo(-halfW, -halfT);
				ctx.lineTo(halfW, -halfT);
				ctx.moveTo(-halfW, halfT);
				ctx.lineTo(halfW, halfT);
				ctx.stroke();
				ctx.setLineDash([]);
			}
		} else {
			// Window glazing & sill
			const sillExt = 0.025;
			ctx.strokeStyle = strokeCol;
			ctx.lineWidth = 1.1 / z;
			// Outer frame / sill
			ctx.strokeRect(-halfW, -halfT - sillExt, op.width, wall.thickness + sillExt * 2);
			// Double glazing lines
			ctx.strokeStyle = isSelected ? '#1D4ED8' : '#2563EB';
			ctx.lineWidth = 1.2 / z;
			ctx.beginPath();
			ctx.moveTo(-halfW, -halfT * 0.25);
			ctx.lineTo(halfW, -halfT * 0.25);
			ctx.moveTo(-halfW, halfT * 0.25);
			ctx.lineTo(halfW, halfT * 0.25);
			ctx.stroke();

			// Center mullion for double / casement
			if (op.kind === 'window_double' || op.kind === 'window_casement') {
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = 1.3 / z;
				ctx.beginPath();
				ctx.moveTo(0, -halfT);
				ctx.lineTo(0, halfT);
				ctx.stroke();
			} else if (op.kind === 'window_bay') {
				const bayD = 0.35;
				ctx.strokeStyle = strokeCol;
				ctx.lineWidth = 1.3 / z;
				ctx.beginPath();
				ctx.moveTo(-halfW, -halfT);
				ctx.lineTo(-halfW * 0.6, -halfT - bayD);
				ctx.lineTo(halfW * 0.6, -halfT - bayD);
				ctx.lineTo(halfW, -halfT);
				ctx.stroke();
			}
		}

		// Circular tag badge (D1 / W1)
			if (op.tag && z >= 28) {
				ctx.save();
				ctx.rotate(-ang); // keep tag upright
				ctx.scale(1 / z, 1 / z);
				const tagR = 8.5;
				const tagY = -(halfT * z + 14);
				ctx.beginPath();
				ctx.arc(0, tagY, tagR, 0, Math.PI * 2);
				ctx.fillStyle = '#FFFFFF';
				ctx.fill();
				ctx.strokeStyle = isSelected ? '#1D4ED8' : '#111418';
				ctx.lineWidth = 1;
				ctx.stroke();

				ctx.font = '600 8.5px "JetBrains Mono", monospace';
				ctx.fillStyle = isSelected ? '#1D4ED8' : '#111418';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(op.tag, 0, tagY + 0.5);
				ctx.restore();
			}

		ctx.restore();
	}

	function drawFixture(
		ctx: CanvasRenderingContext2D,
		fx: Fixture,
		z: number,
		isSelected: boolean
	): void {
		const sym = getSymbolById(fx.symbolId);
		ctx.save();
		ctx.translate(fx.x, fx.y);
		ctx.rotate((fx.rotationDeg * Math.PI) / 180);

		ctx.fillStyle = '#FFFFFF';
		ctx.strokeStyle = isSelected ? '#1D4ED8' : '#2B333D';
		ctx.lineWidth = (isSelected ? 1.8 : 1.1) / z;

		if (sym && typeof sym.draw2d === 'function') {
			sym.draw2d(ctx, fx.width, fx.depth);
		} else {
			ctx.fillRect(-fx.width / 2, -fx.depth / 2, fx.width, fx.depth);
			ctx.strokeRect(-fx.width / 2, -fx.depth / 2, fx.width, fx.depth);
		}

		if (isSelected) {
			const pad = 4 / z;
			ctx.strokeStyle = '#1D4ED8';
			ctx.lineWidth = 1.2 / z;
			ctx.setLineDash([4 / z, 3 / z]);
			ctx.strokeRect(
				-fx.width / 2 - pad,
				-fx.depth / 2 - pad,
				fx.width + pad * 2,
				fx.depth + pad * 2
			);
			ctx.setLineDash([]);

			// Rotate handle above fixture
			const handleY = -fx.depth / 2 - 20 / z;
			ctx.beginPath();
			ctx.moveTo(0, -fx.depth / 2 - pad);
			ctx.lineTo(0, handleY);
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(0, handleY, 5.5 / z, 0, Math.PI * 2);
			ctx.fillStyle = '#FFFFFF';
			ctx.fill();
			ctx.lineWidth = 1.8 / z;
			ctx.stroke();
		}

		ctx.restore();
	}

	function drawOriginMarker(ctx: CanvasRenderingContext2D, o: Point2D, z: number): void {
		ctx.save();
		ctx.translate(o.x, o.y);
		ctx.scale(1 / z, 1 / z);
		ctx.strokeStyle = '#DC2626';
		ctx.fillStyle = '#FFFFFF';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.arc(0, 0, 7, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(-12, 0);
		ctx.lineTo(12, 0);
		ctx.moveTo(0, -12);
		ctx.lineTo(0, 12);
		ctx.stroke();
		ctx.fillStyle = '#DC2626';
		ctx.beginPath();
		ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}

	function drawConstraintBadge(ctx: CanvasRenderingContext2D, w: Wall, z: number): void {
		const mx = (w.x1 + w.x2) / 2;
		const my = (w.y1 + w.y2) / 2;
		const size = 13;
		ctx.save();
		ctx.translate(mx, my);
		ctx.scale(1 / z, 1 / z);
		ctx.fillStyle = '#FFFFFF';
		ctx.strokeStyle = '#1D4ED8';
		ctx.lineWidth = 1.2;
		ctx.fillRect(-size / 2, -size / 2, size, size);
		ctx.strokeRect(-size / 2, -size / 2, size, size);
		ctx.fillStyle = '#1D4ED8';
		ctx.font = '700 9px "JetBrains Mono", monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(w.constraint === 'horizontal' ? 'H' : 'V', 0, 0.5);
		ctx.restore();
	}

	interface DimensionLabel {
		target: DimTarget;
		p1: Point2D;
		p2: Point2D;
		offset: number;
		label: string;
		color: string;
	}

	/** Every dimension currently drawn on the plan (auto wall dims first, then custom ones). */
	function dimensionLabels(z: number, interactive: boolean): DimensionLabel[] {
		const plan = store.plan;
		const out: DimensionLabel[] = [];
		const hasMatchingCustomDim = (w: Wall) =>
			plan.dimensions.some(
				(d) =>
					(Math.hypot(d.x1 - w.x1, d.y1 - w.y1) < 0.25 &&
						Math.hypot(d.x2 - w.x2, d.y2 - w.y2) < 0.25) ||
					(Math.hypot(d.x1 - w.x2, d.y1 - w.y2) < 0.25 &&
						Math.hypot(d.x2 - w.x1, d.y2 - w.y1) < 0.25)
			);

		for (const w of plan.walls) {
			const len = wallLength(w);
			if (len < 0.35) continue;
			const isSelected =
				interactive && store.isSelected('wall', w.id);
			if (!isSelected && w.lockedLength === undefined && hasMatchingCustomDim(w)) continue;
			if (!w.exterior && !isSelected && z < 44) continue;
			out.push({
				target: { kind: 'wall', id: w.id },
				p1: { x: w.x1, y: w.y1 },
				p2: { x: w.x2, y: w.y2 },
				offset: w.exterior ? -0.42 : 0.28,
				label: (interactive && w.lockedLength !== undefined ? '🔒 ' : '') + formatLength(len, plan.units),
				color: isSelected ? '#1D4ED8' : '#525B66'
			});
		}

		for (const d of plan.dimensions) {
			const isSelected =
				interactive && store.isSelected('dimension', d.id);
			const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
			out.push({
				target: { kind: 'dimension', id: d.id },
				p1: { x: d.x1, y: d.y1 },
				p2: { x: d.x2, y: d.y2 },
				offset: d.offset,
				label: d.label || formatLength(len, plan.units),
				color: isSelected ? '#1D4ED8' : '#111418'
			});
		}
		return out;
	}

	const DIM_LABEL_FONT = '500 10px "JetBrains Mono", monospace';
	let measureCtx: CanvasRenderingContext2D | null = null;

	function measureDimLabel(text: string): number {
		measureCtx ??= document.createElement('canvas').getContext('2d');
		if (!measureCtx) return text.length * 6.2;
		measureCtx.font = DIM_LABEL_FONT;
		return measureCtx.measureText(text).width;
	}

	/** Label centre (world) and reading angle, matching drawDimensionLine's layout. */
	function dimLabelFrame(d: DimensionLabel): { center: Point2D; angle: number } | null {
		const dx = d.p2.x - d.p1.x;
		const dy = d.p2.y - d.p1.y;
		const len = Math.hypot(dx, dy);
		if (len < 1e-4) return null;
		const nx = -dy / len;
		const ny = dx / len;
		const center = {
			x: (d.p1.x + d.p2.x) / 2 + nx * d.offset,
			y: (d.p1.y + d.p2.y) / 2 + ny * d.offset
		};
		let angle = Math.atan2(dy, dx);
		if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
		return { center, angle };
	}

	function hitDimensionLabel(worldPt: Point2D): DimensionLabel | null {
		if (!store.plan.layers.dimensions) return null;
		const labels = dimensionLabels(zoom, true);
		// Custom dimensions are drawn last (on top), so test them first.
		for (let i = labels.length - 1; i >= 0; i--) {
			const d = labels[i];
			const frame = dimLabelFrame(d);
			if (!frame) continue;
			const rx = (worldPt.x - frame.center.x) * zoom;
			const ry = (worldPt.y - frame.center.y) * zoom;
			const c = Math.cos(-frame.angle);
			const sn = Math.sin(-frame.angle);
			const lx = rx * c - ry * sn;
			const ly = rx * sn + ry * c;
			const halfW = measureDimLabel(d.label) / 2 + 6;
			if (Math.abs(lx) <= halfW && Math.abs(ly) <= 9) return d;
		}
		return null;
	}

	function openDimensionEditor(d: DimensionLabel): void {
		const frame = dimLabelFrame(d);
		if (!frame) return;
		const len = Math.hypot(d.p2.x - d.p1.x, d.p2.y - d.p1.y);
		dimEdit = {
			target: d.target,
			screen: worldToScreen(frame.center.x, frame.center.y),
			value: formatLength(len, store.plan.units)
		};
		// Focus after the pointer's own mousedown/focus handling has finished.
		setTimeout(() => {
			dimEditInputEl?.focus();
			dimEditInputEl?.select();
		}, 0);
	}

	function commitDimensionEdit(): void {
		if (!dimEdit) return;
		const { target, value } = dimEdit;
		dimEdit = null;
		const meters = parseLength(value, store.plan.units);
		if (meters === null || !(meters >= 0.05)) {
			store.showToast(`Couldn't read "${value}" as a length.`, 'error');
			return;
		}
		store.setMeasuredLength(target, meters);
	}

	function drawDimensionLine(
		ctx: CanvasRenderingContext2D,
		p1: Point2D,
		p2: Point2D,
		offsetM: number,
		label: string,
		z: number,
		color: string,
		bgColor: string
	): void {
		const dx = p2.x - p1.x;
		const dy = p2.y - p1.y;
		const len = Math.hypot(dx, dy);
		if (len < 1e-4) return;
		const ux = dx / len;
		const uy = dy / len;
		const nx = -uy;
		const ny = ux;

		const a = { x: p1.x + nx * offsetM, y: p1.y + ny * offsetM };
		const b = { x: p2.x + nx * offsetM, y: p2.y + ny * offsetM };
		const sign = offsetM >= 0 ? 1 : -1;
		const extGap = 0.06 * sign;
		const extOver = 0.08 * sign;

		ctx.save();
		// Extension lines
		ctx.strokeStyle = color === '#1D4ED8' ? 'rgba(29,78,216,0.45)' : 'rgba(82,91,102,0.35)';
		ctx.lineWidth = 0.85 / z;
		ctx.beginPath();
		ctx.moveTo(p1.x + nx * extGap, p1.y + ny * extGap);
		ctx.lineTo(a.x + nx * extOver, a.y + ny * extOver);
		ctx.moveTo(p2.x + nx * extGap, p2.y + ny * extGap);
		ctx.lineTo(b.x + nx * extOver, b.y + ny * extOver);
		ctx.stroke();

		// Dimension line
		ctx.strokeStyle = color;
		ctx.lineWidth = 1 / z;
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.stroke();

		// 45-degree architectural tick slashes
		const tick = 5 / z;
		const tx = (ux + nx) * 0.7071 * tick;
		const ty = (uy + ny) * 0.7071 * tick;
		ctx.lineWidth = 1.4 / z;
		ctx.beginPath();
		ctx.moveTo(a.x - tx, a.y - ty);
		ctx.lineTo(a.x + tx, a.y + ty);
		ctx.moveTo(b.x - tx, b.y - ty);
		ctx.lineTo(b.x + tx, b.y + ty);
		ctx.stroke();

		// Pill-backed JetBrains Mono label
		const midX = (a.x + b.x) / 2;
		const midY = (a.y + b.y) / 2;
		let angle = Math.atan2(dy, dx);
		if (angle > Math.PI / 2 || angle < -Math.PI / 2) {
			angle += Math.PI;
		}
		ctx.translate(midX, midY);
		ctx.rotate(angle);
		ctx.scale(1 / z, 1 / z);
		ctx.font = DIM_LABEL_FONT;
		const textW = ctx.measureText(label).width;
		const padX = 4;
		const pillH = 14;
		ctx.fillStyle = bgColor;
		ctx.fillRect(-textW / 2 - padX, -pillH / 2, textW + padX * 2, pillH);

		ctx.fillStyle = color;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, 0, 0.5);
		ctx.restore();
	}

	function drawAnnotation(
		ctx: CanvasRenderingContext2D,
		ann: { x: number; y: number; text: string; fontSize: number; rotationDeg: number },
		z: number,
		isSelected: boolean
	): void {
		ctx.save();
		ctx.translate(ann.x, ann.y);
		ctx.rotate((ann.rotationDeg * Math.PI) / 180);
		ctx.scale(1 / z, 1 / z);
		const px = 12 * (ann.fontSize || 1);
		ctx.font = `600 ${px}px "Inter", system-ui, sans-serif`;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		const tw = ctx.measureText(ann.text).width;
		if (isSelected) {
			const pad = 4;
			ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
			ctx.fillRect(-pad, -px * 0.75, tw + pad * 2, px * 1.5);
			ctx.strokeStyle = '#1D4ED8';
			ctx.lineWidth = 1.1;
			ctx.strokeRect(-pad, -px * 0.75, tw + pad * 2, px * 1.5);
		}
		ctx.fillStyle = isSelected ? '#1D4ED8' : '#111418';
		ctx.fillText(ann.text, 0, 0);
		ctx.restore();
	}

	function drawInteractiveOverlays(
		ctx: CanvasRenderingContext2D,
		z: number,
		bgColor: string
	): void {
		// Alignment snap guides
		if (snapGuides.length > 0) {
			ctx.save();
			ctx.strokeStyle = 'rgba(29, 78, 216, 0.45)';
			ctx.lineWidth = 1 / z;
			ctx.setLineDash([4 / z, 4 / z]);
			ctx.beginPath();
			for (const g of snapGuides) {
				ctx.moveTo(g.x1, g.y1);
				ctx.lineTo(g.x2, g.y2);
			}
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.restore();
		}

		// Drag-select box: solid for window (left→right), dashed for crossing (right→left)
		if (marquee) {
			const x = Math.min(marquee.a.x, marquee.b.x);
			const y = Math.min(marquee.a.y, marquee.b.y);
			const w = Math.abs(marquee.b.x - marquee.a.x);
			const h = Math.abs(marquee.b.y - marquee.a.y);
			ctx.save();
			const crossing = marquee.mode === 'crossing';
			ctx.fillStyle = crossing ? 'rgba(22, 163, 74, 0.08)' : 'rgba(29, 78, 216, 0.08)';
			ctx.strokeStyle = crossing ? '#16A34A' : '#1D4ED8';
			ctx.lineWidth = 1.2 / z;
			if (crossing) ctx.setLineDash([6 / z, 4 / z]);
			ctx.fillRect(x, y, w, h);
			ctx.strokeRect(x, y, w, h);
			ctx.restore();
		}

		// Room move snap markers
		for (const p of roomSnap.points) {
			drawSnapReticle(ctx, p, z, roomSnap.kind === 'corner' ? 'endpoint' : 'ortho');
		}

		// Wall drawing preview
		if (store.tool === 'wall') {
			if (wallStart) {
				const end = snappedWorld;
				const len = Math.hypot(end.x - wallStart.x, end.y - wallStart.y);
				const ang = Math.atan2(end.y - wallStart.y, end.x - wallStart.x);
				const thick = store.newWallProps().thickness;

				ctx.save();
				ctx.translate(wallStart.x, wallStart.y);
				ctx.rotate(ang);
				ctx.fillStyle = 'rgba(29, 78, 216, 0.25)';
				ctx.strokeStyle = '#1D4ED8';
				ctx.lineWidth = 1.5 / z;
				ctx.fillRect(0, -thick / 2, len, thick);
				ctx.strokeRect(0, -thick / 2, len, thick);
				ctx.restore();

				if (len > 0.05) {
					const deg = Math.round((((ang * 180) / Math.PI) % 360 + 360) % 360);
					const label = `${formatLength(len, store.plan.units)} · ${deg}°`;
					drawFloatingPill(ctx, (wallStart.x + end.x) / 2, (wallStart.y + end.y) / 2 - 18 / z, label, z);
				}
				drawSnapReticle(ctx, wallStart, z, 'endpoint');
			}
			if (cursorScreen) {
				drawSnapReticle(ctx, snappedWorld, z, snapKind);
			}
		}

		// Room box drag preview
		if (store.tool === 'room' && roomDragStart) {
			const x = Math.min(roomDragStart.x, snappedWorld.x);
			const y = Math.min(roomDragStart.y, snappedWorld.y);
			const w = Math.abs(snappedWorld.x - roomDragStart.x);
			const h = Math.abs(snappedWorld.y - roomDragStart.y);

			ctx.save();
			ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
			ctx.strokeStyle = '#1D4ED8';
			ctx.lineWidth = 1.6 / z;
			ctx.fillRect(x, y, w, h);
			ctx.strokeRect(x, y, w, h);
			ctx.restore();

			if (w > 0.1 && h > 0.1) {
				const lbl = `${formatLength(w, store.plan.units)} × ${formatLength(h, store.plan.units)} · ${formatArea(w * h, store.plan.units)}`;
				drawFloatingPill(ctx, x + w / 2, y + h / 2, lbl, z);
			}
		} else if (store.tool === 'room' && cursorScreen) {
			drawSnapReticle(ctx, snappedWorld, z, snapKind);
		}

		// Door / Window hover preview
		if ((store.tool === 'door' || store.tool === 'window') && cursorScreen) {
			const hit = findClosestWallForOpening(cursorWorld);
			if (hit) {
				const dims = defaultOpeningDimensions(store.activeOpeningKind);
				const previewOp: Opening = {
					id: '__preview__',
					wallId: hit.wall.id,
					kind: store.activeOpeningKind,
					t: hit.t,
					width: dims.width,
					height: dims.height,
					sillHeight: dims.sillHeight,
					swingDir: 1,
					swingSide: 1
				};
				ctx.save();
				ctx.globalAlpha = 0.78;
				drawOpening(ctx, hit.wall, previewOp, z, bgColor, true);
				ctx.restore();
			}
		}

		// Fixture ghost preview
		if (store.tool === 'fixture' && cursorScreen) {
			const sym = getSymbolById(store.activeFixtureSymbolId);
			if (sym) {
				const ghost: Fixture = {
					id: '__preview__',
					symbolId: sym.id,
					x: snappedWorld.x,
					y: snappedWorld.y,
					rotationDeg: fixturePreviewRot,
					width: sym.defaultWidth,
					depth: sym.defaultDepth,
					height: sym.defaultHeight
				};
				ctx.save();
				ctx.globalAlpha = 0.65;
				drawFixture(ctx, ghost, z, true);
				ctx.restore();
			}
		}

		// Custom dimension preview
		if (store.tool === 'dimension') {
			if (dimStep === 1 && dimP1) {
				ctx.save();
				ctx.strokeStyle = '#1D4ED8';
				ctx.lineWidth = 1.2 / z;
				ctx.setLineDash([4 / z, 4 / z]);
				ctx.beginPath();
				ctx.moveTo(dimP1.x, dimP1.y);
				ctx.lineTo(snappedWorld.x, snappedWorld.y);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.restore();
				drawSnapReticle(ctx, dimP1, z, 'endpoint');
			} else if (dimStep === 2 && dimP1 && dimP2) {
				const offset = computePerpOffset(dimP1, dimP2, cursorWorld);
				const len = Math.hypot(dimP2.x - dimP1.x, dimP2.y - dimP1.y);
				drawDimensionLine(
					ctx,
					dimP1,
					dimP2,
					offset,
					formatLength(len, store.plan.units),
					z,
					'#1D4ED8',
					bgColor
				);
			}
			if (cursorScreen) drawSnapReticle(ctx, snappedWorld, z, snapKind);
		}

		// Calibrate line preview
		if (store.tool === 'calibrate') {
			if (calibrateP1) {
				ctx.save();
				ctx.strokeStyle = '#1D4ED8';
				ctx.lineWidth = 2 / z;
				ctx.beginPath();
				ctx.moveTo(calibrateP1.x, calibrateP1.y);
				ctx.lineTo(cursorWorld.x, cursorWorld.y);
				ctx.stroke();
				ctx.restore();
				drawSnapReticle(ctx, calibrateP1, z, 'endpoint');
			}
			if (cursorScreen) drawSnapReticle(ctx, cursorWorld, z, 'endpoint');
		}
	}

	function drawSnapReticle(
		ctx: CanvasRenderingContext2D,
		pt: Point2D,
		z: number,
		kind: 'none' | 'endpoint' | 'grid' | 'ortho'
	): void {
		const r = (kind === 'endpoint' ? 6 : 4) / z;
		ctx.save();
		ctx.strokeStyle = '#1D4ED8';
		ctx.lineWidth = 1.5 / z;
		if (kind === 'endpoint') {
			ctx.strokeRect(pt.x - r, pt.y - r, r * 2, r * 2);
		} else {
			ctx.beginPath();
			ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.restore();
	}

	function drawFloatingPill(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		text: string,
		z: number
	): void {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(1 / z, 1 / z);
		ctx.font = '600 11px "JetBrains Mono", monospace';
		const tw = ctx.measureText(text).width;
		const padX = 7;
		const pillH = 20;
		ctx.fillStyle = '#1D4ED8';
		ctx.beginPath();
		ctx.roundRect(-tw / 2 - padX, -pillH / 2, tw + padX * 2, pillH, 4);
		ctx.fill();
		ctx.fillStyle = '#FFFFFF';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(text, 0, 0.5);
		ctx.restore();
	}

	function drawRulers(ctx: CanvasRenderingContext2D, opts: RenderOpts): void {
		const { width, height, camX: cx, camY: cy, zoom: z, rulerSize } = opts;
		const isImperial = store.plan.units === 'imperial';
		const unitM = isImperial ? 0.3048 : 1; // 1 ft or 1 m

		let stepUnits = 1;
		const steps = [1, 2, 5, 10, 20, 50];
		for (const s of steps) {
			if (s * unitM * z >= 46) {
				stepUnits = s;
				break;
			}
			stepUnits = s;
		}
		const stepM = stepUnits * unitM;

		// Top ruler
		ctx.fillStyle = '#FFFFFF';
		ctx.fillRect(0, 0, width, rulerSize);
		// Left ruler
		ctx.fillRect(0, 0, rulerSize, height);

		ctx.strokeStyle = '#DCDFE4';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, rulerSize - 0.5);
		ctx.lineTo(width, rulerSize - 0.5);
		ctx.moveTo(rulerSize - 0.5, 0);
		ctx.lineTo(rulerSize - 0.5, height);
		ctx.stroke();

		ctx.font = '500 9.5px "JetBrains Mono", monospace';
		ctx.fillStyle = '#525B66';
		ctx.strokeStyle = '#B8C0CC';

		// Horizontal ticks
		const startX = Math.floor(cx / stepM) * stepM;
		const endX = cx + (width - rulerSize) / z;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		for (let wx = startX; wx <= endX; wx += stepM) {
			const sx = Math.round(rulerSize + (wx - cx) * z) + 0.5;
			if (sx < rulerSize) continue;
			ctx.beginPath();
			ctx.moveTo(sx, rulerSize - 8);
			ctx.lineTo(sx, rulerSize);
			ctx.stroke();
			const val = Math.round(wx / unitM);
			ctx.fillText(isImperial ? `${val}'` : `${val}m`, sx + 3, 4);
		}

		// Vertical ticks
		const startY = Math.floor(cy / stepM) * stepM;
		const endY = cy + (height - rulerSize) / z;
		for (let wy = startY; wy <= endY; wy += stepM) {
			const sy = Math.round(rulerSize + (wy - cy) * z) + 0.5;
			if (sy < rulerSize) continue;
			ctx.beginPath();
			ctx.moveTo(rulerSize - 8, sy);
			ctx.lineTo(rulerSize, sy);
			ctx.stroke();
			const val = Math.round(wy / unitM);
			ctx.save();
			ctx.translate(4, sy + 3);
			ctx.rotate(Math.PI / 2);
			ctx.fillText(isImperial ? `${val}'` : `${val}m`, 0, -9);
			ctx.restore();
		}

		// Cursor crosshair indicator on rulers
		if (cursorScreen) {
			ctx.strokeStyle = '#1D4ED8';
			ctx.lineWidth = 1.5;
			if (cursorScreen.x >= rulerSize) {
				ctx.beginPath();
				ctx.moveTo(cursorScreen.x, 0);
				ctx.lineTo(cursorScreen.x, rulerSize);
				ctx.stroke();
			}
			if (cursorScreen.y >= rulerSize) {
				ctx.beginPath();
				ctx.moveTo(0, cursorScreen.y);
				ctx.lineTo(rulerSize, cursorScreen.y);
				ctx.stroke();
			}
		}

		// Top-left corner square
		ctx.fillStyle = '#F7F7F5';
		ctx.fillRect(0, 0, rulerSize - 1, rulerSize - 1);
		ctx.fillStyle = '#525B66';
		ctx.font = '600 8px "JetBrains Mono", monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(isImperial ? 'FT' : 'M', rulerSize / 2, rulerSize / 2);
	}

	function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number): void {
		ctx.save();
		ctx.translate(width / 2, height / 2);
		ctx.rotate(-Math.PI / 6);
		const fontSize = Math.max(24, Math.round(Math.min(width, height) * 0.042));
		ctx.font = `700 ${fontSize}px "Space Grotesk", "Inter", sans-serif`;
		ctx.fillStyle = 'rgba(180, 83, 9, 0.13)';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const stepX = fontSize * 14;
		const stepY = fontSize * 5;
		for (let y = -height; y <= height; y += stepY) {
			for (let x = -width; x <= width; x += stepX) {
				ctx.fillText('TRUEDRAFT CAD · PREVIEW', x, y);
			}
		}
		ctx.restore();
	}

	function computePerpOffset(p1: Point2D, p2: Point2D, cursor: Point2D): number {
		const dx = p2.x - p1.x;
		const dy = p2.y - p1.y;
		const len = Math.hypot(dx, dy) || 1;
		const nx = -dy / len;
		const ny = dx / len;
		return (cursor.x - p1.x) * nx + (cursor.y - p1.y) * ny;
	}

	// ==================== HIT TESTING ====================

	function hitTestSelection(worldPt: Point2D): {
		hit:
			| { kind: 'fixture_rotate'; fixture: Fixture }
			| { kind: 'wall_endpoint'; wall: Wall; end: 'start' | 'end' }
			| { kind: 'fixture'; fixture: Fixture }
			| { kind: 'opening'; opening: Opening; wall: Wall }
			| { kind: 'wall'; wall: Wall }
			| { kind: 'annotation'; annotation: { id: string; x: number; y: number } }
			| { kind: 'dimension'; id: string }
			| { kind: 'room'; room: DetectedRoom }
			| null;
	} {
		const handleTol = 11 / zoom;

		// 1. Rotate handle of selected fixture
		if (store.selection?.kind === 'fixture') {
			const fx = store.plan.fixtures.find((f) => f.id === store.selection?.id);
			if (fx) {
				const rad = (fx.rotationDeg * Math.PI) / 180;
				const localY = -fx.depth / 2 - 20 / zoom;
				const hx = fx.x - Math.sin(rad) * localY;
				const hy = fx.y + Math.cos(rad) * localY;
				if (Math.hypot(worldPt.x - hx, worldPt.y - hy) <= handleTol) {
					return { hit: { kind: 'fixture_rotate', fixture: fx } };
				}
			}
		}

		// 2. Endpoint handles of selected wall
		if (store.selection?.kind === 'wall') {
			const w = store.plan.walls.find((x) => x.id === store.selection?.id);
			if (w) {
				if (Math.hypot(worldPt.x - w.x1, worldPt.y - w.y1) <= handleTol) {
					return { hit: { kind: 'wall_endpoint', wall: w, end: 'start' } };
				}
				if (Math.hypot(worldPt.x - w.x2, worldPt.y - w.y2) <= handleTol) {
					return { hit: { kind: 'wall_endpoint', wall: w, end: 'end' } };
				}
			}
		}

		// 3. Fixtures (topmost first)
		if (store.plan.layers.fixtures) {
			for (let i = store.plan.fixtures.length - 1; i >= 0; i--) {
				const fx = store.plan.fixtures[i];
				const dx = worldPt.x - fx.x;
				const dy = worldPt.y - fx.y;
				const rad = (-fx.rotationDeg * Math.PI) / 180;
				const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
				const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
				const pad = 4 / zoom;
				if (Math.abs(lx) <= fx.width / 2 + pad && Math.abs(ly) <= fx.depth / 2 + pad) {
					return { hit: { kind: 'fixture', fixture: fx } };
				}
			}
		}

		// 4. Openings
		if (store.plan.layers.openings) {
			for (const op of store.plan.openings) {
				const w = store.plan.walls.find((x) => x.id === op.wallId);
				if (!w) continue;
				const cx = w.x1 + (w.x2 - w.x1) * op.t;
				const cy = w.y1 + (w.y2 - w.y1) * op.t;
				if (Math.hypot(worldPt.x - cx, worldPt.y - cy) <= Math.max(op.width / 2, 12 / zoom)) {
					return { hit: { kind: 'opening', opening: op, wall: w } };
				}
			}
		}

		// 5. Walls
		if (store.plan.layers.walls) {
			for (const w of store.plan.walls) {
				const res = pointToSegment(worldPt, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
				if (res.dist <= Math.max(w.thickness / 2 + 4 / zoom, 8 / zoom)) {
					return { hit: { kind: 'wall', wall: w } };
				}
			}
		}

		// 6. Annotations
		if (store.plan.layers.annotations) {
			for (const ann of store.plan.annotations) {
				const approxW = Math.max(0.6, ann.text.length * (7 / zoom) * (ann.fontSize || 1));
				const approxH = (16 / zoom) * (ann.fontSize || 1);
				if (
					worldPt.x >= ann.x - 0.1 &&
					worldPt.x <= ann.x + approxW &&
					Math.abs(worldPt.y - ann.y) <= approxH
				) {
					return { hit: { kind: 'annotation', annotation: ann } };
				}
			}
		}

		// 7. Custom dimensions
		if (store.plan.layers.dimensions) {
			for (const d of store.plan.dimensions) {
				const dx = d.x2 - d.x1;
				const dy = d.y2 - d.y1;
				const len = Math.hypot(dx, dy) || 1;
				const nx = -dy / len;
				const ny = dx / len;
				const a = { x: d.x1 + nx * d.offset, y: d.y1 + ny * d.offset };
				const b = { x: d.x2 + nx * d.offset, y: d.y2 + ny * d.offset };
				if (pointToSegment(worldPt, a, b).dist <= 10 / zoom) {
					return { hit: { kind: 'dimension', id: d.id } };
				}
			}
		}

		// 8. Rooms
		if (store.plan.layers.rooms) {
			for (const r of store.computed.rooms) {
				if (pointInPolygon(worldPt, r.polygon)) {
					return { hit: { kind: 'room', room: r } };
				}
			}
		}

		return { hit: null };
	}

	// ==================== POINTER EVENTS ====================

	function getCanvasLocalPoint(e: PointerEvent | WheelEvent | MouseEvent): Point2D {
		const rect = canvasEl?.getBoundingClientRect();
		if (!rect) return { x: 0, y: 0 };
		return { x: e.clientX - rect.left, y: e.clientY - rect.top };
	}

	function onPointerDown(e: PointerEvent): void {
		if (!canvasEl) return;
		// An undecided inspector preview must not end up in a drag's base snapshot.
		store.interruptPreview();
		const pt = getCanvasLocalPoint(e);
		const worldPt = screenToWorld(pt.x, pt.y);
		cursorScreen = pt;
		cursorWorld = worldPt;

		// Middle mouse, right-click while drawing, or Space/Pan tool
		if (e.button === 2) {
			if (wallStart) {
				wallStart = null;
				typedLengthBuf = '';
			}
			if (dimStep !== 0) {
				dimStep = 0;
				dimP1 = null;
				dimP2 = null;
			}
			calibrateP1 = null;
			return;
		}

		// Align mode: drag slides the map under the plan, Shift-drag rotates it about the anchor.
		// It wins over the Pan tool; Space-drag and the middle button still pan the view.
		if (e.button === 0 && !spaceHeld && store.basemapAlign && store.plan.geo) {
			dragState = {
				kind: 'map_align',
				startWorld: { ...worldPt },
				geo0: { ...store.plan.geo, anchor: { ...store.plan.geo.anchor } },
				north0: store.plan.projectMeta.northAngleDeg,
				rotate: e.shiftKey,
				historyPushed: false
			};
			canvasEl.setPointerCapture(e.pointerId);
			return;
		}

		if (e.button === 1 || store.tool === 'pan' || spaceHeld) {
			isPanning = true;
			spaceDragged = spaceHeld;
			panStartScreen = pt;
			panStartCam = { x: camX, y: camY };
			canvasEl.setPointerCapture(e.pointerId);
			return;
		}

		if (e.button !== 0) return;

		const snapRes = computeSnappedPoint(worldPt, wallStart ?? roomDragStart ?? dimP1);
		snappedWorld = snapRes.pt;
		snapKind = snapRes.kind;
		snapGuides = snapRes.guides;

		switch (store.tool) {
			case 'wall': {
				if (!wallStart) {
					wallStart = { ...snappedWorld };
					typedLengthBuf = '';
				} else {
					const dist = Math.hypot(snappedWorld.x - wallStart.x, snappedWorld.y - wallStart.y);
					if (dist >= 0.05) {
						const created = store.addWall({
							x1: wallStart.x,
							y1: wallStart.y,
							x2: snappedWorld.x,
							y2: snappedWorld.y,
							...store.newWallProps()
						});
						store.selection = { kind: 'wall', id: created.id };
						wallStart = { ...snappedWorld };
						typedLengthBuf = '';
					}
				}
				break;
			}

			case 'room': {
				roomDragStart = { ...snappedWorld };
				canvasEl.setPointerCapture(e.pointerId);
				break;
			}

			case 'door':
			case 'window': {
				const hit = findClosestWallForOpening(worldPt);
				if (hit) {
					const dims = defaultOpeningDimensions(store.activeOpeningKind);
					const created = store.addOpening({
						wallId: hit.wall.id,
						kind: store.activeOpeningKind,
						t: hit.t,
						width: dims.width,
						height: dims.height,
						sillHeight: dims.sillHeight,
						swingDir: 1,
						swingSide: 1
					});
					store.selection = { kind: 'opening', id: created.id };
				} else {
					store.showToast('Click directly on a wall to place an opening', 'info');
				}
				break;
			}

			case 'fixture': {
				const sym = getSymbolById(store.activeFixtureSymbolId);
				if (sym) {
					const created = store.addFixture({
						symbolId: sym.id,
						x: snappedWorld.x,
						y: snappedWorld.y,
						rotationDeg: fixturePreviewRot,
						width: sym.defaultWidth,
						depth: sym.defaultDepth,
						height: sym.defaultHeight,
						elevation: sym.defaultElevation
					});
					store.selection = { kind: 'fixture', id: created.id };
				}
				break;
			}

			case 'dimension': {
				if (dimStep === 0) {
					dimP1 = { ...snappedWorld };
					dimStep = 1;
				} else if (dimStep === 1 && dimP1) {
					if (Math.hypot(snappedWorld.x - dimP1.x, snappedWorld.y - dimP1.y) >= 0.05) {
						dimP2 = { ...snappedWorld };
						dimStep = 2;
					}
				} else if (dimStep === 2 && dimP1 && dimP2) {
					const offset = computePerpOffset(dimP1, dimP2, worldPt);
					const created = store.addDimension({
						x1: dimP1.x,
						y1: dimP1.y,
						x2: dimP2.x,
						y2: dimP2.y,
						offset
					});
					store.selection = { kind: 'dimension', id: created.id };
					dimStep = 0;
					dimP1 = null;
					dimP2 = null;
				}
				break;
			}

			case 'text': {
				inlineTextPos = { world: { ...snappedWorld }, screen: { ...pt } };
				inlineTextVal = '';
				queueMicrotask(() => inlineInputEl?.focus());
				break;
			}

			case 'calibrate': {
				if (!calibrateP1) {
					calibrateP1 = { ...worldPt };
				} else {
					const p1 = calibrateP1;
					const p2 = { ...worldPt };
					calibrateP1 = null;
					const worldDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
					const mpp = store.plan.underlay?.metersPerPixel || 0.01;
					const pixelDist = worldDist / mpp;
					if (pixelDist > 2 && onRequestCalibrate) {
						onRequestCalibrate(pixelDist, p1, p2);
					}
				}
				break;
			}

			case 'select': {
				// Shift-click toggles an item in or out of the selection.
				if (e.shiftKey) {
					const item = selectionItemAt(worldPt);
					if (item) {
						toggleInSelection(item);
						dragState = null;
						return;
					}
				} else if (store.multiSelection.length > 0) {
					// Pressing on anything that is part of the multi-selection drags the whole selection.
					if (multiSelectionContains(worldPt)) {
						const items = [...store.multiSelection];
						const info = selectionSnapInfo(store.plan, items);
						dragState = {
							kind: 'multi_move',
							items,
							base: store.snapshotPlan(),
							points: info.points,
							targets: info.targets,
							startWorld: { ...worldPt },
							historyPushed: false,
							warned: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						return;
					}
					store.multiSelection = [];
				}
				const dimHit = hitDimensionLabel(worldPt);
				if (dimHit) {
					store.selection = { kind: dimHit.target.kind, id: dimHit.target.id };
					dragState = null;
					openDimensionEditor(dimHit);
					return;
				}
				const { hit } = hitTestSelection(worldPt);
				if (!hit) {
					// Empty space: start a drag-select box (Shift adds to the current selection).
					if (!e.shiftKey) store.clearSelection();
					dragState = {
						kind: 'marquee',
						start: { ...worldPt },
						additive: e.shiftKey,
						historyPushed: true
					};
					canvasEl.setPointerCapture(e.pointerId);
					return;
				}
				switch (hit.kind) {
					case 'fixture_rotate':
						dragState = {
							kind: 'fixture_rotate',
							fixtureId: hit.fixture.id,
							center: { x: hit.fixture.x, y: hit.fixture.y },
							historyPushed: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;

					case 'wall_endpoint': {
						const targetX = hit.end === 'start' ? hit.wall.x1 : hit.wall.x2;
						const targetY = hit.end === 'start' ? hit.wall.y1 : hit.wall.y2;
						const linked: Array<{ wallId: string; end: 'start' | 'end' }> = [];
						for (const w of store.plan.walls) {
							if (Math.hypot(w.x1 - targetX, w.y1 - targetY) < 0.025) {
								linked.push({ wallId: w.id, end: 'start' });
							}
							if (Math.hypot(w.x2 - targetX, w.y2 - targetY) < 0.025) {
								linked.push({ wallId: w.id, end: 'end' });
							}
						}
						dragState = { kind: 'wall_endpoint', linked, historyPushed: false };
						canvasEl.setPointerCapture(e.pointerId);
						break;
					}

					case 'fixture':
						store.selection = { kind: 'fixture', id: hit.fixture.id };
						dragState = {
							kind: 'fixture_move',
							fixtureId: hit.fixture.id,
							offsetX: hit.fixture.x - worldPt.x,
							offsetY: hit.fixture.y - worldPt.y,
							historyPushed: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;

					case 'opening':
						store.selection = { kind: 'opening', id: hit.opening.id };
						dragState = {
							kind: 'opening_slide',
							openingId: hit.opening.id,
							wall: hit.wall,
							historyPushed: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;

					case 'wall':
						store.selection = { kind: 'wall', id: hit.wall.id };
						dragState = {
							kind: 'wall_move',
							wallId: hit.wall.id,
							origWall: { ...hit.wall },
							startWorld: { ...worldPt },
							historyPushed: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;

					case 'annotation':
						store.selection = { kind: 'annotation', id: hit.annotation.id };
						dragState = {
							kind: 'annotation_move',
							annotationId: hit.annotation.id,
							offsetX: hit.annotation.x - worldPt.x,
							offsetY: hit.annotation.y - worldPt.y,
							historyPushed: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;

					case 'dimension':
						store.selection = { kind: 'dimension', id: hit.id };
						break;

					case 'room':
						store.selection = { kind: 'room', id: hit.room.centroidKey };
						dragState = {
							kind: 'room_move',
							room: hit.room,
							base: store.snapshotPlan(),
							targets: roomSnapTargets(store.plan, hit.room.polygon),
							detachTargets: roomSnapTargets(store.plan, hit.room.polygon, true),
							startWorld: { ...worldPt },
							historyPushed: false,
							warned: false
						};
						canvasEl.setPointerCapture(e.pointerId);
						break;
				}
				break;
			}
		}
	}

	function onPointerMove(e: PointerEvent): void {
		const pt = getCanvasLocalPoint(e);
		cursorScreen = pt;

		if (isPanning) {
			camX = panStartCam.x - (pt.x - panStartScreen.x) / zoom;
			camY = panStartCam.y - (pt.y - panStartScreen.y) / zoom;
			return;
		}

		const worldPt = screenToWorld(pt.x, pt.y);
		cursorWorld = worldPt;

		const anchor = wallStart ?? roomDragStart ?? dimP1;
		const snapRes = computeSnappedPoint(worldPt, anchor);
		snappedWorld = snapRes.pt;
		snapKind = snapRes.kind;
		snapGuides = snapRes.guides;

		if (!dragState) return;

		if (dragState.kind === 'marquee') {
			marquee = {
				a: dragState.start,
				b: { ...worldPt },
				mode: worldPt.x >= dragState.start.x ? 'window' : 'crossing'
			};
			return;
		}

		if (dragState.kind === 'map_align') {
			const { geo0, north0, startWorld } = dragState;
			const a = geo0.anchor;
			if (dragState.rotate) {
				// Turn the map with the cursor around the anchor (clockwise on screen = clockwise north).
				const ang = (p: Point2D) => Math.atan2(p.y - a.y, p.x - a.x);
				const delta = ((ang(worldPt) - ang(startWorld)) * 180) / Math.PI;
				const north = Math.round((((north0 + delta) % 360) + 360) % 360 * 10) / 10;
				store.alignMapFrom(geo0, north, dragState.historyPushed);
			} else {
				// Move the map with the cursor: the anchor now shows the place that was under (anchor − drag).
				const ll = planToLatLon(geo0, north0, {
					x: a.x - (worldPt.x - startWorld.x),
					y: a.y - (worldPt.y - startWorld.y)
				});
				store.alignMapFrom({ ...geo0, lat: ll.lat, lon: ll.lon }, north0, dragState.historyPushed);
			}
			dragState.historyPushed = true;
			return;
		}

		if (dragState.kind === 'multi_move') {
			const res = snapRoomDelta(
				dragState.points,
				store.snap.endpoint ? dragState.targets : [],
				worldPt.x - dragState.startWorld.x,
				worldPt.y - dragState.startWorld.y,
				12 / zoom,
				store.snap.grid ? store.snap.gridStepM : 0.01
			);
			roomSnap = { kind: res.kind, points: res.points };
			if (res.dx === 0 && res.dy === 0 && !dragState.historyPushed) return;
			const applied = store.moveSelectionFrom(dragState.base, dragState.items, res.dx, res.dy, {
				historyPushed: dragState.historyPushed
			});
			if (applied) {
				dragState.historyPushed = true;
			} else if (!dragState.warned) {
				dragState.warned = true;
				roomSnap = { kind: 'none', points: [] };
				store.showToast(
					'The selection includes the fixed origin corner, so it stays put. Double-click the origin to release it.',
					'info'
				);
			}
			return;
		}

		if (dragState.kind === 'room_move') {
			// Alt (Option) unsnaps the room from walls it shares; it can be toggled mid-drag.
			const detach = e.altKey;
			const res = snapRoomDelta(
				dragState.room.polygon,
				store.snap.endpoint ? (detach ? dragState.detachTargets : dragState.targets) : [],
				worldPt.x - dragState.startWorld.x,
				worldPt.y - dragState.startWorld.y,
				12 / zoom,
				store.snap.grid ? store.snap.gridStepM : 0.01
			);
			const { dx, dy } = res;
			roomSnap = { kind: res.kind, points: res.points };
			// A plain click on a room selects it without creating an undo entry.
			if (dx === 0 && dy === 0 && !dragState.historyPushed) return;
			const applied = store.moveRoomFrom(dragState.base, dragState.room, dx, dy, {
				detach,
				historyPushed: dragState.historyPushed
			});
			if (applied) {
				dragState.historyPushed = true;
			} else {
				roomSnap = { kind: 'none', points: [] };
				if (!dragState.warned) {
					dragState.warned = true;
					store.showToast(
						'This room holds the fixed origin corner. Hold Alt to unsnap it from the walls it shares, or double-click the origin to release it.',
						'info'
					);
				}
			}
			return;
		}

		if (!dragState.historyPushed) {
			store.pushHistory();
			dragState.historyPushed = true;
		}

		switch (dragState.kind) {
			case 'wall_endpoint':
				store.moveWallEndpoints(
					dragState.linked.map((l) => ({
						wallId: l.wallId,
						end: l.end,
						x: snappedWorld.x,
						y: snappedWorld.y
					})),
					false
				);
				break;

			case 'wall_move': {
				const step = store.snap.grid ? store.snap.gridStepM : 0.01;
				const dx = Math.round((worldPt.x - dragState.startWorld.x) / step) * step;
				const dy = Math.round((worldPt.y - dragState.startWorld.y) / step) * step;
				store.updateWall(
					dragState.wallId,
					{
						x1: dragState.origWall.x1 + dx,
						y1: dragState.origWall.y1 + dy,
						x2: dragState.origWall.x2 + dx,
						y2: dragState.origWall.y2 + dy
					},
					false
				);
				break;
			}

			case 'opening_slide': {
				const openingId = dragState.openingId;
				const res = pointToSegment(
					worldPt,
					{ x: dragState.wall.x1, y: dragState.wall.y1 },
					{ x: dragState.wall.x2, y: dragState.wall.y2 }
				);
				const op = store.plan.openings.find((o) => o.id === openingId);
				const wLen = wallLength(dragState.wall) || 1;
				const margin = op ? Math.min(0.45, op.width / (2 * wLen) + 0.02) : 0.08;
				const clampedT = Math.min(1 - margin, Math.max(margin, res.t));
				store.updateOpening(openingId, { t: clampedT }, false);
				break;
			}

			case 'fixture_move': {
				const rawX = worldPt.x + dragState.offsetX;
				const rawY = worldPt.y + dragState.offsetY;
				const step = store.snap.grid ? store.snap.gridStepM / 2 : 0.01;
				store.updateFixture(
					dragState.fixtureId,
					{
						x: Math.round(rawX / step) * step,
						y: Math.round(rawY / step) * step
					},
					false
				);
				break;
			}

			case 'fixture_rotate': {
				const ang =
					(Math.atan2(worldPt.y - dragState.center.y, worldPt.x - dragState.center.x) * 180) /
						Math.PI +
					90;
				const snappedDeg = e.shiftKey ? Math.round(ang) : Math.round(ang / 15) * 15;
				store.updateFixture(
					dragState.fixtureId,
					{ rotationDeg: ((snappedDeg % 360) + 360) % 360 },
					false
				);
				break;
			}

			case 'annotation_move':
				store.updateAnnotation(
					dragState.annotationId,
					{
						x: worldPt.x + dragState.offsetX,
						y: worldPt.y + dragState.offsetY
					},
					false
				);
				break;
		}
	}

	function onPointerUp(e: PointerEvent): void {
		if (isPanning) {
			isPanning = false;
			if (canvasEl?.hasPointerCapture(e.pointerId)) {
				canvasEl.releasePointerCapture(e.pointerId);
			}
			return;
		}

		if (store.tool === 'room' && roomDragStart) {
			const x = Math.min(roomDragStart.x, snappedWorld.x);
			const y = Math.min(roomDragStart.y, snappedWorld.y);
			const w = Math.abs(snappedWorld.x - roomDragStart.x);
			const h = Math.abs(snappedWorld.y - roomDragStart.y);
			roomDragStart = null;
			if (w >= 0.4 && h >= 0.4) {
				const boxWalls = generateRoomBoxWalls({
					shape: 'rectangle',
					originX: x,
					originY: y,
					widthM: w,
					depthM: h,
					exterior: store.newWallProps().exterior
				});
				const typeId = store.activeWallType?.id;
				store.addWallsBatch(typeId ? boxWalls.map((bw) => ({ ...bw, typeId })) : boxWalls);
			}
			if (canvasEl?.hasPointerCapture(e.pointerId)) {
				canvasEl.releasePointerCapture(e.pointerId);
			}
			return;
		}

		if (dragState?.kind === 'marquee') {
			const box = marquee;
			const additive = dragState.additive;
			marquee = null;
			if (box && Math.hypot(box.b.x - box.a.x, box.b.y - box.a.y) * zoom > 4) {
				const rect = {
					minX: Math.min(box.a.x, box.b.x),
					minY: Math.min(box.a.y, box.b.y),
					maxX: Math.max(box.a.x, box.b.x),
					maxY: Math.max(box.a.y, box.b.y)
				};
				const found = itemsInRect(store.plan, store.computed.rooms, rect, box.mode) as Selection[];
				const base = additive ? currentSelectionItems() : [];
				const merged = [...base];
				for (const it of found) {
					if (!merged.some((m) => m.kind === it.kind && m.id === it.id)) merged.push(it);
				}
				store.selectItems(merged);
			}
		}

		if (dragState) {
			dragState = null;
			roomSnap = { kind: 'none', points: [] };
			if (canvasEl?.hasPointerCapture(e.pointerId)) {
				canvasEl.releasePointerCapture(e.pointerId);
			}
		}
	}

	/** True if the point hits an item of the multi-selection, or lies inside a selected room. */
	function multiSelectionContains(worldPt: Point2D): boolean {
		const item = selectionItemAt(worldPt);
		if (item && store.isSelected(item.kind, item.id)) return true;
		return store.computed.rooms.some(
			(r) => store.isSelected('room', r.centroidKey) && pointInPolygon(worldPt, r.polygon)
		);
	}

	function currentSelectionItems(): Selection[] {
		if (store.multiSelection.length > 0) return [...store.multiSelection];
		return store.selection ? [store.selection] : [];
	}

	function toggleInSelection(item: Selection): void {
		const items = currentSelectionItems();
		const idx = items.findIndex((s) => s.kind === item.kind && s.id === item.id);
		if (idx >= 0) items.splice(idx, 1);
		else items.push(item);
		store.selectItems(items);
	}

	/** The selectable item under the cursor (ignores handles), for Shift-click toggling. */
	function selectionItemAt(worldPt: Point2D): Selection | null {
		const { hit } = hitTestSelection(worldPt);
		if (!hit) return null;
		switch (hit.kind) {
			case 'fixture':
			case 'fixture_rotate':
				return { kind: 'fixture', id: hit.fixture.id };
			case 'wall':
			case 'wall_endpoint':
				return { kind: 'wall', id: hit.wall.id };
			case 'opening':
				return { kind: 'opening', id: hit.opening.id };
			case 'annotation':
				return { kind: 'annotation', id: hit.annotation.id };
			case 'dimension':
				return { kind: 'dimension', id: hit.id };
			case 'room':
				return { kind: 'room', id: hit.room.centroidKey };
		}
	}

	function onDoubleClick(e: MouseEvent): void {
		if (store.tool === 'wall' && wallStart) {
			wallStart = null;
			typedLengthBuf = '';
			return;
		}
		if (store.tool === 'select') {
			const pt = getCanvasLocalPoint(e);
			const corner = nearestWallCorner(screenToWorld(pt.x, pt.y), 11 / zoom);
			if (!corner) return;
			const o = store.plan.origin;
			if (o && Math.hypot(o.x - corner.x, o.y - corner.y) < 1e-6) {
				store.setOrigin(null);
				store.showToast('Origin cleared', 'info');
			} else {
				store.setOrigin(corner);
				store.showToast('Corner set as fixed origin. It will never move.', 'success');
			}
		}
	}

	function nearestWallCorner(p: Point2D, tol: number): Point2D | null {
		let best: Point2D | null = null;
		let bestD = tol;
		for (const w of store.plan.walls) {
			for (const c of [
				{ x: w.x1, y: w.y1 },
				{ x: w.x2, y: w.y2 }
			]) {
				const d = Math.hypot(c.x - p.x, c.y - p.y);
				if (d <= bestD) {
					bestD = d;
					best = c;
				}
			}
		}
		return best;
	}

	function onWheel(e: WheelEvent): void {
		e.preventDefault();
		dimEdit = null; // its screen position would go stale
		const pt = getCanvasLocalPoint(e);
		// Pinch-to-zoom on trackpads fires wheel with ctrlKey=true
		if (e.ctrlKey) {
			const factor = Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * 0.01);
			zoomAtScreenPoint(pt.x, pt.y, factor);
			return;
		}
		// Horizontal / two-finger trackpad pan — prevents accidental swipe-back navigation
		if (Math.abs(e.deltaX) > 0 && Math.abs(e.deltaX) >= Math.abs(e.deltaY) * 0.25) {
			if (store.basemapAlign && store.plan.geo) {
				nudgeMap(-e.deltaX / zoom, -e.deltaY / zoom);
				return;
			}
			camX += e.deltaX / zoom;
			camY += e.deltaY / zoom;
			return;
		}
		const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
		zoomAtScreenPoint(pt.x, pt.y, factor);
	}

	let wheelAlignTimer: ReturnType<typeof setTimeout> | null = null;

	/**
	 * Slide the map by (dx, dy) plan meters, as a two-finger swipe does in align mode. A burst of
	 * swipe events becomes a single undo step.
	 */
	function nudgeMap(dx: number, dy: number): void {
		const geo = store.plan.geo;
		if (!geo) return;
		const north = store.plan.projectMeta.northAngleDeg;
		// The map moves by (dx, dy): the anchor now shows the place that was at (anchor − d).
		const ll = planToLatLon(geo, north, { x: geo.anchor.x - dx, y: geo.anchor.y - dy });
		store.alignMapFrom({ ...geo, lat: ll.lat, lon: ll.lon }, north, wheelAlignTimer !== null);
		if (wheelAlignTimer) clearTimeout(wheelAlignTimer);
		wheelAlignTimer = setTimeout(() => (wheelAlignTimer = null), 400);
	}

	function commitInlineText(): void {
		if (!inlineTextPos) return;
		const text = inlineTextVal.trim() || 'NOTE';
		const created = store.addAnnotation({
			x: inlineTextPos.world.x,
			y: inlineTextPos.world.y,
			text,
			fontSize: 1,
			rotationDeg: 0
		});
		store.selection = { kind: 'annotation', id: created.id };
		inlineTextPos = null;
		inlineTextVal = '';
	}

	// ==================== KEYBOARD SHORTCUTS ====================

	function isTypingInInput(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	function onKeyDown(e: KeyboardEvent): void {
		if (isTypingInInput(e.target)) return;

		// Undo / Redo
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			if (e.shiftKey) store.redo();
			else store.undo();
			return;
		}
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
			e.preventDefault();
			store.redo();
			return;
		}

		// Exact length entry while drawing a wall
		if (store.tool === 'wall' && wallStart) {
			if (e.key === 'Enter' && typedLengthBuf.trim().length > 0) {
				e.preventDefault();
				const parsedM = parseLength(typedLengthBuf, store.plan.units);
				if (parsedM !== null && parsedM >= 0.05) {
					const ang = Math.atan2(snappedWorld.y - wallStart.y, snappedWorld.x - wallStart.x);
					const endX = wallStart.x + Math.cos(ang) * parsedM;
					const endY = wallStart.y + Math.sin(ang) * parsedM;
					const created = store.addWall({
						x1: wallStart.x,
						y1: wallStart.y,
						x2: endX,
						y2: endY,
						...store.newWallProps()
					});
					store.selection = { kind: 'wall', id: created.id };
					wallStart = { x: endX, y: endY };
					typedLengthBuf = '';
				} else {
					store.showToast(`Could not parse length "${typedLengthBuf}"`, 'error');
				}
				return;
			}
			if (e.key === 'Backspace' && typedLengthBuf.length > 0) {
				e.preventDefault();
				typedLengthBuf = typedLengthBuf.slice(0, -1);
				return;
			}
			if (/^[0-9'"./\- mcfi]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
				// Only capture letters if we already started typing digits
				if (/^[a-z ]$/i.test(e.key) && typedLengthBuf.length === 0) {
					// fall through to normal shortcuts
				} else {
					e.preventDefault();
					typedLengthBuf += e.key;
					return;
				}
			}
		}

		if (e.key === 'Escape') {
			wallStart = null;
			typedLengthBuf = '';
			roomDragStart = null;
			dimStep = 0;
			dimP1 = null;
			dimP2 = null;
			calibrateP1 = null;
			inlineTextPos = null;
			marquee = null;
			store.basemapAlign = false;
			store.clearSelection();
			store.setTool('select');
			return;
		}

		if (e.key === 'Delete' || e.key === 'Backspace') {
			if (store.selection || store.multiSelection.length > 0) {
				e.preventDefault();
				store.deleteSelection();
			}
			return;
		}

		if (e.code === 'Space') {
			e.preventDefault();
			if (!spaceHeld) {
				spaceHeld = true;
				spaceDragged = false;
			}
			return;
		}

		if (e.metaKey || e.ctrlKey || e.altKey) return;

		switch (e.key.toLowerCase()) {
			case 'v':
				store.setTool('select');
				break;
			case 'w':
				store.setTool('wall');
				break;
			case 'b':
				store.setTool('room');
				break;
			case 'd':
				store.setTool('door');
				break;
			case 'n':
				store.setTool('window');
				break;
			case 'm':
				store.setTool('dimension');
				break;
			case 't':
				store.setTool('text');
				break;
			case 'h':
				store.setTool('pan');
				break;
			case 'f':
				fitToPlan();
				break;
			case 'g':
				store.toggleLayer('grid');
				break;
			case 'r': {
				const delta = e.shiftKey ? 15 : 45;
				if (store.tool === 'fixture') {
					fixturePreviewRot = (fixturePreviewRot + delta) % 360;
				} else if (store.selection?.kind === 'fixture') {
					store.rotateFixture(store.selection.id, delta);
				}
				break;
			}
		}
	}

	function onKeyUp(e: KeyboardEvent): void {
		if (e.code === 'Space') {
			const wasTap = spaceHeld && !spaceDragged;
			spaceHeld = false;
			spaceDragged = false;
			if (wasTap && store.selection?.kind === 'opening') {
				store.flipOpeningSwing(store.selection.id);
			}
		}
	}

	// Reset transient tool state when tool changes
	$effect(() => {
		const _t = store.tool;
		wallStart = null;
		typedLengthBuf = '';
		roomDragStart = null;
		dimStep = 0;
		dimP1 = null;
		dimP2 = null;
		calibrateP1 = null;
	});

	// Resize observer & initial fit
	onMount(() => {
		if (!containerEl) return;
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) {
				viewportW = Math.max(200, Math.floor(entry.contentRect.width));
				viewportH = Math.max(200, Math.floor(entry.contentRect.height));
			}
		});
		ro.observe(containerEl);
		viewportW = Math.max(200, containerEl.clientWidth);
		viewportH = Math.max(200, containerEl.clientHeight);
		fitToPlan();

			const el = canvasEl;
			el?.addEventListener('wheel', onWheel, { passive: false });
			window.addEventListener('keydown', onKeyDown);
			window.addEventListener('keyup', onKeyUp);
			return () => {
				ro.disconnect();
				el?.removeEventListener('wheel', onWheel);
				window.removeEventListener('keydown', onKeyDown);
				window.removeEventListener('keyup', onKeyUp);
			};
	});

	// Reactive render loop
	$effect(() => {
		if (!canvasEl) return;
		// Track all reactive dependencies
		const _w = viewportW;
		const _h = viewportH;
		const _cx = camX;
		const _cy = camY;
		const _z = zoom;
		const _plan = store.plan;
		const _comp = store.computed;
		const _sel = store.selection;
		const _tool = store.tool;
		const _cur = cursorScreen;
		const _snap = snappedWorld;
		const _ws = wallStart;
		const _rs = roomDragStart;
		const _rot = fixturePreviewRot;
		const _ds = dimStep;
		const _cp = calibrateP1;
		const _img = underlayImg;
		const _ghost = store.showGhostBelow;
		const _below = store.belowLevel;
		const _roomSnap = roomSnap;
		const _marquee = marquee;
		void [tileTick, store.basemap, store.basemapAlign];
		const _multi = store.multiSelection;
		void [_marquee, _multi, _plan, _comp, _sel, _tool, _cur, _snap, _ws, _rs, _rot, _ds, _cp, _img, _ghost, _below, _roomSnap];

		const dpr = window.devicePixelRatio || 1;
		if (canvasEl.width !== Math.round(_w * dpr) || canvasEl.height !== Math.round(_h * dpr)) {
			canvasEl.width = Math.round(_w * dpr);
			canvasEl.height = Math.round(_h * dpr);
		}
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;
		ctx.save();
		ctx.scale(dpr, dpr);
		drawScene(ctx, {
			width: _w,
			height: _h,
			camX: _cx,
			camY: _cy,
			zoom: _z,
			rulerSize: RULER_SIZE,
			interactive: true,
			bgColor: '#F7F7F5',
			watermarked: false
		});
		ctx.restore();
	});

	let cursorStyle = $derived.by(() => {
		if (isPanning) return 'grabbing';
		if (spaceHeld || store.tool === 'pan') return 'grab';
		if (store.basemapAlign && store.plan.geo) return 'move';
		if (store.tool === 'select') {
			// Depends on cursor, camera and plan so it refreshes as any of them change.
			void [cursorWorld, zoom, store.plan, store.selection];
			if (!dragState && cursorScreen && hitDimensionLabel(cursorWorld)) return 'text';
			return 'default';
		}
		return 'crosshair';
	});
</script>

<div class="canvas-shell" bind:this={containerEl}>
	<canvas
		bind:this={canvasEl}
		class="cad-canvas"
		style:cursor={cursorStyle}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
			onpointerleave={() => (cursorScreen = null)}
			ondblclick={onDoubleClick}
			oncontextmenu={(e) => e.preventDefault()}
		></canvas>

	{#if inlineTextPos}
		<form
			class="inline-text-form"
			style:left="{inlineTextPos.screen.x}px"
			style:top="{inlineTextPos.screen.y}px"
			onsubmit={(e) => {
				e.preventDefault();
				commitInlineText();
			}}
		>
			<input
				bind:this={inlineInputEl}
				bind:value={inlineTextVal}
				placeholder="Callout note..."
				onblur={commitInlineText}
				onkeydown={(e) => {
					if (e.key === 'Escape') {
						inlineTextPos = null;
						inlineTextVal = '';
					}
				}}
			/>
		</form>
	{/if}

	{#if dimEdit}
		<form
			class="dim-edit-form"
			style:left="{dimEdit.screen.x}px"
			style:top="{dimEdit.screen.y}px"
			onsubmit={(e) => {
				e.preventDefault();
				commitDimensionEdit();
			}}
		>
			<input
				bind:this={dimEditInputEl}
				bind:value={dimEdit.value}
				aria-label="Dimension length"
				spellcheck="false"
				autocomplete="off"
				onblur={() => (dimEdit = null)}
				onkeydown={(e) => {
					if (e.key === 'Escape') dimEdit = null;
				}}
			/>
			{#if dimEditWall}
				<button
					type="button"
					class="dim-lock-btn"
					class:active={dimEditWall.lockedLength !== undefined}
					title={dimEditWall.lockedLength !== undefined
						? 'Unlock this length'
						: 'Lock this length so dragging other elements cannot change it'}
					aria-label="Toggle length lock"
					aria-pressed={dimEditWall.lockedLength !== undefined}
					onmousedown={(e) => e.preventDefault()}
					onclick={() => {
						if (!dimEditWall) return;
						store.setWallLengthLock(dimEditWall.id, dimEditWall.lockedLength === undefined);
						dimEditInputEl?.focus();
					}}
				>
					{dimEditWall.lockedLength !== undefined ? '🔒' : '🔓'}
				</button>
			{/if}
		</form>
	{/if}

	<!-- Wall type picker for the drawing tools -->
	{#if (store.tool === 'wall' || store.tool === 'room') && (store.plan.wallTypes ?? []).length > 0}
		<label class="draw-type">
			<span>Wall type</span>
			<select
				value={store.activeWallType?.id}
				onchange={(e) => store.setActiveWallType(e.currentTarget.value)}
			>
				{#each store.plan.wallTypes ?? [] as t (t.id)}
					<option value={t.id}>{t.name} · {t.exterior ? 'Ext' : 'Int'} · {formatLength(t.thickness, store.plan.units)}</option>
				{/each}
			</select>
		</label>
	{/if}

	<!-- Map background: required attribution, and hints -->
	{#if store.basemap.visible}
		{#if store.plan.geo}
			<a
				class="map-attribution"
				href={BASEMAP_PROVIDERS[store.basemap.style].attribution.href}
				target="_blank"
				rel="noopener noreferrer"
			>
				{BASEMAP_PROVIDERS[store.basemap.style].attribution.text}
			</a>
		{:else}
			<div class="map-hint">Set a location under Map Background to show the map</div>
		{/if}
	{/if}
	{#if store.basemapAlign && store.plan.geo}
		<div class="map-hint active">
			Aligning map: drag or two-finger swipe to slide · Shift-drag to rotate · Space-drag pans the view · Esc or "Done" to finish
		</div>
	{/if}

	<!-- Bottom coordinate & active tool HUD -->
	<div class="canvas-hud">
		<div class="hud-coords">
			<span>X: {formatLength(snappedWorld.x, store.plan.units)}</span>
			<span class="sep">·</span>
			<span>Y: {formatLength(snappedWorld.y, store.plan.units)}</span>
			<span class="sep">·</span>
			<span>{Math.round(zoom)} px/m</span>
		</div>

		{#if store.tool === 'wall' && wallStart}
			<div class="hud-hint active">
				{#if typedLengthBuf}
					Length: <strong>{typedLengthBuf}</strong> · Press Enter to place
				{:else}
					Type exact length + Enter · Right-click or Esc to stop
				{/if}
			</div>
		{:else if store.tool === 'calibrate'}
			<div class="hud-hint active">
				{calibrateP1
					? 'Click second point on the same known wall'
					: 'Click first point of a known wall dimension on underlay'}
			</div>
		{:else if store.tool === 'fixture'}
			<div class="hud-hint">Click to place · Press R to rotate 45°</div>
			{:else if store.multiSelection.length > 0}
				<div class="hud-hint active">
					{store.multiSelection.length} selected · Drag a selected item to move them · Delete to remove · Shift-click or Shift-drag to add/remove
				</div>
			{:else if store.tool === 'select' && !store.selection}
				<div class="hud-hint">Drag on empty space to select: → inside only · ← touching</div>
			{:else if store.selection?.kind === 'wall'}
				<div class="hud-hint">Double-click a corner to make it the fixed origin</div>
			{:else if store.selection?.kind === 'room'}
				<div class="hud-hint">Drag to move room · Hold Alt while dragging to unsnap it from shared walls · Delete removes it</div>
			{:else if store.selection?.kind === 'opening'}
				<div class="hud-hint">Drag along wall to slide · Press Space to flip swing</div>
			{/if}
		</div>
	</div>

<style>
	.canvas-shell {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		overscroll-behavior: none;
		touch-action: none;
		background: #f7f7f5;
		user-select: none;
	}

	.cad-canvas {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
	}

	.inline-text-form {
		position: absolute;
		transform: translate(0, -50%);
		z-index: 20;
	}

	.inline-text-form input {
		font-family: 'Inter', system-ui, sans-serif;
		font-size: 12px;
		font-weight: 600;
		color: #111418;
		background: #ffffff;
		border: 1.5px solid #1d4ed8;
		border-radius: 3px;
		padding: 4px 8px;
		min-width: 140px;
		outline: none;
		box-shadow: 0 2px 8px rgba(17, 20, 24, 0.12);
	}

	.dim-edit-form {
		position: absolute;
		transform: translate(-50%, -50%);
		z-index: 20;
		display: flex;
		gap: 4px;
		align-items: center;
	}

	.dim-edit-form input {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 12px;
		font-weight: 600;
		color: #111418;
		background: #ffffff;
		border: 1.5px solid #1d4ed8;
		border-radius: 3px;
		padding: 3px 6px;
		width: 96px;
		text-align: center;
		outline: none;
		box-shadow: 0 2px 8px rgba(17, 20, 24, 0.12);
	}


	.dim-lock-btn {
		font-size: 13px;
		line-height: 1;
		background: #ffffff;
		border: 1.5px solid #c9ced6;
		border-radius: 3px;
		padding: 4px 5px;
		cursor: pointer;
		box-shadow: 0 2px 8px rgba(17, 20, 24, 0.12);
	}

	.dim-lock-btn.active {
		border-color: #1d4ed8;
		background: #eff4ff;
	}

	.draw-type {
		position: absolute;
		top: 34px;
		left: 34px;
		z-index: 15;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px 6px 4px 9px;
		font-size: 11px;
		font-weight: 600;
		color: #525b66;
		background: rgba(255, 255, 255, 0.96);
		border: 1px solid #e3e6ea;
		border-radius: 4px;
		box-shadow: 0 1px 4px rgba(17, 20, 24, 0.08);
	}

	.draw-type select {
		font-size: 12px;
		font-weight: 600;
		color: #111418;
		border: 1px solid #c9ced6;
		border-radius: 3px;
		padding: 2px 4px;
		background: #fff;
	}

	.map-attribution {
		position: absolute;
		right: 12px;
		bottom: 40px;
		z-index: 12;
		padding: 2px 6px;
		font-size: 10px;
		color: #3b424b;
		background: rgba(255, 255, 255, 0.85);
		border-radius: 3px;
		text-decoration: none;
	}

	.map-attribution:hover {
		text-decoration: underline;
	}

	.map-hint {
		position: absolute;
		top: 34px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 14;
		padding: 4px 10px;
		font-size: 11px;
		font-weight: 600;
		color: #525b66;
		background: rgba(255, 255, 255, 0.95);
		border: 1px solid #dcdfe4;
		border-radius: 4px;
		pointer-events: none;
	}

	.map-hint.active {
		color: #1d4ed8;
		border-color: #1d4ed8;
	}

	.canvas-hud {
		position: absolute;
		left: 34px;
		right: 12px;
		bottom: 10px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		pointer-events: none;
	}

	.hud-coords,
	.hud-hint {
		pointer-events: auto;
		background: rgba(255, 255, 255, 0.94);
		border: 1px solid #dcdfe4;
		border-radius: 4px;
		font-size: 11px;
		color: #525b66;
	}

	.hud-coords {
		padding: 4px 9px;
		font-family: 'JetBrains Mono', monospace;
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.hud-coords .sep {
		color: #b8c0cc;
	}

	.hud-hint {
		padding: 4px 10px;
		font-family: 'Inter', system-ui, sans-serif;
		color: #525b66;
	}

	.hud-hint.active {
		border-color: #1d4ed8;
		color: #1d4ed8;
		background: #ffffff;
		font-weight: 500;
	}
</style>
