import { describe, expect, it } from 'vitest';
import { STARTER_TEMPLATES, createBlankPlan } from './templates.js';
import { applyTracedBatchToPlan, deriveTracedPlanName } from './traceBatch.js';
import type { Wall } from './types.js';

const SAMPLE_WALL: Wall = {
	id: 'w_traced_1',
	x1: 0,
	y1: 0,
	x2: 6,
	y2: 0,
	thickness: 0.15,
	height: 2.74,
	exterior: true,
	material: 'drywall'
};

describe('deriveTracedPlanName', () => {
	it('formats uploaded sketch and PDF filenames into clean titles', () => {
		expect(deriveTracedPlanName('lakehouse_main_floor.pdf')).toBe('Lakehouse Main Floor');
		expect(deriveTracedPlanName('adu-sketch-v2 (page 2).png')).toBe('Adu Sketch V2');
		expect(deriveTracedPlanName('C:\\Plans\\KitchenRemodel.jpg')).toBe('KitchenRemodel');
		expect(deriveTracedPlanName("smith's_house.pdf")).toBe("Smith's House");
	});

	it('falls back cleanly for generic camera or screenshot names', () => {
		expect(deriveTracedPlanName('IMG_4821.jpg')).toBe('Traced Floor Plan');
		expect(deriveTracedPlanName('photo_01.jpg')).toBe('Traced Floor Plan');
		expect(deriveTracedPlanName('image (1).png')).toBe('Traced Floor Plan');
		expect(deriveTracedPlanName('Screenshot 2026-12-08.png')).toBe('Traced Floor Plan');
		expect(deriveTracedPlanName('')).toBe('Traced Floor Plan');
		expect(deriveTracedPlanName(undefined, 'Custom Room Layout')).toBe('Custom Room Layout');
	});
});

describe('applyTracedBatchToPlan', () => {
	it('mints a fresh user plan ID, clean name, and clears template notes/levels when replacing a starter template', () => {
		const twoStoryTpl = STARTER_TEMPLATES.find((t) => t.id === 'two-story-house-1840')!.build();
		expect(twoStoryTpl.id).toMatch(/^tpl_/);
		expect(twoStoryTpl.levels && twoStoryTpl.levels.length).toBeGreaterThan(1);

		const result = applyTracedBatchToPlan(
			twoStoryTpl,
			[SAMPLE_WALL],
			[],
			[],
			true,
			{ sourceName: 'countryman_floor_plan.pdf', newPlanId: 'plan_fresh_1' }
		);

		expect(result.id).toBe('plan_fresh_1');
		expect(result.name).toBe('Countryman Floor Plan');
		expect(result.projectMeta.sheetNumber).toBe('A1.0');
		expect(result.projectMeta.notes).toBe('');
		expect(result.levels).toBeUndefined();
		expect(result.activeLevelId).toBeUndefined();
		expect(result.walls).toHaveLength(1);
		expect(result.fixtures).toHaveLength(0);
		expect(result.underlay).toBeNull();
	});

	it('preserves starter template ID when preservePlanId is true (Single Project license bound to template ID)', () => {
		const tpl = STARTER_TEMPLATES[0].build();
		const result = applyTracedBatchToPlan(tpl, [SAMPLE_WALL], [], [], true, {
			sourceName: 'my_remodel.pdf',
			fallbackName: 'Traced Floor Plan',
			newPlanId: 'plan_should_not_use',
			preservePlanId: true
		});

		expect(result.id).toBe(tpl.id);
		expect(result.name).toBe('My Remodel');
		expect(result.underlay).toBeNull();
	});

	it('preserves user plan ID and existing custom title when replacing walls on a user project', () => {
		const userPlan = createBlankPlan('Oak Street Remodel');
		userPlan.id = 'plan_user_custom';
		userPlan.projectMeta.notes = 'Client revision 2';

		const result = applyTracedBatchToPlan(
			userPlan,
			[SAMPLE_WALL],
			[],
			[],
			true,
			{ sourceName: 'floor1.png' }
		);

		expect(result.id).toBe('plan_user_custom');
		expect(result.name).toBe('Oak Street Remodel');
		expect(result.projectMeta.notes).toBe('Client revision 2');
		expect(result.walls).toHaveLength(1);
	});

	it('names an Untitled Floor Plan from the uploaded filename when replacing', () => {
		const blank = createBlankPlan('Untitled Floor Plan');
		const result = applyTracedBatchToPlan(
			blank,
			[SAMPLE_WALL],
			[],
			[],
			true,
			{ sourceName: 'garage-adu-layout.jpg' }
		);

		expect(result.id).toBe(blank.id);
		expect(result.name).toBe('Garage Adu Layout');
	});

	it('appends walls without touching template metadata when replace is false', () => {
		const tpl = STARTER_TEMPLATES[0].build();
		const initialCount = tpl.walls.length;
		const result = applyTracedBatchToPlan(tpl, [SAMPLE_WALL], [], [], false);

		expect(result.id).toBe(tpl.id);
		expect(result.name).toBe(tpl.name);
		expect(result.walls).toHaveLength(initialCount + 1);
	});
});
