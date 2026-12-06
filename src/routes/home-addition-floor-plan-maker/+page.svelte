<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type AdditionTypeId = 'primary-suite' | 'family-bumpout' | 'kitchen-expansion' | 'second-story';

	interface AdditionPreset {
		id: AdditionTypeId;
		label: string;
		defaultW: number;
		defaultD: number;
		defaultInteriorLf: number;
		templateHref: string;
		templateLabel: string;
		framingNote: string;
		tieInNote: string;
	}

	const ADDITION_TYPES: AdditionPreset[] = [
		{
			id: 'primary-suite',
			label: 'Primary Bedroom Suite',
			defaultW: 24,
			defaultD: 16,
			defaultInteriorLf: 26,
			templateHref: '/studio?template=primary-bath',
			templateLabel: 'Open Primary Bath & Suite Starter',
			framingNote:
				'2x6 insulated exterior envelope (3 new exterior walls) with 2x4 interior partitions separating bedroom, walk-in closet, and primary bathroom wet wall.',
			tieInNote:
				'Tie-in wall connects directly to existing house corridor; typically requires a 36" framed hallway opening and roof ridge/valley framing tie-in.'
		},
		{
			id: 'family-bumpout',
			label: 'Family Room Bump-Out',
			defaultW: 20,
			defaultD: 14,
			defaultInteriorLf: 0,
			templateHref: '/studio?template=craftsman-2br',
			templateLabel: 'Open Craftsman Floor Plan Starter',
			framingNote:
				'Open-span 2x6 exterior bump-out with large window headers and optional cased opening or flush structural beam along the existing rear house wall.',
			tieInNote:
				'Removing part of the existing exterior wall along the tie-in run usually calls for an LVL or steel carrying beam sized by a licensed structural engineer.'
		},
		{
			id: 'kitchen-expansion',
			label: 'Kitchen Expansion',
			defaultW: 18,
			defaultD: 12,
			defaultInteriorLf: 10,
			templateHref: '/studio?template=kitchen-remodel',
			templateLabel: 'Open Kitchen Remodel Starter',
			framingNote:
				'2x6 exterior framing sized for island clearances (42" to 48" aisles), perimeter base cabinets, vented range hood ducting, and pantry alcove.',
			tieInNote:
				'Align new foundation stem wall or piers with existing subfloor joist elevation so new hardwood or tile runs flush across the tie-in line.'
		},
		{
			id: 'second-story',
			label: 'Second-Story Addition',
			defaultW: 32,
			defaultD: 24,
			defaultInteriorLf: 48,
			templateHref: '/studio?template=two-story-house-1840',
			templateLabel: 'Open 2-Story House Starter',
			framingNote:
				'Full 4-wall 2x6 upper-story perimeter stacked directly over existing first-floor load-bearing walls using TrueDraft Ghost Below alignment.',
			tieInNote:
				'Verify stair cutout alignment between Level 1 and Level 2, stack plumbing wet walls vertically, and have a structural engineer verify existing footings and headers.'
		}
	];

	let selectedTypeId = $state<AdditionTypeId>('primary-suite');
	let widthFt = $state<number>(24);
	let depthFt = $state<number>(16);
	let ceilingFt = $state<number>(9);

	let activeType = $derived(
		ADDITION_TYPES.find((t) => t.id === selectedTypeId) ?? ADDITION_TYPES[0]
	);

	function selectType(id: AdditionTypeId): void {
		selectedTypeId = id;
		const preset = ADDITION_TYPES.find((t) => t.id === id);
		if (preset) {
			widthFt = preset.defaultW;
			depthFt = preset.defaultD;
		}
	}

	let calc = $derived.by(() => {
		const w = Math.max(8, Math.min(60, Number.isFinite(widthFt) ? widthFt : 20));
		const d = Math.max(6, Math.min(48, Number.isFinite(depthFt) ? depthFt : 14));
		const h = Math.max(8, Math.min(12, Number.isFinite(ceilingFt) ? ceilingFt : 9));

		const grossSqFt = Math.round(w * d);
		const isSecondStory = selectedTypeId === 'second-story';

		// Tie-in wall vs new 2x6 exterior framing
		const tieInWallLf = isSecondStory ? 0 : w;
		const newExteriorWallLf = isSecondStory ? 2 * (w + d) : w + 2 * d;

		// Scale interior partition length proportionally with footprint
		const baseArea = activeType.defaultW * activeType.defaultD;
		const areaRatio = baseArea > 0 ? grossSqFt / baseArea : 1;
		const interiorWallLf = Math.round(activeType.defaultInteriorLf * Math.sqrt(areaRatio));

		// Net sq ft after 6" (0.5 ft) exterior walls & 4.5" (0.375 ft) interior walls
		const extThicknessLoss = newExteriorWallLf * 0.5;
		const intThicknessLoss = interiorWallLf * 0.375;
		const netSqFt = Math.max(40, Math.round(grossSqFt - extThicknessLoss - intThicknessLoss));

		// Drywall 4x8 sheets: exterior interior face + tie-in face (1 side) + interior walls (2 sides) + ceiling + 10% waste
		const drywallWallSqFt = (newExteriorWallLf + tieInWallLf) * h + interiorWallLf * 2 * h;
		const drywallTotalSqFt = drywallWallSqFt + netSqFt;
		const drywallSheets = Math.ceil((drywallTotalSqFt * 1.1) / 32);

		// Flooring + 10% waste
		const flooringOrderSqFt = Math.ceil(netSqFt * 1.1);

		// Baseboard linear feet (new exterior + tie-in + 2x interior partitions)
		const baseboardLf = Math.ceil((newExteriorWallLf + tieInWallLf + interiorWallLf * 2) * 1.08);

		return {
			w,
			d,
			h,
			grossSqFt,
			netSqFt,
			tieInWallLf,
			newExteriorWallLf,
			interiorWallLf,
			drywallSheets,
			flooringOrderSqFt,
			baseboardLf,
			isSecondStory
		};
	});

	const starterLinks = [
		{
			href: '/studio?template=two-story-house-1840',
			title: '2-Story House (1,840 sq ft)',
			meta: 'Multi-story Ghost Below alignment',
			desc: 'Ideal starting point for second-story additions, over-garage suites, and aligned staircase layouts.'
		},
		{
			href: '/studio?template=craftsman-2br',
			title: '2-Bed Craftsman Cottage',
			meta: "42' x 28' single-story plan",
			desc: 'Extend the rear or side walls to test family room bump-outs, sunrooms, or primary bedroom wing additions.'
		},
		{
			href: '/studio?template=primary-bath',
			title: 'Primary Bathroom Suite',
			meta: "16' x 10.5' wet-zone layout",
			desc: 'Drop double vanities, walk-in shower, soaking tub, and water closet directly into your primary suite addition.'
		}
	];

	const wallSpecs = [
		{
			assembly: 'New Exterior Walls (2x6)',
			thickness: '6.0" modeled (5.5" stud + sheathing + 1/2" drywall)',
			usage: 'Standard modern US residential exterior addition framing with R-19 to R-21 cavity insulation.'
		},
		{
			assembly: 'Interior Partition Walls (2x4)',
			thickness: '4.5" modeled (3.5" stud + 1/2" drywall both sides)',
			usage: 'Bedroom, closet, hallway, and bathroom room dividers inside the new addition footprint.'
		},
		{
			assembly: 'Plumbing Wet Walls (2x6)',
			thickness: '6.0" modeled interior wall',
			usage: 'Recommended behind primary bath showers, double vanities, and kitchen sink tie-ins for 3" DWV stacks.'
		},
		{
			assembly: 'Ghost Below Multi-Story Alignment',
			thickness: 'Aligned X/Y floor origin across Level 1 & Level 2',
			usage: 'Displays Level 1 bearing walls and stair openings faintly under Level 2 so second-story framing stacks cleanly.'
		}
	];

	const faqs = [
		{
			q: 'How do I plan a second-story home addition in TrueDraft CAD?',
			a: 'Create or load your existing first-floor footprint on Level 1, then add Level 2 in the floor switcher and toggle Ghost Below on. Level 1 walls and stairs appear as a crisp reference underlay so you can align load-bearing exterior walls, stairwell cutouts, and vertical plumbing stacks accurately.'
		},
		{
			q: 'Can I distinguish 2x6 exterior walls from 2x4 interior partitions?',
			a: 'Yes. Every wall in TrueDraft CAD has an explicit thickness and exterior/interior classification (defaulting to 6" for 2x6 exterior walls and 4.5" for 2x4 interior walls), and exports onto separate A-WALL and A-WALL-INTR layers in AutoCAD .DXF.'
		},
		{
			q: 'Can I trace my existing house floor plan before drawing the addition?',
			a: 'Yes. Upload a scan, photo, or PDF screenshot of your existing home into AI Sketch Trace (2 free traces every 24 hours, zero signup) or import an existing AutoCAD .DXF file, calibrate one known wall dimension, and draft your new room addition directly onto the existing footprint.'
		},
		{
			q: 'What export formats can I hand to my general contractor or structural engineer?',
			a: 'Download a free watermarked proof PDF (A1.1 + A2.0) to review layouts immediately. Unlock clean 1/4" = 1\'-0" vector PDF blueprint packets, AIA-layered AutoCAD .DXF, 3D .OBJ, watertight 3D-print .STL, and .CSV drywall/flooring takeoffs for $9 once (Single Project) or $29 once (Pro Lifetime with Multi-Story PDF packets).'
		}
	];

	const relatedLinks = [
		{ href: '/two-story-house-plan-maker', label: '2-Story House Plan Maker' },
		{ href: '/garage-conversion-adu-floor-plan', label: 'Garage Conversion ADU Maker' },
		{ href: '/kitchen-floor-plan-maker', label: 'Kitchen Remodel Maker' },
		{ href: '/bathroom-floor-plan-maker', label: 'Bathroom Floor Plan Maker' },
		{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/home-addition-floor-plan-maker',
				description:
					'Browser home addition floor plan maker for primary suite additions, family room bump-outs, kitchen expansions, sunrooms, and second-story additions with Ghost Below alignment, material takeoff estimator, scaled PDF blueprints, and AutoCAD .DXF export.',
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
						name: 'Home Addition Floor Plan Maker',
						item: 'https://www.truedraftcad.com/home-addition-floor-plan-maker'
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
	<title>Home Addition &amp; Room Bump-Out Floor Plan Maker | TrueDraft CAD</title>
	<meta
		name="description"
		content="Draft primary suite additions, family room bump-outs, kitchen expansions, sunrooms, and second-story additions to scale in your browser. Calculate net sq ft, tie-in wall framing, drywall, and flooring takeoffs, then export scaled PDF and AutoCAD .DXF."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/home-addition-floor-plan-maker" />
	<meta
		property="og:title"
		content="Home Addition &amp; Room Bump-Out Floor Plan Maker | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Interactive home addition footprint and material takeoff estimator with multi-story Ghost Below alignment, 2x6 vs 2x4 wall framing, scaled PDF blueprints, and AutoCAD .DXF export."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/home-addition-floor-plan-maker" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="Home Addition Floor Plan Maker &amp; Takeoff Estimator | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Size a primary suite, bump-out, kitchen expansion, or second-story addition with live drywall and flooring takeoffs, then draft to scale with zero signup."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Home Addition and Room Bump-Out Floor Plan Maker</h1>
			<p class="lead">
				Lay out a primary bedroom suite, family room bump-out, sunroom, kitchen expansion, or
				second-story addition to exact <span class="mono">1/16"</span> tolerances in your browser.
				Align upper levels over existing bearing walls with Multi-Story
				<span class="mono">Ghost Below</span>, model <span class="mono">2x6</span> exterior vs
				<span class="mono">2x4</span> interior framing, and export scaled
				<span class="mono">1/4" = 1'-0"</span> PDF blueprints and AutoCAD
				<span class="mono">.DXF</span> files.
			</p>
			<div class="actions">
				<a href="/studio?template=two-story-house-1840" class="btn btn-primary">
					Open 2-Story Addition Studio
				</a>
				<a href="/studio?template=craftsman-2br" class="btn">Open Craftsman Bump-Out Starter</a>
				<a href="/studio?modal=trace" class="btn">Trace Existing House Plan</a>
			</div>
			<p class="hero-note">
				Free first-visit studio with zero signup: full 2D/3D multi-story CAD, 14 templates, .DXF
				import, 2 free AI traces/24h, and watermarked proof PDFs (<span class="mono">A1.1 + A2.0</span
				>).
			</p>
		</section>

		<section class="section">
			<h2>Home Addition Footprint &amp; Material Takeoff Estimator</h2>
			<p class="section-sub">
				Select an addition type and adjust width and depth to estimate net interior area, tie-in
				wall linear feet, 4x8 drywall sheets, flooring with 10% waste, and framing notes.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field-group">
						<span class="field-label">Addition Project Type</span>
						<div class="type-grid" role="radiogroup" aria-label="Addition project type">
							{#each ADDITION_TYPES as type}
								<button
									type="button"
									role="radio"
									aria-checked={selectedTypeId === type.id}
									class="type-btn"
									class:active={selectedTypeId === type.id}
									onclick={() => selectType(type.id)}
								>
									{type.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="dim-inputs">
						<label class="field-group">
							<span class="field-label">Addition Width (ft): <span class="mono">{calc.w}'</span></span>
							<input
								type="range"
								min="8"
								max="48"
								step="1"
								bind:value={widthFt}
								class="range-input"
							/>
							<input
								type="number"
								min="8"
								max="60"
								step="1"
								bind:value={widthFt}
								class="num-input mono"
							/>
						</label>

						<label class="field-group">
							<span class="field-label">Addition Depth (ft): <span class="mono">{calc.d}'</span></span>
							<input
								type="range"
								min="6"
								max="40"
								step="1"
								bind:value={depthFt}
								class="range-input"
							/>
							<input
								type="number"
								min="6"
								max="48"
								step="1"
								bind:value={depthFt}
								class="num-input mono"
							/>
						</label>
					</div>

					<div class="field-group">
						<label class="field-label" for="add-ceiling">
							Ceiling Height: <span class="mono">{calc.h}'-0"</span>
						</label>
						<input
							id="add-ceiling"
							type="range"
							min="8"
							max="11"
							step="1"
							bind:value={ceilingFt}
							class="range-input"
						/>
						<div class="range-marks mono">
							<span>8'-0"</span>
							<span>9'-0"</span>
							<span>10'-0"</span>
							<span>11'-0"</span>
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Net Interior Area</span>
							<span class="kpi-val mono accent">{calc.netSqFt} sq ft</span>
							<span class="kpi-sub mono">{calc.grossSqFt} sq ft gross ({calc.w}' x {calc.d}')</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">
								{calc.isSecondStory ? 'Stacked Perimeter (4 Walls)' : 'Existing Wall Tie-In'}
							</span>
							<span class="kpi-val mono">
								{calc.isSecondStory ? `${calc.newExteriorWallLf} lin ft` : `${calc.tieInWallLf} lin ft`}
							</span>
							<span class="kpi-sub">
								{calc.isSecondStory ? 'Aligned over Level 1 bearing walls' : `Plus ${calc.newExteriorWallLf} lf new 2x6 exterior`}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Drywall (4x8 Sheets)</span>
							<span class="kpi-val mono">{calc.drywallSheets} sheets</span>
							<span class="kpi-sub">Walls + ceiling + 10% waste</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Flooring (+10% Waste)</span>
							<span class="kpi-val mono">{calc.flooringOrderSqFt} sq ft</span>
							<span class="kpi-sub mono">~{calc.baseboardLf} lin ft baseboard trim</span>
						</div>
					</div>

					<div class="notes-stack">
						<div class="note-card">
							<div class="note-title">Framing &amp; Wall Assembly Notes</div>
							<p>{activeType.framingNote}</p>
						</div>
						<div class="note-card">
							<div class="note-title">Structural Tie-In &amp; Alignment</div>
							<p>{activeType.tieInNote}</p>
						</div>
					</div>

					<div class="result-cta">
						<a href={activeType.templateHref} class="btn btn-primary">
							{activeType.templateLabel}
						</a>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>1-Click Starter Templates for Home Additions</h2>
			<p class="section-sub">
				Launch a pre-built residential layout directly in the browser studio, then extend exterior
				walls, add a second story with Ghost Below, or trace your existing survey.
			</p>
			<div class="starter-grid">
				{#each starterLinks as item}
					<a href={item.href} class="starter-card">
						<div>
							<div class="starter-title">{item.title}</div>
							<div class="mono starter-meta">{item.meta}</div>
							<p class="starter-desc">{item.desc}</p>
						</div>
						<span class="starter-open">Open in CAD Studio -></span>
					</a>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Multi-Story Ghost Below &amp; Residential Framing Reference</h2>
			<p class="section-sub">
				TrueDraft CAD models wall assemblies at real US stud thicknesses so room clearances and
				stacked bearing walls remain accurate from 2D drafting through 3D inspection.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>CAD Feature / Wall Assembly</th>
							<th>Modeled Dimension</th>
							<th>Addition Planning Notes</th>
						</tr>
					</thead>
					<tbody>
						{#each wallSpecs as row}
							<tr>
								<td class="cell-strong">{row.assembly}</td>
								<td class="mono cell-accent">{row.thickness}</td>
								<td>{row.usage}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="code-notice">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates scaled architectural
				floor plans, CAD files, and material estimates for space planning, renovation design, and
				contractor communication. Verify all measurements on site before construction. Building
				permit submissions for structural tie-ins, foundations, and second-story additions may
				require review and a stamp from a licensed architect or structural engineer.
			</div>
		</section>

		<section class="section">
			<div class="pricing-strip">
				<div class="pricing-head">
					<div>
						<h2>One-Time Pricing, Zero Subscriptions</h2>
						<p class="section-sub">
							Draft multi-story additions and preview scaled sheets free with zero signup. Upgrade
							once when you are ready for clean exports.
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
							Clean scaled PDF (<span class="mono">A1.0 + A2.0</span>), AutoCAD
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
							5 seats, 500 AI traces, Custom Firm Branding, and commercial client deliverables.
						</p>
					</div>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="barndo-adu"
				heading="Watch: Plan Residential Additions & ADU Floor Plans in 2D and Live 3D Cutaway (38s)"
				subheading="See how residential additions, shop-houses, and backyard ADU footprints are drafted in 2D, inspected in live 3D cutaway, and exported to true-scale Blueprint PDF, AutoCAD .DXF, and watertight .STL."
			/>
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
			<h2>Related Floor Plan Tools</h2>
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

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(290px, 1fr) minmax(340px, 1.35fr);
		gap: 20px;
		align-items: start;
	}

	.calc-panel,
	.calc-results {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 20px;
	}

	.calc-panel {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.type-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	.type-btn {
		padding: 10px 12px;
		font-size: 13px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		text-align: left;
		cursor: pointer;
	}

	.type-btn:hover {
		border-color: var(--td-ink);
	}

	.type-btn.active {
		background: var(--td-accent);
		border-color: var(--td-accent);
		color: #ffffff;
	}

	.dim-inputs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}

	.range-input {
		width: 100%;
		accent-color: var(--td-accent);
	}

	.num-input {
		width: 100%;
		padding: 7px 10px;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
		color: var(--td-ink);
		font-size: 13.5px;
	}

	.range-marks {
		display: flex;
		justify-content: space-between;
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.calc-results {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
	}

	.kpi-card {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.kpi-label {
		font-size: 12px;
		color: var(--td-ink-secondary);
		font-weight: 500;
	}

	.kpi-val {
		font-size: 20px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-val.accent {
		color: var(--td-accent);
	}

	.kpi-sub {
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.notes-stack {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}

	.note-card {
		background: var(--td-surface-muted);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 12px 14px;
	}

	.note-title {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
		margin-bottom: 5px;
	}

	.note-card p {
		margin: 0;
		font-size: 12.5px;
		color: var(--td-ink-secondary);
		line-height: 1.5;
	}

	.result-cta {
		display: flex;
		justify-content: flex-end;
	}

	.starter-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.starter-card {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 14px;
		padding: 18px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		transition: border-color 120ms ease;
	}

	.starter-card:hover {
		border-color: var(--td-accent);
	}

	.starter-title {
		font-family: var(--font-display);
		font-size: 16px;
		font-weight: 700;
		color: var(--td-ink);
		margin-bottom: 4px;
	}

	.starter-meta {
		font-size: 12px;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.starter-desc {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.starter-open {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-accent);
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
		.calc-grid,
		.starter-grid,
		.tier-grid,
		.faq-list {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.type-grid,
		.dim-inputs,
		.kpi-grid,
		.notes-stack {
			grid-template-columns: 1fr;
		}
	}
</style>
