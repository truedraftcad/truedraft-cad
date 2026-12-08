import type { FloorPlan, Opening, RoomOverride, Wall } from './types.js';

export interface TracedBatchOptions {
	sourceName?: string;
	fallbackName?: string;
	newPlanId?: string;
	preservePlanId?: boolean;
}

const GENERIC_FILENAMES = new Set([
	'image',
	'img',
	'photo',
	'screenshot',
	'clipboard',
	'traced plan',
	'floor plan underlay',
	'untitled',
	'scan',
	'download'
]);

/**
 * Derive a clean human-readable floor plan title from an uploaded sketch/PDF filename.
 */
export function deriveTracedPlanName(
	sourceName?: string,
	fallbackName = 'Traced Floor Plan'
): string {
	if (!sourceName) return fallbackName;
	const stripped = sourceName
		.replace(/^.*[/\\]/, '')
		.replace(/\.(png|jpe?g|webp|gif|bmp|tiff?|heic|heif|pdf)$/i, '')
		.replace(/\s*\(page\s+\d+\)\s*$/i, '')
		.replace(/[_-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

	if (!stripped || stripped.length < 2) return fallbackName;

	const lower = stripped.toLowerCase();
	if (
		GENERIC_FILENAMES.has(lower) ||
		/^(img|pxl|dsc|screenshot|photo|image|scan|download)[\s(]*\d+/i.test(stripped)
	) {
		return fallbackName;
	}

	const normalized =
		stripped === lower || stripped === stripped.toUpperCase()
			? lower.replace(/(^|\s)[a-z]/g, (ch) => ch.toUpperCase())
			: stripped;

	return normalized.slice(0, 64).trim() || fallbackName;
}

/**
 * Apply an AI-traced (or Quick Room / DXF-imported) batch of walls, openings, and room labels.
 * When `replace` is true over a starter template (`tpl_*`), mints a fresh user plan ID (unless
 * `preservePlanId` is set, e.g. a Single Project license already bound to that ID), sets a clean
 * project name from the source file or fallback, resets template-specific title block notes,
 * clears any stale underlay, and resets stale sample multi-story levels.
 */
export function applyTracedBatchToPlan(
	plan: FloorPlan,
	nextWalls: Wall[],
	nextOpenings: Opening[],
	rooms: RoomOverride[],
	replace: boolean,
	options: TracedBatchOptions = {}
): FloorPlan {
	if (!replace) {
		return {
			...plan,
			walls: [...plan.walls, ...nextWalls],
			openings: [...plan.openings, ...nextOpenings],
			rooms: [...plan.rooms, ...rooms]
		};
	}

	const isStarterTemplate = plan.id.startsWith('tpl_');
	const isUntitled = !plan.name.trim() || plan.name.trim() === 'Untitled Floor Plan';
	const derivedName = deriveTracedPlanName(
		options.sourceName,
		options.fallbackName || 'Custom Floor Plan'
	);

	const nextId =
		isStarterTemplate && !options.preservePlanId
			? options.newPlanId || `plan_${Date.now().toString(36)}`
			: plan.id;

	const nextName =
		isStarterTemplate || (isUntitled && Boolean(options.sourceName))
			? derivedName
			: plan.name;

	const nextProjectMeta = isStarterTemplate
		? {
				...plan.projectMeta,
				sheetNumber: 'A1.0',
				notes: ''
			}
		: plan.projectMeta;

	return {
		...plan,
		id: nextId,
		name: nextName,
		projectMeta: nextProjectMeta,
		walls: nextWalls,
		openings: nextOpenings,
		rooms: rooms.length > 0 ? [...rooms] : [],
		fixtures: [],
		dimensions: [],
		annotations: [],
		underlay: null,
		...(isStarterTemplate ? { levels: undefined, activeLevelId: undefined } : {})
	};
}
