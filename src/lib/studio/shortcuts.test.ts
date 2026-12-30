import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHORTCUT_GROUPS, isMacPlatform, isShortcutsKey, isTypingTarget, keyLabel } from './shortcuts.js';

const el = (tagName: string, isContentEditable = false) => ({ tagName, isContentEditable }) as unknown as EventTarget;
const press = (key: string, extra: Partial<KeyboardEvent> = {}) =>
	({ key, ctrlKey: false, metaKey: false, altKey: false, target: el('BODY'), ...extra }) as KeyboardEvent;

describe('studio shortcuts list', () => {
	it('has the four groups, without a shortcut listed twice', () => {
		expect(SHORTCUT_GROUPS.map((g) => g.title)).toEqual([
			'Tools',
			'Navigation & View',
			'Editing & Precision',
			'Project & Export'
		]);
		const actions = SHORTCUT_GROUPS.flatMap((g) => g.shortcuts.map((s) => s.action));
		expect(new Set(actions).size).toBe(actions.length);
		const editing = SHORTCUT_GROUPS.find((g) => g.title === 'Editing & Precision')!;
		expect(editing.shortcuts).toContainEqual({
			keys: [['Mod', 'C']],
			action: 'Copy selected fixture or note'
		});
		expect(editing.shortcuts).toContainEqual({
			keys: [['Mod', 'V']],
			action: 'Paste copied fixture or note'
		});
		expect(editing.shortcuts).toContainEqual({
			keys: [['Mod', 'D']],
			action: 'Duplicate selected fixture or note'
		});
	});

	it('lists every letter the canvas handles, and no tool key it does not', () => {
		const canvas = readFileSync(new URL('./Canvas2D.svelte', import.meta.url), 'utf8');
		const start = canvas.indexOf('switch (e.key.toLowerCase())');
		const handled = [...canvas.slice(start, canvas.indexOf('function onKeyUp', start)).matchAll(/case '(\w)'/g)];
		const letters = SHORTCUT_GROUPS.flatMap((g) => g.shortcuts)
			.flatMap((s) => s.keys)
			.filter((combo) => combo.length === 1 && /^[A-Z]$/.test(combo[0]))
			.map((combo) => combo[0].toLowerCase());
		expect(letters.sort()).toEqual(handled.map((m) => m[1]).sort());
	});

	it('names the modifier of the platform', () => {
		expect(keyLabel('Mod', isMacPlatform('MacIntel'))).toBe('Cmd');
		expect(keyLabel('Mod', isMacPlatform('Win32'))).toBe('Ctrl');
		expect(keyLabel('Mod', isMacPlatform('Linux x86_64'))).toBe('Ctrl');
		expect(keyLabel('Escape', false)).toBe('Esc');
		expect(keyLabel('W', true)).toBe('W');
	});
});

describe('the ? key', () => {
	it('opens the list, but not with a modifier', () => {
		expect(isShortcutsKey(press('?'))).toBe(true);
		expect(isShortcutsKey(press('/'))).toBe(false);
		expect(isShortcutsKey(press('?', { ctrlKey: true }))).toBe(false);
		expect(isShortcutsKey(press('?', { metaKey: true }))).toBe(false);
		expect(isShortcutsKey(press('?', { altKey: true }))).toBe(false);
	});

	it('is typed in a field', () => {
		for (const target of [el('INPUT'), el('TEXTAREA'), el('SELECT'), el('DIV', true)]) {
			expect(isTypingTarget(target)).toBe(true);
			expect(isShortcutsKey(press('?', { target }))).toBe(false);
		}
		expect(isTypingTarget(el('BUTTON'))).toBe(false);
		expect(isTypingTarget(null)).toBe(false);
	});
});
