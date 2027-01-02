<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import GablePlanCard from '#lib/components/GablePlanCard.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type PdfSourceId = 'builder' | 'mls' | 'scanned' | 'hand';
	type OutputGoalId = 'cutaway' | 'obj' | 'stl';

	interface PdfSourceOption {
		id: PdfSourceId;
		label: string;
		hint: string;
		workflowNote: string;
	}

	interface OutputGoalOption {
		id: OutputGoalId;
		label: string;
		summary: string;
	}

	const PDF_SOURCES: PdfSourceOption[] = [
		{
			id: 'builder',
			label: 'Builder / Architectural PDF',
			hint: 'Crisp vector CAD sheets or permit sets',
			workflowNote:
				'Pick the exact floor plan sheet in PDF.js, run 1-click AI wall/door/window trace (2 free per 24h), verify one exterior wall dimension, and open Split 2D+3D.'
		},
		{
			id: 'mls',
			label: 'Realtor / MLS Marketing Sheet',
			hint: 'Listing brochures with room labels',
			workflowNote:
				'Render the brochure page locally in PDF.js, calibrate scale against any labeled room dimension, and run AI trace or snap walls manually over the crisp underlay.'
		},
		{
			id: 'scanned',
			label: 'Scanned Paper Plan',
			hint: 'County records or older blue-line prints',
			workflowNote:
				'Load the scanned PDF locally, use 2-point calibration along the longest exterior wall to lock true scale, then trace walls with corner-snapping into live 3D.'
		},
		{
			id: 'hand',
			label: 'Hand-Drawn PDF',
			hint: 'Graph paper or iPad sketch exported to PDF',
			workflowNote:
				'Import your sketch PDF, set overall building width, run free AI wall detection or draw straight snapped walls over the calibrated underlay, and inspect in 3D.'
		}
	];

	const OUTPUT_GOALS: OutputGoalOption[] = [
		{
			id: 'cutaway',
			label: 'Interactive 3D Cutaway',
			summary: 'Free browser Three.js dollhouse cutaway, orbit view, and first-person WASD walkthrough.'
		},
		{
			id: 'obj',
			label: '3D .OBJ for Blender / SketchUp',
			summary: 'Scaled Wavefront .OBJ mesh with material groups for Blender, SketchUp, Rhino, or Unreal.'
		},
		{
			id: 'stl',
			label: 'Watertight 3D-Print .STL',
			summary: 'Manifold binary .STL (1:50 to 1:200) with 1.6 mm baseplate and 1.2 mm minimum FDM wall thickness.'
		}
	];

	const CEILING_OPTIONS = [8, 9, 10, 12] as const;
	const STORY_OPTIONS = [1, 2, 3] as const;
	const FT_TO_M = 0.3048;
	const SLAB_THICKNESS_M = 0.3;
	const BASEPLATE_MM = 1.6;

	let sourceId = $state<PdfSourceId>('builder');
	let widthFt = $state<number>(40);
	let depthFt = $state<number>(28);
	let ceilingFt = $state<number>(9);
	let stories = $state<number>(2);
	let outputGoalId = $state<OutputGoalId>('cutaway');

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let selectedSource = $derived(PDF_SOURCES.find((s) => s.id === sourceId) ?? PDF_SOURCES[0]);
	let selectedGoal = $derived(OUTPUT_GOALS.find((g) => g.id === outputGoalId) ?? OUTPUT_GOALS[0]);

	let calc = $derived.by(() => {
		const wFt = Math.max(8, Math.min(200, safePos(widthFt, 40)));
		const dFt = Math.max(8, Math.min(200, safePos(depthFt, 28)));
		const cFt = safePos(ceilingFt, 9);
		const floorCount = Math.max(1, Math.min(3, Math.round(safePos(stories, 1))));

		const widthM = wFt * FT_TO_M;
		const depthM = dFt * FT_TO_M;
		const ceilingM = cFt * FT_TO_M;
		const totalElevationM = ceilingM * floorCount + SLAB_THICKNESS_M * Math.max(0, floorCount - 1);
		const totalElevationFt = totalElevationM / FT_TO_M;
		const grossSqFt = Math.round(wFt * dFt * floorCount);

		// Estimated 1:100 watertight .STL dimensions (10 mm per meter)
		const mmPerMeter = 10;
		const extWallMm = Math.max(1.2, 0.1524 * mmPerMeter);
		const stlW = Math.round(widthM * mmPerMeter + extWallMm);
		const stlD = Math.round(depthM * mmPerMeter + extWallMm);
		const stlH = Math.round(BASEPLATE_MM + totalElevationM * mmPerMeter);
		const fits256 = stlW <= 256 && stlD <= 256;

		return {
			totalElevationFt,
			totalElevationM,
			grossSqFt,
			stlW,
			stlD,
			stlH,
			fits256
		};
	});

	const WORKFLOW_STEPS = [
		{
			num: '01',
			title: 'Client-Side PDF.js Page Rendering',
			body: 'Drop any single-page or multi-page floor plan PDF into TrueDraft CAD. PDF.js renders the sheet directly inside your browser so you can pick the exact floor plan page without installing desktop software or creating an account.'
		},
		{
			num: '02',
			title: 'Free AI Wall & Opening Trace (2 Free / 24h)',
			body: 'Enter the overall building width and run our AI floor plan tracer to detect exterior walls, interior partitions, doors, and windows automatically, or trace manually at zero cost over the calibrated PDF underlay.'
		},
		{
			num: '03',
			title: 'Live 3D WebGL Cutaway & Walkthrough',
			body: 'Flip to Split 2D+3D or Full 3D at any time to inspect wall heights, door swings, window sills, and stepped L-turn, U-turn, or spiral staircases in real time, including multi-story stacked levels.'
		},
		{
			num: '04',
			title: 'One-Time Export Unlock ($9 Single / $29 Pro)',
			body: 'Preview and edit your 3D floor plan for free forever. When you need clean deliverables, unlock once ($9 Single Project or $29 Pro Lifetime) to export 3D .OBJ, watertight 3D-print .STL, scaled vector Blueprint PDFs, AutoCAD .DXF, and .CSV takeoffs.'
		}
	];

	const FAQS = [
		{
			q: 'How do I convert a PDF floor plan to a 3D model online?',
			a: 'Open TrueDraft CAD Studio, drop your PDF floor plan into the Trace modal, choose the floor plan page, and either run a free AI trace (2 free every 24 hours) or trace walls over the 2-point calibrated underlay. Every wall and opening extrudes into live 3D immediately.'
		},
		{
			q: 'Can I walk through my PDF floor plan in 3D for free?',
			a: 'Yes. PDF rendering, manual calibrated tracing, 2 free AI traces per 24 hours, live Three.js 3D cutaway viewing, and first-person walkthrough mode are completely free in the browser with no account required.'
		},
		{
			q: 'Does it work with multi-page builder PDF packets?',
			a: 'Yes. When you drop a multi-page architectural or real estate PDF, PDF.js lets you step through every page locally in your browser and select the exact floor plan sheet. You can repeat this per story to stack a 2-story or 3-story 3D house model.'
		},
		{
			q: 'What 3D file formats can I export from a traced PDF floor plan?',
			a: 'TrueDraft CAD exports 3D Wavefront .OBJ meshes (for Blender, SketchUp, and Rhino), watertight binary .STL models (1:50 to 1:200 with Split-by-Floor plates for FDM 3D printing), plus 4K PNG renders, scaled Blueprint PDFs, AIA-layered AutoCAD .DXF, and .CSV material takeoffs.'
		},
		{
			q: 'How accurate are the dimensions when converting a PDF to 3D?',
			a: 'Using the 2-point scale calibration tool on any known exterior wall locks the entire underlay to exact feet-and-inches or metric scale. You can also click any wall dimension inline to type exact architectural lengths before exporting.'
		},
		{
			q: 'Is TrueDraft CAD a monthly subscription like Cedreo or Planner 5D?',
			a: 'No. TrueDraft CAD uses simple one-time pricing: $9 for a Single Project Pack or $29 for Pro Lifetime (unlimited projects, multi-story exports, and commercial use), backed by a 14-day refund guarantee.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/pdf-floor-plan-to-stl', label: 'PDF Floor Plan to 3D Print .STL' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D CAD' },
		{ href: '/pdf-floor-plan-to-dxf', label: 'PDF Floor Plan to .DXF' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - PDF Floor Plan to 3D Model Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/pdf-to-3d-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert any PDF floor plan or builder blueprint into a live interactive 3D cutaway, walkthrough, Blender .OBJ mesh, and watertight 3D-print .STL model directly in your browser.',
				offers: [
					{ '@type': 'Offer', name: 'Free 2D/3D Studio & 2 Free AI Traces/24h', price: '0', priceCurrency: 'USD' },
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
						name: 'PDF Floor Plan to 3D Model',
						item: 'https://www.truedraftcad.com/pdf-to-3d-floor-plan'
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
	<title>Convert PDF Floor Plan to 3D Model Online (Walkthrough, OBJ &amp; STL) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Turn any builder PDF floor plan or scanned blueprint into an interactive 3D cutaway, walkthrough, Blender .OBJ mesh, and watertight 3D-print .STL right in your browser. Zero signup."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/pdf-to-3d-floor-plan" />
	<meta
		property="og:title"
		content="Convert PDF Floor Plan to 3D Model Online (Walkthrough, OBJ & STL) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Convert PDF floor plans into live 3D cutaways, first-person walkthroughs, .OBJ meshes, and watertight 3D-print .STL models in your browser with PDF.js and 2 free AI traces per 24h."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/pdf-to-3d-floor-plan" />
	<meta
		name="twitter:title"
		content="Convert PDF Floor Plan to 3D Model Online (Walkthrough, OBJ & STL) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert PDF floor plans into live 3D cutaways, walkthroughs, .OBJ, and 3D-print .STL in your browser. Free preview, $9/$29 one-time export unlock."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Convert PDF Floor Plan to 3D Model Online</h1>
			<p class="lead">
				Upload a builder PDF, realtor marketing sheet, or scanned blueprint to build a live 3D
				cutaway and first-person walkthrough directly in your browser. TrueDraft CAD renders
				multi-page PDFs locally with PDF.js, includes 2 free AI wall traces every 24 hours plus
				unlimited calibrated manual tracing, and exports <span class="mono">.OBJ</span>, watertight
				<span class="mono">.STL</span>, <span class="mono">.DXF</span>, and scaled PDFs with
				one-time pricing.
			</p>
			<div class="hero-actions">
				<a href="/studio?trace=1&view=split" class="btn btn-primary btn-lg">
					Trace PDF into Live 3D →
				</a>
				<a href="/studio?view=3d" class="btn btn-lg">Explore 3D Walkthrough Demo</a>
			</div>
		</section>

		<!-- INTERACTIVE PDF-TO-3D SCALE & OUTPUT PLANNER -->
		<section class="section">
			<h2>PDF-to-3D Scale &amp; Output Planner</h2>
			<p class="section-sub">
				Pick your source PDF type, approximate footprint, ceiling height, and target 3D output to
				see the recommended Studio workflow, computed 3D building elevation, and estimated
				<span class="mono">1:100</span> 3D-print <span class="mono">.STL</span> size.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source PDF Type</span>
						<div class="source-list" role="radiogroup" aria-label="Source PDF type">
							{#each PDF_SOURCES as src}
								<button
									type="button"
									class="source-pill"
									class:active={sourceId === src.id}
									onclick={() => (sourceId = src.id)}
								>
									<span class="pill-title">{src.label}</span>
									<span class="pill-note">{src.hint}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="dim-row mt-field">
						<label class="field">
							<span class="field-label">Footprint Width (ft)</span>
							<input type="number" min="8" max="200" step="1" bind:value={widthFt} class="num-input mono" />
						</label>
						<label class="field">
							<span class="field-label">Footprint Depth (ft)</span>
							<input type="number" min="8" max="200" step="1" bind:value={depthFt} class="num-input mono" />
						</label>
					</div>

					<div class="field mt-field">
						<span class="field-label">Ceiling Height</span>
						<div class="chip-row" role="radiogroup" aria-label="Ceiling height">
							{#each CEILING_OPTIONS as h}
								<button
									type="button"
									class="chip-btn mono"
									class:active={ceilingFt === h}
									onclick={() => (ceilingFt = h)}
								>
									{h}'
								</button>
							{/each}
						</div>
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
						<span class="field-label">Desired 3D Output</span>
						<div class="chip-row" role="radiogroup" aria-label="Desired 3D output">
							{#each OUTPUT_GOALS as goal}
								<button
									type="button"
									class="chip-btn"
									class:active={outputGoalId === goal.id}
									onclick={() => (outputGoalId = goal.id)}
								>
									{goal.label}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="workflow-box">
						<div class="workflow-head mono">RECOMMENDED STUDIO WORKFLOW</div>
						<p class="workflow-steps">{selectedSource.workflowNote}</p>
						<p class="workflow-goal">
							<strong>Selected output ({selectedGoal.label}):</strong> {selectedGoal.summary}
						</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Computed 3D Building Elevation</span>
							<span class="kpi-val mono">{calc.totalElevationFt.toFixed(1)} ft ({calc.totalElevationM.toFixed(2)} m)</span>
							<span class="kpi-sub mono">{stories} {stories === 1 ? 'story' : 'stories'} at {ceilingFt}' ceiling</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Estimated 1:100 .STL Size</span>
							<span class="kpi-val mono">{calc.stlW} x {calc.stlD} x {calc.stlH} mm</span>
							<span class="kpi-sub" class:ok-text={calc.fits256} class:warn-text={!calc.fits256}>
								{calc.fits256 ? 'Fits standard 256 mm build plate' : 'Use 1:150 or 1:200 for 256 mm bed'}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Estimated Gross Area</span>
							<span class="kpi-val mono">{calc.grossSqFt.toLocaleString()} sq ft</span>
							<span class="kpi-sub">Auto-calculates drywall, paint &amp; flooring takeoff</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Free AI Trace Allowance</span>
							<span class="kpi-val mono">2 Free / 24h</span>
							<span class="kpi-sub">Plus unlimited free manual calibrated tracing</span>
						</div>
					</div>

					<div class="result-cta-row">
						<a href="/studio?trace=1&view=split" class="btn btn-primary">
							Trace PDF into Live 3D →
						</a>
						<a href="/studio?view=3d" class="btn">Open 3D Walkthrough Demo</a>
					</div>
				</div>
			</div>
		</section>

		<!-- TECHNICAL BREAKDOWN -->
		<section class="section">
			<h2>From Static 2D PDF to Editable 3D CAD in Four Steps</h2>
			<p class="section-sub">
				Every PDF page renders inside your browser via PDF.js. Convert to editable parametric walls
				once, then inspect in 3D or export to CAD, Blender, and 3D printers.
			</p>
			<div class="steps-grid">
				{#each WORKFLOW_STEPS as step}
					<div class="step-card">
						<div class="step-num mono">{step.num}</div>
						<h3>{step.title}</h3>
						<p>{step.body}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- GABLEPLAN PARTNER SECTION -->
		<section class="section">
			<GablePlanCard variant="pdf-3d" />
		</section>

		<!-- COMPARISON TABLE -->
		<section class="section">
			<h2>PDF to 3D Floor Plan Software Comparison</h2>
			<p class="section-sub">
				Compare one-time browser CAD with true architectural exports against recurring monthly 3D
				floor plan subscriptions.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Platform</th>
							<th>Pricing</th>
							<th>PDF Underlay &amp; Trace</th>
							<th>3D Walkthrough &amp; Cutaway</th>
							<th>.OBJ / .STL / .DXF Export</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>TrueDraft CAD</strong></td>
							<td class="mono">$0 preview / $9 Single / $29 Pro Lifetime</td>
							<td>Local PDF.js + 2 free AI traces/24h</td>
							<td>Free live Three.js cutaway &amp; walkthrough</td>
							<td>Included (.OBJ, FDM .STL, AIA .DXF, PDF)</td>
						</tr>
						<tr>
							<td>Cedreo</td>
							<td class="mono">$49+/mo (or $139 single project)</td>
							<td>Image/PDF underlay tracing</td>
							<td>Cloud 3D views &amp; renders</td>
							<td>No watertight .STL or open .DXF workflow</td>
						</tr>
						<tr>
							<td>Planner 5D</td>
							<td class="mono">$19.99/mo</td>
							<td>AI recognition (subscription gated)</td>
							<td>Yes</td>
							<td>No AIA-layered .DXF or FDM .STL</td>
						</tr>
						<tr>
							<td>RoomSketcher</td>
							<td class="mono">$12+/mo + per-export credits</td>
							<td>Paid redraw service or manual trace</td>
							<td>3D snapshots &amp; Live 3D (paid tiers)</td>
							<td>No native .OBJ, .STL, or .DXF export</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: PDF & Sketch Floor Plan to Live 3D & AutoCAD .DXF in 40 Seconds"
				subheading="See a floor plan sheet traced into parametric walls in TrueDraft CAD, inspected in live 3D cutaway, and exported to clean CAD and 3D files."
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
			<h2>Related PDF &amp; 3D Floor Plan Tools</h2>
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

	.source-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.source-pill {
		text-align: left;
		padding: 10px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.source-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 12px;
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
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.chip-btn.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
		color: var(--td-accent);
	}

	.workflow-box {
		padding: 15px 16px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
		margin-bottom: 16px;
	}

	.workflow-head {
		font-size: 11px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.workflow-steps,
	.workflow-goal {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.55;
		color: var(--td-ink);
	}

	.workflow-goal {
		margin-top: 8px;
		color: var(--td-ink-secondary);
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

	.ok-text {
		color: #15803d;
		font-weight: 600;
	}

	.warn-text {
		color: #b45309;
		font-weight: 600;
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
		.kpi-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
