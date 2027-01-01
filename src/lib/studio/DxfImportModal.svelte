<script lang="ts">
	import {
		parseDxfToFloorPlan,
		type DxfImportResult,
		type DxfLayerSummary,
		type DxfUnitOverride
	} from '#lib/cad/dxfImport.js';
	import { METERS_PER_FOOT } from '#lib/cad/types.js';
	import type { StudioStore } from './store.svelte.js';

	interface Props {
		store: StudioStore;
		open: boolean;
		onClose: () => void;
		onRequestOpen?: () => void;
		onImported?: (result: DxfImportResult) => void;
	}

	let { store, open, onClose, onRequestOpen, onImported }: Props = $props();

	export function openFilePicker(): void {
		fileInput?.click();
	}

	export function importFile(file: File): void {
		if (!open) onRequestOpen?.();
		void handleFile(file);
	}

	let unitOverride = $state<DxfUnitOverride>('auto');
	let rawDxfText = $state<string | null>(null);
	let fileName = $state<string>('');
	let preview = $state<DxfImportResult | null>(null);
	let layerSummaries = $state<DxfLayerSummary[]>([]);
	let customLayers = $state<string[] | undefined>(undefined);
	let errorMsg = $state<string | null>(null);
	let dragOver = $state(false);
	let fileInput = $state<HTMLInputElement | null>(null);

	const MAX_DXF_BYTES = 12 * 1024 * 1024;

	let boundsLabel = $derived.by(() => {
		if (!preview || preview.plan.walls.length === 0) return '-';
		let minX = Infinity;
		let minY = Infinity;
		let maxX = -Infinity;
		let maxY = -Infinity;
		for (const w of preview.plan.walls) {
			if (w.x1 < minX) minX = w.x1;
			if (w.x2 < minX) minX = w.x2;
			if (w.y1 < minY) minY = w.y1;
			if (w.y2 < minY) minY = w.y2;
			if (w.x1 > maxX) maxX = w.x1;
			if (w.x2 > maxX) maxX = w.x2;
			if (w.y1 > maxY) maxY = w.y1;
			if (w.y2 > maxY) maxY = w.y2;
		}
		const wM = Math.max(0, maxX - minX);
		const dM = Math.max(0, maxY - minY);
		if (preview.plan.units === 'imperial') {
			return `${(wM / METERS_PER_FOOT).toFixed(1)}' x ${(dM / METERS_PER_FOOT).toFixed(1)}'`;
		}
		return `${wM.toFixed(2)} m x ${dM.toFixed(2)} m`;
	});

	function clearState(): void {
		rawDxfText = null;
		fileName = '';
		preview = null;
		layerSummaries = [];
		customLayers = undefined;
		errorMsg = null;
		dragOver = false;
		unitOverride = 'auto';
	}

	function handleClose(): void {
		clearState();
		onClose();
	}

	$effect(() => {
		if (!open) {
			clearState();
		}
	});

	function runParse(
		text: string,
		name: string,
		unit: DxfUnitOverride,
		includeLayers?: string[]
	): void {
		errorMsg = null;
		preview = null;
		try {
			const cleanName = name.replace(/\.dxf$/i, '').trim() || 'Imported DXF Plan';
			const parsed = parseDxfToFloorPlan(text, {
				name: cleanName,
				unitOverride: unit,
				includeLayers
			});
			preview = parsed;
			layerSummaries = parsed.stats.layerSummaries;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Unable to parse that DXF file.';
		}
	}

	async function handleFile(file: File): Promise<void> {
		errorMsg = null;
		preview = null;
		rawDxfText = null;
		fileName = '';
		layerSummaries = [];
		customLayers = undefined;
		if (file.size > MAX_DXF_BYTES) {
			errorMsg = 'DXF file exceeds the 12 MB browser limit.';
			return;
		}
		try {
			const text = await file.text();
			if (text.startsWith('AutoCAD Binary DXF')) {
				errorMsg =
					'Binary DXF files are not supported yet. Save or export as ASCII DXF (R12-2018) and try again.';
				return;
			}
			rawDxfText = text;
			fileName = file.name;
			runParse(text, file.name, unitOverride, undefined);
		} catch {
			errorMsg = 'Failed to read the selected file.';
		}
	}

	function handleFileInput(e: Event): void {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (file) {
			if (!open) onRequestOpen?.();
			void handleFile(file);
		}
		input.value = '';
	}

	function handleDrop(e: DragEvent): void {
		e.preventDefault();
		dragOver = false;
		const file = e.dataTransfer?.files?.[0];
		if (file) void handleFile(file);
	}

	function handleUnitChange(next: DxfUnitOverride): void {
		unitOverride = next;
		if (rawDxfText) {
			runParse(rawDxfText, fileName, next, customLayers);
		}
	}

	function applyLayerSelection(nextNames: string[]): void {
		customLayers = nextNames;
		const nextSet = new Set(nextNames.map((n) => n.trim().toUpperCase()));
		layerSummaries = layerSummaries.map((l) => ({
			...l,
			selected: nextSet.has(l.name.trim().toUpperCase())
		}));
		if (rawDxfText) {
			runParse(rawDxfText, fileName, unitOverride, nextNames);
		}
	}

	function toggleLayer(layerName: string): void {
		const currentSelected = layerSummaries.filter((l) => l.selected).map((l) => l.name);
		const key = layerName.trim().toUpperCase();
		const exists = currentSelected.some((n) => n.trim().toUpperCase() === key);
		const next = exists
			? currentSelected.filter((n) => n.trim().toUpperCase() !== key)
			: [...currentSelected, layerName];
		applyLayerSelection(next);
	}

	function selectWallLayersOnly(): void {
		const wallNames = layerSummaries.filter((l) => l.isWallLayer).map((l) => l.name);
		applyLayerSelection(wallNames);
	}

	function selectAllLayers(): void {
		applyLayerSelection(layerSummaries.map((l) => l.name));
	}

	function confirmImport(): void {
		if (!preview) return;
		const imported = preview;
		store.loadPlan(imported.plan);
		store.trackFunnel('dxf_import', {
			walls: imported.stats.wallCount,
			rooms: imported.stats.roomCount,
			unit: imported.stats.detectedUnit
		});
		store.showToast(
			`Imported ${imported.stats.wallCount} walls (${imported.stats.detectedUnit}) from ${fileName || 'DXF'}.`,
			'success'
		);
		clearState();
		onClose();
		onImported?.(imported);
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (open && e.key === 'Escape') {
			e.preventDefault();
			handleClose();
		}
	}}
