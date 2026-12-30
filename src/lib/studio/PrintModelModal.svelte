<script lang="ts">
	import { untrack } from 'svelte';
	import {
		compilePlanToStl,
		estimateStlFootprintMm,
		STL_SCALE_OPTIONS,
		type StlScaleDenominator
	} from '#lib/exporters/stl.js';
	import { getSessionId } from '#lib/analytics.js';
	import { formatUsdCents } from '#lib/promo.js';
	import type { StudioStore } from './store.svelte.js';

	interface CatalogMaterial {
		type: string;
		finishes: string[];
		supplier_count: number;
	}

	interface CatalogStrength {
		id: string;
		infill: number;
	}

	interface CatalogColor {
		material: string;
		finish: string;
		name: string;
		hex: string;
		color_family: string | null;
		supplier_count: number;
	}

	interface QuoteOffer {
		supplier_id: string;
		name: string;
		location: string | null;
		lead_time_days: number | null;
		unit_price_with_markup_cents: number;
		total_with_markup_cents: number;
		shipping_cents: number | null;
		shipping_is_estimate: boolean | null;
		estimated_delivery_days: number | null;
		delivered_total_with_markup_cents: number | null;
		matches_color: boolean | null;
		accepting_orders: boolean;
		listed_last: boolean;
	}

	interface FileGeometry {
		dimensions_mm: { x: number | null; y: number | null; z: number | null };
		weight_grams: number | null;
		part_count: number;
	}

	interface Props {
		store: StudioStore;
		open: boolean;
		initialScale: StlScaleDenominator;
		initialAllLevels: boolean;
		previewMode: boolean;
		onClose: () => void;
	}

	let {
		store,
		open,
		initialScale,
		initialAllLevels,
		previewMode,
		onClose
	}: Props = $props();

	let scale = $state<StlScaleDenominator>(100);
	let allLevels = $state(false);
	let catalogLoading = $state(false);
	let catalogError = $state<string | null>(null);
	let materials = $state<CatalogMaterial[]>([]);
	let strengths = $state<CatalogStrength[]>([]);
	let colors = $state<CatalogColor[]>([]);

	let selectedMaterial = $state('PLA');
	let selectedColorHex = $state('#ffffff');
	let selectedColorName = $state('');
	let selectedFinish = $state<string | null>(null);
	let selectedStrength = $state('display');
	let quantity = $state(1);
	let postalCode = $state('');

	type UploadStage = 'idle' | 'compiling' | 'uploading' | 'checking' | 'ready' | 'failed';
	let uploadStage = $state<UploadStage>('idle');
	let uploadProgress = $state(0);
	let uploadError = $state<string | null>(null);
	let stillCheckingSlow = $state(false);
	let activeFileId = $state<string | null>(null);
	let activeGeometry = $state<FileGeometry | null>(null);
	let needsReview = $state(false);
	let reviewStatus = $state<'clear' | 'flagged' | 'rejected'>('clear');

	let quoteLoading = $state(false);
	let quoteError = $state<string | null>(null);
	let quoteOffers = $state<QuoteOffer[]>([]);

	let checkoutSubmitting = $state(false);
	let checkoutError = $state<string | null>(null);

	// Cache uploaded file_id per geometry+scale+scope signature so we never re-upload the same STL
	const uploadedFileCache = new Map<
		string,
		{
			fileId: string;
			status: 'processing' | 'ready' | 'failed';
			geometry: FileGeometry | null;
			needsReview: boolean;
			reviewStatus: 'clear' | 'flagged' | 'rejected';
		}
	>();

	let uploadRunSeq = 0;
	let quoteRunSeq = 0;
	let progressTimer: ReturnType<typeof setInterval> | null = null;

	const footprint = $derived.by(() =>
		estimateStlFootprintMm(store.plan, {
			scaleDenominator: scale,
			allLevels: allLevels && store.isMultiLevel
		})
	);

	const fitsStandardBed = $derived(
		footprint !== null && footprint.widthMm <= 256 && footprint.depthMm <= 256
	);

	const preferredOffer = $derived.by(() => {
		if (quoteOffers.length === 0) return null;
		const regular = quoteOffers.filter((o) => !o.listed_last && o.accepting_orders !== false);
		const pool = regular.length > 0 ? regular : quoteOffers;
		return pool.find((o) => o.matches_color === true) ?? pool[0] ?? null;
	});

	const canContinueToCheckout = $derived(
		activeFileId !== null &&
			(uploadStage === 'checking' || uploadStage === 'ready') &&
			reviewStatus !== 'rejected' &&
			!checkoutSubmitting
	);

	function apiHeaders(extra?: Record<string, string>): Record<string, string> {
		const h: Record<string, string> = { ...(extra ?? {}) };
		if (previewMode) h['x-printlooper-preview'] = '1';
		return h;
	}

	function stopProgressTimer() {
		if (progressTimer !== null) {
			clearInterval(progressTimer);
			progressTimer = null;
		}
	}

	function startCheckProgressTimer() {
		stopProgressTimer();
		uploadProgress = Math.max(uploadProgress, 55);
		progressTimer = setInterval(() => {
			if (uploadStage !== 'checking') {
				stopProgressTimer();
				return;
			}
			const remaining = 94 - uploadProgress;
			uploadProgress = Math.min(94, uploadProgress + Math.max(1.2, remaining * 0.16));
		}, 450);
	}

	function planGeometrySignature(): string {
		const p = store.plan;
		const useAll = allLevels && store.isMultiLevel;
		const levelParts =
			useAll && p.levels && p.levels.length > 0
				? p.levels.map(
						(lv) =>
							`${lv.id}:${lv.elevationM.toFixed(3)}:` +
							lv.walls
								.map((w) => `${w.x1.toFixed(3)},${w.y1.toFixed(3)},${w.x2.toFixed(3)},${w.y2.toFixed(3)},${w.thickness.toFixed(3)},${w.height.toFixed(3)}`)
								.join(';') +
							'|' +
							lv.openings
								.map((o) => `${o.wallId}:${o.t.toFixed(3)}:${o.width.toFixed(3)}:${o.kind}`)
								.join(';') +
							'|' +
							lv.fixtures
								.map((f) => `${f.x.toFixed(2)},${f.y.toFixed(2)},${f.width.toFixed(2)},${f.depth.toFixed(2)},${f.rotationDeg.toFixed(1)}`)
								.join(';')
					)
				: [
						p.walls
							.map((w) => `${w.x1.toFixed(3)},${w.y1.toFixed(3)},${w.x2.toFixed(3)},${w.y2.toFixed(3)},${w.thickness.toFixed(3)},${w.height.toFixed(3)}`)
							.join(';') +
							'|' +
							p.openings
								.map((o) => `${o.wallId}:${o.t.toFixed(3)}:${o.width.toFixed(3)}:${o.kind}`)
								.join(';') +
							'|' +
							p.fixtures
								.map((f) => `${f.x.toFixed(2)},${f.y.toFixed(2)},${f.width.toFixed(2)},${f.depth.toFixed(2)},${f.rotationDeg.toFixed(1)}`)
								.join(';')
					];
		const raw = `${p.id}|${scale}|${useAll ? 'all' : p.activeLevelId ?? 'single'}|${levelParts.join('##')}`;
		let h = 2166136261;
		for (let i = 0; i < raw.length; i++) {
			h ^= raw.charCodeAt(i);
			h = Math.imul(h, 16777619);
		}
		return `${(h >>> 0).toString(16)}_${raw.length}`;
	}

	function pickBestDefaultScale(): StlScaleDenominator {
		const requested = initialScale;
		const reqFp = estimateStlFootprintMm(store.plan, {
			scaleDenominator: requested,
			allLevels: initialAllLevels && store.isMultiLevel
		});
		if (reqFp && reqFp.widthMm <= 250 && reqFp.depthMm <= 250) {
			return requested;
		}
		for (const opt of STL_SCALE_OPTIONS) {
			const fp = estimateStlFootprintMm(store.plan, {
				scaleDenominator: opt.scale,
				allLevels: initialAllLevels && store.isMultiLevel
			});
			if (fp && fp.widthMm <= 250 && fp.depthMm <= 250) {
				return opt.scale;
			}
		}
		return 200;
	}

	function pickDefaultColor(list: CatalogColor[]): CatalogColor | null {
		if (list.length === 0) return null;
		const neutral = list.find((c) => {
			const n = c.name.toLowerCase();
			return n.includes('matte white') || n === 'white' || n.includes('light gray') || n.includes('grey');
		});
		return neutral ?? list[0] ?? null;
	}

	async function loadCatalog(material?: string) {
		catalogLoading = true;
		catalogError = null;
		try {
			const qs = material ? `?material=${encodeURIComponent(material)}` : '';
			const res = await fetch(`/api/printlooper/catalog${qs}`, {
				headers: apiHeaders()
			});
			const data = await res.json();
			if (!res.ok) {
				throw new Error(data.error || 'Could not load Printlooper materials.');
			}
			materials = data.materials ?? [];
			strengths = data.strengths ?? [];
			colors = data.colors ?? [];
			selectedMaterial = data.selectedMaterial || materials[0]?.type || 'PLA';
			if (strengths.length > 0 && !strengths.some((s) => s.id === selectedStrength)) {
				selectedStrength = strengths.find((s) => s.id === 'display')?.id ?? strengths[0].id;
			}
			const matchingExisting = colors.find(
				(c) => c.hex.toLowerCase() === selectedColorHex.toLowerCase()
			);
			const chosen = matchingExisting ?? pickDefaultColor(colors);
			if (chosen) {
				selectedColorHex = chosen.hex;
				selectedColorName = chosen.name;
				selectedFinish = chosen.finish || null;
			}
			if (uploadStage === 'ready' && activeFileId) {
				void requestLiveQuote();
			}
		} catch (err) {
			catalogError = err instanceof Error ? err.message : 'Unable to load available materials.';
		} finally {
			catalogLoading = false;
		}
	}

	async function uploadAndValidateCurrentModel() {
		const seq = ++uploadRunSeq;
		uploadError = null;
		checkoutError = null;
		stillCheckingSlow = false;
		quoteOffers = [];
		quoteError = null;

		const sig = planGeometrySignature();
		const cached = uploadedFileCache.get(sig);
		if (cached && cached.status === 'ready') {
			activeFileId = cached.fileId;
			activeGeometry = cached.geometry;
			needsReview = cached.needsReview;
			reviewStatus = cached.reviewStatus;
			uploadStage = 'ready';
			uploadProgress = 100;
			stopProgressTimer();
			void requestLiveQuote();
			return;
		}

		try {
			uploadStage = 'compiling';
			uploadProgress = 14;
			activeFileId = null;
			activeGeometry = null;

			// Allow UI paint before compiling binary STL
			await new Promise((r) => setTimeout(r, 16));
			if (seq !== uploadRunSeq) return;

			const useAll = allLevels && store.isMultiLevel;
			const stlBytes = compilePlanToStl(store.plan, store.computed, {
				scaleDenominator: scale,
				allLevels: useAll
			});

			uploadStage = 'uploading';
			uploadProgress = 38;

			const slug =
				(store.plan.name || 'floor-plan')
					.toLowerCase()
					.replace(/[^a-z0-9]+/g, '-')
					.replace(/^-|-$/g, '') || 'floor-plan';
			const filename = `${slug}-1-${scale}${useAll ? '-stacked' : ''}.stl`;
			const uploadCopy = new Uint8Array(stlBytes.byteLength);
			uploadCopy.set(stlBytes);

			const upRes = await fetch('/api/printlooper/upload', {
				method: 'POST',
				headers: apiHeaders({
					'Content-Type': 'model/stl',
					'x-stl-filename': filename,
					'x-stl-scale': String(scale),
					'x-idempotency-key': `td-up-${sig}`
				}),
				body: uploadCopy
			});
			const upData = await upRes.json();
			if (seq !== uploadRunSeq) return;
			if (!upRes.ok) {
				throw new Error(upData.error || 'Could not upload model.');
			}

			activeFileId = upData.fileId;
			needsReview = Boolean(upData.needsReview);
			reviewStatus = upData.reviewStatus || 'clear';
			activeGeometry = upData.geometry ?? null;

			if (upData.status === 'ready') {
				uploadStage = 'ready';
				uploadProgress = 100;
				stopProgressTimer();
				uploadedFileCache.set(sig, {
					fileId: upData.fileId,
					status: 'ready',
					geometry: activeGeometry,
					needsReview,
					reviewStatus
				});
				void requestLiveQuote();
				return;
			}

			if (upData.status === 'failed') {
				uploadStage = 'failed';
				uploadProgress = 0;
				uploadError =
					upData.failure?.message || 'Printlooper could not validate this geometry for 3D printing.';
				return;
			}

			uploadStage = 'checking';
			startCheckProgressTimer();

			// Long-poll up to 3 rounds (?wait=10 each) while user configures options
			for (let attempt = 0; attempt < 3; attempt++) {
				const pollRes = await fetch(
					`/api/printlooper/files/${encodeURIComponent(upData.fileId)}?wait=10`,
					{ headers: apiHeaders() }
				);
				const pollData = await pollRes.json();
				if (seq !== uploadRunSeq) return;
				if (!pollRes.ok) {
					throw new Error(pollData.error || 'Could not check model printability.');
				}

				needsReview = Boolean(pollData.needsReview);
				reviewStatus = pollData.reviewStatus || 'clear';
				activeGeometry = pollData.geometry ?? activeGeometry;

				if (pollData.status === 'ready') {
					uploadStage = 'ready';
					uploadProgress = 100;
					stopProgressTimer();
					uploadedFileCache.set(sig, {
						fileId: upData.fileId,
						status: 'ready',
						geometry: activeGeometry,
						needsReview,
						reviewStatus
					});
					void requestLiveQuote();
					return;
				}
				if (pollData.status === 'failed') {
					stopProgressTimer();
					uploadStage = 'failed';
					uploadProgress = 0;
					uploadError =
						pollData.failure?.message ||
						'This model failed Printlooper printability validation. Try adjusting scale or wall thickness.';
					return;
				}
			}
			stopProgressTimer();
			if (seq === uploadRunSeq && uploadStage === 'checking') {
				stillCheckingSlow = true;
			}
		} catch (err) {
			if (seq !== uploadRunSeq) return;
			stopProgressTimer();
			uploadStage = 'failed';
			uploadProgress = 0;
			uploadError = err instanceof Error ? err.message : 'Model upload failed. Please try again.';
		}
	}

	async function requestLiveQuote() {
		if (!activeFileId || uploadStage !== 'ready' || !selectedMaterial || !selectedColorHex) {
			return;
		}
		const seq = ++quoteRunSeq;
		quoteLoading = true;
		quoteError = null;
		try {
			const cleanZip = postalCode.trim();
			const res = await fetch('/api/printlooper/quote', {
				method: 'POST',
				headers: apiHeaders({ 'Content-Type': 'application/json' }),
				body: JSON.stringify({
					fileId: activeFileId,
					material: selectedMaterial,
					colorHex: selectedColorHex,
					finish: selectedFinish,
					strength: selectedStrength,
					quantity,
					postalCode: /^\d{5}$/.test(cleanZip) ? cleanZip : null
				})
			});
			const data = await res.json();
			if (seq !== quoteRunSeq) return;
			if (!res.ok) {
				throw new Error(data.error || 'Could not retrieve live US print quotes.');
			}
			quoteOffers = Array.isArray(data.offers) ? data.offers : [];
			store.trackFunnel('printlooper_quote', {
				scale,
				material: selectedMaterial,
				offers: quoteOffers.length
			});
		} catch (err) {
			if (seq !== quoteRunSeq) return;
			quoteError = err instanceof Error ? err.message : 'Quote unavailable right now.';
			quoteOffers = [];
		} finally {
			if (seq === quoteRunSeq) quoteLoading = false;
		}
	}

	async function handleMaterialChange(nextMaterial: string) {
		selectedMaterial = nextMaterial;
		await loadCatalog(nextMaterial);
		if (uploadStage === 'ready') {
			void requestLiveQuote();
		}
	}

	function handleSelectColor(color: CatalogColor) {
		selectedColorHex = color.hex;
		selectedColorName = color.name;
		selectedFinish = color.finish || null;
		if (uploadStage === 'ready') {
			void requestLiveQuote();
		}
	}

	function handleScaleChange(nextScale: StlScaleDenominator) {
		if (scale === nextScale) return;
		scale = nextScale;
		void uploadAndValidateCurrentModel();
	}

	function handleScopeChange(nextAllLevels: boolean) {
		if (allLevels === nextAllLevels) return;
		allLevels = nextAllLevels;
		void uploadAndValidateCurrentModel();
	}

	function handleStrengthChange(nextStrength: string) {
		selectedStrength = nextStrength;
		if (uploadStage === 'ready') {
			void requestLiveQuote();
		}
	}

	function handleQuantityChange(delta: number) {
		const next = Math.max(1, Math.min(99, quantity + delta));
		if (next === quantity) return;
		quantity = next;
		if (uploadStage === 'ready') {
			void requestLiveQuote();
		}
	}

	function handleZipInput(e: Event) {
		const raw = (e.currentTarget as HTMLInputElement).value.replace(/\D/g, '').slice(0, 5);
		postalCode = raw;
		if (uploadStage === 'ready' && (raw.length === 5 || raw.length === 0)) {
			void requestLiveQuote();
		}
	}

	async function handleContinueToCheckout() {
		if (!activeFileId || !canContinueToCheckout) return;
		checkoutSubmitting = true;
		checkoutError = null;
		try {
			const res = await fetch('/api/printlooper/checkout', {
				method: 'POST',
				headers: apiHeaders({ 'Content-Type': 'application/json' }),
				body: JSON.stringify({
					fileId: activeFileId,
					material: selectedMaterial,
					colorHex: selectedColorHex,
					finish: selectedFinish,
					strength: selectedStrength,
					quantity,
					supplierId: preferredOffer?.supplier_id ?? null,
					planName: store.plan.name,
					scaleDenominator: scale,
					sessionId: getSessionId(),
					idempotencyKey: `td-chk-${activeFileId}-${selectedMaterial}-${selectedColorHex.slice(1)}-${selectedStrength}-${quantity}-${Date.now()}`
				})
			});
			const data = await res.json();
			if (!res.ok) {
				if (data.code === 'file_under_review') {
					needsReview = true;
					throw new Error(
						'This model is being reviewed by Printlooper before checkout opens. Please try again shortly.'
					);
				}
				throw new Error(data.error || 'Could not start Printlooper checkout.');
			}

			let safeCheckoutUrl: string;
			try {
				const parsed = new URL(String(data.url ?? ''));
				const host = parsed.hostname.toLowerCase();
				if (
					parsed.protocol !== 'https:' ||
					(host !== 'printlooper.com' && !host.endsWith('.printlooper.com'))
				) {
					throw new Error('Unexpected checkout destination.');
				}
				safeCheckoutUrl = parsed.toString();
			} catch {
				throw new Error('Printlooper returned an invalid checkout URL. Please try again.');
			}

			store.trackFunnel('printlooper_checkout', {
				scale,
				material: selectedMaterial,
				quantity,
				checkoutId: data.checkoutId
			});

			// Open Printlooper checkout in the same tab; project state is already persisted in localStorage
			window.location.assign(safeCheckoutUrl);
		} catch (err) {
			checkoutError =
				err instanceof Error ? err.message : 'Unable to open Printlooper checkout right now.';
			checkoutSubmitting = false;
		}
	}

	let prevOpen = false;
	$effect(() => {
		const isOpen = open;
		if (isOpen && !prevOpen) {
			untrack(() => {
				scale = pickBestDefaultScale();
				allLevels = initialAllLevels && store.isMultiLevel;
				checkoutSubmitting = false;
				checkoutError = null;
				store.trackFunnel('printlooper_open', { scale });
				void loadCatalog();
				void uploadAndValidateCurrentModel();
			});
		} else if (!isOpen && prevOpen) {
			stopProgressTimer();
		}
		prevOpen = isOpen;
		return () => stopProgressTimer();
	});

	function formatStrengthLabel(id: string): string {
		if (id === 'display') return 'Display';
		if (id === 'functional') return 'Functional';
		if (id === 'solid') return 'Solid';
		return id;
	}
