<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type WorkflowId = 'figma' | 'illustrator' | 'inkscape' | 'realestate';
	type SheetId = 'letter' | 'tabloid' | 'arch_d';
	type ScaleId = 'quarter' | 'three-sixteenth' | 'eighth' | 'metric-50' | 'metric-100';

	interface WorkflowSpec {
		id: WorkflowId;
		name: string;
		note: string;
		tip: string;
		keepLayers: string[];
		hideLayers: string[];
	}

	interface SheetPreset {
		id: SheetId;
		name: string;
		physicalSize: string;
		widthPx: number;
		heightPx: number;
		aspectRatio: string;
	}

	interface ScaleSpec {
		id: ScaleId;
		label: string;
		ratio: string;
	}

	const ALL_SVG_LAYERS = [
		{ id: '#layer-rooms', desc: 'Closed room polygon fills' },
		{ id: '#layer-fixtures', desc: 'Furniture, appliances & stairs (non-scaling-stroke)' },
		{ id: '#layer-walls', desc: 'Exterior & interior mitered wall polygons' },
		{ id: '#layer-openings', desc: 'Door swings, arcs, and window glazing' },
		{ id: '#layer-room-labels', desc: 'Room titles and calculated areas' },
		{ id: '#layer-dimensions', desc: 'Exterior & interior dimension chains' },
		{ id: '#layer-annotations', desc: 'Callouts and custom plan notes' },
		{ id: '#scale-bar', desc: 'Graphic architectural scale bar' },
		{ id: '#north-arrow', desc: 'Compass north indicator' },
		{ id: '#title-block', desc: 'Right-hand ANSI title block & sheet metadata' }
	];

	const WORKFLOWS: WorkflowSpec[] = [
		{
			id: 'figma',
			name: 'Figma / Web Embed',
			note: 'Interactive UI, docs & inline <svg>',
			tip: 'Paste the .SVG directly onto a Figma frame or inline in HTML. Toggle #title-block and #layer-dimensions off in the Layers panel for a clean UI map, or bind CSS hover states to #layer-rooms.',
			keepLayers: [
				'#layer-rooms',
				'#layer-fixtures',
				'#layer-walls',
				'#layer-openings',
				'#layer-room-labels',
				'#north-arrow'
			],
			hideLayers: ['#layer-dimensions', '#layer-annotations', '#scale-bar', '#title-block']
		},
		{
			id: 'illustrator',
			name: 'Adobe Illustrator / Print',
			note: 'Brochures, CMYK boards & editorial',
			tip: 'Open in Illustrator to see all 10 semantic <g> groups preserved in the Layers panel. Recolor #layer-rooms with brand swatches while keeping #layer-walls and #title-block crisp at any print DPI.',
			keepLayers: [
				'#layer-rooms',
				'#layer-fixtures',
				'#layer-walls',
				'#layer-openings',
				'#layer-room-labels',
				'#layer-dimensions',
				'#layer-annotations',
				'#scale-bar',
				'#north-arrow',
				'#title-block'
			],
			hideLayers: []
		},
		{
			id: 'inkscape',
			name: 'Inkscape / Laser Engraving',
			note: 'Glowforge, xTool, LightBurn & CNC',
			tip: 'Hide #layer-rooms fills, #layer-dimensions, and #title-block so your laser cutter only scores #layer-walls, #layer-openings, and #layer-fixtures with clean single-pass vector paths.',
			keepLayers: ['#layer-walls', '#layer-openings', '#layer-fixtures'],
			hideLayers: [
				'#layer-rooms',
				'#layer-room-labels',
				'#layer-dimensions',
				'#layer-annotations',
				'#scale-bar',
				'#north-arrow',
				'#title-block'
			]
		},
		{
			id: 'realestate',
			name: 'Real Estate Marketing Card',
			note: 'MLS listings, flyers & Zillow cards',
			tip: 'Keep room polygons, fixtures, walls, openings, room labels, and the north arrow visible while hiding technical dimension chains and the drafting title block for a clean buyer-friendly listing card.',
			keepLayers: [
				'#layer-rooms',
				'#layer-fixtures',
				'#layer-walls',
				'#layer-openings',
				'#layer-room-labels',
				'#scale-bar',
				'#north-arrow'
			],
			hideLayers: ['#layer-dimensions', '#layer-annotations', '#title-block']
		}
	];

	const SHEETS: SheetPreset[] = [
		{
			id: 'letter',
			name: 'Letter',
			physicalSize: '11" x 8.5"',
			widthPx: 1320,
			heightPx: 1020,
			aspectRatio: '1.29 : 1'
		},
		{
			id: 'tabloid',
			name: 'Tabloid / 11x17',
			physicalSize: '17" x 11"',
			widthPx: 1530,
			heightPx: 990,
			aspectRatio: '1.55 : 1'
		},
		{
			id: 'arch_d',
			name: 'Arch D',
			physicalSize: '36" x 24"',
			widthPx: 1620,
			heightPx: 1080,
			aspectRatio: '1.50 : 1'
		}
	];

	const SCALES: ScaleSpec[] = [
		{ id: 'quarter', label: '1/4"=1\'', ratio: '1:48' },
		{ id: 'three-sixteenth', label: '3/16"=1\'', ratio: '1:64' },
		{ id: 'eighth', label: '1/8"=1\'', ratio: '1:96' },
		{ id: 'metric-50', label: '1:50', ratio: '1:50' },
		{ id: 'metric-100', label: '1:100', ratio: '1:100' }
	];

	let workflowId = $state<WorkflowId>('figma');
	let sheetId = $state<SheetId>('tabloid');
	let scaleId = $state<ScaleId>('quarter');

	let selectedWorkflow = $derived(WORKFLOWS.find((w) => w.id === workflowId) ?? WORKFLOWS[0]);
	let selectedSheet = $derived(SHEETS.find((s) => s.id === sheetId) ?? SHEETS[1]);
	let selectedScale = $derived(SCALES.find((s) => s.id === scaleId) ?? SCALES[0]);

	let previewGeom = $derived.by(() => {
		const maxW = 300;
		const ratio = selectedSheet.heightPx / selectedSheet.widthPx;
		const boxW = maxW;
		const boxH = Math.round(maxW * ratio);
		const pad = 10;
		const titleW = selectedWorkflow.keepLayers.includes('#title-block') ? 54 : 0;
		const planX = pad + 6;
		const planY = pad + 6;
		const planW = boxW - pad * 2 - titleW - 12;
		const planH = boxH - pad * 2 - 12;
		return { boxW, boxH, pad, titleW, planX, planY, planW, planH };
	});

	const WORKFLOW_STEPS = [
		{
			num: '01',
			title: 'Draft in 2D, Load a Template, or Import AutoCAD .DXF',
			body: 'Start from any of 14 starter templates, draw walls to exact dimensions, trace an image/PDF (2 free AI traces/24h), or import an existing ASCII .DXF floor plan locally in your browser.'
		},
		{
			num: '02',
			title: 'Pick Sheet Preset & Architectural Scale',
			body: 'Choose Letter (1320x1020), Tabloid 11x17 (1530x990), or Arch D 24x36 (1620x1080) and set your scale (1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, or 1:100) right inside Studio.'
		},
		{
			num: '03',
			title: 'Compile Standalone Semantic Vector .SVG (10 Named <g> Groups)',
			body: 'TrueDraft exports clean standalone XML with #layer-rooms, #layer-fixtures, #layer-walls, #layer-openings, #layer-room-labels, #layer-dimensions, #layer-annotations, #scale-bar, #north-arrow, and #title-block.'
		},
		{
			num: '04',
			title: 'Style in Figma, Illustrator, Inkscape, Affinity, or Embed on Web',
			body: 'Because architectural fixtures use vector-effect="non-scaling-stroke" and semantic group IDs, you can recolor rooms, toggle dimensions, or style interactive web maps with CSS in seconds.'
		}
	];

	const FAQS = [
		{
			q: 'What <svg> dimensions and viewBox presets does TrueDraft CAD export?',
			a: 'TrueDraft exports standalone vector .SVG files sized to Letter (viewBox 0 0 1320 1020), Tabloid 11x17 (viewBox 0 0 1530 990), or Arch D 24x36 (viewBox 0 0 1620 1080), all scaling crisply to any resolution without pixelation.'
		},
		{
			q: 'Are the SVG layers actually grouped for Figma, Adobe Illustrator, and Inkscape?',
			a: 'Yes. Every export organizes geometry into 10 semantic <g> groups: #layer-rooms, #layer-fixtures, #layer-walls, #layer-openings, #layer-room-labels, #layer-dimensions, #layer-annotations, #scale-bar, #north-arrow, and #title-block. They appear as clean named layers when opened in Figma, Illustrator, Inkscape, or Affinity Designer.'
		},
		{
			q: 'Can I convert an AutoCAD .DXF floor plan to .SVG with TrueDraft CAD?',
			a: 'Yes. Import your ASCII .DXF floor plan (R12 to R2018) locally in the browser, toggle AIA layers or edit wall dimensions if needed, and export a clean semantic vector .SVG file.'
		},
		{
			q: 'Why does TrueDraft use vector-effect="non-scaling-stroke" on fixtures?',
			a: 'Architectural symbols like sinks, toilets, beds, and stair treads stay sharp and consistent when zoomed or resized across web embeds, Figma boards, and print layouts instead of turning into blurry thick blobs.'
		},
		{
			q: 'How much does vector .SVG floor plan export cost?',
			a: 'Drafting, loading all 14 templates, importing .DXF, and running 2 free AI traces per 24h are 100% free with zero signup. Clean unwatermarked .SVG (alongside Blueprint PDF, AutoCAD .DXF, 3D .OBJ, 3D-print .STL, 4K PNG, and CSV takeoff) unlocks with a one-time payment of $9 (Single Project Pack), $29 (Pro Lifetime), or $79 (Studio & Contractor, 5 seats), backed by a 14-day refund guarantee.'
		},
		{
			q: 'When should I export Blueprint PDF or AutoCAD .DXF instead of .SVG?',
			a: 'Use .SVG for graphic design, Figma, Illustrator, Inkscape, laser engraving, and web embeds. Use our true-to-scale Blueprint PDF for physical 1/4"=1\' plotting and Sheet A2.0 schedules, and use our 11-layer AIA .DXF when handing off to AutoCAD, Revit, or a licensed architect/engineer.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/dxf-to-svg-floor-plan', label: 'DXF to Layered Vector .SVG' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/image-to-dxf-floor-plan', label: 'Image to AutoCAD .DXF' },
		{ href: '/floor-plan-to-obj', label: 'Floor Plan to 3D .OBJ' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - Floor Plan to Vector .SVG Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/floor-plan-to-svg',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Create and convert 2D floor plans and AutoCAD .DXF files into clean standalone vector .SVG files with 10 semantic <g> layer groups for Figma, Adobe Illustrator, Inkscape, Affinity Designer, and web embeds.',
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
						name: 'Floor Plan to Vector .SVG Converter',
						item: 'https://www.truedraftcad.com/floor-plan-to-svg'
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
	<title>Floor Plan to SVG Converter Online (Clean Layered Vector SVG) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert floor plans, sketches, and .DXF files into clean standalone vector .SVG files with 10 semantic <g> layers for Figma, Illustrator, Inkscape, and web embeds."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/floor-plan-to-svg" />
	<meta
		property="og:title"
		content="Floor Plan to SVG Converter Online (Clean Layered Vector SVG) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Export standalone architectural vector .SVG floor plans with 10 semantic <g> layers (#layer-walls, #layer-rooms, #layer-openings, #title-block) for Figma, Illustrator, and Inkscape."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/floor-plan-to-svg" />
	<meta
		name="twitter:title"
		content="Floor Plan to SVG Converter Online (Clean Layered Vector SVG) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Draft or import .DXF floor plans and export clean 10-layer semantic vector .SVG for Figma, Illustrator, Inkscape, and web embeds. Zero subscription."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Floor Plan to Vector .SVG Converter Online</h1>
			<p class="lead">
				Draft a floor plan from scratch, trace an image, or import an AutoCAD
				<span class="mono">.DXF</span> and export a standalone, clean vector
				<span class="mono">.SVG</span> sized to Letter (<span class="mono">1320x1020</span>),
				Tabloid (<span class="mono">1530x990</span>), or Arch D (<span class="mono">1620x1080</span>).
				TrueDraft CAD writes 10 named semantic <span class="mono">&lt;g&gt;</span> layers and
				<span class="mono">vector-effect="non-scaling-stroke"</span> fixtures so every stroke stays
				razor-sharp in Figma, Adobe Illustrator, Inkscape, Affinity Designer, and responsive web
				embeds.
			</p>
			<div class="hero-actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary btn-lg">
					Open Vector Floor Plan Studio -&gt;
				</a>
				<a href="/studio?action=import-dxf" class="btn btn-lg">Import .DXF to .SVG</a>
			</div>
		</section>

		<!-- INTERACTIVE VECTOR .SVG SHEET, LAYER & DESIGN-TOOL PLANNER -->
		<section class="section">
			<h2>Vector .SVG Sheet, Layer &amp; Design-Tool Planner</h2>
			<p class="section-sub">
				Pick your destination design tool, sheet preset, and architectural scale to inspect the exact
				<span class="mono">&lt;svg viewBox&gt;</span>, physical sheet proportions, and recommended
				layer toggle workflow across TrueDraft CAD's 10 semantic
				<span class="mono">#layer-*</span> groups.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Destination Workflow</span>
						<div class="option-grid" role="radiogroup" aria-label="Destination workflow">
							{#each WORKFLOWS as wf}
								<button
									type="button"
									class="option-pill"
									class:active={workflowId === wf.id}
									onclick={() => (workflowId = wf.id)}
								>
									<span class="pill-title">{wf.name}</span>
									<span class="pill-note mono">{wf.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">SVG Sheet Preset</span>
						<div class="chip-row" role="radiogroup" aria-label="SVG sheet preset">
							{#each SHEETS as sh}
								<button
									type="button"
									class="chip-btn mono"
									class:active={sheetId === sh.id}
									onclick={() => (sheetId = sh.id)}
								>
									{sh.name} ({sh.widthPx}x{sh.heightPx})
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Architectural Scale</span>
						<div class="chip-row" role="radiogroup" aria-label="Architectural scale">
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

					<!-- Miniature Proportional SVG Viewport Diagram -->
					<div class="diagram-box mt-field">
						<div class="diagram-head mono">
							<span>PROPORTIONAL &lt;SVG&gt; SHEET FRAME</span>
							<span>{selectedSheet.physicalSize} · {selectedScale.label}</span>
						</div>
						<div class="diagram-stage">
							<svg
								viewBox="0 0 {previewGeom.boxW} {previewGeom.boxH}"
								width={previewGeom.boxW}
								height={previewGeom.boxH}
								class="sheet-preview-svg"
								role="img"
								aria-label="Proportional SVG sheet layout diagram for {selectedSheet.name} at {selectedScale.label}"
							>
								<rect
									x="1"
									y="1"
									width={previewGeom.boxW - 2}
									height={previewGeom.boxH - 2}
									fill="#ffffff"
									stroke="#111418"
									stroke-width="1.2"
								/>
								<rect
									x={previewGeom.pad}
									y={previewGeom.pad}
									width={previewGeom.boxW - previewGeom.pad * 2}
									height={previewGeom.boxH - previewGeom.pad * 2}
									fill="none"
									stroke="#1d4ed8"
									stroke-width="0.9"
								/>
								<!-- Conceptual plan rooms inside viewport -->
								<rect
									x={previewGeom.planX + 12}
									y={previewGeom.planY + 14}
									width={Math.max(60, previewGeom.planW - 24)}
									height={Math.max(44, previewGeom.planH - 28)}
									fill={selectedWorkflow.keepLayers.includes('#layer-rooms') ? '#f1f5f9' : 'none'}
									stroke="#111418"
									stroke-width="1.6"
								/>
								<line
									x1={previewGeom.planX + 12 + Math.max(60, previewGeom.planW - 24) * 0.52}
									y1={previewGeom.planY + 14}
									x2={previewGeom.planX + 12 + Math.max(60, previewGeom.planW - 24) * 0.52}
									y2={previewGeom.planY + 14 + Math.max(44, previewGeom.planH - 28)}
									stroke="#111418"
									stroke-width="1.1"
								/>
								<line
									x1={previewGeom.planX + 12}
									y1={previewGeom.planY + 14 + Math.max(44, previewGeom.planH - 28) * 0.55}
									x2={previewGeom.planX + 12 + Math.max(60, previewGeom.planW - 24) * 0.52}
									y2={previewGeom.planY + 14 + Math.max(44, previewGeom.planH - 28) * 0.55}
									stroke="#111418"
									stroke-width="1.1"
								/>
								{#if selectedWorkflow.keepLayers.includes('#layer-dimensions')}
									<line
										x1={previewGeom.planX + 12}
										y1={previewGeom.planY + 7}
										x2={previewGeom.planX + 12 + Math.max(60, previewGeom.planW - 24)}
										y2={previewGeom.planY + 7}
										stroke="#1d4ed8"
										stroke-width="0.7"
										stroke-dasharray="2 2"
									/>
								{/if}
								{#if previewGeom.titleW > 0}
									<rect
										x={previewGeom.boxW - previewGeom.pad - previewGeom.titleW}
										y={previewGeom.pad}
										width={previewGeom.titleW}
										height={previewGeom.boxH - previewGeom.pad * 2}
										fill="#f7f7f5"
										stroke="#111418"
										stroke-width="0.9"
									/>
									<text
										x={previewGeom.boxW - previewGeom.pad - previewGeom.titleW / 2}
										y={previewGeom.boxH / 2}
										text-anchor="middle"
										font-size="7"
										font-family="JetBrains Mono, monospace"
										fill="#525b66"
									>
										TITLE
									</text>
								{/if}
							</svg>
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="verdict-banner verdict-ok">
						<div class="verdict-head">
							<span class="verdict-badge mono">{selectedWorkflow.name.toUpperCase()}</span>
							<span class="verdict-meta mono">
								{selectedWorkflow.keepLayers.length} / 10 Layers Recommended ON
							</span>
						</div>
						<p class="verdict-text">{selectedWorkflow.tip}</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Exact &lt;svg viewBox&gt;</span>
							<span class="kpi-val mono">
								0 0 {selectedSheet.widthPx} {selectedSheet.heightPx}
							</span>
							<span class="kpi-sub mono">Aspect ratio {selectedSheet.aspectRatio}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Physical Sheet &amp; Scale</span>
							<span class="kpi-val mono">{selectedSheet.physicalSize}</span>
							<span class="kpi-sub mono">Scale {selectedScale.label} ({selectedScale.ratio})</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Stroke Precision</span>
							<span class="kpi-val mono">non-scaling-stroke</span>
							<span class="kpi-sub">Crisp architectural fixtures at any zoom</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Semantic Group Count</span>
							<span class="kpi-val mono">10 Named &lt;g&gt; IDs</span>
							<span class="kpi-sub">Clean layer tree in Figma, AI &amp; Inkscape</span>
						</div>
					</div>

					<div class="layer-box">
						<div class="layer-box-title mono">
							RECOMMENDED LAYER TOGGLES FOR {selectedWorkflow.name.toUpperCase()} (svg.ts)
						</div>
						<div class="layer-chips">
							{#each ALL_SVG_LAYERS as layer}
								{@const keep = selectedWorkflow.keepLayers.includes(layer.id)}
								<span
									class="layer-chip mono"
									class:layer-on={keep}
									class:layer-off={!keep}
									title="{layer.desc} ({keep ? 'Keep ON' : 'Optional: Hide'})"
								>
									{keep ? 'ON' : 'HIDE'} · {layer.id}
								</span>
							{/each}
						</div>
					</div>

					<div class="result-cta-row">
						<a href="/studio?template=craftsman-2br" class="btn btn-primary">
							Open Vector Floor Plan Studio -&gt;
						</a>
						<a href="/studio?action=import-dxf" class="btn">Import .DXF to .SVG</a>
					</div>
				</div>
			</div>
		</section>

		<!-- TECHNICAL BREAKDOWN TABLE -->
		<section class="section">
			<h2>Why Semantic CAD .SVG Beats Flattened PDF-to-SVG Dumps</h2>
			<p class="section-sub">
				Converting a printed PDF to SVG usually produces thousands of unnamed clipping masks and
				outlined text glyphs. TrueDraft compiles directly from our parametric CAD model into clean,
				human-readable SVG markup.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Feature</th>
							<th>TrueDraft CAD Native .SVG</th>
							<th>Flattened PDF-to-SVG Converter</th>
							<th>Raster PNG / JPG</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>Layer Structure</strong></td>
							<td>10 semantic <span class="mono">&lt;g id="..."&gt;</span> groups</td>
							<td>Deeply nested unnamed <span class="mono">&lt;g&gt;</span> &amp; clipPaths</td>
							<td>Single flat bitmap image</td>
						</tr>
						<tr>
							<td><strong>Room Polygons</strong></td>
							<td>Closed clickable fills in <span class="mono">#layer-rooms</span></td>
							<td>Fragmented line strokes, no closed room fills</td>
							<td>Pixels only (no DOM selection)</td>
						</tr>
						<tr>
							<td><strong>Text &amp; Room Labels</strong></td>
							<td>Editable <span class="mono">&lt;text&gt;</span> nodes in <span class="mono">#layer-room-labels</span></td>
							<td>Often converted to uneditable glyph paths</td>
							<td>Fixed raster pixels</td>
						</tr>
						<tr>
							<td><strong>Zoom &amp; Print Crispness</strong></td>
							<td>Infinite vector + <span class="mono">non-scaling-stroke</span></td>
							<td>Vector, but heavy stroke weight drift</td>
							<td>Blurs when scaled up</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- STEP-BY-STEP WORKFLOW -->
		<section class="section">
			<h2>How to Export a Layered Floor Plan .SVG</h2>
			<p class="section-sub">
				Draft or import your architectural layout in the browser and download a clean vector sheet
				ready for design tools or the web.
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

			<div class="note-card">
				<h3>When to Export AutoCAD .DXF or Blueprint PDF Instead</h3>
				<p>
					<strong>Sending drawings to a CAD technician, architect, or builder?</strong> Export our
					11-layer AIA <a href="/floor-plan-to-dxf">AutoCAD R12 .DXF</a> so they have exact real-world
					CAD coordinates, or generate a true-to-scale
					<a href="/free-blueprint-maker">Vector Blueprint PDF</a> (Sheet A1.0 + Sheet A2.0 Door,
					Window &amp; Material Schedules) for plotting on 11x17 or Arch D 24x36 paper. TrueDraft CAD
					is intended for conceptual planning and drafting: verify all dimensions on site, and note
					that building permits may require a licensed architect or engineer stamp.
				</p>
			</div>
		</section>

		<!-- PRICING & TRANSPARENCY -->
		<section class="section">
			<h2>One-Time Pricing (Zero Subscriptions)</h2>
			<p class="section-sub">
				Draft and preview unlimited plans in your browser for free with zero signup. Unlock clean
				vector <span class="mono">.SVG</span> plus every CAD and 3D format with a single one-time
				payment. Open source under <a href="/open-source">GNU AGPL-3.0</a> with a
				<a href="/refunds">14-day money-back guarantee</a>.
			</p>
			<div class="pricing-strip">
				<div class="price-tile">
					<div class="price-name">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>Zero signup, 14 templates, 2 free AI traces/24h, .DXF import, watermarked Proof PDF, and .truedraft.json backup.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Single Project Pack</div>
					<div class="price-val mono">$9 once</div>
					<p>Clean vector .SVG, Blueprint PDF, AutoCAD .DXF, 3D .OBJ, 3D-print .STL, 4K PNG, CSV takeoff, and 5 AI traces.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Pro Lifetime</div>
					<div class="price-val mono">$29 once</div>
					<p>Unlimited projects forever, multi-story exports, 25 AI traces, custom title blocks, cloud save, and commercial use.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Studio &amp; Contractor</div>
					<div class="price-val mono">$79 once</div>
					<p>5 team seats, 100+ AI traces (up to 500 fair use), custom firm branding, and unlimited client vector/CAD exports.</p>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Floor Plan Drafting & Tracing to Vector Exports and AutoCAD .DXF"
				subheading="See TrueDraft CAD turn a floor plan into clean parametric walls, live 3D cutaway, and production vector blueprint, .SVG, and AutoCAD .DXF deliverables."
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
			<h2>Related Vector &amp; CAD Converters</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} -&gt;</a>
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

	.option-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.option-pill {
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

	.option-pill.active {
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

	.diagram-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
	}

	.diagram-head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px;
		font-size: 11px;
		font-weight: 700;
		color: var(--td-ink-secondary);
		margin-bottom: 10px;
	}

	.diagram-stage {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 4px 0;
	}

	.sheet-preview-svg {
		max-width: 100%;
		height: auto;
		display: block;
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
		background: #dcfce7;
		color: #166534;
	}

	.verdict-meta {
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

	.layer-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		margin-bottom: 16px;
	}

	.layer-box-title {
		font-size: 11px;
		font-weight: 700;
		color: var(--td-ink-secondary);
		margin-bottom: 8px;
	}

	.layer-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.layer-chip {
		font-size: 11.5px;
		font-weight: 600;
		padding: 3px 8px;
		border: 1px solid var(--td-line);
		border-radius: 3px;
	}

	.layer-on {
		background: var(--td-accent-soft);
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	.layer-off {
		background: var(--td-surface);
		color: var(--td-ink-secondary);
		opacity: 0.72;
	}

	.result-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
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

	.note-card a {
		color: var(--td-accent);
		text-decoration: underline;
	}

	.pricing-strip {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}

	.price-tile {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 16px 18px;
	}

	.price-name {
		font-size: 14px;
		font-weight: 600;
		color: var(--td-ink);
		margin-bottom: 4px;
	}

	.price-val {
		font-size: 20px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.price-tile p {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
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
		.pricing-strip {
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
		.option-grid,
		.pricing-strip {
			grid-template-columns: 1fr;
		}
	}
</style>
