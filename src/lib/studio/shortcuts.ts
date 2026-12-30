/**
 * The Studio's keyboard shortcuts, as listed in the shortcuts modal. The keys themselves are handled in
 * `Canvas2D.svelte`, `Viewport3D.svelte` and `src/routes/studio/+page.svelte`: a change there belongs here too.
 */

export interface Shortcut {
	/** Alternatives; each is the keys pressed together. `Mod` is Cmd on a Mac and Ctrl elsewhere. */
	keys: string[][];
	action: string;
}

export interface ShortcutGroup {
	title: string;
	shortcuts: Shortcut[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
	{
		title: 'Tools',
		shortcuts: [
			{ keys: [['V']], action: 'Select' },
			{ keys: [['W']], action: 'Wall' },
			{ keys: [['B']], action: 'Room box' },
			{ keys: [['D']], action: 'Door' },
			{ keys: [['N']], action: 'Window' },
			{ keys: [['M']], action: 'Dimension' },
			{ keys: [['T']], action: 'Text note' },
			{ keys: [['H']], action: 'Pan' }
		]
	},
	{
		title: 'Navigation & View',
		shortcuts: [
			{ keys: [['F']], action: 'Fit plan to view' },
			{ keys: [['Hold Space']], action: 'Pan while dragging' },
			{ keys: [['W', 'A', 'S', 'D'], ['Arrows']], action: 'Move in the 3D walkthrough' },
			{ keys: [['?']], action: 'Show or hide this list' }
		]
	},
	{
		title: 'Editing & Precision',
		shortcuts: [
			{ keys: [['0–9'], ['Enter']], action: 'Type an exact length while drawing a wall, then place it' },
			{ keys: [['R']], action: 'Rotate fixture 45°' },
			{ keys: [['Shift', 'R']], action: 'Rotate fixture 15°' },
			{ keys: [['Space']], action: 'Flip the swing of the selected door' },
			{ keys: [['Mod', 'C']], action: 'Copy selected fixture or note' },
			{ keys: [['Mod', 'V']], action: 'Paste copied fixture or note' },
			{ keys: [['Mod', 'D']], action: 'Duplicate selected fixture or note' },
			{ keys: [['Delete'], ['Backspace']], action: 'Delete selection' },
			{ keys: [['Mod', 'Z']], action: 'Undo' },
			{ keys: [['Mod', 'Shift', 'Z'], ['Mod', 'Y']], action: 'Redo' },
			{ keys: [['Escape']], action: 'Cancel drawing and clear selection' }
		]
	},
	{
		title: 'Project & Export',
		shortcuts: [
			{ keys: [['Mod', 'S']], action: 'Save project' },
			{ keys: [['Mod', 'P']], action: 'Export' }
		]
	}
];

/** The label on a key: `Mod` depends on the platform. */
export function keyLabel(key: string, isMac: boolean): string {
	if (key === 'Mod') return isMac ? 'Cmd' : 'Ctrl';
	return key === 'Escape' ? 'Esc' : key;
}

export function isMacPlatform(platform: string): boolean {
	return /^(mac|iphone|ipad)/i.test(platform);
}

/** Whether a key press belongs to a field being typed in, and not to the Studio. */
export function isTypingTarget(target: EventTarget | null): boolean {
	const el = target as Partial<HTMLElement> | null;
	if (!el?.tagName) return false;
	return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable === true;
}

/** Whether a key press asks for the shortcuts list. Layouts differ in where `?` is, so only the character counts. */
export function isShortcutsKey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'target'>): boolean {
	return e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target);
}
