<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type UnitMode = 'imperial' | 'metric';
	type SourceTypeId = 'photo' | 'scan' | 'listing' | 'sketch';

	interface SourceTypeSpec {
		id: SourceTypeId;
		name: string;
		note: string;
		errorFactor: number;
		calibrationTip: string;
	}

	const SOURCE_TYPES: SourceTypeSpec[] = [
		{
			id: 'photo',
			name: 'Photo of Paper Plan',
			note: 'Phone camera / printed sheet',
			errorFactor: 2.4,
			calibrationTip:
				'Shoot directly overhead to reduce lens keystone, then run 2-point scale calibration on the longest exterior dimension chain before exporting .DXF.'
		},
		{
			id: 'scan',
			name: 'Scanned Blueprint',
			note: 'Flatbed 150-300 DPI scan',
			errorFactor: 1.25,
			calibrationTip:
				'Flatbed scans preserve orthogonal aspect ratios. Verify one overall exterior wall span with inline dimension editing to lock exact CAD scale.'
		},
		{
			id: 'listing',
			name: 'Real Estate / MLS Screenshot',
			note: 'Zillow, Matterport, or web PNG',
			errorFactor: 1.5,
			calibrationTip:
				'Paste directly with Ctrl+V / Cmd+V in Studio. Cross-check one labeled room dimension after AI trace since marketing floor plans often round to the nearest 6 inches.'
		},
		{
			id: 'sketch',
			name: 'Hand-Drawn Sketch',
			note: 'Graph paper or notebook pen',
			errorFactor: 3.1,
			calibrationTip:
				'AI trace snaps rough strokes to 90-degree orthogonal walls. Click each exterior wall dimension in 2D Studio and type your exact field-measured lengths before exporting .DXF.'
		}
	];

	const AIA_DXF_LAYERS = [
		{ name: '0', aci: '7 (White/Ink)', contents: 'Default DXF base layer and block definitions' },
		{ name: 'A-WALL', aci: '7 (White/Ink)', contents: 'Exterior structural wall polygons & mitered joins' },
		{ name: 'A-WALL-INTR', aci: '8 (Dark Gray)', contents: 'Interior partition walls with T-junction trims' },
		{ name: 'A-DOOR', aci: '30 (Orange)', contents: 'Single, double, pocket, and sliding door swings & arcs' },
		{ name: 'A-GLAZ', aci: '5 (Blue)', contents: 'Window jambs, sills, and glazing panes' },
		{ name: 'A-FURN', aci: '9 (Light Gray)', contents: 'Furniture, cabinetry, and stair footprints' },
		{ name: 'A-ELEC', aci: '2 (Yellow)', contents: 'Electrical panels, switches, outlets, and lighting' },
		{ name: 'A-PLMB', aci: '4 (Cyan)', contents: 'Sinks, tubs, showers, toilets, and water heaters' },
		{ name: 'A-AREA', aci: '3 (Green)', contents: 'Closed room boundary polylines and area schedules' },
		{ name: 'A-ANNO-DIMS', aci: '1 (Red)', contents: 'True-scale exterior & interior dimension chains' },
		{ name: 'A-ANNO-TEXT', aci: '7 (White/Ink)', contents: 'Room names, square footage labels, and notes' }
	];

	const FT_TO_M = 0.3048;
	const IN_PER_FT = 12;
	const MM_PER_M = 1000;

	let unitMode = $state<UnitMode>('imperial');
	let sourceId = $state<SourceTypeId>('listing');
	let imageWidthPx = $state<number>(1800);
	let longestSpanInput = $state<number>(44);

	function switchUnits(next: UnitMode): void {
		if (next === unitMode) return;
		if (next === 'metric') {
			longestSpanInput = Number((longestSpanInput * FT_TO_M).toFixed(1));
		} else {
			longestSpanInput = Math.round(longestSpanInput / FT_TO_M);
		}
		unitMode = next;
	}

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let selectedSource = $derived(SOURCE_TYPES.find((s) => s.id === sourceId) ?? SOURCE_TYPES[0]);

	let calc = $derived.by(() => {
		const px = Math.max(800, Math.min(4000, Math.round(safePos(imageWidthPx, 1800))));
		const spanRaw = safePos(longestSpanInput, unitMode === 'imperial' ? 44 : 13.4);
		const spanFt = unitMode === 'imperial' ? spanRaw : spanRaw / FT_TO_M;
		const spanM = spanFt * FT_TO_M;

		// Assume plan occupies ~82% of image horizontal width (margins/borders take ~18%)
		const usablePx = px * 0.82;
		const pxPerFt = usablePx / spanFt;
		const pxPerM = usablePx / spanM;

		// Base pixel quantization (~1.5 px) scaled by source distortion factor
		const endpointErrPx = 1.5 * selectedSource.errorFactor;
		const accuracyIn = (endpointErrPx / pxPerFt) * IN_PER_FT;
		const accuracyMm = (endpointErrPx / pxPerM) * MM_PER_M;

		let qualityTier: 'high' | 'medium' | 'low' = 'high';
		let verdictBadge = 'HIGH-PRECISION TRACE READY';
		if (pxPerFt < 18 || accuracyIn > 2.2) {
			qualityTier = 'low';
			verdictBadge = 'LOW RESOLUTION: VERIFY KEY WALLS';
		} else if (pxPerFt < 30 || accuracyIn > 1.1) {
			qualityTier = 'medium';
			verdictBadge = 'GOOD TRACE: CALIBRATE 1 SPAN';
		}

		return {
			px,
			spanFt,
			spanM,
			pxPerFt,
			pxPerM,
			accuracyIn,
			accuracyMm,
			qualityTier,
			verdictBadge
		};
	});

	const WORKFLOW_STEPS = [
		{
			num: '01',
			title: 'Upload JPG, PNG, WebP, or Paste Screenshot (Ctrl+V)',
			body: 'Open TrueDraft CAD Studio with zero signup and drop any floor plan image, phone photo, or clipboard screenshot directly into the AI Trace dialog. Every visitor gets 2 free AI traces per 24 hours.'
		},
		{
			num: '02',
			title: 'AI Vision Extracts Parametric Walls, Doors & Windows',
			body: 'Instead of dumping thousands of jagged bitmap edges, TrueDraft detects architectural wall centerlines, exterior vs. interior wall thickness, door swings, window openings, and room labels.'
		},
		{
			num: '03',
			title: 'Calibrate Scale & Click-to-Edit Wall Dimensions Inline',
			body: 'Snap corners to 90 degrees, verify your longest exterior wall with 2-point scale calibration, or click any wall dimension label and type exact measurements (such as 14\'6" or 4.42 m) to resize connected rooms cleanly.'
		},
		{
			num: '04',
			title: 'Export Clean AutoCAD R12 ASCII .DXF (11 AIA Layers)',
			body: 'Inspect your traced plan in 2D and live Three.js 3D for free. Unlock once ($9 Single Project Pack or $29 Pro Lifetime) to download clean AutoCAD R12 (AC1009) .DXF with 11 named AIA layers ready for AutoCAD, LibreCAD, QCAD, BricsCAD, and Revit.'
		}
	];

	const FAQS = [
		{
			q: 'What image formats can I convert to AutoCAD .DXF floor plans?',
			a: 'TrueDraft CAD accepts JPG, PNG, and WebP floor plan images, scanned blueprints, phone photos of paper sketches, and direct clipboard screenshot pastes (Ctrl+V or Cmd+V). You can also upload multi-page PDF floor plans.'
		},
		{
			q: 'Why is TrueDraft better than a free online PNG-to-DXF vectorizer (like Potrace)?',
			a: 'Generic raster-to-vector converters trace pixel outlines into thousands of disconnected micro-segments on Layer 0 with no scale and no wall structure. TrueDraft traces parametric architectural walls, doors, windows, and closed room polygons on 11 named AIA layers at real architectural scale.'
		},
		{
			q: 'Which AutoCAD versions can open the exported .DXF file?',
			a: 'TrueDraft writes clean ASCII AutoCAD R12 (AC1009) .DXF files with explicit $INSUNITS headers (inches or millimeters). R12 ASCII .DXF is the most universally supported CAD interchange format and opens cleanly in AutoCAD, AutoCAD LT, BricsCAD, DraftSight, LibreCAD, QCAD, SketchUp Pro, Rhino, and Revit.'
		},
		{
			q: 'How accurate is an image-to-DXF floor plan trace?',
			a: 'Accuracy depends on source image resolution and perspective skew. A clean 1800+ px screenshot or 200+ DPI scan typically traces within 0.5 to 1.5 inches before manual refinement. Because TrueDraft converts the image into editable CAD walls, you can click any dimension label and lock exact field-measured values before exporting.'
		},
		{
			q: 'Is image-to-DXF free to try without creating an account?',
			a: 'Yes. You get 2 free AI floor plan traces every 24 hours with zero signup, plus full 2D/3D editing, 14 templates, .DXF import, watermarked Proof PDF, and .truedraft.json backup. Clean unwatermarked AutoCAD .DXF, Blueprint PDF, 3D .OBJ, 3D-print .STL, SVG, 4K PNG, and CSV takeoff unlock with a one-time payment ($9 Single Project Pack, $29 Pro Lifetime, or $79 Studio & Contractor for 5 seats) backed by a 14-day refund guarantee.'
		},
		{
			q: 'Can I submit an image-traced .DXF directly for a building permit?',
			a: 'TrueDraft CAD is designed for conceptual planning, renovation drafting, as-built documentation, and contractor communication. Always verify critical dimensions on site, and note that local building departments may require review and a stamp from a licensed architect or structural engineer for permit approval.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/pdf-floor-plan-to-dxf', label: 'PDF Floor Plan to .DXF' },
		{ href: '/sketch-to-cad', label: 'Hand Sketch to CAD' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/floor-plan-to-obj', label: 'Floor Plan to 3D .OBJ' },
		{ href: '/floor-plan-to-svg', label: 'Floor Plan to Vector .SVG' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - Image to DXF Floor Plan Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/image-to-dxf-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert JPG, PNG, WebP floor plan images, photos, and screenshots into editable 2D/3D CAD walls and layered AutoCAD R12 ASCII .DXF files with 11 named AIA layers.',
				offers: [
					{ '@type': 'Offer', name: 'Free Studio & 2 AI Traces / 24h', price: '0', priceCurrency: 'USD' },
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
						name: 'Image to DXF Floor Plan Converter',
						item: 'https://www.truedraftcad.com/image-to-dxf-floor-plan'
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
	<title>Image to DXF Floor Plan Converter Online (JPG &amp; PNG to AutoCAD DXF) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert JPG, PNG, WebP floor plan images, photos, and screenshots into clean AIA-layered AutoCAD R12 .DXF files in your browser. 2 free AI traces/24h, zero signup."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/image-to-dxf-floor-plan" />
	<meta
		property="og:title"
		content="Image to DXF Floor Plan Converter Online (JPG & PNG to AutoCAD DXF) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Upload a JPG, PNG, WebP, or paste a floor plan screenshot to trace editable CAD walls and export AutoCAD R12 .DXF with 11 named AIA layers. Zero signup required."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/image-to-dxf-floor-plan" />
	<meta
		name="twitter:title"
		content="Image to DXF Floor Plan Converter Online (JPG & PNG to AutoCAD DXF) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Trace JPG/PNG floor plans and photos into editable CAD walls and export clean 11-layer AIA AutoCAD R12 .DXF in your browser. 2 free traces/24h."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Image to DXF Floor Plan Converter Online</h1>
			<p class="lead">
				Upload a <span class="mono">JPG</span>, <span class="mono">PNG</span>, or
				<span class="mono">WebP</span> floor plan image, or paste a screenshot directly with
				<span class="mono">Ctrl+V</span> / <span class="mono">Cmd+V</span>. TrueDraft CAD traces
				walls, doors, windows, and rooms into editable 2D/3D CAD geometry (2 free AI traces per 24
				hours, zero signup) and exports clean AutoCAD R12 ASCII <span class="mono">.DXF</span> files
				organized across 11 standard AIA layers.
			</p>
			<div class="hero-actions">
				<a href="/studio?action=trace" class="btn btn-primary btn-lg">
					Trace Floor Plan Image Free -&gt;
				</a>
				<a href="/studio?template=craftsman-2br" class="btn btn-lg">Inspect Live CAD Output</a>
			</div>
		</section>

		<!-- INTERACTIVE IMAGE-TO-DXF RESOLUTION, CALIBRATION & AIA LAYER ESTIMATOR -->
		<section class="section">
			<h2>Image-to-DXF Resolution, Calibration &amp; AIA Layer Estimator</h2>
			<p class="section-sub">
				Select your source image type, pixel width, and longest building wall span to estimate trace
				pixel density, wall-endpoint precision, recommended calibration workflow, and the exact
				11-layer AutoCAD R12 <span class="mono">.DXF</span> structure exported by TrueDraft CAD.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Source Image Type</span>
						<div class="option-grid" role="radiogroup" aria-label="Source image type">
							{#each SOURCE_TYPES as src}
								<button
									type="button"
									class="option-pill"
									class:active={sourceId === src.id}
									onclick={() => (sourceId = src.id)}
								>
									<span class="pill-title">{src.name}</span>
									<span class="pill-note mono">{src.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Measurement Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Measurement units">
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'imperial'}
								onclick={() => switchUnits('imperial')}
							>
								Imperial (ft / in)
							</button>
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'metric'}
								onclick={() => switchUnits('metric')}
							>
								Metric (m / mm)
							</button>
						</div>
					</div>

					<div class="field mt-field">
						<div class="slider-head">
							<label for="img-width-px" class="field-label">Image Width (px)</label>
							<span class="mono slider-val">{calc.px} px</span>
						</div>
						<input
							id="img-width-px"
							type="range"
							min="800"
							max="4000"
							step="100"
							bind:value={imageWidthPx}
							class="range-input"
						/>
						<div class="range-ticks mono">
							<span>800 px</span>
							<span>1800 px</span>
							<span>2800 px</span>
							<span>4000 px</span>
						</div>
					</div>

					<div class="field mt-field">
						<label for="longest-span" class="field-label">
							Longest Wall Span ({unitMode === 'imperial' ? 'ft' : 'm'})
						</label>
						<input
							id="longest-span"
							type="number"
							min="8"
							max="300"
							step={unitMode === 'imperial' ? '1' : '0.1'}
							bind:value={longestSpanInput}
							class="num-input mono"
						/>
					</div>
				</div>

				<div class="calc-results">
					<div
						class="verdict-banner"
						class:verdict-ok={calc.qualityTier === 'high'}
						class:verdict-warn={calc.qualityTier !== 'high'}
					>
						<div class="verdict-head">
							<span class="verdict-badge mono">{calc.verdictBadge}</span>
							<span class="verdict-meta mono">{selectedSource.name}</span>
						</div>
						<p class="verdict-text">{selectedSource.calibrationTip}</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Effective Pixel Density</span>
							<span class="kpi-val mono">
								{unitMode === 'imperial'
									? `${calc.pxPerFt.toFixed(1)} px/ft`
									: `${calc.pxPerM.toFixed(1)} px/m`}
							</span>
							<span class="kpi-sub mono">
								{unitMode === 'imperial'
									? `${calc.pxPerM.toFixed(1)} px/m across ${calc.spanFt.toFixed(0)} ft`
									: `${calc.pxPerFt.toFixed(1)} px/ft across ${calc.spanM.toFixed(1)} m`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Est. Pre-Edit Endpoint Accuracy</span>
							<span class="kpi-val mono">
								+/- {unitMode === 'imperial'
									? `${calc.accuracyIn.toFixed(2)}"`
									: `${Math.round(calc.accuracyMm)} mm`}
							</span>
							<span class="kpi-sub">
								{unitMode === 'imperial'
									? `~${Math.round(calc.accuracyMm)} mm before inline dimension lock`
									: `~${calc.accuracyIn.toFixed(2)}" before inline dimension lock`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Exported AutoCAD Format</span>
							<span class="kpi-val mono">R12 ASCII .DXF</span>
							<span class="kpi-sub mono">AC1009 · $INSUNITS = {unitMode === 'imperial' ? '1 (in)' : '4 (mm)'}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Named AIA Layers Emitted</span>
							<span class="kpi-val mono">11 CAD Layers</span>
							<span class="kpi-sub">Walls, doors, windows, MEP, rooms &amp; dims</span>
						</div>
					</div>

					<div class="layer-box">
						<div class="layer-box-title mono">EXPORTED AIA .DXF LAYER CHECKLIST (dxf.ts)</div>
						<div class="layer-chips">
							{#each AIA_DXF_LAYERS as layer}
								<span class="layer-chip mono" title="{layer.aci}: {layer.contents}">
									{layer.name}
								</span>
							{/each}
						</div>
					</div>

					<div class="result-cta-row">
						<a href="/studio?action=trace" class="btn btn-primary">
							Trace Floor Plan Image Free -&gt;
						</a>
						<a href="/floor-plan-to-dxf" class="btn">Full .DXF Spec</a>
					</div>
				</div>
			</div>
		</section>

		<!-- WHY PARAMETRIC TRACE BEATS RAW VECTORIZERS -->
		<section class="section">
			<h2>Why CAD Wall Tracing Beats Raw PNG-to-DXF Vectorizers</h2>
			<p class="section-sub">
				Standard online image-to-DXF converters run edge-tracing algorithms (like Potrace) that turn
				every dark pixel into disconnected polylines. TrueDraft CAD reconstructs real architectural
				entities that behave like a native drawing in AutoCAD.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th>TrueDraft CAD (Image-to-CAD Trace)</th>
							<th>Generic PNG/JPG to DXF Vectorizer</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>CAD Layer Organization</strong></td>
							<td>11 named AIA layers (<span class="mono">A-WALL</span>, <span class="mono">A-DOOR</span>, <span class="mono">A-GLAZ</span>, <span class="mono">A-ANNO-DIMS</span>)</td>
							<td>Everything dumped onto Layer <span class="mono">0</span></td>
						</tr>
						<tr>
							<td><strong>Wall Geometry</strong></td>
							<td>Clean orthogonal exterior &amp; interior wall polygons with mitered corners</td>
							<td>Hundreds of jagged double-outlined micro-segments</td>
						</tr>
						<tr>
							<td><strong>Real Architectural Scale</strong></td>
							<td>2-point calibration + inline dimension editing + <span class="mono">$INSUNITS</span></td>
							<td>Arbitrary pixel coordinates requiring manual rescaling</td>
						</tr>
						<tr>
							<td><strong>Doors, Windows &amp; Rooms</strong></td>
							<td>Editable door swings, window glazing, and closed room area polylines</td>
							<td>Text and door arcs shattered into raw line fragments</td>
						</tr>
						<tr>
							<td><strong>Bonus Outputs from Same Trace</strong></td>
							<td>Live 3D cutaway, scaled Blueprint PDF, 3D <span class="mono">.OBJ</span>, 3D-print <span class="mono">.STL</span>, <span class="mono">.SVG</span>, CSV takeoff</td>
							<td>Single unlayered 2D polyline file only</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- STEP-BY-STEP WORKFLOW -->
		<section class="section">
			<h2>How to Convert a Floor Plan Image to AutoCAD .DXF</h2>
			<p class="section-sub">
				Go from a JPG photo, scanned sheet, or MLS screenshot to an editable layered CAD file in
				four steps directly inside your browser.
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
				<h3>When to Use Another Workflow</h3>
				<p>
					<strong>Already have a vector .DWG or .DXF file?</strong> Do not screenshot and re-trace
					it. Import your ASCII <span class="mono">.DXF</span> directly in our
					<a href="/free-dxf-floor-plan-editor">Free Online .DXF Floor Plan Editor</a> (or convert
					binary <span class="mono">.DWG</span> to ASCII <span class="mono">.DXF</span> via the free
					ODA File Converter first) to preserve exact vector coordinates.
					<strong>Need permit-stamped structural drawings?</strong> TrueDraft CAD is built for
					conceptual planning, renovation layout, and contractor communication: always verify
					dimensions on site and hand off your exported <span class="mono">.DXF</span> to a licensed
					architect or engineer when a local permit stamp is required.
				</p>
			</div>
		</section>

		<!-- PRICING & TRANSPARENCY -->
		<section class="section">
			<h2>Simple One-Time Pricing (No Subscriptions)</h2>
			<p class="section-sub">
				Try the studio and AI image trace immediately with zero signup. Upgrade once only when you
				need clean, unwatermarked production CAD exports. Open source under
				<a href="/open-source">GNU AGPL-3.0</a> with a
				<a href="/refunds">14-day money-back guarantee</a>.
			</p>
			<div class="pricing-strip">
				<div class="price-tile">
					<div class="price-name">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>Zero signup, 2 free AI traces/24h, 14 templates, .DXF import, watermarked Proof PDF, and .truedraft.json backup.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Single Project Pack</div>
					<div class="price-val mono">$9 once</div>
					<p>Clean Blueprint PDF, AutoCAD .DXF, 3D .OBJ, 3D-print .STL, 4K PNG, vector .SVG, CSV takeoff, and 5 AI traces.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Pro Lifetime</div>
					<div class="price-val mono">$29 once</div>
					<p>Unlimited projects forever, multi-story exports, 25 AI traces, custom title blocks, cloud save, and commercial use.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Studio &amp; Contractor</div>
					<div class="price-val mono">$79 once</div>
					<p>5 team seats, 100+ AI traces (up to 500 fair use), firm title-block branding, and client CAD deliverables.</p>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Floor Plan Image & Sketch to AutoCAD .DXF and Live 3D"
				subheading="See a raster floor plan traced into dimension-locked CAD walls in the browser, inspected in 3D cutaway, and exported to AIA-layered AutoCAD R12 .DXF and scaled vector Blueprint PDF."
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
			<h2>Related CAD &amp; Floor Plan Converters</h2>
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

	.slider-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
	}

	.slider-val {
		font-size: 13px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.range-input {
		width: 100%;
		accent-color: var(--td-accent);
		cursor: pointer;
	}

	.range-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 11px;
		color: var(--td-ink-secondary);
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
		font-size: 16px;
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
		background: var(--td-surface);
		color: var(--td-ink);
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
