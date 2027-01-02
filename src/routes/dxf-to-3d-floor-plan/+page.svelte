<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type UnitMode = 'imperial' | 'metric';
	type ScaleDenom = 50 | 100 | 150 | 200;

	interface PrinterPreset {
		id: string;
		name: string;
		bedX: number;
		bedY: number;
		bedZ: number;
		spec: string;
	}

	const PRINTER_PRESETS: PrinterPreset[] = [
		{ id: 'bambu-x1c', name: 'Bambu X1C / P1S', bedX: 256, bedY: 256, bedZ: 256, spec: '256 x 256 mm' },
		{ id: 'prusa-mk4s', name: 'Prusa MK4S', bedX: 250, bedY: 210, bedZ: 220, spec: '250 x 210 mm' },
		{ id: 'ender-3', name: 'Ender 3', bedX: 220, bedY: 220, bedZ: 250, spec: '220 x 220 mm' },
		{ id: 'a1-mini', name: 'Bambu A1 Mini', bedX: 180, bedY: 180, bedZ: 180, spec: '180 x 180 mm' }
	];

	const SCALES: ScaleDenom[] = [50, 100, 150, 200];
	const CEILING_FT_OPTIONS = [8, 9, 10, 12] as const;
	const CEILING_M_OPTIONS = [2.44, 2.74, 3.05, 3.66] as const;
	const STORY_OPTIONS = [1, 2, 3] as const;
	const FT_TO_M = 0.3048;
	const BASEPLATE_MM = 1.6;
	const SLAB_THICKNESS_M = 0.3;
	const MIN_FDM_WALL_MM = 1.2;

	let unitMode = $state<UnitMode>('imperial');
	let widthInput = $state<number>(42);
	let depthInput = $state<number>(30);
	let ceilingInput = $state<number>(9);
	let stories = $state<number>(2);
	let scaleDenom = $state<ScaleDenom>(100);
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

	let calc = $derived.by(() => {
		const wVal = safePos(widthInput, unitMode === 'imperial' ? 42 : 12.8);
		const dVal = safePos(depthInput, unitMode === 'imperial' ? 30 : 9.1);
		const hVal = safePos(ceilingInput, unitMode === 'imperial' ? 9 : 2.74);
		const floorCount = Math.max(1, Math.min(3, Math.round(safePos(stories, 1))));

		const widthM = unitMode === 'imperial' ? wVal * FT_TO_M : wVal;
		const depthM = unitMode === 'imperial' ? dVal * FT_TO_M : dVal;
		const ceilingM = unitMode === 'imperial' ? hVal * FT_TO_M : hVal;

		const totalHeightM = ceilingM * floorCount + SLAB_THICKNESS_M * Math.max(0, floorCount - 1);
		const totalHeightFt = totalHeightM / FT_TO_M;

		const mmPerMeter = 1000 / scaleDenom;
		const rawExtWallMm = 0.1524 * mmPerMeter;
		const extWallMm = Math.max(MIN_FDM_WALL_MM, rawExtWallMm);
		const wallClamped = rawExtWallMm < MIN_FDM_WALL_MM;

		const stlWidthMm = widthM * mmPerMeter + extWallMm;
		const stlDepthMm = depthM * mmPerMeter + extWallMm;
		const stlHeightMm = BASEPLATE_MM + totalHeightM * mmPerMeter;

		const fitsNormal =
			stlWidthMm <= printer.bedX && stlDepthMm <= printer.bedY && stlHeightMm <= printer.bedZ;
		const fitsRotated =
			stlDepthMm <= printer.bedX && stlWidthMm <= printer.bedY && stlHeightMm <= printer.bedZ;
		const fitsBed = fitsNormal || fitsRotated;

		let recommendedScale: ScaleDenom | null = null;
		for (const sc of SCALES) {
			const mpm = 1000 / sc;
			const tw = widthM * mpm + Math.max(MIN_FDM_WALL_MM, 0.1524 * mpm);
			const td = depthM * mpm + Math.max(MIN_FDM_WALL_MM, 0.1524 * mpm);
			const th = BASEPLATE_MM + totalHeightM * mpm;
			if (
				(tw <= printer.bedX && td <= printer.bedY && th <= printer.bedZ) ||
				(td <= printer.bedX && tw <= printer.bedY && th <= printer.bedZ)
			) {
				recommendedScale = sc;
				break;
			}
		}

		return {
			totalHeightM,
			totalHeightFt,
			stlWidthMm,
			stlDepthMm,
			stlHeightMm,
			extWallMm,
			wallClamped,
			fitsBed,
			recommendedScale
		};
	});

	const PIPELINE_STEPS = [
		{
			num: '01',
			title: 'Client-Side ASCII DXF Parser (R12 to R2018)',
			body: 'Drop any ASCII .DXF floor plan into TrueDraft CAD. Our pure-TypeScript importer (dxfImport.ts) parses LINE, LWPOLYLINE, POLYLINE, ARC, and INSERT block entities right in your browser tab without uploading your CAD file to any server.'
		},
		{
			num: '02',
			title: 'Automatic $INSUNITS Detection & Wall-Shell Collapse',
			body: 'TrueDraft reads $INSUNITS headers (inches, feet, millimeters, meters), expands nested INSERT blocks, lets you toggle AIA layers live, and collapses parallel double-line architectural wall shells (<= 0.45 m apart) into clean parametric wall centerlines.'
		},
		{
			num: '03',
			title: 'Instant Three.js 3D Cutaway & Walkthrough',
			body: 'Switch to Split 2D+3D or Full 3D to extrude every wall, door, window, and stepped L-turn, U-turn, or spiral staircase (v1.6.0) in WebGL. Walk the space in first person or inspect multi-story stacks before printing or sharing.'
		},
		{
			num: '04',
			title: 'Export Watertight .STL, 3D .OBJ, Clean PDF & .DXF',
			body: 'Preview in 3D for free with zero signup. When you are ready for clean deliverables, unlock once ($9 Single Project or $29 Pro Lifetime) to download watertight binary .STL, full-scene .OBJ, scaled vector Blueprint PDFs, clean AIA .DXF, and .CSV takeoffs.'
		}
	];

	const FAQS = [
		{
			q: 'How does TrueDraft CAD convert a 2D .DXF floor plan into a 3D model?',
			a: 'TrueDraft CAD parses your ASCII .DXF file locally in the browser, detects drawing units from $INSUNITS, collapses parallel double-line wall shells (up to 0.45 m apart) into editable architectural walls, and extrudes them in real time inside a Three.js 3D viewport with cutaway and first-person walkthrough modes.'
		},
		{
			q: 'Does my AutoCAD .DXF file ever get uploaded to a cloud server?',
			a: 'No. The DXF parser runs 100% client-side in your browser using pure TypeScript. Your floor plan geometry stays local on your machine unless you explicitly choose to save a cloud backup on a paid account.'
		},
		{
			q: 'Can I import a binary .DWG file directly?',
			a: 'No. .DWG is Autodesk proprietary binary format. To convert a .DWG floor plan, save or export it as ASCII .DXF (R12/LT2 recommended) using AutoCAD, LibreCAD, QCAD, or the free ODA File Converter, then drop the .DXF into TrueDraft CAD.'
		},
		{
			q: 'Is the exported 3D .STL file watertight and ready for FDM 3D printing?',
			a: 'Yes. TrueDraft CAD exports manifold binary .STL models at 1:50, 1:100, 1:150, or 1:200 with a 1.6 mm solid baseplate, 1.2 mm minimum FDM wall-thickness enforcement, and Split-by-Floor plates for multi-story homes on Bambu Lab, Prusa, and Creality printers.'
		},
		{
			q: 'Can I export my converted DXF floor plan to Blender or SketchUp?',
			a: 'Yes. Export a clean 3D Wavefront .OBJ mesh with true architectural scale and material groups, ready to import directly into Blender, SketchUp, Rhino, Cinema 4D, or Unreal Engine.'
		},
		{
			q: 'How much does it cost to convert DXF to 3D?',
			a: 'Importing your .DXF, filtering layers, editing in 2D, and inspecting the live 3D cutaway and walkthrough are 100% free with zero signup. Clean exports (.STL, .OBJ, scaled Blueprint PDF, AIA .DXF, and .CSV takeoff) unlock with a one-time payment of $9 for a Single Project Pack or $29 for Pro Lifetime with no subscription.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/dxf-to-stl-floor-plan', label: 'DXF to 3D Print .STL Converter' },
		{ href: '/dxf-to-svg-floor-plan', label: 'DXF to Layered Vector .SVG' },
		{ href: '/floor-plan-to-obj', label: 'Floor Plan to 3D .OBJ (Blender & SketchUp)' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/image-to-dxf-floor-plan', label: 'Image to AutoCAD .DXF' },
		{ href: '/floor-plan-to-svg', label: 'Floor Plan to Vector .SVG' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to 3D Model' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/open-source', label: 'Open-Source CAD (AGPL-3.0)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - DXF to 3D Floor Plan Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/dxf-to-3d-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert AutoCAD ASCII .DXF floor plans into live 3D cutaways, first-person walkthroughs, 3D .OBJ meshes, and watertight 3D-print .STL models directly in your browser.',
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
						name: 'DXF to 3D Floor Plan Converter',
						item: 'https://www.truedraftcad.com/dxf-to-3d-floor-plan'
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
	<title>DXF to 3D Floor Plan Converter Online (AutoCAD DXF to Live 3D, OBJ &amp; STL) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert AutoCAD .DXF floor plans into live 3D cutaways, walkthroughs, Blender .OBJ meshes, and watertight 3D-print .STL models in your browser. 100% local DXF import, zero signup."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/dxf-to-3d-floor-plan" />
	<meta
		property="og:title"
		content="DXF to 3D Floor Plan Converter Online (AutoCAD DXF to Live 3D, OBJ & STL) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Convert AutoCAD .DXF floor plans into live 3D cutaways, walkthroughs, .OBJ meshes, and watertight 3D-print .STL models directly in your browser. Free 3D preview, one-time $9/$29 export unlock."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/dxf-to-3d-floor-plan" />
	<meta
		name="twitter:title"
		content="DXF to 3D Floor Plan Converter Online (AutoCAD DXF to Live 3D, OBJ & STL) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert AutoCAD .DXF floor plans into live 3D cutaways, .OBJ meshes, and watertight 3D-print .STL models in your browser. 100% local DXF parser, zero subscription."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>DXF to 3D Floor Plan Converter Online</h1>
			<p class="lead">
				Turn any 2D AutoCAD ASCII <span class="mono">.DXF</span> floor plan into a live 3D cutaway,
				first-person walkthrough, Blender <span class="mono">.OBJ</span>, or watertight 3D-print
				<span class="mono">.STL</span> right in your browser. TrueDraft CAD parses
				<span class="mono">R12-R2018</span> drawings 100% locally with zero file uploads and zero
				signup required.
			</p>
			<div class="hero-actions">
				<a href="/studio?modal=dxf&view=split" class="btn btn-primary btn-lg">
					Import .DXF into Live 3D →
				</a>
				<a href="/studio?view=split" class="btn btn-lg">Try 2-Bed Sample in Split 2D+3D</a>
			</div>
		</section>

		<!-- INTERACTIVE DXF-TO-3D EXTRUSION & 3D-PRINT BED-FIT CALCULATOR -->
		<section class="section">
			<h2>DXF-to-3D Extrusion &amp; 3D-Print Bed-Fit Calculator</h2>
			<p class="section-sub">
				Enter your floor plan footprint, ceiling height, and story count to preview the extruded 3D
				elevation, scaled <span class="mono">.STL</span> bounding box (including the
				<span class="mono">1.6 mm</span> baseplate and <span class="mono">0.3 m</span> inter-floor
				slabs), FDM wall thickness, and build-plate fit before opening the studio.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Measurement Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Measurement units">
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
						<span class="field-label">Wall / Ceiling Height</span>
						<div class="chip-row" role="radiogroup" aria-label="Wall ceiling height">
							{#if unitMode === 'imperial'}
								{#each CEILING_FT_OPTIONS as h}
									<button
										type="button"
										class="chip-btn mono"
										class:active={Math.round(ceilingInput) === h}
										onclick={() => (ceilingInput = h)}
									>
										{h}'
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
						<span class="field-label">Stories</span>
						<div class="chip-row" role="radiogroup" aria-label="Number of stories">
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
						<span class="field-label">3D Printer Preset</span>
						<div class="printer-grid" role="radiogroup" aria-label="3D printer preset">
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
								{calc.fitsBed ? 'FITS ON 1 PLATE' : 'EXCEEDS BED AT 1:' + scaleDenom}
							</span>
							<span class="verdict-printer mono">{printer.name} ({printer.spec})</span>
						</div>
						<p class="verdict-text">
							{#if calc.fitsBed}
								Fits on 1 plate at <strong class="mono">1:{scaleDenom}</strong> with a solid
								<strong class="mono">1.6 mm</strong> baseplate and FDM-safe walls.
							{:else if calc.recommendedScale}
								Model exceeds {printer.name} at 1:{scaleDenom}. Try
								<strong class="mono">1:{calc.recommendedScale}</strong> (or switch to
								<strong class="mono">1:150</strong> / <strong class="mono">1:200</strong>) to fit on a
								single build plate.
							{:else}
								Model exceeds {printer.name} even at 1:200. Use Split-by-Floor plates or trim the
								footprint inside TrueDraft CAD.
							{/if}
						</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Total 3D Model Height</span>
							<span class="kpi-val mono">
								{unitMode === 'imperial'
									? `${calc.totalHeightFt.toFixed(1)} ft`
									: `${calc.totalHeightM.toFixed(2)} m`}
							</span>
							<span class="kpi-sub mono">
								{unitMode === 'imperial'
									? `${calc.totalHeightM.toFixed(2)} m (${stories} ${stories === 1 ? 'floor' : 'floors'})`
									: `${calc.totalHeightFt.toFixed(1)} ft (${stories} ${stories === 1 ? 'floor' : 'floors'})`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Scaled .STL Footprint (W x D x H)</span>
							<span class="kpi-val mono">
								{Math.round(calc.stlWidthMm)} x {Math.round(calc.stlDepthMm)} x {Math.round(calc.stlHeightMm)} mm
							</span>
							<span class="kpi-sub mono">Incl. 1.6 mm base + {stories > 1 ? '0.3 m slabs' : '1 floor'}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Scaled Exterior Wall Thickness</span>
							<span class="kpi-val mono">{calc.extWallMm.toFixed(2)} mm</span>
							<span class="kpi-sub">
								{calc.wallClamped
									? 'Auto-clamped to 1.2 mm FDM minimum'
									: 'True 6" (152 mm) wall at 1:' + scaleDenom}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Included Studio Outputs</span>
							<span class="kpi-val mono">3D · OBJ · STL · PDF · DXF</span>
							<span class="kpi-sub">Free live 3D preview · $9 Single / $29 Pro unlock</span>
						</div>
					</div>

					<div class="result-cta-row">
						<a href="/studio?modal=dxf&view=split" class="btn btn-primary">
							Import .DXF into Live 3D →
						</a>
						<a href="/floor-plan-to-stl" class="btn">Detailed 3D-Print .STL Guide</a>
					</div>
				</div>
			</div>
		</section>

		<!-- TECHNICAL HOW-IT-WORKS -->
		<section class="section">
			<h2>How Browser-Local DXF-to-3D Conversion Works</h2>
			<p class="section-sub">
				Engineered for real architectural CAD files rather than generic polyline viewers. Everything
				runs inside your browser tab in pure TypeScript and WebGL.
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

			<div class="note-card">
				<h3>Have a Binary .DWG File Instead of .DXF?</h3>
				<p>
					<span class="mono">.DWG</span> is Autodesk's proprietary binary format, so browser apps
					cannot legally or reliably decode every DWG version directly without Autodesk libraries.
					Convert your <span class="mono">.DWG</span> to ASCII <span class="mono">.DXF</span> (R12
					or R2018) for free using AutoCAD (<em>Save As &gt; AutoCAD R12/LT2 DXF</em>), LibreCAD,
					QCAD, or the free <strong>ODA File Converter</strong>, then drop the resulting
					<span class="mono">.DXF</span> straight into TrueDraft CAD for instant 3D extrusion.
				</p>
			</div>
		</section>

		<!-- COMPARISON TABLE -->
		<section class="section">
			<h2>DXF to 3D Floor Plan Software Comparison</h2>
			<p class="section-sub">
				Compare browser-native architectural DXF extrusion and watertight 3D export against desktop
				subscriptions and manual 3D modeling tools.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Tool</th>
							<th>Pricing</th>
							<th>DXF Wall Collapse</th>
							<th>Live 3D Cutaway &amp; Walkthrough</th>
							<th>Watertight .STL &amp; .OBJ</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>TrueDraft CAD</strong></td>
							<td class="mono">$0 preview / $9 Single / $29 Pro Lifetime</td>
							<td>Automatic (&lt;= 0.45 m double-line)</td>
							<td>Instant WebGL + stepped stairs</td>
							<td>1-click FDM .STL + .OBJ + PDF + DXF</td>
						</tr>
						<tr>
							<td>AutoCAD</td>
							<td class="mono">$2,095/yr</td>
							<td>Manual 3D solid modeling</td>
							<td>Requires manual EXTRUDE / viewport</td>
							<td>Manual mesh repair for 3D printing</td>
						</tr>
						<tr>
							<td>SketchUp Pro</td>
							<td class="mono">$349/yr</td>
							<td>Manual face closing &amp; push-pull</td>
							<td>Yes (after manual wall extrusion)</td>
							<td>Solid Inspector cleanup required</td>
						</tr>
						<tr>
							<td>Blender (Manual)</td>
							<td class="mono">$0 (steep CAD learning curve)</td>
							<td>Manual vertex welding &amp; extrusion</td>
							<td>Manual camera &amp; lighting setup</td>
							<td>Manual manifold &amp; scale checks</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: AutoCAD .DXF & Floor Plan to Live 3D & Watertight .STL"
				subheading="See a multi-story floor plan edited in TrueDraft CAD, inspected in live Three.js 3D cutaway, and exported to watertight FDM .STL and AIA-layered AutoCAD R12 .DXF."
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
			<h2>Related CAD &amp; 3D Conversion Workflows</h2>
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
		font-size: 13px;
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
		font-size: 16px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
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

	.note-card {
		margin-top: 18px;
		padding: 18px 20px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
	}

	.note-card h3 {
		font-size: 16px;
		margin: 0 0 8px;
	}

	.note-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
		color: var(--td-ink-secondary);
	}

	.table-wrap {
		overflow-x: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13.5px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 12px 14px;
		border-bottom: 1px solid var(--td-line);
	}

	.spec-table th {
		background: var(--td-bg);
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.spec-table tr:last-child td {
		border-bottom: none;
	}

	.highlight-row td {
		background: #f8fafc;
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

	@media (max-width: 860px) {
		.calc-grid,
		.steps-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 540px) {
		.kpi-grid,
		.printer-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
