import { describe, expect, it } from 'vitest';
import { extractClipboardItems, pasteClipboardItems } from './clipboard.js';
import { planWith, testWall } from './testFixtures.js';
import type { Fixture, TextAnnotation } from './types.js';

function makeFixture(id: string, x: number, y: number, extra: Partial<Fixture> = {}): Fixture {
	return {
		id,
		symbolId: 'sofa_3seat',
		x,
		y,
		rotationDeg: 90,
		width: 2.1,
		depth: 0.9,
		height: 0.85,
		elevation: 0,
		label: 'Living Sofa',
		color: '#334155',
		...extra
	};
}

function makeAnnotation(id: string, x: number, y: number, extra: Partial<TextAnnotation> = {}): TextAnnotation {
	return {
		id,
		x,
		y,
		text: 'Verify beam clearance',
		fontSize: 1.25,
		rotationDeg: 15,
		...extra
	};
}

describe('extractClipboardItems', () => {
	it('extracts a single selected fixture', () => {
		const fx = makeFixture('fx_1', 2, 3);
		const plan = planWith([], { fixtures: [fx] });
		const clip = extractClipboardItems(plan, [{ kind: 'fixture', id: 'fx_1' }]);
		expect(clip).not.toBeNull();
		expect(clip!.fixtures).toHaveLength(1);
		expect(clip!.fixtures[0]).toEqual(fx);
		expect(clip!.annotations).toEqual([]);
	});

	it('extracts a single selected annotation', () => {
		const ann = makeAnnotation('txt_1', 4, 5);
		const plan = planWith([], { annotations: [ann] });
		const clip = extractClipboardItems(plan, [{ kind: 'annotation', id: 'txt_1' }]);
		expect(clip).not.toBeNull();
		expect(clip!.annotations).toHaveLength(1);
		expect(clip!.annotations[0]).toEqual(ann);
		expect(clip!.fixtures).toEqual([]);
	});

	it('filters out non-copyable kinds in a mixed multi-selection and deduplicates IDs', () => {
		const plan = planWith([testWall('w1', 0, 0, 4, 0)], {
			fixtures: [makeFixture('fx_1', 1, 1)],
			annotations: [makeAnnotation('txt_1', 2, 2)]
		});
		const clip = extractClipboardItems(plan, [
			{ kind: 'wall', id: 'w1' },
			{ kind: 'room', id: 'room_1' },
			{ kind: 'opening', id: 'op_1' },
			{ kind: 'dimension', id: 'dim_1' },
			{ kind: 'fixture', id: 'fx_1' },
			{ kind: 'fixture', id: 'fx_1' },
			{ kind: 'annotation', id: 'txt_1' }
		]);
		expect(clip).not.toBeNull();
		expect(clip!.fixtures.map((f) => f.id)).toEqual(['fx_1']);
		expect(clip!.annotations.map((a) => a.id)).toEqual(['txt_1']);
	});

	it('returns null for empty, non-copyable, or missing selections', () => {
		const plan = planWith([testWall('w1', 0, 0, 4, 0)], {
			fixtures: [makeFixture('fx_1', 1, 1)]
		});
		expect(extractClipboardItems(plan, [])).toBeNull();
		expect(extractClipboardItems(plan, [{ kind: 'wall', id: 'w1' }])).toBeNull();
		expect(extractClipboardItems(plan, [{ kind: 'fixture', id: 'missing' }])).toBeNull();
	});
});

