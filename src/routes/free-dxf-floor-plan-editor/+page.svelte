<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	interface AiaLayerInfo {
		id: string;
		aiaCode: string;
		truedraftLayers: string;
		purpose: string;
		entities: string[];
		aciColor: string;
		swatchHex: string;
		lineType: string;
		scaleBehavior: string;
		softwareNotes: Array<{ app: string; status: string; behavior: string }>;
	}

	const AIA_LAYERS: AiaLayerInfo[] = [
		{
			id: 'A-WALL',
			aiaCode: 'A-WALL',
			truedraftLayers: 'A-WALL (exterior) / A-WALL-INTR (interior)',
			purpose: 'Double-line exterior and interior wall shells split cleanly at doors and windows',
			entities: ['LINE (wall faces & endcaps)', 'POLYLINE / LWPOLYLINE (closed shells)'],
			aciColor: 'ACI 7 (White/Black) & ACI 8 (Dark Gray)',
			swatchHex: '#111418',
			lineType: 'CONTINUOUS',
			scaleBehavior: '1:1 physical model space ($INSUNITS=1 inches or $INSUNITS=4 mm)',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'Native 1:1', behavior: 'Opens with mitered wall shells and separate exterior/interior layer weights.' },
				{ app: 'LibreCAD', status: 'Native R12', behavior: 'Reads all wall shell segments directly into layer list with full snap points.' },
				{ app: 'QCAD', status: 'Native R12', behavior: 'Preserves ACI 7/8 colors and exact inch or millimeter coordinates.' },
				{ app: 'BricsCAD', status: 'Native 1:1', behavior: 'Imports cleanly for 2D detailing or BIM wall-extrusion reference.' },
				{ app: 'SketchUp', status: 'Push/Pull Ready', behavior: 'Closed wall faces extrude cleanly after File > Import with Preserve Origin.' },
				{ app: 'Autodesk Revit', status: 'Link/Import CAD', behavior: 'Attaches at exact floor elevation with Auto-Detect units for tracing.' }
			]
		},
		{
			id: 'A-DOOR',
			aiaCode: 'A-DOOR',
			truedraftLayers: 'A-DOOR',
			purpose: 'Hinged, pocket, sliding, and double door leaves with true circular swing paths',
			entities: ['LINE (door leaf panels & jamb ticks)', 'ARC (90-degree swing paths)'],
			aciColor: 'ACI 30 (Orange)',
			swatchHex: '#EA580C',
			lineType: 'CONTINUOUS',
			scaleBehavior: 'True opening width (e.g. 30", 32", 36") carved out of host wall',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'True ARC', behavior: 'Door swings are native ARC entities, not faceted line segments.' },
				{ app: 'LibreCAD', status: 'True ARC', behavior: 'Renders crisp quarter-circle swings with selectable hinge center points.' },
				{ app: 'QCAD', status: 'True ARC', behavior: 'Editable arc radius and door panel length on isolated A-DOOR layer.' },
				{ app: 'BricsCAD', status: 'Native 1:1', behavior: 'Layer toggles cleanly for reflected ceiling or demolition sheets.' },
				{ app: 'SketchUp', status: 'Clean Edges', behavior: 'Door swings stay grouped on A-DOOR tag so they can be hidden before 3D extrusion.' },
				{ app: 'Autodesk Revit', status: 'Visibility Control', behavior: 'Toggle A-DOOR off in Visibility/Graphics when placing native Revit doors.' }
			]
		},
		{
			id: 'A-GLAZ',
			aiaCode: 'A-GLAZ',
			truedraftLayers: 'A-GLAZ',
			purpose: 'Window jambs, sill lines, and double-line glazing panes inside wall openings',
			entities: ['LINE (frame jambs, mullions & glazing panes)'],
			aciColor: 'ACI 5 (Blue)',
			swatchHex: '#1D4ED8',
			lineType: 'CONTINUOUS',
			scaleBehavior: 'Matches exact opening width and host wall thickness',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'Native 1:1', behavior: 'Displays standard 3-line architectural window glazing symbol in blue.' },
				{ app: 'LibreCAD', status: 'Native R12', behavior: 'Window frames align flush with wall opening jamb endpoints.' },
				{ app: 'QCAD', status: 'Native R12', behavior: 'Preserves ACI 5 pen color for thin-line architectural plotting.' },
				{ app: 'BricsCAD', status: 'Native 1:1', behavior: 'Ready for window tag blocks and elevation projection.' },
				{ app: 'SketchUp', status: 'Clean Tag', behavior: 'Isolate A-GLAZ to push-pull sill and header heights independently.' },
				{ app: 'Autodesk Revit', status: 'Link/Import CAD', behavior: 'Clear visual alignment guides for placing parametric window families.' }
			]
		},
		{
			id: 'A-FLOR-FIXT',
			aiaCode: 'A-FLOR-FIXT',
			truedraftLayers: 'A-FURN (furniture) / A-PLMB (plumbing) / A-ELEC (electrical)',
			purpose: 'Kitchen cabinetry, plumbing fixtures, furniture blocks, and electrical symbols',
			entities: ['LINE (cabinets, tubs, appliances)', 'CIRCLE (outlets, fixtures)', 'ARC (rounded basins)'],
			aciColor: 'ACI 9 (Gray), ACI 4 (Cyan), ACI 2 (Yellow)',
			swatchHex: '#0891B2',
			lineType: 'CONTINUOUS',
			scaleBehavior: 'True-scale US/Metric fixture dimensions placed in plan coordinates',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'Separated Sub-Layers', behavior: 'Split into A-FURN, A-PLMB, and A-ELEC so MEP trades can freeze furniture.' },
				{ app: 'LibreCAD', status: 'Native R12', behavior: 'Every fixture renders as crisp vector geometry without external block dependencies.' },
				{ app: 'QCAD', status: 'Native R12', behavior: 'Supports individual layer lock and monochrome CTB/print styling.' },
				{ app: 'BricsCAD', status: 'Native 1:1', behavior: 'Clean 2D symbol geometry ready for kitchen/bath elevation callouts.' },
				{ app: 'SketchUp', status: 'Clean Tags', behavior: 'Hide fixture tags when extruding structural walls, then re-enable for layout checks.' },
				{ app: 'Autodesk Revit', status: 'Link/Import CAD', behavior: 'Use A-PLMB and A-ELEC layers directly as MEP coordination underlays.' }
			]
		},
		{
			id: 'A-AREA-IDEN',
			aiaCode: 'A-AREA-IDEN',
			truedraftLayers: 'A-AREA (room boundaries & area tags) / A-ANNO-TEXT (notes)',
			purpose: 'Closed room polygons, room names, and computed net square-footage labels',
			entities: ['POLYLINE (closed room area loops)', 'TEXT (room title & sq ft / m2)'],
			aciColor: 'ACI 3 (Green) & ACI 7 (White/Black)',
			swatchHex: '#15803D',
			lineType: 'CONTINUOUS',
			scaleBehavior: 'Centered at polygon centroid with legible architectural text height',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'Closed Loops', behavior: 'Room boundaries work directly with AREA and LIST commands.' },
				{ app: 'LibreCAD', status: 'Native TEXT', behavior: 'Room names and square footage open as editable single-line TEXT.' },
				{ app: 'QCAD', status: 'Native TEXT', behavior: 'Preserves room centroids and polygon loops for area scheduling.' },
				{ app: 'BricsCAD', status: 'Closed Loops', behavior: 'Supports direct hatching, area schedules, and space tagging.' },
				{ app: 'SketchUp', status: 'Floor Faces', behavior: 'Closed room polylines make generating floor material faces straightforward.' },
				{ app: 'Autodesk Revit', status: 'Room Reference', behavior: 'Provides exact room names and area cross-checks for Revit Room tags.' }
			]
		},
		{
			id: 'A-ANNO-DIMS',
			aiaCode: 'A-ANNO-DIMS',
			truedraftLayers: 'A-ANNO-DIMS',
			purpose: 'Exterior overall dimension chains, wall run lengths, and architectural tick marks',
			entities: ['LINE (extension lines, dimension strings, 45-deg ticks)', 'TEXT (ft-in or metric values)'],
			aciColor: 'ACI 1 (Red)',
			swatchHex: '#B91C1C',
			lineType: 'CONTINUOUS',
			scaleBehavior: 'Formatted in ft-in (e.g. 14\'-6") or metric (m/mm) to match drawing units',
			softwareNotes: [
				{ app: 'AutoCAD / AutoCAD LT', status: 'Plot-Ready', behavior: 'Draws crisp exterior dimension chains without font or dimstyle mismatches.' },
				{ app: 'LibreCAD', status: 'Plot-Ready', behavior: 'Zero missing-dimstyle distortion; exact extension offsets preserved.' },
				{ app: 'QCAD', status: 'Plot-Ready', behavior: 'ACI 1 red maps cleanly to thin pen weights on architectural plots.' },
				{ app: 'BricsCAD', status: 'Plot-Ready', behavior: 'Freeze A-ANNO-DIMS when re-dimensioning in paper-space viewports.' },
				{ app: 'SketchUp', status: 'Isolatable', behavior: 'Toggle off A-ANNO-DIMS tag to keep 3D modeling workspace uncluttered.' },
				{ app: 'Autodesk Revit', status: 'Underlay Check', behavior: 'Compare imported dimension strings against Revit model dimensions.' }
			]
		}
	];

	let selectedLayerId = $state<string>('A-WALL');

	let activeLayer = $derived(
		AIA_LAYERS.find((l) => l.id === selectedLayerId) ?? AIA_LAYERS[0]
	);

	const parserCapabilities = [
		{
			capability: 'Supported DXF Versions',
			spec: 'ASCII DXF R12 through R2018 (AC1009 - AC1032)',
			detail: 'Runs 100% locally in your browser with pure TypeScript. Your client drawings never need to be uploaded to a remote CAD server to parse.'
		},
		{
			capability: 'Parsed Geometry Entities',
			spec: 'LINE, LWPOLYLINE, POLYLINE/VERTEX, ARC, CIRCLE, TEXT, MTEXT',
			detail: 'Reads wall linework, closed polylines, curved segments, and room name annotations cleanly.'
		},
		{
			capability: 'Automatic Unit Scaling',
			spec: '$INSUNITS detection (Inches, Feet, mm, cm, m) + Manual Override',
			detail: 'Automatically scales Imperial and Metric drawings to true physical meters/feet, with a 1-click unit override in the import preview.'
		},
		{
			capability: 'Parallel Wall-Pair Merging',
			spec: 'Double-line wall shell centerline solver',
			detail: 'Detects parallel double-line architectural walls (typical 3.5" to 12" thickness) and merges them into clean, editable parametric walls with real thickness.'
		},
		{
			capability: 'Instant 3D & Multi-Format Export',
			spec: '3D Walkthrough, Scaled PDF, R12 .DXF, 3D .OBJ, Watertight .STL',
			detail: 'Once imported, edit walls, insert doors/windows, inspect in 3D, and export to AIA-layered R12 .DXF, 1/4"=1\' PDF blueprints, or 1:50-1:200 3D-print .STL.'
		}
	];

	const faqs = [
		{
			q: 'Can I open and edit an AutoCAD .DXF floor plan online for free without AutoCAD?',
			a: 'Yes. Open TrueDraft CAD Studio with zero signup, choose your ASCII .DXF file (R12 through R2018), verify detected units in the live preview, and edit walls, openings, rooms, and 3D views right in your browser. Your file is parsed locally in TypeScript without leaving your device.'
		},
		{
			q: 'What if my .DXF file is binary instead of ASCII?',
			a: 'TrueDraft CAD parses standard ASCII .DXF files (R12 through R2018). If a drawing was saved as Binary DXF or .DWG, save or export it as ASCII DXF (R12 or R2018) from AutoCAD, LibreCAD, QCAD, or ODA File Converter before importing.'
		},
		{
			q: 'How does TrueDraft convert a .DXF floor plan into a scaled PDF or 3D-printable .STL?',
			a: 'After importing your .DXF into editable parametric walls, switch to Blueprint Sheet view to preview 1/4" = 1\'-0" vector PDF sheets (A1.0 + A2.0) or switch to 3D view to inspect the extruded model. Clean PDF, AIA-layered .DXF, 3D .OBJ, and watertight 1:50-1:200 .STL exports unlock with a $9 Single Project Pack or $29 Pro Lifetime one-time license.'
		},
		{
			q: 'Does TrueDraft preserve AIA CAD layers when exporting back to .DXF?',
			a: 'Yes. Exported AutoCAD R12 (.DXF) files are organized on standard architectural layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-FURN, A-PLMB, A-ELEC, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT) at 1:1 true scale so contractors and architects can open them directly in AutoCAD, AutoCAD LT, LibreCAD, QCAD, BricsCAD, SketchUp, or Revit.'
		}
	];

	const relatedLinks = [
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/dxf-to-pdf-floor-plan', label: 'DXF to Scaled Blueprint PDF' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/garage-conversion-adu-floor-plan', label: 'Garage Conversion ADU Maker' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/free-dxf-floor-plan-editor',
				description:
					'Free online .DXF floor plan editor in the browser. Open ASCII AutoCAD .DXF (R12-R2018) files locally, merge double-line walls, edit in 2D and 3D, and export AIA-layered R12 .DXF, scaled PDF blueprints, 3D .OBJ, and watertight .STL.',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: {
					'@type': 'AggregateOffer',
					priceCurrency: 'USD',
					lowPrice: '0',
					highPrice: '79',
					offerCount: '4'
				}
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{
						'@type': 'ListItem',
						position: 1,
						name: 'TrueDraft CAD',
						item: 'https://www.truedraftcad.com/'
					},
					{
						'@type': 'ListItem',
						position: 2,
						name: 'Free DXF Floor Plan Editor',
						item: 'https://www.truedraftcad.com/free-dxf-floor-plan-editor'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((item) => ({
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
	<title>Free Online .DXF Floor Plan Editor &amp; Converter (PDF, 3D STL) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Open and edit AutoCAD .DXF floor plans online free in your browser without AutoCAD. Pure-TypeScript R12-R2018 parser with INSUNITS auto-scaling, parallel wall merging, instant 3D extrusion, and AIA-layered .DXF, scaled PDF, and 3D .STL export."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/free-dxf-floor-plan-editor" />
	<meta
		property="og:title"
		content="Free Online .DXF Floor Plan Editor &amp; Converter | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Open ASCII AutoCAD .DXF floor plans locally in your browser with zero signup, edit walls in 2D/3D, inspect AIA CAD layers, and convert to scaled PDF, .DXF, .OBJ, and 3D-print .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/free-dxf-floor-plan-editor" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="Free Online .DXF Floor Plan Editor | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Edit AutoCAD .DXF floor plans in your browser with zero install, inspect AIA layer compatibility, and convert .DXF to scaled PDF blueprints and 3D .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Free Online .DXF Floor Plan Editor</h1>
			<p class="lead">
				Open and edit AutoCAD <span class="mono">.DXF</span> floor plans directly in your browser
				without installing AutoCAD. TrueDraft CAD parses ASCII <span class="mono">R12-R2018</span>
				drawings locally on your device, detects <span class="mono">$INSUNITS</span> automatically,
				merges parallel double-line walls into editable CAD geometry, extrudes instant 3D views, and
				exports clean AIA-layered <span class="mono">.DXF</span>, scaled PDF blueprints,
				<span class="mono">.OBJ</span>, and watertight <span class="mono">.STL</span>.
			</p>
			<div class="actions">
				<a href="/studio?action=import-dxf" class="btn btn-primary">
					Open Studio &amp; Import .DXF File
				</a>
				<a href="/studio?template=craftsman-2br" class="btn">Try Sample Floor Plan</a>
				<a href="/studio?modal=trace" class="btn">Trace Sketch or PDF Instead</a>
			</div>
			<p class="hero-note">
				Free first-visit studio with zero signup: import .DXF locally, edit 2D/3D multi-story plans,
				run 2 free AI traces/24h, and save watermarked proof PDFs or
				<span class="mono">.truedraft.json</span> backups.
			</p>
		</section>

			<section class="section">
				<DemoVideoEmbed
					variant="sketch-dxf-3d"
					heading="Watch: Trace, Edit & Export AIA-Layered AutoCAD .DXF in Your Browser (40s)"
					subheading="See TrueDraft CAD trace a floor plan image into parametric walls, inspect 3D cutaways, and export standard AIA-layered AutoCAD R12 .DXF and scaled vector PDFs with no subscription."
				/>
			</section>

		<section class="section">
			<h2>Interactive AutoCAD AIA Layer &amp; Compatibility Inspector</h2>
			<p class="section-sub">
				Click any architectural layer below to inspect the exact DXF entities, ACI pen colors, and
				verified import behavior across AutoCAD, AutoCAD LT, LibreCAD, QCAD, BricsCAD, SketchUp, and
				Revit.
			</p>

			<div class="inspector-shell">
				<div class="layer-tabs" role="tablist" aria-label="AIA CAD Layers">
					{#each AIA_LAYERS as layer}
						<button
							type="button"
							role="tab"
							aria-selected={selectedLayerId === layer.id}
							class="layer-tab mono"
							class:active={selectedLayerId === layer.id}
							onclick={() => (selectedLayerId = layer.id)}
						>
							<span class="swatch" style="background: {layer.swatchHex};" aria-hidden="true"></span>
							<span>{layer.aiaCode}</span>
						</button>
					{/each}
				</div>

				<div class="inspector-body" role="tabpanel">
					<div class="inspector-summary">
						<div class="summary-top">
							<div>
								<h3 class="mono">{activeLayer.aiaCode}</h3>
								<p class="summary-purpose">{activeLayer.purpose}</p>
							</div>
							<span class="aci-badge mono">
								<span
									class="swatch"
									style="background: {activeLayer.swatchHex};"
									aria-hidden="true"
								></span>
								{activeLayer.aciColor}
							</span>
						</div>

						<div class="meta-grid">
							<div class="meta-cell">
								<span class="meta-label">TrueDraft Export Layer(s)</span>
								<span class="mono meta-val">{activeLayer.truedraftLayers}</span>
							</div>
							<div class="meta-cell">
								<span class="meta-label">DXF Entity Types</span>
								<span class="mono meta-val">{activeLayer.entities.join(' · ')}</span>
							</div>
							<div class="meta-cell">
								<span class="meta-label">Linetype &amp; Scale</span>
								<span class="mono meta-val">{activeLayer.lineType} · {activeLayer.scaleBehavior}</span>
							</div>
						</div>
					</div>

					<div class="table-scroll">
						<table class="spec-table">
							<thead>
								<tr>
									<th>CAD / BIM Software</th>
									<th>Import Status</th>
									<th>Verified Layer Behavior</th>
								</tr>
							</thead>
							<tbody>
								{#each activeLayer.softwareNotes as sw}
									<tr>
										<td class="cell-strong">{sw.app}</td>
										<td class="mono cell-accent">{sw.status}</td>
										<td>{sw.behavior}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Browser-Native .DXF Parser &amp; Converter Architecture</h2>
			<p class="section-sub">
				Built in pure TypeScript with zero desktop installer or cloud file lock-in. Import existing
				floor plans, adjust walls and fixtures, and convert cleanly to blueprint PDF or 3D meshes.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th>Technical Specification</th>
							<th>How It Works in TrueDraft CAD</th>
						</tr>
					</thead>
					<tbody>
						{#each parserCapabilities as row}
							<tr>
								<td class="cell-strong">{row.capability}</td>
								<td class="mono cell-accent">{row.spec}</td>
								<td>{row.detail}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="code-notice">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates scaled architectural
				floor plans, CAD files, and material estimates for space planning, renovation design, and
				contractor communication. Verify all measurements on site before construction. Building
				permit submissions may require review and a stamp from a licensed architect or engineer.
			</div>
		</section>

		<section class="section">
			<div class="pricing-strip">
				<div class="pricing-head">
					<div>
						<h2>Free Browser Editor, One-Time Export Licenses</h2>
						<p class="section-sub">
							Import, view, and edit <span class="mono">.DXF</span> plans in 2D and 3D free with
							zero signup. Pay once only when you need clean exports.
						</p>
					</div>
					<a href="/refunds" class="refund-link">14-day easy refunds</a>
				</div>
				<div class="tier-grid">
					<div class="tier-card">
						<div class="tier-top">
							<span class="tier-name">Single Project Pack</span>
							<span class="mono tier-price">$9 once</span>
						</div>
						<p class="tier-desc">
							Clean scaled PDF (<span class="mono">A1.0 + A2.0</span>), AIA-layered AutoCAD
							<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span> &amp;
							<span class="mono">.STL</span> (1:50-1:200), 4K PNG, SVG, CSV, and 5 AI traces for 1
							project.
						</p>
					</div>
					<div class="tier-card featured">
						<div class="tier-top">
							<span class="tier-name">Pro Lifetime</span>
							<span class="mono tier-price">$29 once</span>
						</div>
						<p class="tier-desc">
							Unlimited projects forever, Multi-Story PDF packets, Stacked &amp; Split-by-Floor 3D
							<span class="mono">.STL</span> &amp; <span class="mono">.OBJ</span>, Combined CSV, 25
							AI traces, Custom Title Block, and commercial use.
						</p>
					</div>
					<div class="tier-card">
						<div class="tier-top">
							<span class="tier-name">Studio &amp; Contractor</span>
							<span class="mono tier-price">$79 once</span>
						</div>
						<p class="tier-desc">
							5 seats, 500 AI traces, Custom Firm Branding on title blocks, and commercial client
							deliverables.
						</p>
					</div>
				</div>
				<div class="pricing-cta">
					<a href="/studio?action=import-dxf" class="btn btn-primary">
						Open Studio &amp; Import .DXF File
					</a>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Frequently Asked Questions</h2>
			<div class="faq-list">
				{#each faqs as item}
					<div class="faq-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Related CAD Workflows</h2>
			<div class="related-links">
				{#each relatedLinks as link}
					<a href={link.href} class="related-pill">{link.label}</a>
				{/each}
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 40px 0 72px;
	}

	.hero {
		padding: 20px 0 36px;
		border-bottom: 1px solid var(--td-line);
	}

	.hero h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.12;
		margin-bottom: 14px;
		max-width: 820px;
	}

	.lead {
		font-size: 16.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		margin: 0 0 24px;
		line-height: 1.62;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 14px;
	}

	.hero-note {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-muted);
	}

	.section {
		padding: 40px 0;
		border-bottom: 1px solid var(--td-line);
	}

	.section:last-child {
		border-bottom: none;
	}

	.section h2 {
		font-size: clamp(21px, 2.6vw, 28px);
		margin-bottom: 8px;
	}

	.section-sub {
		margin: 0 0 22px;
		font-size: 14.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		line-height: 1.6;
	}

	.inspector-shell {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		overflow: hidden;
	}

	.layer-tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 12px 14px;
		background: var(--td-bg);
		border-bottom: 1px solid var(--td-line);
	}

	.layer-tab {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 7px 12px;
		font-size: 12.5px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
		color: var(--td-ink);
		cursor: pointer;
		transition: border-color 120ms ease, background 120ms ease;
	}

	.layer-tab:hover {
		border-color: var(--td-ink);
	}

	.layer-tab.active {
		background: var(--td-accent);
		border-color: var(--td-accent);
		color: #ffffff;
	}

	.swatch {
		width: 9px;
		height: 9px;
		border-radius: 1px;
		display: inline-block;
		border: 1px solid rgba(17, 20, 24, 0.25);
		flex-shrink: 0;
	}

	.layer-tab.active .swatch {
		border-color: rgba(255, 255, 255, 0.7);
	}

	.inspector-body {
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.summary-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.summary-top h3 {
		font-size: 18px;
		margin-bottom: 4px;
	}

	.summary-purpose {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
	}

	.aci-badge {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 5px 10px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		font-size: 12px;
		color: var(--td-ink);
	}

	.meta-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
	}

	.meta-cell {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 10px 12px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.meta-label {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
		font-weight: 500;
	}

	.meta-val {
		font-size: 12.5px;
		color: var(--td-ink);
		line-height: 1.45;
	}

	.table-scroll {
		overflow-x: auto;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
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
		font-size: 12.5px;
		color: var(--td-ink);
	}

	.spec-table tr:last-child td {
		border-bottom: none;
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.cell-accent {
		color: var(--td-accent);
		font-size: 12.5px;
	}

	.code-notice {
		margin-top: 16px;
		padding: 14px 16px;
		background: var(--td-warn-soft);
		border: 1px solid #fcd34d;
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		color: var(--td-ink);
		line-height: 1.55;
	}

	.pricing-strip {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 24px;
	}

	.pricing-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 18px;
	}

	.pricing-head .section-sub {
		margin-bottom: 0;
	}

	.refund-link {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.tier-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.tier-card {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 16px;
		background: var(--td-bg);
	}

	.tier-card.featured {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.tier-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 8px;
	}

	.tier-name {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 15px;
		color: var(--td-ink);
	}

	.tier-price {
		font-size: 14px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.tier-desc {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.pricing-cta {
		margin-top: 18px;
	}

	.faq-list {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.faq-item {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 18px;
	}

	.faq-item h3 {
		font-size: 15.5px;
		margin-bottom: 8px;
		line-height: 1.35;
	}

	.faq-item p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	.related-links {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.related-pill {
		padding: 8px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
		transition: border-color 120ms ease, color 120ms ease;
	}

	.related-pill:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 900px) {
		.meta-grid,
		.tier-grid,
		.faq-list {
			grid-template-columns: 1fr;
		}
	}
</style>
