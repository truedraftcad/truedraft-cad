<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type SheetId = 'letter' | 'tabloid' | 'archd';
	type ScaleId = 'quarter' | 'three-sixteenth' | 'eighth' | 'metric-50' | 'metric-100';

	interface SheetSpec {
		id: SheetId;
		label: string;
		shortLabel: string;
		widthIn: number;
		heightIn: number;
		note: string;
	}

	interface ScaleSpec {
		id: ScaleId;
		label: string;
		inchesPerFoot: number;
		ratioLabel: string;
	}

	const SHEETS: SheetSpec[] = [
		{
			id: 'letter',
			label: 'Letter 8.5" x 11"',
			shortLabel: 'Letter (8.5x11)',
			widthIn: 11,
			heightIn: 8.5,
			note: 'MLS flyers, brochures & home office PDFs'
		},
		{
			id: 'tabloid',
			label: 'Tabloid 11" x 17"',
			shortLabel: 'Tabloid (11x17)',
			widthIn: 17,
			heightIn: 11,
			note: 'Builder bid sets, ADUs & permit submittals'
		},
		{
			id: 'archd',
			label: 'Arch D 24" x 36"',
			shortLabel: 'Arch D (24x36)',
			widthIn: 36,
			heightIn: 24,
			note: 'Full-size architectural blueprint sheets'
		}
	];

	const SCALES: ScaleSpec[] = [
		{ id: 'quarter', label: '1/4" = 1\'', inchesPerFoot: 0.25, ratioLabel: '1:48' },
		{ id: 'three-sixteenth', label: '3/16" = 1\'', inchesPerFoot: 0.1875, ratioLabel: '1:64' },
		{ id: 'eighth', label: '1/8" = 1\'', inchesPerFoot: 0.125, ratioLabel: '1:96' },
		{ id: 'metric-50', label: '1:50', inchesPerFoot: 12 / 50, ratioLabel: 'Metric 1:50' },
		{ id: 'metric-100', label: '1:100', inchesPerFoot: 12 / 100, ratioLabel: 'Metric 1:100' }
	];

	const FLOOR_COUNTS = [1, 2, 3] as const;

	let sheetId = $state<SheetId>('tabloid');
	let scaleId = $state<ScaleId>('quarter');
	let buildingWidthFt = $state<number>(44);
	let floorCount = $state<number>(1);

	let calc = $derived.by(() => {
		const sheet = SHEETS.find((s) => s.id === sheetId) ?? SHEETS[1];
		const scale = SCALES.find((s) => s.id === scaleId) ?? SCALES[0];
		const widthFt = Math.max(20, Math.min(120, Number.isFinite(buildingWidthFt) ? buildingWidthFt : 44));
		const floors = Math.max(1, Math.min(3, floorCount));

		// Matches TraceModal.svelte PDF.js client-side raster bounds (72 pt/in, maxW=1600, maxH=2200)
		const baseW = sheet.widthIn * 72;
		const baseH = sheet.heightIn * 72;
		const pdfScale = Math.max(0.5, Math.min(1600 / baseW, 2200 / baseH, 4));
		const rasterW = Math.max(1, Math.round(baseW * pdfScale));
		const rasterH = Math.max(1, Math.round(baseH * pdfScale));
		const sheetPxPerIn = rasterW / sheet.widthIn;

		const drawingWidthIn = widthFt * scale.inchesPerFoot;
		const fitsOnSheet = drawingWidthIn <= sheet.widthIn * 0.92;
		const effectiveDrawingWidthIn = Math.min(drawingWidthIn, sheet.widthIn * 0.92);
		const drawingPx = Math.max(1, effectiveDrawingWidthIn * sheetPxPerIn);
		const inchesPerPx = (widthFt * 12) / drawingPx;

		const refWallFt = Math.max(16, Math.round(widthFt * 0.85));
		const trueDraftCost = floors === 1 ? 9 : 29;
		const trueDraftTier = floors === 1 ? 'Single Project Pack ($9 once)' : 'Pro Lifetime ($29 once)';
		const scan2cadYear = 49 * 12;
		const autocadYear = 250 * 12;
		const fiverrCost = 75 * floors;

		return {
			sheet,
			scale,
			widthFt,
			floors,
			rasterW,
			rasterH,
			drawingWidthIn: drawingWidthIn.toFixed(2),
			fitsOnSheet,
			inchesPerPx: inchesPerPx.toFixed(2),
			refWallFt,
			trueDraftCost,
			trueDraftTier,
			scan2cadYear,
			autocadYear,
			fiverrCost,
			savingsVsFiverr: fiverrCost - trueDraftCost,
			savingsVsScan2Cad: scan2cadYear - trueDraftCost,
			savingsVsAutoCad: autocadYear - trueDraftCost
		};
	});

	const WORKFLOW_STEPS = [
		{
			step: '01',
			title: 'Drop Any Builder PDF (Client-Side PDF.js)',
			detail:
				'Open TrueDraft CAD Studio with zero signup and drop a single-page or multi-page PDF floor plan. PDF.js renders the sheet right in your browser at up to 1600x2200 px with crisp white architectural contrast.'
		},
		{
			step: '02',
			title: 'Pick Sheet Page & Run Free AI Wall Trace',
			detail:
				'Flip to the exact floor plan page in a multi-sheet permit or builder packet, enter the overall building width, and run a free AI trace (2 free traces every 24 hours) to detect exterior walls, interior partitions, doors, and windows.'
		},
		{
			step: '03',
			title: 'Calibrate One Known Dimension & Edit in 2D/3D',
			detail:
				'Use the two-point scale calibration tool on any known exterior wall in feet-and-inches or meters, snap wall junctions, adjust door swings and window widths, and verify room heights in live 3D cutaway.'
		},
		{
			step: '04',
			title: 'Export AIA-Layered AutoCAD R12 .DXF + Blueprints',
			detail:
				'Download an AutoCAD R12 (AC1009) .DXF with true 1:1 model-space inches or millimeters and clean AIA layers, alongside scaled Blueprint PDFs (Sheets A1.0 + A2.0), Wavefront .OBJ, and watertight 3D-print .STL.'
		}
	];

	const AIA_LAYER_SPEC = [
		{ layer: 'A-WALL', aci: '7 (White/Black)', entities: 'Closed POLYLINE / LINE', contents: 'Exterior & structural walls with mitered corners and opening cutouts' },
		{ layer: 'A-WALL-INTR', aci: '8 (Dark Gray)', entities: 'Closed POLYLINE / LINE', contents: 'Interior partition walls separated for quick CAD lineweight control' },
		{ layer: 'A-DOOR', aci: '30 (Orange)', entities: 'LINE + ARC', contents: 'Door panels, jamb ticks, pocket/sliding frames, and 90-degree swing arcs' },
		{ layer: 'A-GLAZ', aci: '5 (Blue)', entities: 'LINE', contents: 'Window frames, glazing centerlines, and sill lines across wall openings' },
		{ layer: 'A-FURN', aci: '9 (Light Gray)', entities: 'LINE / POLYLINE', contents: 'Architectural furniture, cabinetry, appliances, and casework symbols' },
		{ layer: 'A-ELEC', aci: '2 (Yellow)', entities: 'LINE / ARC / TEXT', contents: 'Electrical outlets, switches, lighting, and panel symbols' },
		{ layer: 'A-PLMB', aci: '4 (Cyan)', entities: 'LINE / POLYLINE', contents: 'Plumbing fixtures including sinks, tubs, showers, toilets, and water heaters' },
		{ layer: 'A-AREA', aci: '3 (Green)', entities: 'Closed POLYLINE', contents: 'Auto-detected closed room area boundary polylines for square-footage schedules' },
		{ layer: 'A-ANNO-DIMS', aci: '1 (Red)', entities: 'LINE + TEXT', contents: 'Exterior dimension chains, extension lines, architectural ticks, and labels' },
		{ layer: 'A-ANNO-TEXT', aci: '7 (White/Black)', entities: 'TEXT', contents: 'Room titles, net square footage callouts, and custom drafting notes' },
		{ layer: '0', aci: '7 (White/Black)', entities: 'Header / Base', contents: 'Standard AutoCAD R12 base layer for universal block compatibility' }
	];

	const FAQS = [
		{
			q: 'How does TrueDraft CAD convert a PDF floor plan to AutoCAD .DXF?',
			a: 'TrueDraft CAD renders your PDF sheet client-side with PDF.js, lets you pick the exact floor plan page, traces walls, doors, and windows into native editable CAD geometry (or lets you trace manually over the calibrated underlay), and compiles an AutoCAD R12 .DXF file with true 1:1 model-space units and AIA layers.'
		},
		{
			q: 'Does it work on multi-page builder or realtor PDF packets?',
			a: 'Yes. Drop a multi-page architectural or real estate PDF into the Trace modal and step through pages locally in your browser to pick the exact floor plan sheet before tracing. You can also repeat the workflow per story to build a stacked multi-floor CAD project.'
		},
		{
			q: 'Why is AI-assisted CAD tracing better than blind PDF raster-to-vector conversion?',
			a: 'Generic PDF-to-DXF converters dump thousands of disconnected line fragments, hatched fills, and broken text strokes onto Layer 0. TrueDraft CAD reconstructs real architectural objects (mitered walls with thickness, door swings, window glazing, and closed room polygons) separated onto clean AIA layers like A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, and A-ANNO-DIMS.'
		},
		{
			q: 'Will the exported .DXF open cleanly in AutoCAD, LibreCAD, QCAD, Revit, and SketchUp?',
			a: 'Yes. TrueDraft CAD exports standard ASCII AutoCAD R12 (AC1009) .DXF with explicit INSUNITS (inches for imperial plans, millimeters for metric plans) and Y-up CAD coordinates, so it imports at exact 1:1 scale into AutoCAD, AutoCAD LT, LibreCAD, QCAD, BricsCAD, DraftSight, Revit, Rhino, and SketchUp.'
		},
		{
			q: 'How much does it cost to convert a PDF floor plan to .DXF?',
			a: 'Opening the Studio, rendering your PDF, calibrating scale, running up to 2 AI traces per 24 hours, editing in 2D/3D, and saving .truedraft.json backups are free with zero signup. Unlock clean .DXF, Blueprint PDF, .OBJ, and .STL exports for $9 one-time (Single Project Pack), $29 one-time (Pro Lifetime for unlimited projects), or $79 one-time (Studio 5 seats), backed by 14-day easy refunds.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/studio?trace=1', label: 'Trace a PDF Floor Plan Free' },
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to 3D Model' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Export Spec' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D CAD' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - PDF Floor Plan to AutoCAD .DXF Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/pdf-floor-plan-to-dxf',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				description:
					'Convert any builder PDF floor plan or blueprint into editable 2D/3D CAD and AIA-layered AutoCAD R12 .DXF right in your browser. Client-side PDF rendering, AI trace + scale calibration, $9 one-time unlock.',
				offers: [
					{ '@type': 'Offer', name: 'Free Studio', price: '0', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Single Project Pack', price: '9', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Pro Lifetime', price: '29', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Studio & Contractor (5 Seats)', price: '79', priceCurrency: 'USD' }
				]
			},
			{
				'@type': 'HowTo',
				name: 'How to Convert a PDF Floor Plan to AutoCAD .DXF Online',
				description:
					'Convert a builder PDF floor plan into an editable 2D/3D CAD model and AIA-layered AutoCAD R12 .DXF in four browser steps.',
				step: WORKFLOW_STEPS.map((s, idx) => ({
					'@type': 'HowToStep',
					position: idx + 1,
					name: s.title,
					text: s.detail
				}))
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
	<title>Convert PDF Floor Plan to AutoCAD .DXF &amp; 3D CAD Online | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert any builder PDF floor plan or blueprint into editable 2D/3D CAD and AIA-layered AutoCAD R12 .DXF right in your browser. Client-side PDF rendering, AI trace + scale calibration, $9 one-time unlock."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/pdf-floor-plan-to-dxf" />
	<meta property="og:title" content="Convert PDF Floor Plan to AutoCAD .DXF &amp; 3D CAD Online | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Convert any builder PDF floor plan or blueprint into editable 2D/3D CAD and AIA-layered AutoCAD R12 .DXF right in your browser. Client-side PDF rendering, AI trace + scale calibration, $9 one-time unlock."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/pdf-floor-plan-to-dxf" />
	<meta name="twitter:title" content="Convert PDF Floor Plan to AutoCAD .DXF &amp; 3D CAD Online | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Convert any builder PDF floor plan or blueprint into editable 2D/3D CAD and AIA-layered AutoCAD R12 .DXF right in your browser. Client-side PDF rendering, AI trace + scale calibration, $9 one-time unlock."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Convert Any PDF Floor Plan to AutoCAD .DXF &amp; 3D CAD</h1>
			<p class="lead">
				Turn builder PDFs, real estate packets, and scanned blueprints into clean, editable 2D/3D
				CAD right in your browser. TrueDraft CAD renders multi-page PDFs client-side with PDF.js,
				traces walls and openings with 2 free AI traces per 24 hours, calibrates to exact scale, and
				exports AIA-layered AutoCAD R12 <span class="mono">.DXF</span> from <span class="mono">$9</span>
				one-time.
			</p>
			<div class="hero-actions">
				<a href="/studio?trace=1" class="btn btn-primary btn-lg">Trace a PDF Floor Plan Free</a>
				<a href="/floor-plan-to-dxf" class="btn btn-lg">DXF Specification</a>
				<a href="/pricing" class="btn btn-lg">One-Time Pricing ($9 / $29)</a>
			</div>
		</section>

		<!-- INTERACTIVE PDF FLOOR PLAN TO .DXF CALIBRATION & CONVERSION ESTIMATOR -->
		<section class="section">
			<h2>PDF Floor Plan to .DXF Calibration &amp; Conversion Estimator</h2>
			<p class="section-sub">
				Select your source PDF sheet size, drawing scale, building width, and floor count to preview
				TrueDraft CAD's client-side PDF.js raster resolution, calibration precision, AIA
				<span class="mono">.DXF</span> output specs, and cost vs. subscription converters or redraw
				services.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source PDF Sheet Size</span>
						<div class="sheet-pills" role="radiogroup" aria-label="Source PDF sheet size">
							{#each SHEETS as s}
								<button
									type="button"
									class="sheet-pill"
									class:active={sheetId === s.id}
									onclick={() => (sheetId = s.id)}
								>
									<span class="pill-title mono">{s.label}</span>
									<span class="pill-note">{s.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Architectural Drawing Scale</span>
						<div class="scale-pills" role="radiogroup" aria-label="Architectural drawing scale">
							{#each SCALES as sc}
								<button
									type="button"
									class="chip-btn mono"
									class:active={scaleId === sc.id}
									onclick={() => (scaleId = sc.id)}
								>
									{sc.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<div class="slider-head">
							<label for="pdf-width-slider" class="field-label">Estimated Building Width</label>
							<span class="mono slider-val">{calc.widthFt} ft</span>
						</div>
						<input
							id="pdf-width-slider"
							type="range"
							min="20"
							max="120"
							step="2"
							bind:value={buildingWidthFt}
							class="range-input"
						/>
						<div class="slider-ticks mono">
							<span>20 ft</span>
							<span>70 ft</span>
							<span>120 ft</span>
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Number of Floors in PDF Packet</span>
						<div class="floor-pills" role="radiogroup" aria-label="Number of floors">
							{#each FLOOR_COUNTS as count}
								<button
									type="button"
									class="chip-btn mono"
									class:active={floorCount === count}
									onclick={() => (floorCount = count)}
								>
									{count} {count === 1 ? 'Floor' : 'Floors'}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Drawing Width on Sheet</span>
							<span class="kpi-val mono accent">{calc.drawingWidthIn}"</span>
							<span class="kpi-sub">
								At {calc.scale.label} ({calc.scale.ratioLabel}) on {calc.sheet.shortLabel}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">PDF.js Raster Resolution</span>
							<span class="kpi-val mono">{calc.rasterW} x {calc.rasterH} px</span>
							<span class="kpi-sub mono">~{calc.inchesPerPx} in/px tracing precision</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Recommended Calibration Wall</span>
							<span class="kpi-val mono">{calc.refWallFt}'-0" exterior span</span>
							<span class="kpi-sub">Calibrate longest straight wall for tightest accuracy</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">DXF Output Specification</span>
							<span class="kpi-val mono">R12 · 1:1 Scale</span>
							<span class="kpi-sub mono">11 AIA layers · inches or mm</span>
						</div>
					</div>

					<div class="status-banner" class:warn={!calc.fitsOnSheet}>
						{#if calc.fitsOnSheet}
							Fits cleanly inside {calc.sheet.label} at {calc.scale.label}. Export includes
							<span class="mono">A-WALL</span>, <span class="mono">A-WALL-INTR</span>,
							<span class="mono">A-DOOR</span>, <span class="mono">A-GLAZ</span>,
							<span class="mono">A-ANNO-DIMS</span>, and <span class="mono">A-AREA</span> in 1:1 model space.
						{:else}
							A {calc.widthFt} ft plan at {calc.scale.label} ({calc.drawingWidthIn}") is wider than
							{calc.sheet.label}. Your PDF was likely plotted at 1/8"=1' or on Arch D (24" x 36").
						{/if}
					</div>

					<div class="cost-compare">
						<div class="cost-head">
							<span>Conversion Cost Comparison ({calc.floors} {calc.floors === 1 ? 'Floor' : 'Floors'})</span>
							<span class="mono accent">Save ${calc.savingsVsFiverr} vs. Fiverr · ${calc.savingsVsScan2Cad}/yr vs. Scan2CAD</span>
						</div>
						<div class="cost-rows">
							<div class="cost-row featured">
								<span class="cost-name">TrueDraft CAD ({calc.trueDraftTier})</span>
								<span class="cost-val mono accent">${calc.trueDraftCost} one-time</span>
							</div>
							<div class="cost-row">
								<span class="cost-name">Fiverr Manual CAD Redraw ($75/floor)</span>
								<span class="cost-val mono">${calc.fiverrCost}</span>
							</div>
							<div class="cost-row">
								<span class="cost-name">Scan2CAD Subscription ($49/mo)</span>
								<span class="cost-val mono">${calc.scan2cadYear}/yr</span>
							</div>
							<div class="cost-row">
								<span class="cost-name">AutoCAD Subscription ($250/mo)</span>
								<span class="cost-val mono">${calc.autocadYear.toLocaleString('en-US')}/yr</span>
							</div>
						</div>
					</div>

					<div class="calc-cta-row">
						<a href="/studio?trace=1" class="btn btn-primary">Trace a PDF Floor Plan Free</a>
						<a href="/floor-plan-to-dxf" class="btn">DXF Specification</a>
					</div>
				</div>
			</div>
		</section>

		<!-- 4-STEP PDF TO DXF WORKFLOW -->
		<section class="section">
			<h2>How PDF Floor Plan to .DXF Conversion Works</h2>
			<p class="section-sub">
				Built directly into the TrueDraft CAD browser Studio so you never wait on email queues or
				clean up jagged raster-to-vector spaghetti.
			</p>
			<div class="steps-grid">
				{#each WORKFLOW_STEPS as item}
					<div class="step-card">
						<span class="step-num mono">{item.step}</span>
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- REAL AIA LAYER REFERENCE TABLE -->
		<section class="section">
			<h2>AutoCAD R12 .DXF AIA Layer Reference</h2>
			<p class="section-sub">
				Every <span class="mono">.DXF</span> compiled by TrueDraft CAD uses explicit AutoCAD R12
				(<span class="mono">AC1009</span>) tables, Y-up 1:1 model-space coordinates
				(<span class="mono">INSUNITS=1</span> inches or <span class="mono">INSUNITS=4</span> mm),
				and the exact 11 AIA layers below.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>AIA Layer Name</th>
							<th>AutoCAD Color (ACI)</th>
							<th>DXF Entities</th>
							<th>Architectural Geometry Included</th>
						</tr>
					</thead>
					<tbody>
						{#each AIA_LAYER_SPEC as row}
							<tr>
								<td class="cell-strong mono">{row.layer}</td>
								<td class="mono">{row.aci}</td>
								<td class="mono">{row.entities}</td>
								<td>{row.contents}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="table-actions">
				<a href="/studio?trace=1" class="btn btn-primary">Convert Your PDF to .DXF Free</a>
				<a href="/studio?modal=dxf" class="btn">Import an Existing .DXF</a>
			</div>
		</section>

			<!-- DEMO VIDEO EMBED -->
			<section class="section">
				<DemoVideoEmbed
					variant="sketch-dxf-3d"
					heading="Watch: Convert a PDF Floor Plan or Sketch to AutoCAD .DXF & Live 3D in 40 Seconds"
					subheading="See a scanned floor plan traced into dimension-locked vector walls, inspected in 3D cutaway, and exported to AIA-layered AutoCAD R12 .DXF and scaled Blueprint PDF with zero subscription."
				/>
			</section>

		<!-- FAQ -->
		<section class="section">
			<h2>PDF Floor Plan to .DXF FAQ</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- RELATED TOOLS -->
		<section class="section">
			<h2>Related CAD &amp; Conversion Tools</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} &rarr;</a>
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
		max-width: 760px;
		font-size: 15px;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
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

	.sheet-pills {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.sheet-pill {
		text-align: left;
		padding: 10px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.sheet-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 12.5px;
		color: var(--td-ink-secondary);
	}

	.scale-pills,
	.floor-pills {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.chip-btn {
		padding: 8px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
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

	.slider-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	.slider-val {
		font-size: 14px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.range-input {
		width: 100%;
		accent-color: var(--td-accent);
		cursor: pointer;
	}

	.slider-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 14px;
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
		color: var(--td-ink-muted);
	}

	.kpi-val {
		font-size: 17px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-val.accent,
	.accent {
		color: var(--td-accent);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.status-banner {
		padding: 10px 12px;
		background: var(--td-success-soft);
		border: 1px solid #bbf7d0;
		color: var(--td-success);
		border-radius: var(--radius-md);
		font-size: 13.5px;
		line-height: 1.5;
		margin-bottom: 14px;
	}

	.status-banner.warn {
		background: var(--td-warn-soft);
		border-color: #fcd34d;
		color: #92400e;
	}

	.cost-compare {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		overflow: hidden;
		margin-bottom: 16px;
	}

	.cost-head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px;
		padding: 10px 12px;
		background: var(--td-bg);
		border-bottom: 1px solid var(--td-line);
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.cost-rows {
		display: flex;
		flex-direction: column;
	}

	.cost-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 9px 12px;
		font-size: 13.5px;
		border-bottom: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.cost-row:last-child {
		border-bottom: none;
	}

	.cost-row.featured {
		background: var(--td-accent-soft);
		font-weight: 600;
	}

	.cost-name {
		color: var(--td-ink);
	}

	.cost-val {
		font-weight: 600;
		white-space: nowrap;
	}

	.calc-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		min-width: 0;
	}

	.calc-cta-row .btn {
		white-space: normal;
		text-align: center;
		max-width: 100%;
		height: auto;
		min-height: 40px;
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
		min-width: 0;
	}

	.step-num {
		display: inline-block;
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		background: var(--td-accent-soft);
		border: 1px solid #bfdbfe;
		border-radius: var(--radius-sm);
		padding: 2px 7px;
		margin-bottom: 10px;
	}

	.step-card h3 {
		font-size: 16.5px;
		margin: 0 0 8px;
	}

	.step-card p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.table-scroll {
		width: 100%;
		overflow-x: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		min-width: 640px;
	}

	.spec-table th,
	.spec-table td {
		padding: 11px 14px;
		text-align: left;
		border-bottom: 1px solid var(--td-line);
	}

	.spec-table thead th {
		background: var(--td-bg);
		font-weight: 600;
		font-size: 13px;
	}

	.spec-table tbody tr:last-child td {
		border-bottom: none;
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.table-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 16px;
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		margin-top: 16px;
	}

	.faq-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
		min-width: 0;
	}

	.faq-card h3 {
		font-size: 16px;
		margin-bottom: 8px;
	}

	.faq-card p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.related-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 14px;
	}

	.related-chip {
		padding: 8px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
	}

	.related-chip:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 860px) {
		.calc-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 640px) {
		.kpi-grid,
		.steps-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
