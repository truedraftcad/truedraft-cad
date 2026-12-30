import type { SelectedItem } from './selectionOps.js';
import type { Fixture, FloorPlan, TextAnnotation } from './types.js';

export interface StudioClipboard {
	fixtures: Fixture[];
	annotations: TextAnnotation[];
}

export interface PasteClipboardOptions {
	step?: number;
	baseOffsetMeters?: number;
	snapToGrid?: boolean;
	gridStepM?: number;
	makeId?: (kind: 'fixture' | 'annotation') => string;
}

function defaultMakeId(kind: 'fixture' | 'annotation'): string {
	const prefix = kind === 'fixture' ? 'fx' : 'txt';
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
	}
	return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function cloneItem<T>(item: T): T {
	return JSON.parse(JSON.stringify(item)) as T;
}

/**
 * Deep-clone selected fixtures and text annotations from `plan`.
 * Non-copyable kinds (walls, openings, rooms, dimensions) are ignored cleanly.
 * Returns `null` when no copyable items exist in `selection`.
 */
export function extractClipboardItems(
	plan: FloorPlan,
	selection: SelectedItem[]
): StudioClipboard | null {
	if (selection.length === 0) return null;

	const fixturesById = new Map(plan.fixtures.map((f) => [f.id, f]));
	const annotationsById = new Map(plan.annotations.map((a) => [a.id, a]));
	const seenFixtureIds = new Set<string>();
	const seenAnnotationIds = new Set<string>();

	const fixtures: Fixture[] = [];
	const annotations: TextAnnotation[] = [];

	for (const item of selection) {
		if (item.kind === 'fixture') {
			if (seenFixtureIds.has(item.id)) continue;
			const found = fixturesById.get(item.id);
			if (found) {
				seenFixtureIds.add(item.id);
				fixtures.push(cloneItem(found));
			}
		} else if (item.kind === 'annotation') {
			if (seenAnnotationIds.has(item.id)) continue;
			const found = annotationsById.get(item.id);
			if (found) {
				seenAnnotationIds.add(item.id);
				annotations.push(cloneItem(found));
			}
		}
	}

	if (fixtures.length === 0 && annotations.length === 0) return null;
	return { fixtures, annotations };
}

/**
 * Paste deep-cloned fixtures and annotations into `plan` with a cascading offset
 * (`baseOffsetMeters * step` in +X and +Y), optional grid snapping, and guaranteed unique IDs.
 */
export function pasteClipboardItems(
	plan: FloorPlan,
	clipboard: StudioClipboard,
	options?: PasteClipboardOptions
): { plan: FloorPlan; pastedSelection: SelectedItem[] } {
	if (clipboard.fixtures.length === 0 && clipboard.annotations.length === 0) {
		return { plan, pastedSelection: [] };
	}

	const step = options?.step ?? 1;
	const baseOffsetMeters = options?.baseOffsetMeters ?? 0.5;
	const offset = baseOffsetMeters * step;
	const grid = options?.snapToGrid && (options.gridStepM ?? 0) > 0 ? options.gridStepM! : 0;

	const place = (v: number): number => {
		const shifted = v + offset;
		return grid > 0 ? Math.round(shifted / grid) * grid : shifted;
	};

	const usedFixtureIds = new Set(plan.fixtures.map((f) => f.id));
	const usedAnnotationIds = new Set(plan.annotations.map((a) => a.id));

	const nextUniqueId = (kind: 'fixture' | 'annotation', used: Set<string>): string => {
		const base = (options?.makeId ?? defaultMakeId)(kind) || defaultMakeId(kind);
		let candidate = base;
		let suffix = 1;
		while (used.has(candidate)) {
			candidate = `${base}_${suffix++}`;
		}
		used.add(candidate);
		return candidate;
	};

	const pastedSelection: SelectedItem[] = [];

	const pastedFixtures: Fixture[] = clipboard.fixtures.map((fx) => {
		const id = nextUniqueId('fixture', usedFixtureIds);
		pastedSelection.push({ kind: 'fixture', id });
		return {
			...cloneItem(fx),
			id,
			x: place(fx.x),
			y: place(fx.y)
		};
	});

	const pastedAnnotations: TextAnnotation[] = clipboard.annotations.map((ann) => {
		const id = nextUniqueId('annotation', usedAnnotationIds);
		pastedSelection.push({ kind: 'annotation', id });
		return {
			...cloneItem(ann),
			id,
			x: place(ann.x),
			y: place(ann.y)
		};
	});

	return {
		plan: {
			...plan,
			fixtures: [...plan.fixtures, ...pastedFixtures],
			annotations: [...plan.annotations, ...pastedAnnotations]
		},
		pastedSelection
	};
}