describe('pasteClipboardItems', () => {
	it('pastes with default 0.5m offset, fresh unique IDs, and returns pasted selection', () => {
		const fx = makeFixture('fx_1', 1.0, 2.0);
		const ann = makeAnnotation('txt_1', 3.0, 4.0);
		const plan = planWith([], { fixtures: [fx], annotations: [ann] });
		const clip = extractClipboardItems(plan, [
			{ kind: 'fixture', id: 'fx_1' },
			{ kind: 'annotation', id: 'txt_1' }
		])!;

		const { plan: next, pastedSelection } = pasteClipboardItems(plan, clip);

		expect(next.fixtures).toHaveLength(2);
		expect(next.annotations).toHaveLength(2);

		const pastedFx = next.fixtures[1];
		const pastedAnn = next.annotations[1];

		expect(pastedFx.id).not.toBe('fx_1');
		expect(pastedAnn.id).not.toBe('txt_1');
		expect(pastedFx.x).toBeCloseTo(1.5);
		expect(pastedFx.y).toBeCloseTo(2.5);
		expect(pastedFx.rotationDeg).toBe(90);
		expect(pastedFx.label).toBe('Living Sofa');
		expect(pastedAnn.x).toBeCloseTo(3.5);
		expect(pastedAnn.y).toBeCloseTo(4.5);
		expect(pastedAnn.text).toBe('Verify beam clearance');

		expect(pastedSelection).toEqual([
			{ kind: 'fixture', id: pastedFx.id },
			{ kind: 'annotation', id: pastedAnn.id }
		]);
	});

	it('avoids ID collisions even when custom makeId returns an existing ID', () => {
		const plan = planWith([], {
			fixtures: [makeFixture('fx_1', 0, 0)],
			annotations: [makeAnnotation('txt_1', 0, 0)]
		});
		const clip = extractClipboardItems(plan, [
			{ kind: 'fixture', id: 'fx_1' },
			{ kind: 'annotation', id: 'txt_1' }
		])!;

		const { plan: next } = pasteClipboardItems(plan, clip, {
			makeId: (kind) => (kind === 'fixture' ? 'fx_1' : 'txt_1')
		});

		expect(next.fixtures[1].id).toBe('fx_1_1');
		expect(next.annotations[1].id).toBe('txt_1_1');
	});

	it('snaps pasted coordinates to the grid when snapToGrid is enabled', () => {
		const plan = planWith([], {
			fixtures: [makeFixture('fx_1', 1.03, 2.04)],
			annotations: [makeAnnotation('txt_1', 3.08, 4.19)]
		});
		const clip = extractClipboardItems(plan, [
			{ kind: 'fixture', id: 'fx_1' },
			{ kind: 'annotation', id: 'txt_1' }
		])!;

		const { plan: next } = pasteClipboardItems(plan, clip, {
			step: 1,
			baseOffsetMeters: 0.5,
			snapToGrid: true,
			gridStepM: 0.25
		});

		// 1.03 + 0.5 = 1.53 -> 1.50; 2.04 + 0.5 = 2.54 -> 2.50
		expect(next.fixtures[1].x).toBeCloseTo(1.5);
		expect(next.fixtures[1].y).toBeCloseTo(2.5);
		// 3.08 + 0.5 = 3.58 -> 3.50; 4.19 + 0.5 = 4.69 -> 4.75
		expect(next.annotations[1].x).toBeCloseTo(3.5);
		expect(next.annotations[1].y).toBeCloseTo(4.75);
	});

	it('cascades placement across repeated paste steps', () => {
		let plan = planWith([], { fixtures: [makeFixture('fx_1', 1, 2)] });
		const clip = extractClipboardItems(plan, [{ kind: 'fixture', id: 'fx_1' }])!;

		const paste1 = pasteClipboardItems(plan, clip, { step: 1 });
		plan = paste1.plan;
		const paste2 = pasteClipboardItems(plan, clip, { step: 2 });
		plan = paste2.plan;
		const paste3 = pasteClipboardItems(plan, clip, { step: 3 });
		plan = paste3.plan;

		expect(plan.fixtures.map((f) => [f.x, f.y])).toEqual([
			[1, 2],
			[1.5, 2.5],
			[2, 3],
			[2.5, 3.5]
		]);
		expect(new Set(plan.fixtures.map((f) => f.id)).size).toBe(4);
	});

	it('deep-clones items so mutating pasted or original items does not affect clipboard', () => {
		const original = makeFixture('fx_1', 1, 1, { label: 'Original' });
		const plan = planWith([], { fixtures: [original] });
		const clip = extractClipboardItems(plan, [{ kind: 'fixture', id: 'fx_1' }])!;

		// Mutate original in place after copy
		original.label = 'Mutated Original';
		expect(clip.fixtures[0].label).toBe('Original');

		// Paste and mutate pasted item
		const { plan: next } = pasteClipboardItems(plan, clip);
		next.fixtures[1].label = 'Mutated Pasted';
		expect(clip.fixtures[0].label).toBe('Original');
	});

	it('returns unchanged plan when clipboard is empty', () => {
		const plan = planWith([]);
		const result = pasteClipboardItems(plan, { fixtures: [], annotations: [] });
		expect(result.plan).toBe(plan);
		expect(result.pastedSelection).toEqual([]);
	});
});
