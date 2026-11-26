<script lang="ts">
	import type { Opening, RoomOverride, Wall } from '#lib/cad/types.js';
	import { feetToMeters, metersToFeet, parseLength } from '#lib/cad/units.js';
	import { captureAttribution, getSessionId, trackBeginCheckout, trackEvent } from '#lib/analytics.js';
	import type { StudioStore } from './store.svelte.js';

	interface Props {
		store: StudioStore;
		open: boolean;
		onClose: () => void;
		onOpenExportModal: () => void;
		onTraced?: (info?: { wallCount: number; openingCount: number }) => void;
	}

	let { store, open, onClose, onOpenExportModal, onTraced }: Props = $props();

	let dragActive = $state(false);
	let fileInputEl = $state<HTMLInputElement | null>(null);
	let imageDataUrl = $state<string | null>(null);
	let imageName = $state('');
	let imageWidthPx = $state(0);
	let imageHeightPx = $state(0);
	let widthInput = $state('36 ft');
	let replaceExisting = $state(true);
	let tracing = $state(false);
	let checkoutBusyTier = $state<'single' | 'pro' | null>(null);
	let errorMsg = $state<string | null>(null);
	let quotaExceeded = $state(false);

	$effect(() => {
		if (open) {
			errorMsg = null;
			quotaExceeded = false;
			if (store.plan.units === 'metric' && widthInput.includes('ft')) {
				widthInput = '11 m';
			} else if (store.plan.units === 'imperial' && widthInput.endsWith('m')) {
				widthInput = '36 ft';
			}
		}
	});

	let remainingAiTraces = $derived(
		store.license.licensed
			? Math.max(0, store.license.aiTracesLimit - store.license.aiTracesUsed)
			: null
	);

	function parseWidthMeters(): number {
		const parsed = parseLength(widthInput, store.plan.units);
		if (parsed && parsed >= 1 && parsed <= 200) return parsed;
		const num = Number.parseFloat(widthInput);
		if (Number.isFinite(num) && num >= 1 && num <= 200) {
			return store.plan.units === 'metric' ? num : feetToMeters(num);
		}
		return feetToMeters(36);
	}

		async function processImageFile(file: File): Promise<void> {
			errorMsg = null;
			quotaExceeded = false;

			const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
			if (isPdf) {
				trackEvent('ai_trace_upload_error', { meta: { reason: 'pdf', type: file.type } });
				errorMsg =
					'PDF floor plans: open your PDF, take a quick screenshot (Cmd+Shift+4 on Mac or Win+Shift+S on Windows), then press Ctrl+V / ⌘V right here to auto-trace it instantly.';
				return;
			}

			const isImage =
				file.type.startsWith('image/') ||
				/\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name);
			if (!isImage) {
				trackEvent('ai_trace_upload_error', { meta: { reason: 'unsupported', type: file.type || 'unknown' } });
				errorMsg = 'Please upload or paste a PNG, JPEG, WebP, or screenshot image.';
				return;
			}

			try {
				const bitmapUrl = URL.createObjectURL(file);
				const img = new Image();
				await new Promise<void>((resolve, reject) => {
					img.onload = () => resolve();
					img.onerror = () =>
						reject(new Error('Could not decode this image format. Try taking a screenshot and pasting with Ctrl+V / ⌘V.'));
					img.src = bitmapUrl;
				});

			const maxW = 1600;
			const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
			const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
			const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

			const canvas = document.createElement('canvas');
			canvas.width = targetW;
			canvas.height = targetH;
			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('Canvas 2D context unavailable.');
			ctx.fillStyle = '#FFFFFF';
			ctx.fillRect(0, 0, targetW, targetH);
			ctx.drawImage(img, 0, 0, targetW, targetH);
			URL.revokeObjectURL(bitmapUrl);

			const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
			imageDataUrl = compressedUrl;
			imageName = file.name;
			imageWidthPx = targetW;
			imageHeightPx = targetH;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Failed to load image.';
		}
	}

	function handleFileChange(e: Event): void {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (file) void processImageFile(file);
		input.value = '';
	}

	function handleDrop(e: DragEvent): void {
		e.preventDefault();
		dragActive = false;
		const file = e.dataTransfer?.files?.[0];
		if (file) void processImageFile(file);
	}

	async function handleAiTrace(): Promise<void> {
		if (!imageDataUrl || tracing) return;
		tracing = true;
		errorMsg = null;
		quotaExceeded = false;

		const widthM = parseWidthMeters();
		const widthFeet = Number(metersToFeet(widthM).toFixed(2));
		const aspectRatio = imageHeightPx > 0 ? imageWidthPx / imageHeightPx : 4 / 3;

		try {
			const headers: Record<string, string> = { 'content-type': 'application/json' };
			if (store.licenseKey) {
				headers['x-license-key'] = store.licenseKey;
			}

			const res = await fetch('/api/trace', {
				method: 'POST',
				credentials: 'include',
				headers,
				body: JSON.stringify({
					imageDataUrl,
					widthFeet,
					aspectRatio
				})
			});

			const data = (await res.json().catch(() => ({}))) as {
				ok?: boolean;
				error?: string;
				code?: string;
				walls?: Wall[];
				openings?: Opening[];
					rooms?: RoomOverride[];
					imageWidthMeters?: number;
					remainingTraces?: number;
				};

				if (res.status === 402 || data.code === 'QUOTA_EXCEEDED') {
					quotaExceeded = true;
					errorMsg = data.error || 'Free AI trace used. Unlock 5 or 25 AI traces + clean blueprint exports (one-time payment):';
					trackEvent('ai_trace_quota_hit', { tier: store.license.tier, meta: { planId: store.plan.id } });
					return;
				}

			if (!res.ok || !data.ok || !Array.isArray(data.walls)) {
				errorMsg = data.error || 'Could not trace walls from this image. Try placing it as a scale underlay instead.';
				return;
			}

				const walls = data.walls;
				if (walls.length < 2) {
					errorMsg =
						'No clear floor plan walls were detected in that image. Try cropping closer or placing it as a scale underlay below.';
					return;
				}
				const openings = Array.isArray(data.openings) ? data.openings : [];
			const rooms = Array.isArray(data.rooms) ? data.rooms : [];

			store.addWallsBatch(walls, openings, rooms, replaceExisting);

				// Align uploaded image pixel-for-pixel behind traced walls (wall coords live in [0..imageWidthMeters])
				const fullImgW =
					typeof data.imageWidthMeters === 'number' && data.imageWidthMeters > 0
						? data.imageWidthMeters
						: widthM;
				const mpp = imageWidthPx > 0 ? fullImgW / imageWidthPx : widthM / 1200;

				store.setUnderlay({
					dataUrl: imageDataUrl,
					name: imageName || 'traced-plan.jpg',
					widthPx: imageWidthPx || 1200,
					heightPx: imageHeightPx || 900,
					metersPerPixel: mpp,
					offsetX: 0,
					offsetY: 0,
					opacity: 0.28,
					visible: true,
					locked: true
				});

			store.trackFunnel('ai_trace', { wallCount: walls.length, openingCount: openings.length });
			void store.refreshLicense();

				store.showToast(
					`Traced ${walls.length} walls and ${openings.length} openings. Inspect in 3D or click Download Blueprint when ready.`,
					'success',
					5200
				);
				onTraced?.({ wallCount: walls.length, openingCount: openings.length });
				onClose();
		} catch {
			errorMsg = 'Network error while tracing image. Please try again.';
		} finally {
			tracing = false;
		}
	}

	function handlePlaceUnderlay(): void {
		if (!imageDataUrl) return;
		const widthM = parseWidthMeters();
		const mpp = imageWidthPx > 0 ? widthM / imageWidthPx : 0.01;

		store.setUnderlay({
			dataUrl: imageDataUrl,
			name: imageName || 'floor-plan-underlay.jpg',
			widthPx: imageWidthPx || 1200,
			heightPx: imageHeightPx || 900,
			metersPerPixel: mpp,
			offsetX: 0,
			offsetY: 0,
			opacity: 0.55,
			visible: true,
			locked: false
		});

		store.setTool('calibrate');
		store.showToast(
			'Click two ends of any known wall on your image to calibrate true scale.',
			'info',
			5200
		);
		onTraced?.();
		onClose();
	}

		async function startTraceCheckout(tier: 'single' | 'pro', priceUsd: number): Promise<void> {
			if (checkoutBusyTier) return;
			checkoutBusyTier = tier;
			try {
				const utm = captureAttribution();
				trackBeginCheckout(tier, priceUsd);
				trackEvent('checkout_start', {
					tier,
					valueCents: priceUsd * 100,
					meta: { source: 'trace_modal', planId: store.plan.id }
				});
				const res = await fetch('/api/checkout', {
					method: 'POST',
					credentials: 'include',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({
						tier,
						projectId: store.plan.id,
						sessionId: getSessionId(),
						utm
					})
				});
				const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
				if (!res.ok || !data.url) {
					errorMsg = data.error || 'Could not start Stripe checkout. Please try again.';
					checkoutBusyTier = null;
					return;
				}
				window.location.href = data.url;
			} catch {
				errorMsg = 'Network error starting checkout. Please try again.';
				checkoutBusyTier = null;
			}
		}

		function handlePaste(e: ClipboardEvent): void {
			if (!open || tracing) return;
			const items = e.clipboardData?.items;
			if (!items) return;
			for (const item of items) {
				if (item.type.startsWith('image/')) {
					const file = item.getAsFile();
					if (file) {
						e.preventDefault();
						trackEvent('ai_trace_paste', { meta: { type: file.type } });
						void processImageFile(file);
						store.showToast('Pasted floor plan screenshot from clipboard.', 'info', 2600);
					}
					return;
				}
			}
		}

		function handleKeydown(e: KeyboardEvent): void {
			if (e.key === 'Escape' && open && !tracing) {
				onClose();
			}
		}
	</script>

	<svelte:window onkeydown={handleKeydown} onpaste={handlePaste} />

