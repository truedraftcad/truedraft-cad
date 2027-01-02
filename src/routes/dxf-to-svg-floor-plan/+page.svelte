<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type SourceCadId = 'autocad' | 'qcad' | 'librecad' | 'draftsight' | 'revit';
	type TargetToolId = 'figma' | 'illustrator' | 'inkscape' | 'laser';
	type SheetId = 'letter' | 'tabloid' | 'arch_d';

	interface SourceCadSpec {
		id: SourceCadId;
		label: string;
		exportNote: string;
	}

	interface TargetToolSpec {
		id: TargetToolId;
		label: string;
		tip: string;
		recommendedLayers: string[];
	}

	interface SheetSpec {
		id: SheetId;
		label: string;
		physical: string;
		widthPx: number;
		heightPx: number;
	}

	interface SvgLayerSpec {
		id: string;
		label: string;
		desc: string;
	}

	// Exact 10 semantic <g id="..."> groups from src/lib/exporters/svg.ts
	const SVG_LAYERS: SvgLayerSpec[] = [
		{ id: 'layer-rooms', label: '#layer-rooms', desc: 'Closed room polygon fills' },
		{ id: 'layer-fixtures', label: '#layer-fixtures', desc: 'Fixtures & stairs (non-scaling-stroke)' },
		{ id: 'layer-walls', label: '#layer-walls', desc: 'Mitered exterior & interior wall fills' },
		{ id: 'layer-openings', label: '#layer-openings', desc: 'Clean cutouts & signed door swing arcs' },
		{ id: 'layer-room-labels', label: '#layer-room-labels', desc: 'XML-safe room titles & sq ft labels' },
		{ id: 'layer-dimensions', label: '#layer-dimensions', desc: 'Exterior & interior dimension chains' },
		{ id: 'layer-annotations', label: '#layer-annotations', desc: 'Callouts and plan notes' },
		{ id: 'scale-bar', label: '#scale-bar', desc: 'Graphic architectural scale bar' },
		{ id: 'north-arrow', label: '#north-arrow', desc: 'Compass north indicator' },
		{ id: 'title-block', label: '#title-block', desc: 'Right-hand ANSI title block & sheet info' }
	];

	const SOURCE_CADS: SourceCadSpec[] = [
		{
			id: 'autocad',
			label: 'AutoCAD / LT',
			exportNote: 'Save As AutoCAD R12/LT2 or R2018 ASCII .DXF. TrueDraft expands INSERT blocks and reads $INSUNITS.'
		},
		{
			id: 'qcad',
			label: 'QCAD',
			exportNote: 'Save natively as ASCII .DXF. Double-line walls on A-WALL or WALLS layers collapse automatically.'
		},
		{
			id: 'librecad',
			label: 'LibreCAD',
			exportNote: 'LibreCAD writes ASCII .DXF natively. TrueDraft closes <= 0.32 m T-junction and <= 0.28 m L-corner gaps.'
		},
		{
			id: 'draftsight',
			label: 'DraftSight',
			exportNote: 'Export as ASCII .DXF R12-R2018. Non-wall annotation/hatch layers are filtered automatically.'
		},
		{
			id: 'revit',
			label: 'Revit DXF Export',
			exportNote: 'Export floor plan view to ASCII .DXF. Toggle AIA layers live before generating your semantic .SVG.'
		}
	];

	const TARGET_TOOLS: TargetToolSpec[] = [
		{
			id: 'figma',
			label: 'Figma',
			tip: 'Drop the .SVG straight onto a Figma frame. Every <g id="..."> becomes a clean named folder so you can toggle #title-block or style #layer-rooms fills in one click.',
			recommendedLayers: [
				'layer-rooms',
				'layer-fixtures',
				'layer-walls',
				'layer-openings',
				'layer-room-labels',
				'north-arrow'
			]
		},
		{
			id: 'illustrator',
			label: 'Adobe Illustrator',
			tip: 'All 10 semantic <g> groups open as top-level sublayers in the Illustrator Layers panel with crisp mitered walls and editable <text> nodes for brochures and boards.',
			recommendedLayers: [
				'layer-rooms',
				'layer-fixtures',
				'layer-walls',
				'layer-openings',
				'layer-room-labels',
				'layer-dimensions',
				'layer-annotations',
				'scale-bar',
				'north-arrow',
				'title-block'
			]
		},
		{
			id: 'inkscape',
			label: 'Inkscape',
			tip: 'Open in Inkscape Objects/Layers panel with zero exploded hatch clutter. Edit XML-safe room labels or convert strokes cleanly for print and web.',
			recommendedLayers: [
				'layer-rooms',
				'layer-fixtures',
				'layer-walls',
				'layer-openings',
				'layer-room-labels',
				'layer-dimensions',
				'scale-bar',
				'north-arrow'
			]
		},
		{
			id: 'laser',
			label: 'Laser Cutter / LightBurn',
			tip: 'Keep #layer-walls, #layer-openings, and #layer-fixtures enabled while hiding #layer-rooms fills and #title-block for clean single-pass scoring and cutting.',
			recommendedLayers: ['layer-walls', 'layer-openings', 'layer-fixtures']
		}
	];

	// Exact verified dimensions from defaultDimensionsForSheet() in src/lib/exporters/svg.ts
	const SHEETS: SheetSpec[] = [
		{ id: 'letter', label: 'Letter', physical: '11 x 8.5 in', widthPx: 1320, heightPx: 1020 },
		{ id: 'tabloid', label: 'Tabloid', physical: '17 x 11 in', widthPx: 1530, heightPx: 990 },
		{ id: 'arch_d', label: 'ARCH D', physical: '36 x 24 in', widthPx: 1620, heightPx: 1080 }
	];

	let sourceCadId = $state<SourceCadId>('autocad');
	let targetToolId = $state<TargetToolId>('figma');
	let sheetId = $state<SheetId>('tabloid');
	let enabledLayers = $state<Record<string, boolean>>({
		'layer-rooms': true,
		'layer-fixtures': true,
		'layer-walls': true,
		'layer-openings': true,
		'layer-room-labels': true,
		'layer-dimensions': false,
		'layer-annotations': false,
		'scale-bar': false,
		'north-arrow': true,
		'title-block': false
	});

	function selectTargetTool(id: TargetToolId): void {
		targetToolId = id;
		const spec = TARGET_TOOLS.find((t) => t.id === id);
		if (!spec) return;
		const next: Record<string, boolean> = {};
		for (const layer of SVG_LAYERS) {
			next[layer.id] = spec.recommendedLayers.includes(layer.id);
		}
		enabledLayers = next;
	}

	function toggleLayer(id: string): void {
		enabledLayers = { ...enabledLayers, [id]: !enabledLayers[id] };
	}

	let sourceCad = $derived(
		SOURCE_CADS.find((c) => c.id === sourceCadId) ?? SOURCE_CADS[0]
	);
	let targetTool = $derived(
		TARGET_TOOLS.find((t) => t.id === targetToolId) ?? TARGET_TOOLS[0]
	);
	let sheet = $derived(SHEETS.find((s) => s.id === sheetId) ?? SHEETS[1]);

	let activeLayerCount = $derived(
		SVG_LAYERS.filter((l) => enabledLayers[l.id]).length
	);

	const WHY_FAILS_ROWS = [
		{
			aspect: 'Wall Geometry',
			raw: 'Hundreds of unlinked double-line segments that cannot be filled or recolored',
			truedraft: 'Collapsed wall centerlines compiled into clean mitered #layer-walls polygons'
		},
		{
			aspect: 'Layer Organization',
			raw: 'Flat list of unnamed <path> and <line> tags with exploded hatch strokes',
			truedraft: '10 semantic <g id="..."> groups ready for Figma, Illustrator & Inkscape'
		},
		{
			aspect: 'Door Openings & Swings',
			raw: 'Broken line gaps and reversed/backwards CAD arc sweep flags',
			truedraft: 'Bridged 0.60 m to 1.15 m doorways + signed cross-product door swing arcs'
		},
		{
			aspect: 'Room Labels & Text',
			raw: 'SHX stroke glyphs or unescaped text characters that break XML parsers',
			truedraft: 'Centered AutoCAD TEXT mapped to XML-safe <text> nodes in #layer-room-labels'
		}
	];

	const FAQS = [
		{
			q: 'How does TrueDraft CAD convert an AutoCAD .DXF floor plan to a layered .SVG?',
			a: 'TrueDraft CAD parses your ASCII .DXF (R12 to R2018) locally in the browser, runs our geometric wall reconstruction (double-line collapse, T-junction and L-corner gap closure, doorway bridging), and compiles a standalone XML .SVG organized into 10 semantic <g id="..."> layers.'
		},
		{
			q: 'What are the exact 10 semantic <g> layers exported in every .SVG?',
			a: 'Every .SVG export includes #layer-rooms, #layer-fixtures, #layer-walls, #layer-openings, #layer-room-labels, #layer-dimensions, #layer-annotations, #scale-bar, #north-arrow, and #title-block.'
		},
		{
			q: 'What sheet sizes and viewBox dimensions does the .SVG exporter produce?',
			a: 'TrueDraft CAD exports exact viewBox presets matching src/lib/exporters/svg.ts: Letter (1320x1020), Tabloid 11x17 (1530x990), and ARCH D 24x36 (1620x1080), all scaling cleanly to any print or screen resolution.'
		},
		{
			q: 'Will the exported .SVG keep editable layers in Figma, Adobe Illustrator, and Inkscape?',
			a: 'Yes. Because every architectural category is wrapped in a named <g id="..."> group and fixtures use vector-effect="non-scaling-stroke", you can toggle dimensions, hide the title block, or recolor rooms in seconds.'
		},
		{
			q: 'Does TrueDraft CAD upload my .DXF file to a remote server?',
			a: 'No. Both the DXF importer (dxfImport.ts) and the SVG compiler (svg.ts) run 100% locally in your browser in pure TypeScript with zero server uploads.'
		},
		{
			q: 'How much does DXF-to-SVG conversion cost?',
			a: 'Importing your .DXF, filtering AIA layers, editing walls, and previewing your blueprint sheet are 100% free with zero signup. Clean unwatermarked .SVG (plus scaled Blueprint PDF, AIA .DXF, 3D .OBJ, 3D-print .STL, and .CSV takeoff) unlocks once for $9 (Single Project Pack), $29 (Pro Lifetime), or $79 (Studio & Contractor, 5 seats), with a 14-day refund guarantee.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/floor-plan-to-svg', label: 'Floor Plan to Vector .SVG Spec' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/dxf-to-stl-floor-plan', label: 'DXF to 3D Print .STL' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to Live 3D Floor Plan' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/pdf-floor-plan-to-stl', label: 'PDF Floor Plan to 3D Print .STL' },
		{ href: '/templates', label: '14 Starter Floor Plan Templates' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - DXF to SVG Floor Plan Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/dxf-to-svg-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert AutoCAD ASCII .DXF floor plans locally in your browser into clean layered vector .SVG sheets (Letter 1320x1020, Tabloid 1530x990, ARCH D 1620x1080) with 10 semantic <g id="..."> layers for Figma, Adobe Illustrator, Inkscape, and LightBurn.',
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
						name: 'DXF to SVG Floor Plan Converter',
						item: 'https://www.truedraftcad.com/dxf-to-svg-floor-plan'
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
	<title>DXF to SVG Floor Plan Converter (Layered Vector SVG for Figma &amp; Illustrator) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert AutoCAD .DXF floor plans into clean layered vector .SVG files with 10 semantic <g> groups for Figma, Adobe Illustrator, Inkscape, and LightBurn. 100% browser-local DXF import."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/dxf-to-svg-floor-plan" />
	<meta
		property="og:title"
		content="DXF to SVG Floor Plan Converter (Layered Vector SVG for Figma & Illustrator) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Import ASCII .DXF floor plans locally in your browser and export clean 10-layer semantic vector .SVG sheets (Letter, Tabloid, ARCH D) with mitered walls and signed door arcs."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/dxf-to-svg-floor-plan" />
	<meta
		name="twitter:title"
		content="DXF to SVG Floor Plan Converter (Layered Vector SVG for Figma & Illustrator) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert AutoCAD .DXF floor plans into clean 10-layer semantic .SVG for Figma, Illustrator, Inkscape, and LightBurn. Zero subscription."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>DXF to SVG Floor Plan Converter</h1>
			<p class="lead">
				Convert AutoCAD ASCII <span class="mono">.DXF</span> floor plans into clean, layered vector
				<span class="mono">.SVG</span> sheets built for Figma, Adobe Illustrator, Inkscape, and
				LightBurn. TrueDraft CAD reconstructs mitered walls, closed room polygons, signed door swing
				arcs, and 10 semantic <span class="mono">&lt;g id="..."&gt;</span> groups 100% locally in
				your browser.
			</p>
			<div class="hero-actions">
				<a href="/studio?modal=dxf" class="btn btn-primary btn-lg">
					Import .DXF &amp; Export Layered .SVG →
				</a>
				<a href="/floor-plan-to-svg" class="btn btn-lg">Explore Layered Blueprint .SVG Spec</a>
			</div>
		</section>

		<!-- INTERACTIVE DXF-TO-SVG SHEET & SEMANTIC LAYER PLANNER -->
		<section class="section">
			<h2>DXF-to-SVG Sheet &amp; Semantic Layer Planner</h2>
			<p class="section-sub">
				Pick your source CAD application, target vector tool, and sheet preset
				(<span class="mono">Letter 1320x1020</span>, <span class="mono">Tabloid 1530x990</span>, or
				<span class="mono">ARCH D 1620x1080</span>) to preview the exact 10 semantic
				<span class="mono">&lt;g id="..."&gt;</span> groups compiled by
				<span class="mono">svg.ts</span>.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source CAD Application</span>
						<div class="chip-row" role="radiogroup" aria-label="Source CAD application">
							{#each SOURCE_CADS as cad}
								<button
									type="button"
									class="chip-btn"
									class:active={sourceCadId === cad.id}
									onclick={() => (sourceCadId = cad.id)}
								>
									{cad.label}
								</button>
							{/each}
						</div>
						<span class="field-hint">{sourceCad.exportNote}</span>
					</div>

					<div class="field mt-field">
						<span class="field-label">Target Vector Tool</span>
						<div class="chip-row" role="radiogroup" aria-label="Target vector tool">
							{#each TARGET_TOOLS as tool}
								<button
									type="button"
									class="chip-btn"
									class:active={targetToolId === tool.id}
									onclick={() => selectTargetTool(tool.id)}
								>
									{tool.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Sheet Preset (Exact svg.ts ViewBox)</span>
						<div class="chip-row" role="radiogroup" aria-label="Sheet preset">
							{#each SHEETS as s}
								<button
									type="button"
									class="chip-btn mono"
									class:active={sheetId === s.id}
									onclick={() => (sheetId = s.id)}
								>
									{s.label} ({s.widthPx}x{s.heightPx})
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Toggle Semantic &lt;g&gt; Layers ({activeLayerCount} / 10 active)</span>
						<div class="layer-toggle-grid">
							{#each SVG_LAYERS as layer}
								<button
									type="button"
									class="layer-toggle"
									class:active={enabledLayers[layer.id]}
									onclick={() => toggleLayer(layer.id)}
									aria-pressed={enabledLayers[layer.id]}
								>
									<span class="layer-id mono">{layer.label}</span>
									<span class="layer-desc">{layer.desc}</span>
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="spec-banner">
						<div class="spec-head">
							<span class="spec-badge mono">
								viewBox="0 0 {sheet.widthPx} {sheet.heightPx}"
							</span>
							<span class="spec-meta mono">{sheet.label} · {sheet.physical}</span>
						</div>
						<p class="spec-tip">
							<strong>{targetTool.label} Workflow:</strong> {targetTool.tip}
						</p>
					</div>

					<!-- Live interactive SVG layer preview -->
					<div class="svg-preview-frame">
						<svg
							viewBox="0 0 420 260"
							class="preview-svg"
							role="img"
							aria-label="Interactive semantic SVG layer structure preview"
						>
							<rect x="8" y="8" width="404" height="244" fill="#ffffff" stroke="#dcdfe4" stroke-width="1" />
							<rect x="14" y="14" width="392" height="232" fill="none" stroke="#111418" stroke-width="1" />

							{#if enabledLayers['title-block']}
								<g>
									<rect x="326" y="14" width="80" height="232" fill="#f7f7f5" stroke="#111418" stroke-width="1" />
									<line x1="326" y1="184" x2="406" y2="184" stroke="#dcdfe4" stroke-width="1" />
									<text x="334" y="202" font-size="7.5" font-family="monospace" fill="#111418">TRUEDRAFT CAD</text>
									<text x="334" y="216" font-size="6.5" font-family="monospace" fill="#525b66">{sheet.label.toUpperCase()} {sheet.widthPx}x{sheet.heightPx}</text>
									<text x="334" y="232" font-size="6.5" font-family="monospace" fill="#1d4ed8">SHEET A1.0</text>
								</g>
							{/if}

							{#if enabledLayers['layer-rooms']}
								<g>
									<rect x="64" y="54" width="120" height="126" fill="#eff6ff" />
									<rect x="184" y="54" width="106" height="72" fill="#f7f7f5" />
									<rect x="184" y="126" width="106" height="54" fill="#f1f5f9" />
								</g>
							{/if}

							{#if enabledLayers['layer-fixtures']}
								<g stroke="#525b66" stroke-width="1" fill="none">
									<rect x="74" y="64" width="34" height="22" />
									<rect x="196" y="64" width="36" height="16" />
									<rect x="242" y="138" width="34" height="28" />
								</g>
							{/if}

							{#if enabledLayers['layer-walls']}
								<g fill="none" stroke="#111418" stroke-width="4.5" stroke-linejoin="miter">
									<rect x="64" y="54" width="226" height="126" />
									<line x1="184" y1="54" x2="184" y2="180" stroke-width="3" />
									<line x1="184" y1="126" x2="290" y2="126" stroke-width="3" />
								</g>
							{/if}

							{#if enabledLayers['layer-openings']}
								<g>
									<!-- Front door cutout + signed arc -->
									<line x1="108" y1="180" x2="132" y2="180" stroke="#ffffff" stroke-width="5.5" />
									<line x1="108" y1="180" x2="108" y2="156" stroke="#1d4ed8" stroke-width="1.3" />
									<path d="M 108 156 A 24 24 0 0 1 132 180" fill="none" stroke="#1d4ed8" stroke-width="1" stroke-dasharray="3 2" />
									<!-- Interior door -->
									<line x1="184" y1="92" x2="184" y2="112" stroke="#ffffff" stroke-width="4" />
									<path d="M 184 92 A 20 20 0 0 1 204 112" fill="none" stroke="#1d4ed8" stroke-width="1" />
									<!-- Glazing window -->
									<line x1="104" y1="54" x2="150" y2="54" stroke="#ffffff" stroke-width="5.5" />
									<line x1="104" y1="54" x2="150" y2="54" stroke="#1d4ed8" stroke-width="1.6" />
								</g>
							{/if}

							{#if enabledLayers['layer-room-labels']}
								<g font-family="monospace" text-anchor="middle" fill="#111418">
									<text x="124" y="118" font-size="8" font-weight="700">LIVING ROOM</text>
									<text x="124" y="129" font-size="7" fill="#525b66">288 SQ FT</text>
									<text x="237" y="96" font-size="7.5" font-weight="700">KITCHEN</text>
									<text x="237" y="156" font-size="7.5" font-weight="700">BATH</text>
								</g>
							{/if}

							{#if enabledLayers['layer-dimensions']}
								<g stroke="#525b66" stroke-width="0.8" fill="#525b66" font-family="monospace" font-size="7">
									<line x1="64" y1="36" x2="290" y2="36" />
									<line x1="64" y1="32" x2="64" y2="42" />
									<line x1="290" y1="32" x2="290" y2="42" />
									<text x="177" y="32" text-anchor="middle">38'-0"</text>
									<line x1="44" y1="54" x2="44" y2="180" />
									<text x="38" y="120" text-anchor="end">22'-0"</text>
								</g>
							{/if}

							{#if enabledLayers['layer-annotations']}
								<g font-family="monospace" font-size="6.5" fill="#1d4ed8">
									<text x="200" y="198">NOTE: EXISTING 2x6 EXT WALL</text>
								</g>
							{/if}

							{#if enabledLayers['scale-bar']}
								<g>
									<rect x="64" y="214" width="32" height="5" fill="#111418" />
									<rect x="96" y="214" width="32" height="5" fill="#ffffff" stroke="#111418" stroke-width="0.8" />
									<text x="64" y="230" font-size="6.5" font-family="monospace" fill="#525b66">0   4'   8'</text>
								</g>
							{/if}

							{#if enabledLayers['north-arrow']}
								<g transform="translate(284, 218)">
									<circle cx="0" cy="0" r="9" fill="none" stroke="#111418" stroke-width="0.9" />
									<polygon points="0,-7 3,3 0,1 -3,3" fill="#111418" />
									<text x="0" y="-11" text-anchor="middle" font-size="6.5" font-family="monospace" fill="#111418">N</text>
								</g>
							{/if}
						</svg>
					</div>

					<div class="result-cta-row">
						<a href="/studio?modal=dxf" class="btn btn-primary">
							Import .DXF &amp; Export Layered .SVG →
						</a>
						<a href="/floor-plan-to-svg" class="btn">Explore Layered Blueprint .SVG Spec</a>
					</div>
				</div>
			</div>
		</section>

		<!-- WHY RAW DXF-TO-SVG CONVERTERS FAIL -->
		<section class="section">
			<h2>Why Raw DXF-to-SVG Converters Break Architectural Floor Plans</h2>
				<p class="section-sub">
					Generic file converters dump raw CAD entities straight into flat SVG paths. TrueDraft CAD
					runs browser-local geometric wall reconstruction before compiling semantic vector layers.
				</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Architectural Element</th>
							<th>Generic Raw DXF-to-SVG Converter</th>
							<th>TrueDraft CAD Semantic .SVG</th>
						</tr>
					</thead>
					<tbody>
						{#each WHY_FAILS_ROWS as row}
							<tr>
								<td><strong>{row.aspect}</strong></td>
								<td>{row.raw}</td>
								<td class="highlight-cell">{row.truedraft}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- PRICING SUMMARY -->
		<section class="section">
			<h2>Transparent One-Time Pricing (Zero Subscriptions)</h2>
			<p class="section-sub">
				Import your <span class="mono">.DXF</span> and verify layer alignment for free with zero
				signup. Pay once only when you need clean production exports, backed by a 14-day refund
				guarantee.
			</p>
			<div class="pricing-grid">
				<div class="price-card">
					<div class="price-tier">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>
						Browser-local <span class="mono">.DXF</span> import, live AIA layer toggles, 2D/3D
						editing, 2 free AI traces/24h, and watermarked proof PDF.
					</p>
				</div>
				<div class="price-card">
					<div class="price-tier">Single Project Pack</div>
					<div class="price-val mono">$9 one-time</div>
					<p>
						Clean 10-layer <span class="mono">.SVG</span> plus <span class="mono">.PDF</span>,
						<span class="mono">.DXF</span>, <span class="mono">.STL</span>,
						<span class="mono">.OBJ</span>, and <span class="mono">.CSV</span> for 1 project.
					</p>
				</div>
				<div class="price-card price-featured">
					<div class="price-tier">Pro Lifetime</div>
					<div class="price-val mono">$29 one-time</div>
					<p>
						Unlimited clean <span class="mono">.SVG</span> &amp; CAD exports forever, multi-story
						projects, 25 AI traces, custom title block, and cloud save.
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
					TrueDraft CAD is built specifically for architectural floor plans with walls, rooms,
					openings, fixtures, and title blocks. If you are converting mechanical CNC/CAM part
					profiles, gear templates, or PCB/circuit board <span class="mono">.DXF</span> outlines
					directly to <span class="mono">.SVG</span>, use <strong>Inkscape</strong> direct DXF
					import, <strong>LibreCAD</strong>, or <strong>QCAD</strong> instead.
				</p>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: AutoCAD .DXF Floor Plan Editing & Clean Vector Export"
				subheading="See how TrueDraft CAD edits architectural floor plans in the browser and compiles clean vector and CAD deliverables with zero subscription."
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
			<h2>Related DXF &amp; Vector Workflows</h2>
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
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.2fr);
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

	.field-hint {
		font-size: 12px;
		line-height: 1.45;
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
		font-size: 12.5px;
		font-weight: 600;
		cursor: pointer;
	}

	.chip-btn.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
		color: var(--td-accent);
	}

	.layer-toggle-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.layer-toggle {
		text-align: left;
		padding: 8px 10px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
		opacity: 0.6;
	}

	.layer-toggle.active {
		opacity: 1;
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.layer-id {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.layer-toggle.active .layer-id {
		color: var(--td-accent);
	}

	.layer-desc {
		font-size: 11px;
		line-height: 1.35;
		color: var(--td-ink-secondary);
	}

	.spec-banner {
		padding: 14px 16px;
		border-radius: var(--radius-md);
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		margin-bottom: 14px;
	}

	.spec-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 6px;
	}

	.spec-badge {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		background: var(--td-accent-soft);
		padding: 2px 8px;
		border-radius: 3px;
	}

	.spec-meta {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.spec-tip {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.5;
		color: var(--td-ink-secondary);
	}

	.spec-tip strong {
		color: var(--td-ink);
	}

	.svg-preview-frame {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px;
		margin-bottom: 16px;
	}

	.preview-svg {
		width: 100%;
		height: auto;
		display: block;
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
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-weight: 600;
		color: var(--td-ink);
	}

	.spec-table tr:last-child td {
		border-bottom: none;
	}

	.highlight-cell {
		background: #f8fafc;
		color: var(--td-ink);
		font-weight: 500;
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
		.faq-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 540px) {
		.layer-toggle-grid,
		.pricing-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
