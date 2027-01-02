<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { trackEvent } from '#lib/analytics.js';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type UnitMode = 'imperial' | 'metric';
	type ScaleDenom = 50 | 100 | 150 | 200;
	type PrintLayout = 'split' | 'stacked';
	type DxfSourceUnit = 'auto' | 'inches' | 'feet' | 'mm' | 'meters';

	interface PrinterPreset {
		id: string;
		name: string;
		bedX: number;
		bedY: number;
		bedZ: number;
		spec: string;
	}

	const DXF_UNIT_OPTIONS: Array<{ id: DxfSourceUnit; label: string; note: string }> = [
		{ id: 'auto', label: 'Auto-detect', note: 'Reads $INSUNITS header' },
		{ id: 'inches', label: 'Inches', note: '$INSUNITS = 1 (0.0254 m)' },
		{ id: 'feet', label: 'Feet', note: '$INSUNITS = 2 (0.3048 m)' },
		{ id: 'mm', label: 'Millimeters', note: '$INSUNITS = 4 (0.001 m)' },
		{ id: 'meters', label: 'Meters', note: '$INSUNITS = 6 (1.0 m)' }
	];

	const PRINTER_PRESETS: PrinterPreset[] = [
		{
			id: 'bambu-x1c',
			name: 'Bambu Lab X1C / P1S',
			bedX: 256,
			bedY: 256,
			bedZ: 256,
			spec: '256 x 256 mm'
		},
		{
			id: 'prusa-mk4s',
			name: 'Prusa MK4S',
			bedX: 250,
			bedY: 210,
			bedZ: 220,
			spec: '250 x 210 mm'
		},
		{
			id: 'ender-3',
			name: 'Creality Ender 3',
			bedX: 220,
			bedY: 220,
			bedZ: 250,
			spec: '220 x 220 mm'
		},
		{
			id: 'a1-mini',
			name: 'Bambu A1 Mini',
			bedX: 180,
			bedY: 180,
			bedZ: 180,
			spec: '180 x 180 mm'
		}
	];

	const SCALES: ScaleDenom[] = [50, 100, 150, 200];
	const CEILING_FT_OPTIONS = [8, 9, 10, 12] as const;
	const CEILING_M_OPTIONS = [2.44, 2.74, 3.05, 3.66] as const;
	const STORY_OPTIONS = [1, 2, 3] as const;

	// Exact verified constants from src/lib/exporters/stl.ts and src/lib/cad/levels.ts
	const FT_TO_M = 0.3048;
	const BASEPLATE_MM = 1.6;
	const MIN_FDM_WALL_MM = 1.2;
	const SLAB_THICKNESS_M = 0.254;
	const EXT_WALL_M = 0.1524; // 6 in standard exterior wall
	const INT_WALL_M = 0.1143; // 4.5 in standard interior partition

	let dxfUnit = $state<DxfSourceUnit>('auto');
	let unitMode = $state<UnitMode>('imperial');
	let widthInput = $state<number>(42);
	let depthInput = $state<number>(30);
	let stories = $state<number>(2);
	let ceilingInput = $state<number>(9);
	let scaleDenom = $state<ScaleDenom>(100);
	let printLayout = $state<PrintLayout>('split');
	let printerId = $state<string>('bambu-x1c');

	function switchUnits(next: UnitMode): void {
		if (next === unitMode) return;
		if (next === 'metric') {
			widthInput = Number((widthInput * FT_TO_M).toFixed(1));
			depthInput = Number((depthInput * FT_TO_M).toFixed(1));
			ceilingInput = Number((ceilingInput * FT_TO_M).toFixed(2));
		} else {
			widthInput = Math.round(widthInput / FT_TO_M);
			depthInput = Math.round(depthInput / FT_TO_M);
			ceilingInput = Math.round(ceilingInput / FT_TO_M);
		}
		unitMode = next;
	}

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let printer = $derived(
		PRINTER_PRESETS.find((p) => p.id === printerId) ?? PRINTER_PRESETS[0]
	);

	let activeDxfUnitInfo = $derived(
		DXF_UNIT_OPTIONS.find((u) => u.id === dxfUnit) ?? DXF_UNIT_OPTIONS[0]
	);

	let calc = $derived.by(() => {
		const wVal = safePos(widthInput, unitMode === 'imperial' ? 42 : 12.8);
		const dVal = safePos(depthInput, unitMode === 'imperial' ? 30 : 9.1);
		const hVal = safePos(ceilingInput, unitMode === 'imperial' ? 9 : 2.74);
		const floorCount = Math.max(1, Math.min(3, Math.round(safePos(stories, 1))));

		const widthM = unitMode === 'imperial' ? wVal * FT_TO_M : wVal;
		const depthM = unitMode === 'imperial' ? dVal * FT_TO_M : dVal;
		const ceilingM = unitMode === 'imperial' ? hVal * FT_TO_M : hVal;

		const mmPerMeter = 1000 / scaleDenom;
		const rawExtWallMm = EXT_WALL_M * mmPerMeter;
		const rawIntWallMm = INT_WALL_M * mmPerMeter;
		const extWallMm = Math.max(MIN_FDM_WALL_MM, rawExtWallMm);
		const intWallMm = Math.max(MIN_FDM_WALL_MM, rawIntWallMm);
		const extClamped = rawExtWallMm < MIN_FDM_WALL_MM;
		const intClamped = rawIntWallMm < MIN_FDM_WALL_MM;

		const slabMm = Math.max(BASEPLATE_MM, SLAB_THICKNESS_M * mmPerMeter);
		const stlWidthMm = widthM * mmPerMeter + extWallMm;
		const stlDepthMm = depthM * mmPerMeter + extWallMm;

		const singleFloorHeightMm = BASEPLATE_MM + ceilingM * mmPerMeter;
		const stackedHeightMm =
			BASEPLATE_MM +
			ceilingM * floorCount * mmPerMeter +
			slabMm * Math.max(0, floorCount - 1);

		const plateHeightMm =
			printLayout === 'split' ? singleFloorHeightMm : stackedHeightMm;
		const plateCount = printLayout === 'split' ? floorCount : 1;

		const fitsNormal =
			stlWidthMm <= printer.bedX &&
			stlDepthMm <= printer.bedY &&
			plateHeightMm <= printer.bedZ;
		const fitsRotated =
			stlDepthMm <= printer.bedX &&
			stlWidthMm <= printer.bedY &&
			plateHeightMm <= printer.bedZ;
		const fitsBed = fitsNormal || fitsRotated;

		let recommendedScale: ScaleDenom | null = null;
		for (const sc of SCALES) {
			const mpm = 1000 / sc;
			const tw = widthM * mpm + Math.max(MIN_FDM_WALL_MM, EXT_WALL_M * mpm);
			const td = depthM * mpm + Math.max(MIN_FDM_WALL_MM, EXT_WALL_M * mpm);
			const slb = Math.max(BASEPLATE_MM, SLAB_THICKNESS_M * mpm);
			const th =
				printLayout === 'split'
					? BASEPLATE_MM + ceilingM * mpm
					: BASEPLATE_MM + ceilingM * floorCount * mpm + slb * Math.max(0, floorCount - 1);
			if (
				(tw <= printer.bedX && td <= printer.bedY && th <= printer.bedZ) ||
				(td <= printer.bedX && tw <= printer.bedY && th <= printer.bedZ)
			) {
				recommendedScale = sc;
				break;
			}
		}

		const perimeters04 = Math.floor(extWallMm / 0.4);

		return {
			stlWidthMm,
			stlDepthMm,
			plateHeightMm,
			plateCount,
			extWallMm,
			intWallMm,
			extClamped,
			intClamped,
			perimeters04,
			fitsBed,
			recommendedScale
		};
	});

	const ENGINE_FEATURES = [
		{
			num: '01',
			title: 'Multi-Pass Parallel Double-Line Wall Collapse',
			body: 'Architectural CAD drawings typically represent each wall as two parallel lines. TrueDraft CAD collapses parallel double-line wall shells locally in the browser into unified parametric wall centerlines with true thickness.'
		},
		{
			num: '02',
			title: 'T-Junction & L-Corner Gap Closure (<= 0.32 m / <= 0.28 m)',
			body: 'Drafting imperfections in exported .DXF files normally cause broken slicer meshes. Our importer snaps T-junctions onto host wall centerlines (<= 0.32 m) and closes butt-jointed L-corners via forward ray-to-ray miter intersection (<= 0.28 m).'
		},
		{
			num: '03',
			title: 'Collinear Doorway Bridging (0.60 m to 1.15 m) & Room Labels',
			body: 'Facing wall endpoints across 0.60 m to 1.15 m doorway gaps are automatically bridged into continuous walls with real 3D door openings, while centered AutoCAD TEXT labels map directly onto detected room polygons.'
		},
		{
			num: '04',
			title: 'Zero-CSG Watertight Binary .STL & Stepped Staircases',
			body: 'Walls, lintels, solid corner posts, 1.6 mm baseplates, 0.254 m inter-story slabs, and support-free stepped L-turn, U-turn, and spiral staircases compile into manifold binary .STL files (never triggering the "solid " ASCII header trap).'
		}
	];

	const FAQS = [
		{
			q: 'How does TrueDraft CAD convert a 2D .DXF floor plan to a 3D-printable .STL?',
			a: 'TrueDraft CAD parses your ASCII .DXF file (R12 to R2018) 100% locally in the browser, collapses parallel double-line wall shells into parametric walls, closes T-junction and L-corner gaps, bridges 0.60 m to 1.15 m doorway gaps into real 3D openings, and compiles a watertight binary .STL with a 1.6 mm baseplate and >= 1.2 mm FDM wall clamp.'
		},
		{
			q: 'Why do regular DXF-to-STL converters fail in Bambu Studio, PrusaSlicer, or OrcaSlicer?',
			a: 'Generic extruders turn raw 2D polylines into zero-thickness open shells, non-manifold edges, or sub-millimeter walls that disappear when sliced with a 0.4 mm nozzle. TrueDraft CAD reconstructs closed architectural wall solids with solid corner posts and enforces a 1.2 mm minimum wall thickness (3 perimeters on a 0.4 mm nozzle).'
		},
		{
			q: 'Can I convert a multi-story .DXF floor plan into removable stacked plates?',
			a: 'Yes. Import each floor level into TrueDraft CAD, align them with Ghost Below, and export in Split-by-Floor mode. Each story exports as its own flat-bottomed .STL plate with a 1.6 mm baseplate so you can lift upper floors off to inspect interior layouts.'
		},
		{
			q: 'Does TrueDraft CAD upload my AutoCAD .DXF file to a server?',
			a: 'No. Both the ASCII .DXF importer (dxfImport.ts) and the binary .STL mesh compiler (stl.ts) execute locally in your browser in pure TypeScript. Your CAD geometry never leaves your device unless you explicitly save a cloud backup.'
		},
		{
			q: 'What if I have a binary .DWG file instead of .DXF?',
			a: 'Binary .DWG is Autodesk proprietary format. Export or convert your .DWG to ASCII .DXF (R12/LT2 recommended) using AutoCAD, LibreCAD, QCAD, or the free ODA File Converter, then drop the .DXF straight into TrueDraft CAD.'
		},
		{
			q: 'How much does DXF-to-STL conversion cost?',
			a: 'Importing your .DXF, filtering AIA layers, editing in 2D, and inspecting the live Three.js 3D cutaway are 100% free with zero signup. Clean binary .STL exports unlock with a one-time payment of $9 (Single Project Pack), $29 (Pro Lifetime with Split-by-Floor multi-story .STL), or $79 (Studio & Contractor, 5 seats), backed by a 14-day refund guarantee.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL Guide' },
		{ href: '/pdf-floor-plan-to-stl', label: 'PDF Floor Plan to 3D Print .STL' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to Live 3D Floor Plan' },
		{ href: '/dxf-to-svg-floor-plan', label: 'DXF to Layered Vector .SVG' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/floor-plan-to-obj', label: 'Floor Plan to 3D .OBJ' },
		{ href: '/templates', label: '14 Starter Floor Plan Templates' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - DXF to STL Floor Plan Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/dxf-to-stl-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert 2D AutoCAD ASCII .DXF floor plans directly into watertight binary 3D-printable .STL house scale models (1:50 to 1:200) with 1.6 mm baseplates, >= 1.2 mm FDM wall thickness, and Split-by-Floor plates.',
				offers: [
					{ '@type': 'Offer', name: 'Free 2D/3D Studio & DXF Import', price: '0', priceCurrency: 'USD' },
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
						name: 'DXF to STL Floor Plan Converter',
						item: 'https://www.truedraftcad.com/dxf-to-stl-floor-plan'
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
	<title>DXF to STL Floor Plan Converter (Watertight 3D Print House Model) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert 2D AutoCAD .DXF floor plans into watertight binary 3D-printable .STL house scale models (1:50 to 1:200) in your browser. 1.6 mm baseplate, 1.2 mm FDM walls, Split-by-Floor plates."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/dxf-to-stl-floor-plan" />
	<meta
		property="og:title"
		content="DXF to STL Floor Plan Converter (Watertight 3D Print House Model) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Import ASCII .DXF floor plans locally in your browser and export slicer-ready binary .STL scale models with 1.6 mm baseplates and >= 1.2 mm FDM walls. Zero subscription."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/dxf-to-stl-floor-plan" />
	<meta
		name="twitter:title"
		content="DXF to STL Floor Plan Converter (Watertight 3D Print House Model) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert 2D .DXF architectural floor plans into watertight binary .STL models for Bambu Lab, Prusa, and Creality printers. 100% browser-local DXF parsing."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>DXF to STL Floor Plan Converter</h1>
			<p class="lead">
				Turn any 2D AutoCAD ASCII <span class="mono">.DXF</span> floor plan into a watertight binary
				<span class="mono">.STL</span> architectural scale model ready for Bambu Studio, PrusaSlicer,
				or OrcaSlicer. TrueDraft CAD collapses double-line walls, closes corner gaps, bridges
				doorways into 3D openings, and enforces <span class="mono">&gt;= 1.2 mm</span> FDM wall
				thickness right in your browser.
			</p>
			<div class="hero-actions">
				<a href="/studio?modal=dxf" class="btn btn-primary btn-lg">
					Import .DXF &amp; Export .STL Free →
				</a>
				<a href="/templates" class="btn btn-lg">Try 3D-Print Sample Plans</a>
			</div>
		</section>

		<!-- INTERACTIVE DXF-TO-STL SLICER & WALL-THICKNESS CALCULATOR -->
		<section class="section">
			<h2>DXF-to-STL Slicer &amp; Wall-Thickness Calculator</h2>
			<p class="section-sub">
				Configure your source <span class="mono">.DXF</span> units, building dimensions, scale, and
				printer bed to preview exact exported <span class="mono">.STL</span> millimeter dimensions,
				clamped FDM wall thickness (<span class="mono">1.2 mm</span> minimum for 0.4 mm nozzles),
				and build-plate fit using our real <span class="mono">stl.ts</span> constants.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source .DXF Drawing Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Source DXF units">
							{#each DXF_UNIT_OPTIONS as opt}
								<button
									type="button"
									class="chip-btn mono"
									class:active={dxfUnit === opt.id}
									onclick={() => (dxfUnit = opt.id)}
								>
									{opt.label}
								</button>
							{/each}
						</div>
						<span class="field-hint mono">{activeDxfUnitInfo.note}</span>
					</div>

					<div class="field mt-field">
						<span class="field-label">Footprint Input Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Footprint input units">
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
							<span class="field-label">Building Width ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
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
							<span class="field-label">Building Depth ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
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
						<span class="field-label">Stories &amp; Ceiling Height</span>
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
						<div class="chip-row mt-sub" role="radiogroup" aria-label="Ceiling height">
							{#if unitMode === 'imperial'}
								{#each CEILING_FT_OPTIONS as h}
									<button
										type="button"
										class="chip-btn mono"
										class:active={Math.round(ceilingInput) === h}
										onclick={() => (ceilingInput = h)}
									>
										{h}' ceiling
									</button>
								{/each}
							{:else}
								{#each CEILING_M_OPTIONS as h}
									<button
										type="button"
										class="chip-btn mono"
										class:active={Math.abs(ceilingInput - h) < 0.05}
										onclick={() => (ceilingInput = h)}
									>
										{h.toFixed(2)} m
									</button>
								{/each}
							{/if}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Print Scale &amp; Multi-Story Layout</span>
						<div class="chip-row" role="radiogroup" aria-label="Print scale">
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
						<div class="chip-row mt-sub" role="radiogroup" aria-label="Multi-story layout">
							<button
								type="button"
								class="chip-btn mono"
								class:active={printLayout === 'split'}
								onclick={() => (printLayout = 'split')}
							>
								Split by Floor
							</button>
							<button
								type="button"
								class="chip-btn mono"
								class:active={printLayout === 'stacked'}
								onclick={() => (printLayout = 'stacked')}
							>
								Single Stacked Model
							</button>
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">FDM Printer Bed Preset</span>
						<div class="printer-grid" role="radiogroup" aria-label="FDM printer bed preset">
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
								Fits flat on bed at <strong class="mono">1:{scaleDenom}</strong>
								({calc.plateCount} {calc.plateCount === 1 ? 'plate' : 'separate floor plates'}) with
								a solid <strong class="mono">1.6 mm</strong> baseplate and zero overhangs.
							{:else if calc.recommendedScale}
								Exceeds bed at 1:{scaleDenom}. Switch to
								<strong class="mono">1:{calc.recommendedScale}</strong> (or
								<strong class="mono">1:150</strong> / <strong class="mono">1:200</strong>) or use
								<strong>Split by Floor</strong> to fit cleanly on {printer.name}.
							{:else}
								Exceeds {printer.name} even at 1:200. Switch to <strong>Split by Floor</strong> or
								split the footprint into wing sections inside TrueDraft CAD.
							{/if}
						</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Scaled Physical Dimensions (X x Y x Z)</span>
							<span class="kpi-val mono">
								{Math.round(calc.stlWidthMm)} x {Math.round(calc.stlDepthMm)} x {Math.round(calc.plateHeightMm)} mm
							</span>
							<span class="kpi-sub mono">
								{printLayout === 'split'
									? `Per floor plate (${calc.plateCount} total) · 1.6 mm base`
									: `Stacked ${stories}F incl. 1.6 mm base + 0.254 m slabs`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Clamped Exterior / Interior Walls</span>
							<span class="kpi-val mono">
								{calc.extWallMm.toFixed(2)} mm / {calc.intWallMm.toFixed(2)} mm
							</span>
							<span class="kpi-sub">
								{calc.extClamped || calc.intClamped
									? `Clamped to >= 1.2 mm floor (${calc.perimeters04} perimeters at 0.4 mm nozzle)`
									: `True scaled thickness (${calc.perimeters04} perimeters at 0.4 mm nozzle)`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Baseplate &amp; Slab Constants</span>
							<span class="kpi-val mono">1.6 mm base · 0.254 m slab</span>
							<span class="kpi-sub">Aligned flat on z &gt;= 0 · binary STL (no ASCII trap)</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Recommended Slicer Profile</span>
							<span class="kpi-val mono">0.20 mm · 3 walls · No supports</span>
							<span class="kpi-sub">0.4 mm nozzle · 15% gyroid infill · PLA / matte PLA</span>
						</div>
					</div>

					<div class="print-service-note">
						<div>
							<h3>No 3D Printer at Your Desk?</h3>
							<p>
								Export your watertight binary <span class="mono">.STL</span> from TrueDraft CAD,
								then upload it to Printlooper to compare instant US print quotes with no account
								needed (supports files up to 50 MB; ships to US addresses only).
							</p>
						</div>
						<a
							href="https://printlooper.com/print?utm_source=truedraftcad&utm_medium=referral&utm_campaign=dxf_to_stl"
							target="_blank"
							rel="noopener noreferrer"
							class="btn"
							onclick={() =>
								trackEvent('partner_click', {
									meta: { partner: 'printlooper', placement: 'dxf_to_stl_page' }
								})}
						>
							Order US 3D Print →
						</a>
					</div>

					<div class="result-cta-row">
						<a href="/studio?modal=dxf" class="btn btn-primary">
							Import .DXF &amp; Export .STL Free →
						</a>
						<a href="/templates" class="btn">Try 3D-Print Sample Plans</a>
					</div>
				</div>
			</div>
		</section>

		<!-- CLIENT-SIDE DXF IMPORT ENGINE BREAKDOWN -->
		<section class="section">
			<h2>Built on Our Browser-Local DXF Import Engine</h2>
			<p class="section-sub">
				Every step from <span class="mono">dxfImport.ts</span> to <span class="mono">stl.ts</span>
				runs locally in your browser with zero file uploads. Architectural floor plan geometry is
				reconstructed parametrically before mesh compilation.
			</p>
			<div class="steps-grid">
				{#each ENGINE_FEATURES as feat}
					<div class="step-card">
						<div class="step-num mono">{feat.num}</div>
						<h3>{feat.title}</h3>
						<p>{feat.body}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- PRICING SUMMARY -->
		<section class="section">
			<h2>Simple One-Time Pricing (Zero Subscriptions)</h2>
			<p class="section-sub">
				Import your <span class="mono">.DXF</span>, filter layers, and inspect the live Three.js 3D
				cutaway for free with no account. Pay once only when you need clean production exports,
				backed by a 14-day refund guarantee.
			</p>
			<div class="pricing-grid">
				<div class="price-card">
					<div class="price-tier">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>
						Unlimited browser drafting, free ASCII <span class="mono">.DXF</span> import, live 3D
						WebGL preview, 2 free AI traces/24h, and watermarked proof PDF.
					</p>
				</div>
				<div class="price-card">
					<div class="price-tier">Single Project Pack</div>
					<div class="price-val mono">$9 one-time</div>
					<p>
						Clean watermark-free <span class="mono">.STL</span>, <span class="mono">.DXF</span>,
						<span class="mono">.PDF</span>, <span class="mono">.SVG</span>,
						<span class="mono">.OBJ</span>, and <span class="mono">.CSV</span> takeoff for 1 project.
					</p>
				</div>
				<div class="price-card price-featured">
					<div class="price-tier">Pro Lifetime</div>
					<div class="price-val mono">$29 one-time</div>
					<p>
						Unlimited projects forever, multi-story stacking, Split-by-Floor
						<span class="mono">.STL</span> plates, 25 AI traces, custom title block, and cloud save.
					</p>
				</div>
				<div class="price-card">
					<div class="price-tier">Studio &amp; Contractor</div>
					<div class="price-val mono">$79 one-time</div>
					<p>
						5 team seats, 500 AI traces, firm branding on title blocks, and unlimited commercial
						client deliverables.
					</p>
				</div>
			</div>
		</section>

		<!-- HONEST TOOL FIT -->
		<section class="section">
			<div class="note-card">
				<h2>When to Use Another Tool Instead</h2>
				<p>
					TrueDraft CAD is purpose-built for orthogonal and angled architectural floor plan walls,
					openings, rooms, and stepped staircases. If your <span class="mono">.DXF</span> requires
					complex sloped roof trusses, organic sculptural meshes, curved terrain topography, or
					structural MEP clash modeling, use <strong>Blender</strong>, <strong>FreeCAD</strong>, or
					<strong>Revit</strong> instead.
				</p>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: Floor Plan & .DXF to Watertight 3D-Print .STL"
				subheading="See a multi-story floor plan inspected in live Three.js 3D cutaway and exported to watertight binary .STL and AIA-layered AutoCAD R12 .DXF."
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
			<h2>Related CAD &amp; 3D-Print Workflows</h2>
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

	.mt-sub {
		margin-top: 6px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.field-hint {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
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
		margin-bottom: 16px;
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
