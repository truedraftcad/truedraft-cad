<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import TemplatePreviewSvg from '#lib/components/TemplatePreviewSvg.svelte';
	import { STARTER_TEMPLATES } from '#lib/cad/templates.js';

	const ranchTemplate =
		STARTER_TEMPLATES.find((t) => t.id === 'ranch-3br') ?? STARTER_TEMPLATES[0];
	const ranchPlan = ranchTemplate.build();

	type StoryCount = 1 | 2 | 3;
	type ScaleKey = '1/4' | '3/16' | '1/8';

	let widthFt = $state(48);
	let depthFt = $state(32);
	let stories = $state<StoryCount>(1);
	let scaleKey = $state<ScaleKey>('1/4');

	const SCALE_SPECS: Record<ScaleKey, { label: string; inPerFt: number; ratio: string }> = {
		'1/4': { label: '1/4" = 1\'-0"', inPerFt: 0.25, ratio: '1:48' },
		'3/16': { label: '3/16" = 1\'-0"', inPerFt: 0.1875, ratio: '1:64' },
		'1/8': { label: '1/8" = 1\'-0"', inPerFt: 0.125, ratio: '1:96' }
	};

	interface SheetSpec {
		id: string;
		name: string;
		sheetW: number;
		sheetH: number;
		usableW: number;
		usableH: number;
		note: string;
	}

	// Usable landscape drawing field after border margins & architectural title block clearance
	const SHEETS: SheetSpec[] = [
		{
			id: 'letter',
			name: 'Letter (8.5" x 11")',
			sheetW: 11,
			sheetH: 8.5,
			usableW: 8.5,
			usableH: 6.5,
			note: 'Prints on any home or office printer with title block and north arrow'
		},
		{
			id: 'tabloid',
			name: 'Tabloid (11" x 17")',
			sheetW: 17,
			sheetH: 11,
			usableW: 13.5,
			usableH: 9.0,
			note: 'Standard contractor field-set size for residential remodels and as-built walkdowns'
		},
		{
			id: 'archd',
			name: 'Arch D (24" x 36")',
			sheetW: 36,
			sheetH: 24,
			usableW: 31.0,
			usableH: 21.5,
			note: 'Full architectural plot sheet for large residences, commercial suites, and plan-check sets'
		}
	];

	const activeScale = $derived(SCALE_SPECS[scaleKey]);
	const paperWidthIn = $derived(widthFt * activeScale.inPerFt);
	const paperDepthIn = $derived(depthFt * activeScale.inPerFt);
	const grossFootprintSqFt = $derived(widthFt * depthFt);
	const totalMultiStorySqFt = $derived(grossFootprintSqFt * stories);
	const perimeterLinearFt = $derived(2 * (widthFt + depthFt));

	const sheetFitRows = $derived(
		SHEETS.map((s) => {
			const fits = paperWidthIn <= s.usableW && paperDepthIn <= s.usableH;
			const maxWidthAtScaleFt = Math.floor(s.usableW / activeScale.inPerFt);
			const maxDepthAtScaleFt = Math.floor(s.usableH / activeScale.inPerFt);
			return {
				...s,
				fits,
				maxWidthAtScaleFt,
				maxDepthAtScaleFt
			};
		})
	);

	const recommendedSheet = $derived.by(() => {
		const match = sheetFitRows.find((r) => r.fits);
		if (match) {
			return {
				name: match.name,
				status: `Fits cleanly at ${activeScale.label} with title block clearance`,
				fitsExact: true,
				spec: match
			};
		}
		const archD = sheetFitRows[sheetFitRows.length - 1];
		return {
			name: 'Arch D (24" x 36") at 1/8"=1\'',
			status: `Exceeds Arch D at ${activeScale.label}; switch to 1/8"=1' or enable Fit-to-Sheet`,
			fitsExact: false,
			spec: archD
		};
	});

	// Proportional SVG sheet preview (viewBox 440 x 260)
	const sheetPreview = $derived.by(() => {
		const spec = recommendedSheet.spec;
		const maxW = 360;
		const maxH = 210;
		const pxPerIn = Math.min(maxW / spec.sheetW, maxH / spec.sheetH);
		const sheetPxW = spec.sheetW * pxPerIn;
		const sheetPxH = spec.sheetH * pxPerIn;
		const sx = (440 - sheetPxW) / 2;
		const sy = (260 - sheetPxH) / 2;

		const titleBlockW = Math.max(32, sheetPxW * 0.14);
		const fieldX = sx + 10;
		const fieldY = sy + 10;
		const fieldW = Math.max(20, sheetPxW - titleBlockW - 20);
		const fieldH = Math.max(20, sheetPxH - 20);

		const planPxW = Math.min(fieldW, paperWidthIn * pxPerIn);
		const planPxH = Math.min(fieldH, paperDepthIn * pxPerIn);
		const planX = fieldX + (fieldW - planPxW) / 2;
		const planY = fieldY + (fieldH - planPxH) / 2;

		return {
			sx,
			sy,
			sheetPxW,
			sheetPxH,
			titleBlockX: sx + sheetPxW - titleBlockW - 6,
			titleBlockY: sy + 6,
			titleBlockW,
			titleBlockH: sheetPxH - 12,
			planX,
			planY,
			planPxW,
			planPxH
		};
	});

	const workflowSteps = [
		{
			step: '01',
			title: 'Capture Field Measurements or Upload Existing PDFs',
			detail: 'Start from laser-measure notes on a blank canvas, or drop in an old county assessor sketch, realtor marketing PDF, or hand-drawn field pad and calibrate scale with 2-point reference.'
		},
		{
			step: '02',
			title: 'Draft Existing Walls, Openings & Multi-Story Alignment',
			detail: 'Snap exterior and interior walls to 1/16-inch precision, lock verified field lengths, place doors, windows, stairs, and plumbing fixtures, and align 2nd floors or basements with Ghost Below.'
		},
		{
			step: '03',
			title: 'Inspect Live 3D & Export Scaled Blueprint PDF + AutoCAD .DXF',
			detail: 'Verify clearances and room areas in 2D and 3D cutaway, then export true-scale 1/4"=1\' or 1/8"=1\' vector PDFs (Sheets A1.0 + A2.0) and AIA-layered AutoCAD R12 .DXF for your architect or contractor.'
		}
	];

	const checklistItems = [
		{
			category: 'Exterior & Envelope',
			items: 'Overall building length and width, wall thickness (2x4 vs 2x6 or masonry), porch/deck offsets, and exterior door/window centerlines.'
		},
		{
			category: 'Interior Partitions & Clearances',
			items: 'Room-by-room clear width and depth, hallway widths, closet depths, stair tread count and landing dimensions, and ceiling heights.'
		},
		{
			category: 'Openings & Swings',
			items: 'Door widths (24", 28", 30", 32", 36"), swing direction, window widths and sill heights, and cased openings between rooms.'
		},
		{
			category: 'MEP & Structural Notes',
			items: 'Plumbing wet walls (sinks, toilets, tubs, water heater), electrical panel location, HVAC returns, and suspected load-bearing walls or posts.'
		}
	];

	const faqs = [
		{
			q: 'What is an as-built floor plan?',
			a: 'An as-built floor plan documents the existing physical conditions of a house, apartment, or commercial suite as it stands today. Remodelers, homeowners, investors, and architects use as-built drawings as the baseline before designing additions, kitchen/bath renovations, or tenant improvements.'
		},
		{
			q: 'Can I turn an old realtor PDF or hand-drawn field sketch into an as-built CAD file?',
			a: 'Yes. Open /studio?modal=trace to upload a PDF, scan, or phone photo of a field sketch. Use AI Auto-Trace (2 free every 24 hours) or Place as Scale Underlay (free, unlimited) with 2-point calibration to trace walls directly into editable 2D/3D CAD and export AutoCAD .DXF.'
		},
		{
			q: 'What architectural scales and paper sizes does TrueDraft CAD export?',
			a: 'TrueDraft CAD exports true-to-scale vector PDFs at 1/4"=1\'-0", 3/16"=1\'-0", 1/8"=1\'-0", 1:50, and 1:100 on Letter (8.5x11), Tabloid (11x17), and Arch D (24x36) sheets, complete with title block, north arrow, and Sheet A2.0 door/window and material schedules.'
		},
		{
			q: 'Can I submit TrueDraft CAD as-built drawings directly for a building permit?',
			a: 'TrueDraft CAD produces scaled conceptual and existing-conditions drawings plus AIA-layered AutoCAD .DXF files that save hours of field drafting. Many minor interior or planning-stage submittals accept homeowner or contractor drawings, but any permit set requiring a structural or architectural stamp must be reviewed and sealed by a licensed professional in your jurisdiction.'
		},
		{
			q: 'How much does it cost to export my as-built floor plan?',
			a: 'Drafting, 3D inspection, and watermarked proof PDFs are free with zero signup. Clean watermark-free exports (Blueprint PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, 4K PNG, SVG, and .CSV takeoff) unlock once for $9 (Single Project), $29 (Pro Lifetime unlimited projects), or $79 (Studio 5-Seat), with a 14-day money-back guarantee.'
		}
	];

	const crossLinks = [
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/pdf-floor-plan-to-dxf', label: 'PDF Floor Plan to .DXF' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/home-addition-floor-plan-maker', label: 'Home Addition Plan Maker' },
		{ href: '/kitchen-floor-plan-maker', label: 'Kitchen Remodel Maker' },
		{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD As-Built Floor Plan Maker',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/as-built-floor-plan-maker',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: [
					{
						'@type': 'Offer',
						name: 'Single Project Pack (One-Time)',
						price: '9.00',
						priceCurrency: 'USD'
					},
					{
						'@type': 'Offer',
						name: 'Pro Lifetime License (One-Time)',
						price: '29.00',
						priceCurrency: 'USD'
					},
					{
						'@type': 'Offer',
						name: 'Studio & Contractor 5-Seat License (One-Time)',
						price: '79.00',
						priceCurrency: 'USD'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((f) => ({
					'@type': 'Question',
					name: f.q,
					acceptedAnswer: { '@type': 'Answer', text: f.a }
				}))
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.truedraftcad.com/' },
					{
						'@type': 'ListItem',
						position: 2,
						name: 'As-Built Floor Plan Maker',
						item: 'https://www.truedraftcad.com/as-built-floor-plan-maker'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>As-Built Floor Plan Maker (Sheet Scale &amp; Field Measurement Planner) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Draft existing-conditions as-built floor plans from field measurements, sketches, or county PDFs in your browser. Plan 1/4&quot;=1' sheet fit (Letter, 11x17, Arch D) and export vector PDF and AutoCAD .DXF."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/as-built-floor-plan-maker" />
	<meta property="og:title" content="As-Built Floor Plan Maker | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Turn field measurements, sketches, and existing PDFs into scaled as-built floor plans in 2D and 3D. Export 1/4&quot;=1' vector PDF sheets and AIA-layered AutoCAD .DXF."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/as-built-floor-plan-maker" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="As-Built Floor Plan Maker | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Free browser as-built floor plan maker with interactive architectural sheet scale planner and AIA-layered AutoCAD .DXF export."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero-grid">
			<div class="hero-copy">
				<h1>As-Built Floor Plan Maker</h1>
				<p class="lead">
					Document existing-conditions floor plans from laser measurements, hand-drawn field pads,
					or old county and realtor PDFs directly in your browser. Snap walls to 1/16-inch
					precision across multiple stories, inspect live 3D cutaways, and export true-scale
					<span class="mono">1/4"=1'</span> vector Blueprint PDFs and AIA-layered AutoCAD
					<span class="mono">.DXF</span> files for your remodel, addition, or architect handoff.
				</p>
				<div class="actions">
					<a href="/studio?modal=trace" class="btn btn-primary">Trace Sketch or PDF →</a>
					<a href="/studio?blank=1" class="btn">Start Blank As-Built</a>
					<a href="/studio?template=ranch-3br" class="btn">Open 3-Bed Ranch Base</a>
				</div>
				<p class="hero-note">
					Zero signup required · 2 free AI sketch/PDF traces every 24h · One-time export unlocks from
					<span class="mono">$9</span> with <a href="/refunds" class="inline-link">14-day refunds</a>.
				</p>
			</div>

			<div class="preview-card">
				<div class="preview-frame">
					<TemplatePreviewSvg plan={ranchPlan} width={640} height={400} />
				</div>
				<div class="preview-meta mono">
					<span>3-Bed Ranch Baseline</span>
					<span>1/4" = 1'-0" Ready</span>
					<span>AIA-Layered .DXF + Sheet A1.0 / A2.0</span>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>As-Built Sheet Scale &amp; Field Measurement Planner</h2>
			<p class="section-sub">
				Enter your measured exterior footprint, story count, and target architectural scale to
				calculate exact paper dimensions in inches, verify Letter / Tabloid 11x17 / Arch D 24x36
				title-block fit, and compute gross area and exterior perimeter.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group slider-group">
						<div class="ctrl-top">
							<label class="ctrl-label" for="ab-width">Building Width</label>
							<span class="mono ctrl-val">{widthFt}'-0"</span>
						</div>
						<input id="ab-width" type="range" min="12" max="120" step="2" bind:value={widthFt} />
						<div class="mono range-ticks"><span>12'</span><span>48'</span><span>120'</span></div>
					</div>

					<div class="ctrl-group slider-group">
						<div class="ctrl-top">
							<label class="ctrl-label" for="ab-depth">Building Depth</label>
							<span class="mono ctrl-val">{depthFt}'-0"</span>
						</div>
						<input id="ab-depth" type="range" min="12" max="100" step="2" bind:value={depthFt} />
						<div class="mono range-ticks"><span>12'</span><span>32'</span><span>100'</span></div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Stories</span>
						<div class="seg-row" role="group" aria-label="Number of stories">
							<button type="button" class="seg-btn" class:active={stories === 1} onclick={() => (stories = 1)}>1 Story</button>
							<button type="button" class="seg-btn" class:active={stories === 2} onclick={() => (stories = 2)}>2 Stories</button>
							<button type="button" class="seg-btn" class:active={stories === 3} onclick={() => (stories = 3)}>3 Stories</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Architectural Scale</span>
						<div class="seg-row" role="group" aria-label="Target architectural scale">
							<button type="button" class="seg-btn" class:active={scaleKey === '1/4'} onclick={() => (scaleKey = '1/4')}>1/4" = 1'</button>
							<button type="button" class="seg-btn" class:active={scaleKey === '3/16'} onclick={() => (scaleKey = '3/16')}>3/16" = 1'</button>
							<button type="button" class="seg-btn" class:active={scaleKey === '1/8'} onclick={() => (scaleKey = '1/8')}>1/8" = 1'</button>
						</div>
					</div>
				</div>

				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">Recommended Sheet</div>
						<div class="mono kpi-val">{recommendedSheet.name}</div>
						<div class="kpi-sub mono">{recommendedSheet.fitsExact ? `Exact ${activeScale.label}` : 'Step down scale or fit'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Paper Footprint ({activeScale.ratio})</div>
						<div class="mono kpi-val">{paperWidthIn.toFixed(2)}" × {paperDepthIn.toFixed(2)}"</div>
						<div class="kpi-sub mono">At {activeScale.label}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Gross Footprint ({stories > 1 ? `${stories} floors` : '1 floor'})</div>
						<div class="mono kpi-val">{grossFootprintSqFt.toLocaleString('en-US')} sq ft</div>
						<div class="kpi-sub mono">
							{stories > 1 ? `${totalMultiStorySqFt.toLocaleString('en-US')} sq ft total` : 'Single-level footprint'}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Exterior Perimeter</div>
						<div class="mono kpi-val">{perimeterLinearFt.toLocaleString('en-US')} LF</div>
						<div class="kpi-sub mono">2 × ({widthFt}' + {depthFt}')</div>
					</div>
				</div>

				<div class="sheet-layout-grid">
					<div class="sheet-svg-box">
						<div class="sheet-svg-head mono">
							<span>Sheet Fit Preview: {recommendedSheet.spec.name}</span>
							<span>{recommendedSheet.status}</span>
						</div>
						<svg viewBox="0 0 440 260" class="sheet-svg" role="img" aria-label="Scaled architectural sheet preview">
							<rect x="0" y="0" width="440" height="260" fill="#F7F7F5" />
							<!-- Sheet Outline -->
							<rect
								x={sheetPreview.sx}
								y={sheetPreview.sy}
								width={sheetPreview.sheetPxW}
								height={sheetPreview.sheetPxH}
								fill="#FFFFFF"
								stroke="#111418"
								stroke-width="1.5"
							/>
							<!-- Title Block -->
							<rect
								x={sheetPreview.titleBlockX}
								y={sheetPreview.titleBlockY}
								width={sheetPreview.titleBlockW}
								height={sheetPreview.titleBlockH}
								fill="#F7F7F5"
								stroke="#DCDFE4"
								stroke-width="1"
							/>
							<text
								x={sheetPreview.titleBlockX + sheetPreview.titleBlockW / 2}
								y={sheetPreview.titleBlockY + sheetPreview.titleBlockH / 2}
								text-anchor="middle"
								font-family="JetBrains Mono, monospace"
								font-size="8.5"
								fill="#525B66"
								transform={`rotate(-90 ${sheetPreview.titleBlockX + sheetPreview.titleBlockW / 2} ${sheetPreview.titleBlockY + sheetPreview.titleBlockH / 2})`}
							>
								TITLE BLOCK · A1.0
							</text>
							<!-- Scaled Building Footprint -->
							<rect
								x={sheetPreview.planX}
								y={sheetPreview.planY}
								width={sheetPreview.planPxW}
								height={sheetPreview.planPxH}
								fill={recommendedSheet.fitsExact ? 'rgba(29, 78, 216, 0.10)' : 'rgba(180, 83, 9, 0.12)'}
								stroke={recommendedSheet.fitsExact ? '#1D4ED8' : '#B45309'}
								stroke-width="1.5"
							/>
							<text
								x={sheetPreview.planX + sheetPreview.planPxW / 2}
								y={sheetPreview.planY + sheetPreview.planPxH / 2 - 4}
								text-anchor="middle"
								font-family="JetBrains Mono, monospace"
								font-size="10"
								font-weight="600"
								fill="#111418"
							>
								{widthFt}' × {depthFt}'
							</text>
							<text
								x={sheetPreview.planX + sheetPreview.planPxW / 2}
								y={sheetPreview.planY + sheetPreview.planPxH / 2 + 10}
								text-anchor="middle"
								font-family="JetBrains Mono, monospace"
								font-size="9"
								fill="#525B66"
							>
								{paperWidthIn.toFixed(1)}" × {paperDepthIn.toFixed(1)}" on paper
							</text>
						</svg>
					</div>

					<div class="table-scroll">
						<table class="spec-table">
							<thead>
								<tr>
									<th>Sheet Size</th>
									<th>Usable Field</th>
									<th>Max Footprint ({activeScale.label})</th>
									<th>Fit Status</th>
								</tr>
							</thead>
							<tbody>
								{#each sheetFitRows as row}
									<tr class:highlight-row={row.fits && row.id === recommendedSheet.spec.id}>
										<td class="cell-strong">{row.name}</td>
										<td class="mono">{row.usableW}" × {row.usableH}"</td>
										<td class="mono">{row.maxWidthAtScaleFt}' × {row.maxDepthAtScaleFt}'</td>
										<td class="mono" class:cell-pass={row.fits} class:cell-warn={!row.fits}>
											{row.fits ? 'Fits with title block' : 'Too large at scale'}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>

				<div class="calc-footer-row">
					<p class="tier-rec-note">
						<strong>Ready to draft your {widthFt}' × {depthFt}' as-built?</strong> Start from a blank grid,
						trace a field sketch or PDF, or adapt the 3-bed ranch baseline in TrueDraft Studio.
					</p>
					<div class="footer-btns">
						<a href="/studio?modal=trace" class="btn btn-primary btn-sm">Trace Sketch / PDF →</a>
						<a href="/studio?blank=1" class="btn btn-sm">Start Blank Plan</a>
					</div>
				</div>
			</div>

			<div class="scope-notice">
				<strong>Honest Conceptual &amp; Existing-Conditions Drafting Scope:</strong> TrueDraft CAD
				produces scaled existing-conditions and conceptual drawings (<span class="mono">1/4"=1'</span>,
				<span class="mono">3/16"=1'</span>, <span class="mono">1/8"=1'</span>, <span class="mono">1:50</span>,
				<span class="mono">1:100</span>) and AIA-layered AutoCAD <span class="mono">.DXF</span> files
				for space planning, remodeling, contractor bids, and architect handoff. Always verify dimensions
				on site; local building permit sets that require a structural or architectural stamp must be
				reviewed and sealed by a licensed professional.
			</div>
		</section>

		<section class="section">
			<h2>How to Draft an As-Built Floor Plan in 3 Steps</h2>
			<div class="step-grid">
				{#each workflowSteps as s}
					<div class="step-card">
						<div class="mono step-num">{s.step}</div>
						<h3>{s.title}</h3>
						<p>{s.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Field Measurement Checklist for Accurate As-Builts</h2>
			<p class="section-sub">
				Before drafting in Studio, walk the structure with a laser distance meter and capture
				these four measurement groups so interior room dimensions reconcile cleanly with the
				exterior shell.
			</p>
			<div class="checklist-grid">
				{#each checklistItems as item}
					<div class="checklist-card">
						<h3>{item.category}</h3>
						<p>{item.items}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Trace a Field Sketch or PDF Into a Scaled As-Built CAD Plan (40s)"
				subheading="See how TrueDraft CAD turns an existing floor plan image into corner-snapped 2D walls, live 3D cutaway, scaled Blueprint PDF, and AIA-layered AutoCAD .DXF."
			/>
		</section>

		<section class="section">
			<h2>As-Built Floor Plan FAQ</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?modal=trace" class="btn btn-primary">Trace Sketch or PDF →</a>
				<a href="/studio?blank=1" class="btn">Start Blank As-Built</a>
				<a href="/studio?template=ranch-3br" class="btn">Open 3-Bed Ranch Base</a>
			</div>
		</section>

		<section class="section">
			<h2>Related Drafting &amp; Remodel Workflows</h2>
			<div class="cross-links">
				{#each crossLinks as item}
					<a href={item.href} class="cross-link">{item.label} →</a>
				{/each}
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 56px 0 80px;
	}

	.hero-grid {
		display: grid;
		grid-template-columns: 1.15fr 1fr;
		gap: 36px;
		align-items: center;
		padding-bottom: 44px;
		border-bottom: 1px solid var(--td-line);
	}

	h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.12;
		margin-bottom: 16px;
	}

	h2 {
		font-size: clamp(20px, 2.5vw, 26px);
		margin-bottom: 10px;
	}

	h3 {
		font-size: 16px;
		margin-bottom: 8px;
	}

	.lead {
		font-size: 15.5px;
		color: var(--td-ink-secondary);
		margin: 0 0 22px;
		line-height: 1.6;
	}

	.actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.hero-note {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-muted);
	}

	.preview-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 14px;
	}

	.preview-frame {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		overflow: hidden;
	}

	.preview-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		padding-top: 10px;
		font-size: 11.5px;
		color: var(--td-ink-secondary);
	}

	.section {
		padding-top: 44px;
	}

	.section-sub {
		margin: 0 0 20px;
		font-size: 14.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		line-height: 1.6;
	}

	.calc-shell {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 24px;
	}

	.calc-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 18px 24px;
		align-items: flex-end;
		padding-bottom: 22px;
		border-bottom: 1px solid var(--td-line);
	}

	.ctrl-group {
		display: flex;
		flex-direction: column;
		gap: 7px;
	}

	.slider-group {
		min-width: 190px;
		flex: 1 1 200px;
	}

	.ctrl-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
	}

	.ctrl-label {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.ctrl-val {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-accent);
	}

	input[type='range'] {
		width: 100%;
		accent-color: var(--td-accent);
		cursor: pointer;
	}

	.range-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 10.5px;
		color: var(--td-ink-muted);
	}

	.seg-row {
		display: inline-flex;
		flex-wrap: wrap;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		overflow: hidden;
		background: var(--td-bg);
	}

	.seg-btn {
		appearance: none;
		border: none;
		border-right: 1px solid var(--td-line);
		background: transparent;
		color: var(--td-ink-secondary);
		padding: 8px 13px;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition: background 120ms ease, color 120ms ease;
	}

	.seg-btn:last-child {
		border-right: none;
	}

	.seg-btn:hover {
		background: var(--td-surface);
		color: var(--td-ink);
	}

	.seg-btn.active {
		background: var(--td-accent);
		color: #ffffff;
		font-weight: 600;
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 12px;
		padding: 20px 0;
		border-bottom: 1px solid var(--td-line);
	}

	.kpi-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		padding: 14px 16px;
		min-width: 0;
	}

	.kpi-box.kpi-highlight {
		background: var(--td-accent-soft);
		border-color: var(--td-accent-border);
	}

	.kpi-label {
		font-size: 12px;
		color: var(--td-ink-secondary);
		margin-bottom: 6px;
		font-weight: 500;
	}

	.kpi-val {
		font-size: 19px;
		font-weight: 700;
		color: var(--td-ink);
		line-height: 1.25;
		margin-bottom: 4px;
	}

	.kpi-sub {
		font-size: 11.5px;
		color: var(--td-accent);
	}

	.sheet-layout-grid {
		display: grid;
		grid-template-columns: 1fr 1.15fr;
		gap: 18px;
		padding-top: 20px;
		align-items: start;
	}

	.sheet-svg-box {
		border: 1px solid var(--td-line);
		background: var(--td-bg);
	}

	.sheet-svg-head {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		flex-wrap: wrap;
		padding: 8px 12px;
		border-bottom: 1px solid var(--td-line);
		background: var(--td-surface);
		font-size: 11px;
		color: var(--td-ink-secondary);
	}

	.sheet-svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.table-scroll {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 13px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 10px 12px;
		border-bottom: 1px solid var(--td-line);
		border-right: 1px solid var(--td-line);
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-family: var(--font-display);
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.spec-table td {
		color: var(--td-ink-secondary);
		line-height: 1.45;
	}

	.highlight-row td {
		background: var(--td-accent-soft);
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.cell-pass {
		color: var(--td-success);
		font-weight: 600;
	}

	.cell-warn {
		color: #b45309;
		font-weight: 600;
	}

	.calc-footer-row {
		margin-top: 18px;
		padding-top: 16px;
		border-top: 1px solid var(--td-line);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		flex-wrap: wrap;
	}

	.tier-rec-note {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
	}

	.footer-btns {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	.scope-notice {
		margin-top: 14px;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid #b45309;
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.step-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.step-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.step-num {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.step-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	.checklist-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.checklist-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.checklist-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	.qa-list {
		display: grid;
		grid-template-columns: 1fr;
		border: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.qa-item {
		padding: 20px 22px;
		border-bottom: 1px solid var(--td-line);
	}

	.qa-item:last-child {
		border-bottom: none;
	}

	.qa-item p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
		max-width: 820px;
	}

	.inline-link {
		color: var(--td-accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.bottom-actions {
		margin-top: 20px;
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	.cross-links {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
	}

	.cross-link {
		display: block;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
		transition: border-color 120ms ease, color 120ms ease;
	}

	.cross-link:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 960px) {
		.hero-grid,
		.sheet-layout-grid {
			grid-template-columns: 1fr;
		}
		.kpi-grid,
		.step-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 640px) {
		.checklist-grid,
		.step-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 560px) {
		.page {
			padding: 36px 0 60px;
		}
		.calc-shell {
			padding: 16px;
		}
		.kpi-grid,
		.cross-links {
			grid-template-columns: 1fr;
		}
		.ctrl-group {
			width: 100%;
		}
		.seg-row {
			width: 100%;
		}
		.seg-btn {
			flex: 1 1 auto;
			text-align: center;
		}
	}
</style>