</script>

{#if open}
	<div
		class="pl-backdrop"
		role="dialog"
		aria-modal="true"
		aria-labelledby="pl-modal-title"
		tabindex="-1"
		onkeydown={(e) => {
			if (e.key === 'Escape') onClose();
		}}
	>
		<div class="pl-modal">
			<header class="pl-header">
				<div>
					<h2 id="pl-modal-title">Order 3D-Printed Scale Model</h2>
					<p class="pl-subtitle">
						Watertight architectural model printed and shipped within the United States by Printlooper.
					</p>
				</div>
				<button type="button" class="pl-close" aria-label="Close" onclick={onClose}>×</button>
			</header>

			<div class="pl-body">
				<!-- Status bar: always shows clear progress wording -->
				<div class="pl-status-bar" class:ready={uploadStage === 'ready'} class:failed={uploadStage === 'failed'}>
					<div class="pl-status-top">
						<span class="pl-status-text">
							{#if uploadStage === 'compiling'}
								Generating watertight 1:{scale} architectural STL...
							{:else if uploadStage === 'uploading'}
								Uploading your model to Printlooper...
							{:else if uploadStage === 'checking'}
								{stillCheckingSlow
									? 'Printability check is still running. You can continue directly to Printlooper checkout now.'
									: 'Checking your model can be printed...'}
							{:else if uploadStage === 'ready'}
								{#if activeGeometry?.dimensions_mm?.x && activeGeometry?.dimensions_mm?.y && activeGeometry?.dimensions_mm?.z}
									Model verified ({Math.round(activeGeometry.dimensions_mm.x)} × {Math.round(activeGeometry.dimensions_mm.y)} × {Math.round(activeGeometry.dimensions_mm.z)} mm{#if activeGeometry.weight_grams} · {Math.round(activeGeometry.weight_grams)} g{/if})
								{:else}
									Model verified and ready for 3D printing
								{/if}
							{:else if uploadStage === 'failed'}
								{uploadError || 'Model check failed.'}
							{:else}
								Preparing your architectural scale model...
							{/if}
						</span>
						{#if uploadStage === 'failed'}
							<button type="button" class="pl-retry-btn" onclick={() => void uploadAndValidateCurrentModel()}>
								Retry
							</button>
						{/if}
					</div>
					{#if uploadStage !== 'failed'}
						<div class="pl-progress-track" aria-hidden="true">
							<div class="pl-progress-fill" style:width={`${uploadProgress}%`}></div>
						</div>
					{/if}
				</div>

				<!-- Scale & Floor Scope -->
				<section class="pl-section">
					<div class="pl-section-head">
						<span class="pl-label">Architectural Scale</span>
						{#if footprint}
							<span class="pl-dims mono" class:warn={!fitsStandardBed}>
								{Math.round(footprint.widthMm)} × {Math.round(footprint.depthMm)} × {Math.round(footprint.heightMm)} mm
							</span>
						{/if}
					</div>
					<div class="pl-scale-row" role="radiogroup" aria-label="Architectural model scale">
						{#each STL_SCALE_OPTIONS as opt}
							<button
								type="button"
								role="radio"
								aria-checked={scale === opt.scale}
								class="pl-seg-btn mono"
								class:active={scale === opt.scale}
								onclick={() => handleScaleChange(opt.scale)}
							>
								{opt.label}
							</button>
						{/each}
					</div>
					{#if store.isMultiLevel}
						<div class="pl-scope-row">
							<button
								type="button"
								class="pl-seg-btn"
								class:active={!allLevels}
								onclick={() => handleScopeChange(false)}
							>
								Current Floor ({store.activeLevel.name})
							</button>
							<button
								type="button"
								class="pl-seg-btn"
								class:active={allLevels}
								onclick={() => handleScopeChange(true)}
							>
								Stacked {store.levels.length} Floors
							</button>
						</div>
					{/if}
					{#if !fitsStandardBed}
						<p class="pl-note warn">
							Footprint exceeds 256 mm; fewer print shops fit oversized models. Select 1:150 or 1:200 for best availability and pricing.
						</p>
					{/if}
				</section>

				<!-- Material & Color (Strictly from Printlooper API) -->
				<section class="pl-section">
					<div class="pl-grid-2">
						<div>
							<label class="pl-label" for="pl-material">Material</label>
							{#if catalogLoading && materials.length === 0}
								<div class="pl-placeholder">Loading materials...</div>
							{:else if catalogError}
								<div class="pl-note warn">{catalogError}</div>
							{:else}
								<select
									id="pl-material"
									class="pl-select"
									value={selectedMaterial}
									onchange={(e) => void handleMaterialChange((e.currentTarget as HTMLSelectElement).value)}
								>
									{#each materials as mat}
										<option value={mat.type}>
											{mat.type} ({mat.supplier_count} {mat.supplier_count === 1 ? 'shop' : 'shops'})
										</option>
									{/each}
								</select>
							{/if}
						</div>

						<div>
							<label class="pl-label" for="pl-strength">Infill Strength</label>
							{#if catalogLoading && strengths.length === 0}
								<div class="pl-placeholder">Loading options...</div>
							{:else if strengths.length > 0}
								<div id="pl-strength" class="pl-scale-row">
									{#each strengths as st}
										<button
											type="button"
											class="pl-seg-btn"
											class:active={selectedStrength === st.id}
											onclick={() => handleStrengthChange(st.id)}
										>
											{formatStrengthLabel(st.id)}
										</button>
									{/each}
								</div>
							{:else}
								<div class="pl-placeholder">Unavailable until catalog loads.</div>
							{/if}
						</div>
					</div>

					{#if catalogLoading || colors.length > 0}
						<div class="pl-colors-wrap">
							<div class="pl-section-head">
								<span class="pl-label">
									Color ({selectedMaterial}{#if selectedColorName} · {selectedColorName}{#if selectedFinish && selectedFinish !== 'standard'} ({selectedFinish}){/if}{/if})
								</span>
							</div>
							{#if catalogLoading && colors.length === 0}
								<div class="pl-placeholder">Loading stocked colors...</div>
							{:else if colors.length > 0}
								<div class="pl-swatches" role="radiogroup" aria-label="Available colors">
									{#each colors.slice(0, 18) as c}
										<button
											type="button"
											role="radio"
											aria-checked={selectedColorHex.toLowerCase() === c.hex.toLowerCase() && selectedColorName === c.name}
											class="pl-swatch"
											class:active={selectedColorHex.toLowerCase() === c.hex.toLowerCase() && selectedColorName === c.name}
											title={`${c.name}${c.finish && c.finish !== 'standard' ? ` (${c.finish})` : ''}`}
											onclick={() => handleSelectColor(c)}
										>
											<span class="pl-swatch-dot" style:background={c.hex}></span>
											<span class="pl-swatch-name">{c.name}</span>
										</button>
									{/each}
								</div>
							{/if}
						</div>
					{/if}
				</section>

				<!-- Quantity & Optional US ZIP -->
				<section class="pl-section pl-grid-2">
					<div>
						<span class="pl-label">Quantity</span>
						<div class="pl-qty-row">
							<button
								type="button"
								class="pl-qty-btn"
								disabled={quantity <= 1}
								onclick={() => handleQuantityChange(-1)}
								aria-label="Decrease quantity"
							>
								-
							</button>
							<span class="pl-qty-val mono">{quantity}</span>
							<button
								type="button"
								class="pl-qty-btn"
								disabled={quantity >= 99}
								onclick={() => handleQuantityChange(1)}
								aria-label="Increase quantity"
							>
								+
							</button>
						</div>
					</div>
					<div>
						<label class="pl-label" for="pl-zip">US ZIP Code (optional, for shipping estimate)</label>
						<input
							id="pl-zip"
							type="text"
							inputmode="numeric"
							maxlength="5"
							class="pl-input mono"
							placeholder="e.g. 94114"
							value={postalCode}
							oninput={handleZipInput}
						/>
					</div>
				</section>

				<!-- Live Quote Box (Strictly Printlooper API figures) -->
				{#if uploadStage !== 'failed' && uploadStage !== 'idle'}
				<section class="pl-quote-box">
					{#if uploadStage === 'compiling' || uploadStage === 'uploading' || uploadStage === 'checking'}
						<div class="pl-quote-pending">
							<span class="pl-quote-label">Live US print quote</span>
							<span class="pl-quote-sub">
								Waiting for model check to finish. You can still continue directly to Printlooper checkout now.
							</span>
						</div>
					{:else if quoteLoading}
						<div class="pl-quote-pending">
							<span class="pl-quote-label">Pricing across US print shops...</span>
						</div>
					{:else if quoteError}
						<div class="pl-quote-pending">
							<span class="pl-quote-label">Quote unavailable</span>
							<span class="pl-quote-sub">{quoteError} You can still view exact shop prices on Printlooper checkout.</span>
						</div>
					{:else if preferredOffer}
						<div class="pl-quote-row">
							<div>
								<div class="pl-quote-label">
									{#if preferredOffer.delivered_total_with_markup_cents !== null}
										Estimated delivered total (before tax)
									{:else}
										From (before shipping and tax)
									{/if}
								</div>
								<div class="pl-quote-meta">
									{#if quantity > 1}
										{quantity} × {formatUsdCents(preferredOffer.unit_price_with_markup_cents)} each
									{/if}
									{#if preferredOffer.shipping_cents !== null}
										{quantity > 1 ? ' · ' : ''}Shipping {formatUsdCents(preferredOffer.shipping_cents)}
									{/if}
									{#if preferredOffer.lead_time_days}
										{(quantity > 1 || preferredOffer.shipping_cents !== null) ? ' · ' : ''}Prints in ~{preferredOffer.lead_time_days} {preferredOffer.lead_time_days === 1 ? 'day' : 'days'}
									{/if}
									{#if quoteOffers.length > 1}
										· {quoteOffers.length} US shops available
									{/if}
								</div>
							</div>
							<div class="pl-quote-price mono">
								{formatUsdCents(
									preferredOffer.delivered_total_with_markup_cents ??
										preferredOffer.total_with_markup_cents
								)}
							</div>
						</div>
						<p class="pl-quote-fine">
							Estimate from Printlooper before sales tax. Final shop, shipping, and total are confirmed on Printlooper checkout.
						</p>
					{:else if uploadStage === 'ready'}
						<div class="pl-quote-pending">
							<span class="pl-quote-label">No US shops matched this exact size and material</span>
							<span class="pl-quote-sub">
								Try switching scale to 1:150 or 1:200 or choosing PLA to see available shops.
							</span>
						</div>
					{/if}
				</section>
				{/if}

				{#if needsReview}
					<p class="pl-note warn">
						This file requires Printlooper review before checkout can be completed.
					</p>
				{/if}

				{#if checkoutError}
					<p class="pl-note warn" role="alert">{checkoutError}</p>
				{/if}
			</div>

			<footer class="pl-footer">
				<p class="pl-ship-note">
					Ships to US addresses only. Printed, billed, and shipped by Printlooper.
					{#if previewMode}
						<strong class="pl-preview-tag">Preview mode</strong>
					{/if}
				</p>
				<div class="pl-footer-actions">
					<button type="button" class="btn" onclick={onClose}>Cancel</button>
					<button
						type="button"
						class="btn btn-primary"
						disabled={!canContinueToCheckout}
						onclick={handleContinueToCheckout}
					>
						{#if checkoutSubmitting}
							Opening Printlooper Checkout...
						{:else}
							Continue to Printlooper Checkout
						{/if}
					</button>
				</div>
			</footer>
		</div>
	</div>
{/if}

<style>
	.pl-backdrop {
		position: fixed;
		inset: 0;
		z-index: 120;
		background: rgba(17, 20, 24, 0.56);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}

	.pl-modal {
		width: 100%;
		max-width: 620px;
		max-height: 92dvh;
		display: flex;
		flex-direction: column;
		background: #ffffff;
		border: 1px solid #dcdfe4;
		border-radius: 4px;
		color: #111418;
		overflow: hidden;
	}

	.pl-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 16px 20px;
		border-bottom: 1px solid #dcdfe4;
	}

	.pl-header h2 {
		margin: 0;
		font-family: var(--font-display, 'Space Grotesk', sans-serif);
		font-size: 18px;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.pl-subtitle {
		margin: 4px 0 0;
		font-size: 13px;
		color: #525b66;
	}

	.pl-close {
		background: transparent;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		width: 28px;
		height: 28px;
		font-size: 18px;
		line-height: 1;
		color: #525b66;
		cursor: pointer;
		flex-shrink: 0;
	}

	.pl-close:hover {
		color: #111418;
		border-color: #111418;
	}

	.pl-body {
		padding: 16px 20px;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.pl-status-bar {
		background: #f7f7f5;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		padding: 10px 12px;
	}

	.pl-status-bar.ready {
		border-color: #1d4ed8;
		background: #eff6ff;
	}

	.pl-status-bar.failed {
		border-color: #b45309;
		background: #fffbeb;
	}

	.pl-status-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		font-size: 12.5px;
		font-weight: 500;
	}

	.pl-progress-track {
		margin-top: 8px;
		height: 4px;
		background: #dcdfe4;
		border-radius: 2px;
		overflow: hidden;
	}

	.pl-progress-fill {
		height: 100%;
		background: #1d4ed8;
		transition: width 0.25s ease;
	}

	.pl-retry-btn {
		padding: 3px 10px;
		font-size: 12px;
		font-weight: 600;
		background: #ffffff;
		border: 1px solid #111418;
		border-radius: 3px;
		cursor: pointer;
	}

	.pl-section {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.pl-section-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.pl-label {
		display: block;
		font-size: 12px;
		font-weight: 600;
		color: #111418;
		margin-bottom: 4px;
	}

	.pl-dims {
		font-size: 12px;
		color: #525b66;
	}

	.pl-dims.warn {
		color: #b45309;
		font-weight: 600;
	}

	.pl-scale-row,
	.pl-scope-row {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	.pl-seg-btn {
		flex: 1;
		min-width: 68px;
		padding: 7px 10px;
		font-size: 12.5px;
		font-weight: 500;
		background: #ffffff;
		color: #111418;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		cursor: pointer;
	}

	.pl-seg-btn:hover {
		border-color: #111418;
	}

	.pl-seg-btn.active {
		background: #111418;
		color: #ffffff;
		border-color: #111418;
	}

	.pl-grid-2 {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}

	.pl-select,
	.pl-input {
		width: 100%;
		padding: 8px 10px;
		font-size: 13px;
		background: #ffffff;
		color: #111418;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
	}

	.pl-placeholder {
		font-size: 12.5px;
		color: #525b66;
		padding: 8px 0;
	}

	.pl-colors-wrap {
		margin-top: 4px;
	}

	.pl-swatches {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		max-height: 112px;
		overflow-y: auto;
	}

	.pl-swatch {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 9px;
		font-size: 12px;
		background: #ffffff;
		color: #111418;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		cursor: pointer;
	}

	.pl-swatch:hover {
		border-color: #111418;
	}

	.pl-swatch.active {
		border-color: #1d4ed8;
		background: #eff6ff;
		font-weight: 600;
	}

	.pl-swatch-dot {
		width: 12px;
		height: 12px;
		border-radius: 2px;
		border: 1px solid rgba(17, 20, 24, 0.25);
		flex-shrink: 0;
	}

	.pl-swatch-name {
		white-space: nowrap;
	}

	.pl-qty-row {
		display: inline-flex;
		align-items: center;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
	}

	.pl-qty-btn {
		width: 34px;
		height: 34px;
		border: 0;
		background: #f7f7f5;
		color: #111418;
		font-size: 15px;
		cursor: pointer;
	}

	.pl-qty-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.pl-qty-val {
		min-width: 40px;
		text-align: center;
		font-size: 13px;
		font-weight: 600;
	}

	.pl-quote-box {
		background: #f7f7f5;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		padding: 12px 14px;
	}

	.pl-quote-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}

	.pl-quote-label {
		font-size: 13px;
		font-weight: 600;
		color: #111418;
	}

	.pl-quote-meta,
	.pl-quote-sub {
		display: block;
		margin-top: 2px;
		font-size: 12px;
		color: #525b66;
	}

	.pl-quote-price {
		font-size: 22px;
		font-weight: 700;
		color: #111418;
		white-space: nowrap;
	}

	.pl-quote-fine {
		margin: 8px 0 0;
		font-size: 11.5px;
		color: #525b66;
	}

	.pl-note {
		margin: 0;
		font-size: 12px;
		color: #525b66;
	}

	.pl-note.warn {
		color: #b45309;
	}

	.pl-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 14px 20px;
		border-top: 1px solid #dcdfe4;
		background: #f7f7f5;
		flex-wrap: wrap;
	}

	.pl-ship-note {
		margin: 0;
		font-size: 12px;
		color: #525b66;
	}

	.pl-preview-tag {
		margin-left: 6px;
		color: #b45309;
		font-weight: 600;
	}

	.pl-footer-actions {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	@media (max-width: 600px) {
		.pl-grid-2 {
			grid-template-columns: 1fr;
		}
		.pl-footer {
			flex-direction: column;
			align-items: stretch;
		}
		.pl-footer-actions {
			justify-content: flex-end;
		}
	}
</style>
