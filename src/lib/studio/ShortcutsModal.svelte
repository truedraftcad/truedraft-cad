<script lang="ts">
	import { SHORTCUT_GROUPS, isMacPlatform, keyLabel } from './shortcuts.js';

	interface Props {
		open: boolean;
		onClose: () => void;
	}

	let { open, onClose }: Props = $props();

	let closeEl = $state<HTMLButtonElement | null>(null);
	let isMac = $derived(open && isMacPlatform(navigator.platform));

	$effect(() => {
		if (!open || !closeEl) return;
		const previous = document.activeElement as HTMLElement | null;
		closeEl.focus();
		return () => previous?.focus?.();
	});

	function handleKeydown(e: KeyboardEvent): void {
		if (!open) return;
		if (e.key === 'Escape') {
			// The canvas leaves a prevented Escape alone, so the selection stays.
			e.preventDefault();
			onClose();
		} else if (e.key === 'Tab') {
			// The close button is the only control in here.
			e.preventDefault();
			closeEl?.focus();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div class="modal-backdrop" role="presentation" onclick={(e) => e.target === e.currentTarget && onClose()}>
		<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" tabindex="-1">
			<div class="modal-header">
				<h2 id="shortcuts-title">Keyboard Shortcuts</h2>
				<button type="button" class="icon-close" aria-label="Close" bind:this={closeEl} onclick={onClose}>
					<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
						<path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
					</svg>
				</button>
			</div>

			<div class="modal-body">
				{#each SHORTCUT_GROUPS as group (group.title)}
					<section>
						<h3>{group.title}</h3>
						<dl>
							{#each group.shortcuts as shortcut (shortcut.action)}
								<div class="row">
									<dt>{shortcut.action}</dt>
									<dd>
										{#each shortcut.keys as combo, i (i)}
											{#if i > 0}<span class="or">or</span>{/if}
											<span class="combo">
												{#each combo as key (key)}<kbd>{keyLabel(key, isMac)}</kbd>{/each}
											</span>
										{/each}
									</dd>
								</div>
							{/each}
						</dl>
					</section>
				{/each}
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: 60;
		background: rgba(17, 20, 24, 0.45);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}

	.modal-card {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 760px;
		max-height: 100%;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		box-shadow: 0 20px 50px rgba(17, 20, 24, 0.16);
		overflow: hidden;
	}

	.modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 20px;
		border-bottom: 1px solid var(--td-line);
	}

	.modal-header h2 {
		font-size: 16px;
		font-weight: 700;
		line-height: 1.25;
	}

	.icon-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
		color: var(--td-ink-secondary);
		cursor: pointer;
	}

	.icon-close:hover {
		color: var(--td-ink);
		border-color: var(--td-ink);
	}

	.modal-body {
		columns: 2;
		column-gap: 28px;
		padding: 18px 20px;
		overflow-y: auto;
	}

	section {
		break-inside: avoid;
		padding-bottom: 16px;
	}

	h3 {
		margin: 0 0 4px;
		font-size: 12px;
		font-weight: 700;
		color: var(--td-ink-secondary);
	}

	dl {
		margin: 0;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 5px 0;
		font-size: 12.5px;
	}

	.row + .row {
		border-top: 1px solid var(--td-line);
	}

	dd {
		display: flex;
		align-items: center;
		gap: 5px;
		margin: 0;
		flex-shrink: 0;
	}

	.combo {
		display: inline-flex;
		gap: 3px;
	}

	.or {
		font-size: 11px;
		color: var(--td-ink-muted);
	}

	kbd {
		padding: 1px 6px;
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--td-ink);
		background: var(--td-bg);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
	}

	@media (max-width: 640px) {
		.modal-body {
			columns: 1;
		}
	}
</style>