{#if open}
	<div class="modal-backdrop" role="presentation" onclick={() => !tracing && onClose()}>
		<div
			class="modal-card"
			role="dialog"
			aria-modal="true"
			aria-labelledby="trace-modal-title"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<div class="modal-header">
				<div>
					<h2 id="trace-modal-title">Trace Sketch, Photo, or Listing Plan</h2>
					<p class="modal-sub">
						Upload a hand sketch, blueprint photo, or real estate floor plan to auto-trace CAD walls or place as a calibrated underlay.
					</p>
				</div>
				<button
					type="button"
					class="icon-close"
					aria-label="Close"
					disabled={tracing}
					onclick={onClose}
				>
					<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
						<path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
					</svg>
				</button>
			</div>

			<div class="modal-body">
					<input
						bind:this={fileInputEl}
						type="file"
						accept="image/*"
						class="sr-input"
						onchange={handleFileChange}
					/>

				{#if !imageDataUrl}
					<div
						class="dropzone"
						class:active={dragActive}
						role="button"
						tabindex="0"
						onclick={() => fileInputEl?.click()}
						onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInputEl?.click()}
						ondragover={(e) => {
							e.preventDefault();
							dragActive = true;
						}}
						ondragleave={() => (dragActive = false)}
						ondrop={handleDrop}
					>
						<svg width="32" height="32" viewBox="0 0 32 32" fill="none">
							<rect x="4" y="6" width="24" height="20" rx="2" stroke="currentColor" stroke-width="1.5" />
							<path d="M10 21L14.5 16L18 19.5L21 16.5L24 21" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
							<circle cx="11.5" cy="11.5" r="1.75" fill="currentColor" />
						</svg>
							<div class="drop-title">Drop, browse, or paste (Ctrl+V / ⌘V) a floor plan image</div>
							<div class="drop-hint">PNG, JPEG, WebP, or any screenshot from a PDF, Zillow, or hand sketch</div>
					</div>
				{:else}
					<div class="preview-frame">
						<img src={imageDataUrl} alt="Uploaded floor plan preview" />
						<div class="preview-bar">
							<span class="mono">{imageName} ({imageWidthPx}×{imageHeightPx}px)</span>
							<button
								type="button"
								class="link-btn"
								disabled={tracing}
								onclick={() => fileInputEl?.click()}
							>
								Change Image
							</button>
						</div>
					</div>
				{/if}

				<div class="controls-row">
					<label class="field">
						<span>Approximate Plan Width</span>
						<input
							type="text"
							class="mono"
							bind:value={widthInput}
							disabled={tracing}
							placeholder={store.plan.units === 'metric' ? '11 m' : '36 ft'}
						/>
						<small class="field-hint">Used to scale walls accurately (you can recalibrate anytime).</small>
					</label>

					<div class="field">
						<span>Target Plan</span>
						<div class="seg-row">
							<button
								type="button"
								class="seg-btn"
								class:active={replaceExisting}
								disabled={tracing}
								onclick={() => (replaceExisting = true)}
							>
								Replace Plan
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={!replaceExisting}
								disabled={tracing}
								onclick={() => (replaceExisting = false)}
							>
								Add To Plan
							</button>
						</div>
						<small class="field-hint">
							{#if remainingAiTraces !== null}
								{remainingAiTraces} AI {remainingAiTraces === 1 ? 'trace' : 'traces'} left on your license
							{:else}
								1 free AI trace included · Unlimited manual underlay
							{/if}
						</small>
					</div>
				</div>

					{#if errorMsg}
						<div class="error-box">
							<div>{errorMsg}</div>
							{#if quotaExceeded}
								<div class="quota-checkout-row">
										<button
											type="button"
											class="btn btn-primary btn-sm"
											disabled={checkoutBusyTier !== null}
											onclick={() => startTraceCheckout('single', 9)}
										>
											{checkoutBusyTier === 'single' ? 'Redirecting…' : 'Unlock 5 AI Traces + Clean Blueprint ($9)'}
										</button>
										<button
											type="button"
											class="btn btn-sm"
											disabled={checkoutBusyTier !== null}
											onclick={() => startTraceCheckout('pro', 29)}
										>
											{checkoutBusyTier === 'pro' ? 'Redirecting…' : 'Pro Lifetime · 25 Traces + DXF ($29)'}
										</button>
								</div>
								<div class="quota-note">One-time payment via Stripe · 14-day money-back guarantee · Or use Place as Scale Underlay (free, unlimited).</div>
							{/if}
						</div>
					{/if}

				<div class="actions-stack">
					<button
						type="button"
						class="btn btn-primary action-btn"
						disabled={!imageDataUrl || tracing}
						onclick={handleAiTrace}
					>
						<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
							<path d="M2.5 13.5V4.5L8 2L13.5 4.5V13.5H2.5Z" stroke="currentColor" stroke-width="1.4" />
							<path d="M2.5 8.5H9.5V13.5" stroke="currentColor" stroke-width="1.4" />
						</svg>
						<span>{tracing ? 'Tracing Walls & Openings…' : 'AI Auto-Trace to Editable CAD Walls'}</span>
					</button>

					<button
						type="button"
						class="btn action-btn"
						disabled={!imageDataUrl || tracing}
						onclick={handlePlaceUnderlay}
					>
						<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
							<path d="M2 12L14 12M4 10V12M8 9V12M12 10V12" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" />
							<rect x="3" y="3" width="10" height="5" stroke="currentColor" stroke-width="1.4" />
						</svg>
						<span>Place as Scale Underlay (Free, Unlimited)</span>
					</button>
				</div>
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
		width: 100%;
		max-width: 580px;
		max-height: 92dvh;
		overflow-y: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		box-shadow: 0 20px 50px rgba(17, 20, 24, 0.16);
	}

	.modal-header {
		display: flex;
		align-items: flex-start;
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

	.modal-sub {
		margin: 3px 0 0;
		font-size: 12.5px;
		color: var(--td-ink-secondary);
	}

	.icon-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		flex-shrink: 0;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
		color: var(--td-ink-secondary);
		cursor: pointer;
	}

	.icon-close:hover:not(:disabled) {
		color: var(--td-ink);
		border-color: var(--td-ink);
	}

	.modal-body {
		padding: 18px 20px 20px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.sr-input {
		display: none;
	}

	.dropzone {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 34px 20px;
		border: 1.5px dashed var(--td-line-strong);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		color: var(--td-ink-secondary);
		text-align: center;
		cursor: pointer;
		transition: border-color 120ms ease, background 120ms ease, color 120ms ease;
	}

	.dropzone:hover,
	.dropzone.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
		color: var(--td-accent);
	}

	.drop-title {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.drop-hint {
		font-size: 12px;
		color: var(--td-ink-muted);
	}

	.preview-frame {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		overflow: hidden;
		background: var(--td-bg);
	}

	.preview-frame img {
		display: block;
		width: 100%;
		max-height: 230px;
		object-fit: contain;
		background: #ffffff;
	}

	.preview-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 7px 10px;
		border-top: 1px solid var(--td-line);
		font-size: 11.5px;
		color: var(--td-ink-secondary);
	}

	.link-btn {
		border: none;
		background: none;
		padding: 0;
		color: var(--td-accent);
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
	}

	.link-btn:hover {
		text-decoration: underline;
	}

	.controls-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}

	@media (max-width: 520px) {
		.controls-row {
			grid-template-columns: 1fr;
		}
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 12px;
		font-weight: 600;
		color: var(--td-ink-secondary);
	}

	.field input {
		padding: 8px 10px;
		font-size: 13.5px;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
		color: var(--td-ink);
	}

	.field input:focus {
		outline: none;
		border-color: var(--td-accent);
	}

	.field-hint {
		font-size: 11px;
		font-weight: 400;
		color: var(--td-ink-muted);
	}

	.seg-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		overflow: hidden;
	}

	.seg-btn {
		padding: 8px 6px;
		font-size: 12px;
		font-weight: 600;
		border: none;
		background: var(--td-surface);
		color: var(--td-ink-secondary);
		cursor: pointer;
	}

	.seg-btn + .seg-btn {
		border-left: 1px solid var(--td-line-strong);
	}

	.seg-btn.active {
		background: var(--td-ink);
		color: #ffffff;
	}

	.error-box {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		padding: 10px 12px;
		font-size: 12.5px;
		color: var(--td-danger);
		background: var(--td-danger-soft);
		border: 1px solid #fecaca;
		border-radius: var(--radius-sm);
	}

		.quota-checkout-row {
			display: flex;
			flex-wrap: wrap;
			gap: 8px;
			width: 100%;
		}

		.quota-note {
			font-size: 11px;
			color: var(--td-ink-secondary);
		}

	.actions-stack {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-top: 2px;
	}

	.action-btn {
		width: 100%;
		padding: 11px 16px;
	}
</style>
