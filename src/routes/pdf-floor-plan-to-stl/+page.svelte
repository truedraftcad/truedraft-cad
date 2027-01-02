<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { trackEvent } from '#lib/analytics.js';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type BlueprintType = 'builder-pdf' | 'mls-pdf' | 'scanned-permit' | 'hand-sketch';
	type UnitMode = 'imperial' | 'metric';
	type ScaleDenom = 50 | 100 | 150 | 200;

	interface BlueprintSpec {
		id: BlueprintType;
		label: string;
		renderNote: string;
		calibrationTip: string;
	}

	interface PrinterPreset {
		id: string;
		name: string;
		bedX: number;
		bedY: number;
		bedZ: number;
		spec: string;
	}

	const BLUEPRINT_TYPES: BlueprintSpec[] = [
		{
			id: 'builder-pdf',
			label: 'Builder PDF',
			renderNote: 'PDF.js renders Page 1 locally at high resolution in your browser before tracing.',
			calibrationTip: 'Calibrate on the longest exterior wall dimension string for sub-1% scale accuracy.'
		},
		{
			id: 'mls-pdf',
			label: 'Real Estate Listing PDF',
			renderNote: 'PDF.js rasterizes Page 1 locally with zero server upload of your brochure file.',
			calibrationTip: 'Use a known bedroom or garage width on the 2-point scale bar to lock true feet/meters.'
		},
		{
			id: 'scanned-permit',
			label: 'Scanned Permit Set',
			renderNote: 'PDF.js decodes Page 1 locally; crop or zoom onto the floor plan sheet before tracing.',
			calibrationTip: 'Verify the printed scale bar (1/4"=1\' or 1:100) with two clicks along a full facade.'
		},
		{
			id: 'hand-sketch',
			label: 'Hand Sketch Photo',
			renderNote: 'Upload JPG, PNG, WebP, or paste directly (Ctrl+V / Cmd+V) into the Trace modal.',
			calibrationTip: 'Write one overall wall length on the sketch and snap the 2-point calibration tool to it.'
		}
	];

	const PRINTER_PRESETS: PrinterPreset[] = [
		{ id: 'bambu-x1c', name: 'Bambu X1C', bedX: 256, bedY: 256, bedZ: 256, spec: '256 x 256 mm' },
		{ id: 'prusa-mk4s', name: 'Prusa MK4S', bedX: 250, bedY: 210, bedZ: 220, spec: '250 x 210 mm' },
		{ id: 'ender-3', name: 'Ender 3', bedX: 220, bedY: 220, bedZ: 250, spec: '220 x 220 mm' },
		{ id: 'a1-mini', name: 'A1 Mini', bedX: 180, bedY: 180, bedZ: 180, spec: '180 x 180 mm' }
	];

	const SCALES: ScaleDenom[] = [50, 100, 150, 200];
	const STORY_OPTIONS = [1, 2, 3] as const;

	// Exact verified constants from src/lib/exporters/stl.ts and src/lib/cad/levels.ts
	const FT_TO_M = 0.3048;
	const DEFAULT_CEILING_M = 2.7432; // 9'-0"
	const SLAB_THICKNESS_M = 0.254; // 10"
	const BASEPLATE_MM = 1.6;
	const MIN_FDM_WALL_MM = 1.2;
	const EXT_WALL_M = 0.1524; // 6"

	let blueprintType = $state<BlueprintType>('builder-pdf');
	let unitMode = $state<UnitMode>('imperial');
	let widthInput = $state<number>(44);
	let depthInput = $state<number>(32);
	let stories = $state<number>(2);
	let scaleDenom = $state<ScaleDenom>(100);
	let printerId = $state<string>('bambu-x1c');

	function switchUnits(next: UnitMode): void {
		if (next === unitMode) return;
		if (next === 'metric') {
			widthInput = Number((widthInput * FT_TO_M).toFixed(1));
			depthInput = Number((depthInput * FT_TO_M).toFixed(1));
		} else {
			widthInput = Math.round(widthInput / FT_TO_M);
			depthInput = Math.round(depthInput / FT_TO_M);
		}
		unitMode = next;
	}

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let activeBlueprint = $derived(
		BLUEPRINT_TYPES.find((b) => b.id === blueprintType) ?? BLUEPRINT_TYPES[0]
	);

	let printer = $derived(
		PRINTER_PRESETS.find((p) => p.id === printerId) ?? PRINTER_PRESETS[0]
	);

	let calc = $derived.by(() => {
		const wVal = safePos(widthInput, unitMode === 'imperial' ? 44 : 13.4);
		const dVal = safePos(depthInput, unitMode === 'imperial' ? 32 : 9.8);
		const floorCount = Math.max(1, Math.min(3, Math.round(safePos(stories, 1))));

		const widthM = unitMode === 'imperial' ? wVal * FT_TO_M : wVal;
		const depthM = unitMode === 'imperial' ? dVal * FT_TO_M : dVal;

		const mmPerMeter = 1000 / scaleDenom;
		const rawExtWallMm = EXT_WALL_M * mmPerMeter;
		const extWallMm = Math.max(MIN_FDM_WALL_MM, rawExtWallMm);
		const wallClamped = rawExtWallMm < MIN_FDM_WALL_MM;

		const slabMm = Math.max(BASEPLATE_MM, SLAB_THICKNESS_M * mmPerMeter);
		const stlWidthMm = widthM * mmPerMeter + extWallMm;
		const stlDepthMm = depthM * mmPerMeter + extWallMm;
		const perFloorHeightMm = BASEPLATE_MM + DEFAULT_CEILING_M * mmPerMeter;
		const stackedHeightMm =
			BASEPLATE_MM +
			DEFAULT_CEILING_M * floorCount * mmPerMeter +
			slabMm * Math.max(0, floorCount - 1);

		const fitsNormal =
			stlWidthMm <= printer.bedX &&
			stlDepthMm <= printer.bedY &&
			stackedHeightMm <= printer.bedZ;
		const fitsRotated =
			stlDepthMm <= printer.bedX &&
			stlWidthMm <= printer.bedY &&
			stackedHeightMm <= printer.bedZ;
		const fitsBed = fitsNormal || fitsRotated;

		let recommendedScale: ScaleDenom | null = null;
		for (const sc of SCALES) {
			const mpm = 1000 / sc;
			const tw = widthM * mpm + Math.max(MIN_FDM_WALL_MM, EXT_WALL_M * mpm);
			const td = depthM * mpm + Math.max(MIN_FDM_WALL_MM, EXT_WALL_M * mpm);
			const slb = Math.max(BASEPLATE_MM, SLAB_THICKNESS_M * mpm);
			const th =
				BASEPLATE_MM +
				DEFAULT_CEILING_M * floorCount * mpm +
				slb * Math.max(0, floorCount - 1);
			if (
				(tw <= printer.bedX && td <= printer.bedY && th <= printer.bedZ) ||
				(td <= printer.bedX && tw <= printer.bedY && th <= printer.bedZ)
			) {
				recommendedScale = sc;
				break;
			}
		}

		return {
			stlWidthMm,
			stlDepthMm,
			perFloorHeightMm,
			stackedHeightMm,
			extWallMm,
			wallClamped,
			fitsBed,
			recommendedScale
		};
	});

	const PIPELINE_STEPS = [
		{
			num: '01',
			title: 'Upload Blueprint PDF (Local PDF.js Render)',
			body: 'Drop any builder PDF, real estate brochure, or scanned permit sheet into the Trace modal. TrueDraft CAD renders Page 1 locally in your browser with PDF.js before sending a clean cropped raster for tracing.'
		},
		{
			num: '02',
			title: 'AI Trace & 2-Point Scale Bar Calibration',
			body: 'AI Trace extracts parametric walls, doors, windows, and room boundaries (2 free traces every 24h, zero signup). Click any known wall length with the 2-point scale bar to lock exact architectural feet or meters.'
		},
		{
			num: '03',
			title: 'Inspect Live Three.js 3D Cutaway & Adjust Heights',
			body: 'Toggle Split 2D+3D or Full 3D to verify door swings, window sills, ceiling heights, and stepped L-turn, U-turn, or spiral staircases. Stack multi-story levels with Ghost Below alignment.'
		},
		{
			num: '04',
			title: 'Export Watertight Binary .STL & Slice for FDM',
			body: 'Download a manifold binary .STL or Split-by-Floor multi-story .STL set at 1:50, 1:100, 1:150, or 1:200. Drop straight into Bambu Studio, PrusaSlicer, or OrcaSlicer at 0.20 mm layer height with 3 walls and zero supports.'
		}
	];

	const FAQS = [
		{
			q: 'How do I convert a PDF floor plan into a 3D-printable .STL file?',
			a: 'Open TrueDraft CAD Studio, click AI Sketch/PDF Trace, and drop your PDF blueprint. Page 1 renders locally with PDF.js, AI Trace converts the drawing into editable parametric walls and openings, you calibrate the scale with 2 clicks, and then export a watertight binary .STL.'
		},
		{
			q: 'Can I try PDF-to-STL conversion before paying or creating an account?',
			a: 'Yes. You get 2 free AI traces every 24 hours with zero signup, plus full 2D editing and live Three.js 3D cutaway inspection. You only pay once ($9 Single Project Pack or $29 Pro Lifetime) when you are ready to download the clean .STL file.'
		},
		{
			q: 'Are the walls thick enough to print cleanly on a 0.4 mm FDM nozzle?',
			a: 'Yes. TrueDraft CAD automatically clamps every wall to at least 1.2 mm (3 solid perimeters on a 0.4 mm nozzle) and adds a solid 1.6 mm baseplate aligned flat on z >= 0 so prints adhere reliably without supports.'
		},
		{
			q: 'Can I print a 2-story or 3-story house from separate PDF pages?',
			a: 'Yes. Trace Level 1 from your ground-floor PDF, add Level 2 in the Studio using Ghost Below to align exterior walls and stairwells, trace the upper-floor PDF, and export Split-by-Floor .STL plates so each story prints flat and stacks cleanly.'
		},
		{
			q: 'What slicer settings work best in Bambu Studio, PrusaSlicer, and OrcaSlicer?',
			a: 'Use a 0.4 mm nozzle, 0.20 mm layer height, 3 wall loops, 15% gyroid infill, and supports disabled. All walls, lintels, and stepped staircases are generated as support-free solid manifold geometry.'
		},
		{
			q: 'What else is included besides the .STL file when I unlock an export?',
			a: 'Every $9 Single Project Pack or $29 Pro Lifetime unlock includes clean watertight .STL, 3D Wavefront .OBJ (for Blender and SketchUp), true-to-scale Blueprint PDF sheets, AIA-layered AutoCAD R12 .DXF, 10-layer vector .SVG, and .CSV material takeoffs.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL Guide' },
		{ href: '/dxf-to-stl-floor-plan', label: 'DXF to 3D Print .STL Converter' },
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to Live 3D' },
		{ href: '/pdf-floor-plan-to-dxf', label: 'PDF Floor Plan to AutoCAD .DXF' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD Trace' },
		{ href: '/floor-plan-to-obj', label: 'Floor Plan to 3D .OBJ' },
		{ href: '/dxf-to-svg-floor-plan', label: 'DXF to Layered Vector .SVG' },
		{ href: '/templates', label: '14 Starter Floor Plan Templates' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - PDF Floor Plan to STL Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/pdf-floor-plan-to-stl',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert blueprint PDFs, real estate floor plans, and scanned architectural sheets into watertight binary 3D-printable .STL house scale models (1:50 to 1:200) directly in your browser.',
				offers: [
					{ '@type': 'Offer', name: 'Free Studio + 2 AI Traces / 24h', price: '0', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Single Project Pack', price: '9', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Pro Lifetime', price: '29', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Studio & Contractor (5 Seats)', price: '79', priceCurrency: 'USD' }
				]
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.truedraftcad.com/' },
					{
						'@type': 'ListItem',
						position: 2,
						name: 'PDF Floor Plan to STL Converter',
						item: 'https://www.truedraftcad.com/pdf-floor-plan-to-stl'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: FAQS.map((item) => ({
					'@type': 'Question',
					name: item.q,
					acceptedAnswer: {
						'@type': 'Answer',
						text: item.a
					}
				}))
			}
		]
	});
</script>

<svelte:head>
	<title>PDF Floor Plan to STL Converter (3D Print Blueprint House Model) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert blueprint PDFs and real estate floor plans into watertight binary 3D-printable .STL house models (1:50 to 1:200) in your browser. 2 free AI traces/24h, zero signup."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/pdf-floor-plan-to-stl" />
	<meta
		property="og:title"
		content="PDF Floor Plan to STL Converter (3D Print Blueprint House Model) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Upload a blueprint PDF, trace editable walls with 2 free AI traces/24h, calibrate scale, and export watertight binary .STL house models with 1.6 mm baseplates and >= 1.2 mm FDM walls."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/pdf-floor-plan-to-stl" />
	<meta
		name="twitter:title"
		content="PDF Floor Plan to STL Converter (3D Print Blueprint House Model) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert blueprint PDFs into 3D-printable binary .STL house scale models for Bambu Lab, Prusa, and Creality printers. Free to trace and preview in 3D."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>PDF Floor Plan to STL Converter</h1>
			<p class="lead">
				Turn any builder blueprint <span class="mono">.PDF</span>, real estate listing sheet, or
				scanned permit drawing into a watertight 3D-printable <span class="mono">.STL</span> scale
				model in minutes. Render Page 1 locally with PDF.js, trace parametric walls with
				<strong>2 free AI traces every 24h</strong> (zero signup), inspect in live 3D, and export
				slicer-ready binary <span class="mono">.STL</span> files.
			</p>
			<div class="hero-actions">
				<a href="/studio?action=trace" class="btn btn-primary btn-lg">
					Upload Blueprint PDF to 3D &amp; .STL →
				</a>
				<a href="/floor-plan-to-stl" class="btn btn-lg">Read Full 3D-Print STL Guide</a>
			</div>
		</section>

		<!-- INTERACTIVE PDF BLUEPRINT-TO-STL PIPELINE & BED-FIT PLANNER -->
		<section class="section">
			<h2>PDF Blueprint-to-STL Pipeline &amp; Bed-Fit Planner</h2>
			<p class="section-sub">
				Select your source blueprint type, building footprint, story count, print scale, and FDM
				printer bed to preview exact physical dimensions, guaranteed
				<span class="mono">&gt;= 1.2 mm</span> wall clamping, and build-plate fit before tracing.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source Blueprint Type</span>
						<div class="chip-row" role="radiogroup" aria-label="Source blueprint type">
							{#each BLUEPRINT_TYPES as bp}
								<button
									type="button"
									class="chip-btn"
									class:active={blueprintType === bp.id}
									onclick={() => (blueprintType = bp.id)}
								>
									{bp.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Footprint Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Footprint units">
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'imperial'}
								onclick={() => switchUnits('imperial')}
							>
								Imperial (ft)
							</button>
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'metric'}
								onclick={() => switchUnits('metric')}
							>
								Metric (m)
							</button>
						</div>
					</div>

					<div class="dim-row mt-field">
						<label class="field">
							<span class="field-label">Plan Width ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="4"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={widthInput}
								class="num-input mono"
							/>
						</label>
						<label class="field">
							<span class="field-label">Plan Depth ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="4"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={depthInput}
								class="num-input mono"
							/>
						</label>
					</div>

					<div class="field mt-field">
						<span class="field-label">Stories</span>
						<div class="chip-row" role="radiogroup" aria-label="Stories">
							{#each STORY_OPTIONS as s}
								<button
									type="button"
									class="chip-btn mono"
									class:active={stories === s}
									onclick={() => (stories = s)}
								>
									{s} {s === 1 ? 'Story' : 'Stories'}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">3D-Print Scale</span>
						<div class="chip-row" role="radiogroup" aria-label="3D print scale">
							{#each SCALES as sc}
								<button
									type="button"
									class="chip-btn mono"
									class:active={scaleDenom === sc}
									onclick={() => (scaleDenom = sc)}
								>
									1:{sc}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">FDM Printer Bed Preset</span>
						<div class="printer-grid" role="radiogroup" aria-label="FDM printer preset">
							{#each PRINTER_PRESETS as p}
								<button
									type="button"
									class="printer-pill"
									class:active={printerId === p.id}
									onclick={() => (printerId = p.id)}
								>
									<span class="pill-title">{p.name}</span>
									<span class="pill-note mono">{p.spec}</span>
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="verdict-banner" class:verdict-ok={calc.fitsBed} class:verdict-warn={!calc.fitsBed}>
						<div class="verdict-head">
							<span class="verdict-badge mono">
								{calc.fitsBed ? 'FITS FLAT ON BED' : 'EXCEEDS BED AT 1:' + scaleDenom}
							</span>
							<span class="verdict-printer mono">{printer.name} ({printer.spec})</span>
						</div>
						<p class="verdict-text">
							{#if calc.fitsBed}
								Fits flat on {printer.name} at <strong class="mono">1:{scaleDenom}</strong> with a
								solid <strong class="mono">1.6 mm</strong> baseplate and guaranteed
								<strong class="mono">&gt;= 1.2 mm</strong> FDM walls.
							{:else if calc.recommendedScale}
								Exceeds {printer.name} at 1:{scaleDenom}. Switch to
								<strong class="mono">1:{calc.recommendedScale}</strong> (or export
								<strong>Split-by-Floor</strong> plates) to print cleanly in one pass.
							{:else}
								Footprint exceeds {printer.name} even at 1:200. Export Split-by-Floor plates or
								section the wings inside Studio.
							{/if}
						</p>
					</div>

					<div class="pipeline-note-box">
						<div class="pipeline-note-row">
							<strong>Intake ({activeBlueprint.label}):</strong>
							<span>{activeBlueprint.renderNote}</span>
						</div>
						<div class="pipeline-note-row">
							<strong>Calibration Tip:</strong>
							<span>{activeBlueprint.calibrationTip}</span>
						</div>
						<div class="pipeline-note-row">
							<strong>Free Quota:</strong>
							<span>2 free AI traces every 24h with zero signup required to try and preview in 3D.</span>
						</div>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Physical Print Dimensions (X x Y x Z)</span>
							<span class="kpi-val mono">
								{Math.round(calc.stlWidthMm)} x {Math.round(calc.stlDepthMm)} x {Math.round(calc.stackedHeightMm)} mm
							</span>
							<span class="kpi-sub mono">
								Per-floor height: {Math.round(calc.perFloorHeightMm)} mm (at 9' ceiling)
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Guaranteed FDM Wall Clamp</span>
							<span class="kpi-val mono">{calc.extWallMm.toFixed(2)} mm</span>
							<span class="kpi-sub">
								{calc.wallClamped
									? 'Auto-clamped to >= 1.2 mm minimum floor'
									: 'True scaled 6" wall (> 1.2 mm minimum)'}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Baseplate &amp; Slab Spec</span>
							<span class="kpi-val mono">1.6 mm baseplate</span>
							<span class="kpi-sub">0.254 m inter-story slabs · flat on z &gt;= 0</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Slicer Readiness</span>
							<span class="kpi-val mono">Binary .STL · Zero Supports</span>
							<span class="kpi-sub">Bambu Studio, PrusaSlicer &amp; OrcaSlicer ready</span>
						</div>
					</div>

					<div class="print-service-note">
						<div>
							<h3>Want a Physical Scale Model Shipped to You?</h3>
							<p>
								Export your watertight <span class="mono">.STL</span> from TrueDraft CAD, then drop
								it onto Printlooper to compare US 3D print shop quotes with no account needed
								(supports files up to 50 MB; ships to US addresses only).
							</p>
						</div>
						<a
							href="https://printlooper.com/print?utm_source=truedraftcad&utm_medium=referral&utm_campaign=pdf_to_stl"
							target="_blank"
							rel="noopener noreferrer"
							class="btn"
							onclick={() =>
								trackEvent('partner_click', {
									meta: { partner: 'printlooper', placement: 'pdf_to_stl_page' }
								})}
						>
							Order US 3D Print →
						</a>
					</div>

					<div class="result-cta-row">
						<a href="/studio?action=trace" class="btn btn-primary">
							Upload Blueprint PDF to 3D &amp; .STL →
						</a>
						<a href="/floor-plan-to-stl" class="btn">Read Full 3D-Print STL Guide</a>
					</div>
				</div>
			</div>
		</section>

		<!-- 4-STEP WORKFLOW -->
		<section class="section">
			<h2>4-Step Blueprint PDF to 3D-Print .STL Workflow</h2>
			<p class="section-sub">
				Go from a flat 2D PDF sheet to a slicer-ready architectural scale model without manual CAD
				redrawing or mesh repair tools.
			</p>
			<div class="steps-grid">
				{#each PIPELINE_STEPS as step}
					<div class="step-card">
						<div class="step-num mono">{step.num}</div>
						<h3>{step.title}</h3>
						<p>{step.body}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- PRICING SUMMARY -->
		<section class="section">
			<h2>One-Time Pricing (No Monthly Subscriptions)</h2>
			<p class="section-sub">
				Trace your PDF and inspect the 3D model free with zero account. Unlock clean exports once
				when you are ready to print, backed by our 14-day refund guarantee.
			</p>
			<div class="pricing-grid">
				<div class="price-card">
					<div class="price-tier">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>
						2 free AI PDF/sketch traces every 24h, full 2D CAD editing, live Three.js 3D cutaway,
						and watermarked proof PDF.
					</p>
				</div>
				<div class="price-card">
					<div class="price-tier">Single Project Pack</div>
					<div class="price-val mono">$9 one-time</div>
					<p>
						Clean binary <span class="mono">.STL</span>, <span class="mono">.OBJ</span>,
						<span class="mono">.DXF</span>, <span class="mono">.PDF</span>,
						<span class="mono">.SVG</span>, and <span class="mono">.CSV</span> takeoff + 5 AI traces
						for 1 project.
					</p>
				</div>
				<div class="price-card price-featured">
					<div class="price-tier">Pro Lifetime</div>
					<div class="price-val mono">$29 one-time</div>
					<p>
						Unlimited projects forever, multi-story Split-by-Floor <span class="mono">.STL</span>
						plates, 25 AI traces, custom title block, and cloud backup.
					</p>
				</div>
				<div class="price-card">
					<div class="price-tier">Studio &amp; Contractor</div>
					<div class="price-val mono">$79 one-time</div>
					<p>
						5 team seats, 500 AI traces, firm branding on title blocks, and unlimited commercial
						client models.
					</p>
				</div>
			</div>
		</section>

		<!-- HONEST TOOL FIT -->
		<section class="section">
			<div class="note-card">
				<h2>When to Use Another Tool Instead</h2>
				<p>
					TrueDraft CAD excels at 2D architectural floor plans, interior partitions, doors, windows,
					and stepped staircases converted into flat-cutaway 3D-print models. If you need pitched
					roof framing, exterior facade moldings, sculpted site terrain, or detailed mechanical
					assemblies from engineering PDFs, model directly in <strong>Blender</strong>,
					<strong>FreeCAD</strong>, or <strong>Revit</strong>.
				</p>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Blueprint PDF & Sketch to Live 3D & Watertight .STL"
				subheading="See a 2D floor plan traced into parametric CAD walls, inspected in Three.js 3D cutaway, and exported to watertight FDM .STL and layered AutoCAD .DXF."
			/>
		</section>

		<!-- FAQS -->
		<section class="section">
			<h2>Frequently Asked Questions</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- RELATED LINKS -->
		<section class="section">
			<h2>Related PDF, CAD &amp; 3D-Print Workflows</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} →</a>
				{/each}
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 44px 0 64px;
	}

	.hero {
		max-width: 820px;
		margin-bottom: 36px;
	}

	.hero h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.12;
		margin-bottom: 14px;
	}

	.lead {
		font-size: 16.5px;
		line-height: 1.6;
		color: var(--td-ink-secondary);
		margin: 0 0 22px;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.section {
		margin-top: 48px;
	}

	.section h2 {
		font-size: clamp(22px, 2.6vw, 28px);
		margin-bottom: 8px;
	}

	.section-sub {
		color: var(--td-ink-secondary);
		margin: 0 0 20px;
		max-width: 780px;
		font-size: 15px;
		line-height: 1.55;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
		gap: 20px;
		align-items: start;
	}

	.calc-panel,
	.calc-results {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 20px;
		min-width: 0;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.mt-field {
		margin-top: 16px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.dim-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.num-input {
		width: 100%;
		padding: 9px 11px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		font-size: 14px;
		font-weight: 600;
	}

	.num-input:focus {
		outline: none;
		border-color: var(--td-accent);
		background: var(--td-surface);
	}

	.chip-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.chip-btn {
		padding: 7px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		font-size: 12.5px;
		font-weight: 600;
		cursor: pointer;
	}

	.chip-btn.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
		color: var(--td-accent);
	}

	.printer-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.printer-pill {
		text-align: left;
		padding: 9px 11px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.printer-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
	}

	.verdict-banner {
		padding: 14px 16px;
		border-radius: var(--radius-md);
		border: 1px solid var(--td-line);
		margin-bottom: 14px;
	}

	.verdict-ok {
		background: #f0fdf4;
		border-color: #bbf7d0;
	}

	.verdict-warn {
		background: #fffbeb;
		border-color: #fde68a;
	}

	.verdict-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 6px;
	}

	.verdict-badge {
		font-size: 11.5px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 3px;
	}

	.verdict-ok .verdict-badge {
		background: #dcfce7;
		color: #166534;
	}

	.verdict-warn .verdict-badge {
		background: #fef3c7;
		color: #92400e;
	}

	.verdict-printer {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.verdict-text {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.5;
		color: var(--td-ink);
	}

	.pipeline-note-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		margin-bottom: 14px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		line-height: 1.45;
		color: var(--td-ink-secondary);
	}

	.pipeline-note-row strong {
		color: var(--td-ink);
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 16px;
	}

	.kpi-card {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.kpi-label {
		font-size: 12px;
		font-weight: 600;
		color: var(--td-ink-secondary);
	}

	.kpi-val {
		font-size: 15.5px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.print-service-note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		padding: 14px 16px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
		margin-bottom: 16px;
	}

	.print-service-note h3 {
		font-size: 14.5px;
		margin: 0 0 4px;
	}

	.print-service-note p {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--td-ink-secondary);
		max-width: 460px;
	}

	.result-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.steps-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.step-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
	}

	.step-num {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.step-card h3 {
		font-size: 16px;
		margin: 0 0 8px;
	}

	.step-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.pricing-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}

	.price-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px;
	}

	.price-featured {
		border-color: var(--td-accent);
	}

	.price-tier {
		font-size: 14px;
		font-weight: 600;
		color: var(--td-ink);
		margin-bottom: 6px;
	}

	.price-val {
		font-size: 18px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.price-card p {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.note-card {
		padding: 20px 22px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
	}

	.note-card h2 {
		font-size: 20px;
		margin: 0 0 8px;
	}

	.note-card p {
		margin: 0;
		font-size: 14.5px;
		line-height: 1.6;
		color: var(--td-ink-secondary);
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.faq-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
	}

	.faq-card h3 {
		font-size: 15.5px;
		margin: 0 0 8px;
		line-height: 1.35;
	}

	.faq-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.related-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.related-chip {
		padding: 9px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
		text-decoration: none;
	}

	.related-chip:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 960px) {
		.pricing-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 860px) {
		.calc-grid,
		.steps-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 540px) {
		.kpi-grid,
		.printer-grid,
		.pricing-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