/>

<input
	bind:this={fileInput}
	type="file"
	accept=".dxf,application/dxf,text/plain"
	class="sr-input"
	onchange={handleFileInput}
/>

{#if open}
	<div
		class="modal-backdrop"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) handleClose();
		}}
	>
		<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="dxf-modal-title">
			<div class="modal-head">
				<div>
					<h2 id="dxf-modal-title">Import AutoCAD .DXF Floor Plan</h2>
					<p class="modal-sub">
						Load ASCII DXF (R12-R2018) walls and room labels directly in your browser. Files stay
						local on your device.
					</p>
				</div>
				<button type="button" class="close-btn" aria-label="Close modal" onclick={handleClose}>
					×
				</button>
			</div>

			<div class="modal-body">
				<button
					type="button"
					class="dropzone"
					class:dragover={dragOver}
					onclick={() => fileInput?.click()}
					ondragover={(e) => {
						e.preventDefault();
						dragOver = true;
					}}
					ondragleave={() => (dragOver = false)}
					ondrop={handleDrop}
				>
					{#if fileName}
						<div class="drop-title mono">{fileName}</div>
						<div class="drop-hint">Click or drop another .dxf file to replace</div>
					{:else}
						<div class="drop-title">Drop an ASCII .DXF file here, or click to browse</div>
						<div class="drop-hint">
							Reads LINE, LWPOLYLINE, POLYLINE wall shells, and TEXT / MTEXT room labels.
						</div>
					{/if}
				</button>

				<div class="unit-row">
					<label for="dxf-unit-select" class="field-label">Drawing Units</label>
					<select
						id="dxf-unit-select"
						class="unit-select"
						value={unitOverride}
						onchange={(e) => handleUnitChange(e.currentTarget.value as DxfUnitOverride)}
					>
						<option value="auto">Auto-detect ($INSUNITS / span)</option>
						<option value="inches">Inches (in)</option>
						<option value="feet">Feet (ft)</option>
						<option value="mm">Millimeters (mm)</option>
						<option value="cm">Centimeters (cm)</option>
						<option value="meters">Meters (m)</option>
					</select>
				</div>

					{#if layerSummaries.length > 1}
						<div class="layer-filter-box">
							<div class="layer-filter-head">
								<span class="field-label">Filter DXF Layers ({layerSummaries.length})</span>
								<div class="layer-quick-btns">
									<button type="button" class="mini-btn" onclick={selectWallLayersOnly}>
										Wall layers only
									</button>
									<button type="button" class="mini-btn" onclick={selectAllLayers}>
										All layers
									</button>
								</div>
							</div>
							<div class="layer-grid">
								{#each layerSummaries as layer (layer.name)}
									<label class="layer-item" class:checked={layer.selected}>
										<input
											type="checkbox"
											checked={layer.selected}
											onchange={() => toggleLayer(layer.name)}
										/>
										<span class="layer-name mono" title={layer.name}>{layer.name}</span>
										<span class="layer-count mono">{layer.segmentCount}</span>
									</label>
								{/each}
							</div>
						</div>
					{/if}

					{#if errorMsg}
						<div class="error-box" role="alert">{errorMsg}</div>
					{/if}

					{#if preview}
						<div class="stats-grid mono">
							<div class="stat-cell">
								<span class="stat-label">Walls</span>
								<span class="stat-val">{preview.stats.wallCount}</span>
							</div>
							<div class="stat-cell">
								<span class="stat-label">Footprint</span>
								<span class="stat-val">{boundsLabel}</span>
							</div>
							<div class="stat-cell">
								<span class="stat-label">Rooms</span>
								<span class="stat-val">{preview.stats.roomCount}</span>
							</div>
							<div class="stat-cell">
								<span class="stat-label">Units</span>
								<span class="stat-val">{preview.stats.detectedUnit}</span>
							</div>
							<div class="stat-cell stat-cell-wide">
								<span class="stat-label">Wall Pairs Collapsed</span>
								<span class="stat-val">
									{#if preview.stats.bridgedDoorways > 0}
										{preview.stats.collapsedPairs} pairs · {preview.stats.bridgedDoorways} {preview.stats.bridgedDoorways === 1 ? 'door' : 'doors'}
									{:else}
										{preview.stats.collapsedPairs}
									{/if}
								</span>
							</div>
						</div>

						{#if preview.stats.truncatedWallCount > 0}
							<div class="warn-box" role="status">
								Trimmed {preview.stats.truncatedWallCount} short segments to stay within the 1,200-wall
								browser limit. Uncheck non-wall layers above (such as hatches, furniture, or site
								lines) to keep every structural wall intact.
							</div>
						{/if}
					{/if}
			</div>

			<div class="modal-foot">
				<button type="button" class="btn" onclick={handleClose}>Cancel</button>
				<button type="button" class="btn btn-primary" disabled={!preview} onclick={confirmImport}>
					Load Floor Plan into Studio
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.sr-input {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}

	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: 90;
		background: rgba(17, 20, 24, 0.54);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
	}

	.modal-card {
		width: 100%;
		max-width: 560px;
		max-height: 90vh;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		box-shadow: 0 20px 44px rgba(17, 20, 24, 0.22);
		display: flex;
		flex-direction: column;
	}

	.modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 18px 20px 14px;
		border-bottom: 1px solid var(--td-line);
	}

	.modal-head h2 {
		font-size: 17px;
		margin: 0 0 4px;
	}

	.modal-sub {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.45;
	}

	.close-btn {
		background: transparent;
		border: 1px solid var(--td-line);
		color: var(--td-ink-secondary);
		width: 28px;
		height: 28px;
		font-size: 18px;
		line-height: 1;
		cursor: pointer;
		flex-shrink: 0;
	}

	.close-btn:hover {
		color: var(--td-ink);
		border-color: var(--td-line-strong);
	}

	.modal-body {
		padding: 18px 20px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		overflow-y: auto;
	}

	.dropzone {
		width: 100%;
		padding: 24px 16px;
		background: var(--td-bg);
		border: 1px dashed var(--td-line-strong);
		text-align: center;
		cursor: pointer;
		transition: border-color 0.12s ease, background 0.12s ease;
	}

	.dropzone:hover,
	.dropzone.dragover {
		border-color: var(--td-accent);
		background: #f0f5ff;
	}

	.drop-title {
		font-size: 14px;
		font-weight: 600;
		color: var(--td-ink);
		margin-bottom: 4px;
	}

	.drop-hint {
		font-size: 12.5px;
		color: var(--td-ink-secondary);
	}

	.unit-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 500;
		color: var(--td-ink);
	}

	.unit-select {
		height: 34px;
		padding: 0 10px;
		border: 1px solid var(--td-line-strong);
		background: var(--td-surface);
		color: var(--td-ink);
		font-size: 13px;
		min-width: 220px;
	}

	.error-box {
		padding: 10px 12px;
		border: 1px solid #fecaca;
		background: #fef2f2;
		color: #991b1b;
		font-size: 13px;
		line-height: 1.45;
	}

	.warn-box {
		padding: 10px 12px;
		border: 1px solid #fcd34d;
		background: var(--td-warn-soft);
		color: #92400e;
		font-size: 12.5px;
		line-height: 1.45;
	}

	.layer-filter-box {
		border: 1px solid var(--td-line);
		background: var(--td-bg);
		padding: 10px 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.layer-filter-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		flex-wrap: wrap;
	}

	.layer-quick-btns {
		display: flex;
		gap: 6px;
	}

	.mini-btn {
		padding: 4px 8px;
		font-size: 11.5px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		background: var(--td-surface);
		color: var(--td-ink);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.mini-btn:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	.layer-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
		max-height: 150px;
		overflow-y: auto;
	}

	.layer-item {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 5px 8px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 12px;
		cursor: pointer;
		min-width: 0;
	}

	.layer-item.checked {
		border-color: var(--td-accent-border);
		background: var(--td-accent-soft);
	}

	.layer-item input {
		margin: 0;
		flex-shrink: 0;
	}

	.layer-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		flex: 1;
		color: var(--td-ink);
	}

	.layer-count {
		font-size: 11px;
		color: var(--td-ink-muted);
		flex-shrink: 0;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border: 1px solid var(--td-line);
		background: var(--td-bg);
	}

	.stat-cell {
		padding: 10px 12px;
		border-right: 1px solid var(--td-line);
		border-bottom: 1px solid var(--td-line);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		font-size: 12px;
		min-width: 0;
	}

	.stat-cell:nth-child(2n) {
		border-right: none;
	}

	.stat-cell-wide {
		grid-column: 1 / -1;
		border-right: none;
		border-bottom: none;
	}

	@media (max-width: 480px) {
		.layer-grid {
			grid-template-columns: 1fr;
		}
		.unit-row {
			flex-direction: column;
			align-items: stretch;
		}
		.unit-select {
			min-width: 0;
			width: 100%;
		}
	}

	.stat-label {
		color: var(--td-ink-secondary);
	}

	.stat-val {
		font-weight: 600;
		color: var(--td-ink);
	}

	.modal-foot {
		padding: 14px 20px;
		border-top: 1px solid var(--td-line);
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		background: var(--td-bg);
	}
</style>
