<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type TinyMode = 'thow' | 'cabin';

	let mode = $state<TinyMode>('thow');
	let cabinWidthFt = $state<number>(14);
	let lengthFt = $state<number>(24);
	let includeLoft = $state<boolean>(true);

	function formatFtIn(feetVal: number): string {
		const totalIn = Math.round(feetVal * 12);
		const ft = Math.floor(totalIn / 12);
		const inches = totalIn % 12;
		return `${ft}'-${inches}"`;
	}

	let calc = $derived.by(() => {
		const extWidthFt = mode === 'thow' ? 8.5 : Math.max(12, Math.min(16, Number.isFinite(cabinWidthFt) ? cabinWidthFt : 14));
		const extLengthFt = Math.max(16, Math.min(36, Number.isFinite(lengthFt) ? lengthFt : 24));

		// Wall thickness per side: THOW typically uses 2x4 framed walls (~4.5" / 0.375 ft); Foundation Cabin uses 2x6 (~6" / 0.5 ft)
		const wallThicknessIn = mode === 'thow' ? 4.5 : 6.0;
		const wallLossFt = (wallThicknessIn * 2) / 12;

		const clearWidthFt = Math.max(6, extWidthFt - wallLossFt);
		const clearLengthFt = Math.max(12, extLengthFt - wallLossFt);

		const grossGroundSqFt = Math.round(extWidthFt * extLengthFt);
		const netGroundSqFt = Math.round(clearWidthFt * clearLengthFt);

		// Optional sleeping loft (~8' to 10' deep over bathroom/kitchen end)
		const loftDepthFt = includeLoft ? Math.min(10, Math.max(7.5, Math.round(clearLengthFt * 0.34))) : 0;
		const loftSqFt = includeLoft ? Math.round(clearWidthFt * loftDepthFt) : 0;
		const totalHabitableSqFt = netGroundSqFt + loftSqFt;

		// Clearance breakdown
		const kitchenCounterDepthFt = 2.0; // 24" base cabinets
		const kitchenClearAisleIn = Math.round((clearWidthFt - kitchenCounterDepthFt) * 12);
		const galleyDualAisleIn = Math.round((clearWidthFt - kitchenCounterDepthFt * 2) * 12);

		const bathLengthFt = mode === 'thow' ? 5.5 : 7.0;
		const bathSqFt = Math.round(clearWidthFt * bathLengthFt);

		const kitchenLengthFt = Math.min(10, Math.max(6, Math.round(clearLengthFt * 0.32)));
		const kitchenSqFt = Math.round(clearWidthFt * kitchenLengthFt);

		const groundSleepSqFt = includeLoft ? 0 : Math.round(clearWidthFt * 7.5);
		const livingSqFt = Math.max(40, netGroundSqFt - bathSqFt - kitchenSqFt - groundSleepSqFt);

		const clearances = [
			{
				zone: 'Kitchen Counter & Aisle',
				area: `${kitchenSqFt} sq ft`,
				clearance:
					mode === 'thow'
						? `${kitchenClearAisleIn}" single-wall aisle (${galleyDualAisleIn}" if dual-galley)`
						: `${kitchenClearAisleIn}" single-wall / ${galleyDualAisleIn}" dual-galley aisle`,
				note:
					galleyDualAisleIn >= 36
						? 'Comfortable passage for 24" base cabinets and appliance door swings.'
						: 'Use a single-wall kitchen or 18" compact opposite counter to keep a 36"+ clear aisle.'
			},
			{
				zone: 'Full Bathroom & Wet Zone',
				area: `${bathSqFt} sq ft`,
				clearance: `${formatFtIn(clearWidthFt)} wide x ${formatFtIn(bathLengthFt)} deep`,
				note:
					mode === 'thow'
						? 'Fits 32"x32" shower stall, compact 18" vanity, and standard or composting toilet.'
						: 'Fits full 30"x60" tub/shower, 24" vanity, linen niche, and stacked laundry.'
			},
			{
				zone: includeLoft ? 'Living & Entry Lounge (Loft Above)' : 'Living & Ground-Floor Sleep',
				area: `${livingSqFt + groundSleepSqFt} sq ft`,
				clearance: `${formatFtIn(clearWidthFt)} clear interior span`,
				note: includeLoft
					? `Sleeping loft adds ${loftSqFt} sq ft (${formatFtIn(clearWidthFt)} x ${formatFtIn(loftDepthFt)}) above bath/kitchen.`
					: 'Main-level sleeping eliminates ladder/stair climb for aging-in-place or cabin accessibility.'
			}
		];

		return {
			extWidthFt,
			extLengthFt,
			wallThicknessIn,
			clearWidthFt,
			clearLengthFt,
			grossGroundSqFt,
			netGroundSqFt,
			loftSqFt,
			loftDepthFt,
			totalHabitableSqFt,
			clearances
		};
	});

	const tinyFeatures = [
		{
			feature: '1/16" Fractional-Inch Snapping',
			spec: 'Exact imperial (ft-in) or metric (mm/m) drafting',
			detail: 'In an 8.5 ft highway-legal trailer, every inch matters. Snap wheel-well boxes, 24" base cabinets, 32" shower pans, and stair treads to exact fractions.'
		},
		{
			feature: 'Real-Time 3D Walkthrough Verification',
			spec: 'First-person eye-level & cutaway 3D viewport',
			detail: 'Walk through narrow hallways, check door swing conflicts against appliances, and verify loft headroom feel before buying lumber or ordering a trailer.'
		},
		{
			feature: 'Watertight 3D-Print .STL Scale Models',
			spec: '1:50 to 1:200 architectural scale (1.2 mm min wall)',
			detail: 'Export a physical scale model straight to Bambu Studio, PrusaSlicer, or Cura at 1:50 scale to hold your tiny house layout in your hands.'
		},
		{
			feature: 'Multi-Level Loft & Material Takeoffs',
			spec: 'Ground + Loft levels, live drywall, flooring & framing CSV',
			detail: 'Model the sleeping loft on Level 2 with Ghost Below alignment and track combined square footage, drywall sheets, and trim linear feet.'
		}
	];

	const faqs = [
		{
			q: 'What is the maximum width for a highway-legal tiny house on wheels (THOW) in the US?',
			a: 'Standard US highway-legal trailer width without an oversize-load permit is 8\'-6" (8.5 feet, or 102 inches) exterior, with maximum road height typically 13\'-6". After 2x4 wall framing, sheathing, siding, and interior finish (roughly 4.5" to 5" per side), interior clear width lands around 7\'-8" to 7\'-9".'
		},
		{
			q: 'Can I draw a tiny house sleeping loft and check clearances in 3D?',
			a: 'Yes. Add a Loft level above your Ground Floor in TrueDraft CAD, turn on Ghost Below to align the loft framing over your bathroom and kitchen walls, and switch to 3D Walkthrough or Split 2D+3D view to inspect the interior.'
		},
		{
			q: 'Does TrueDraft CAD require a monthly subscription for tiny house or cabin plans?',
			a: 'No. Draft unlimited 2D/3D tiny house and cabin plans, import .DXF files, run 2 free AI sketch traces per 24 hours, and download watermarked proof PDFs free with zero signup. Unlock clean scaled PDF, AutoCAD .DXF, 3D .OBJ, and watertight 1:50-1:200 .STL for $9 once (Single Project) or $29 once (Pro Lifetime).'
		},
		{
			q: 'Can I 3D print a physical scale model of my tiny house floor plan?',
			a: 'Yes. Tiny houses and small cabins fit comfortably at 1:50 scale on standard 256 mm FDM build plates (such as Bambu Lab or Prusa printers), with automatic 1.2 mm minimum wall thickness enforcement so thin interior partitions slice cleanly.'
		}
	];

	const relatedLinks = [
		{ href: '/adu-floor-plan-maker', label: 'ADU Floor Plan Maker' },
		{ href: '/garage-conversion-adu-floor-plan', label: 'Garage Conversion ADU Maker' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/barndominium-floor-plan-maker', label: 'Barndominium Plan Maker' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/tiny-house-floor-plan-maker',
				description:
					'Design tiny house on wheels (8.5 ft THOW) and small foundation cabin floor plans to 1/16" precision in your browser with zero subscription. Includes an interactive clearance and loft planner, 3D walkthrough, scaled PDF blueprints, AutoCAD .DXF, and 1:50-1:200 3D-print .STL export.',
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
						name: 'Tiny House Floor Plan Maker',
						item: 'https://www.truedraftcad.com/tiny-house-floor-plan-maker'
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
	<title>Tiny House &amp; Small Cabin Floor Plan Maker (No Subscription) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Draft highway-legal 8.5 ft tiny house on wheels (THOW) and small cabin floor plans to 1/16 inch precision with zero subscription. Plan interior clear widths, sleeping lofts, 3D walkthroughs, scaled PDF blueprints, and 1:50 3D-print .STL models."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/tiny-house-floor-plan-maker" />
	<meta
		property="og:title"
		content="Tiny House &amp; Small Cabin Floor Plan Maker | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Interactive tiny house on wheels (8.5 ft) and foundation cabin clearance planner with 1/16 inch browser CAD, 3D walkthroughs, scaled PDFs, AutoCAD .DXF, and 3D-print .STL export."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/tiny-house-floor-plan-maker" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="Tiny House &amp; Small Cabin Floor Plan Maker | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Check interior clear width, loft square footage, and kitchen/bath clearances for 8.5 ft THOW trailers or 12-16 ft cabins, then draft to scale with zero signup."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Tiny House and Small Cabin Floor Plan Maker</h1>
			<p class="lead">
				Draft a highway-legal <span class="mono">8'-6"</span> tiny house on wheels (THOW) or a
				<span class="mono">12'</span> to <span class="mono">16'</span> foundation cabin with exact
				<span class="mono">1/16"</span> fractional-inch snapping in your browser. Verify tight
				door swings and aisle clearances in real-time 3D walkthrough, export
				<span class="mono">1:50-1:200</span> watertight <span class="mono">.STL</span> physical
				scale models, and download scaled PDF blueprints with zero subscription.
			</p>
			<div class="actions">
				<a href="/studio?template=backyard-adu" class="btn btn-primary">
					Open Backyard Cottage Starter
				</a>
				<a href="/studio?blank=1" class="btn">Start Blank Tiny House Plan</a>
				<a href="/studio?modal=trace" class="btn">Trace Hand-Drawn Sketch</a>
			</div>
			<p class="hero-note">
				Free first-visit studio with zero signup: full 2D/3D multi-story CAD, 14 templates, .DXF
				import, 2 free AI traces/24h, and watermarked proof PDFs (<span class="mono">A1.1 + A2.0</span
				>).
			</p>
		</section>

		<section class="section">
			<h2>Tiny House &amp; Cabin Clearance Planner</h2>
			<p class="section-sub">
				Switch between a highway-legal 8.5 ft THOW trailer and a 12-16 ft foundation cabin to check
				true interior clear width after wall thickness, ground plus sleeping loft area, and
				kitchen, bath, and living clearances.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field-group">
						<span class="field-label">Build Type &amp; Exterior Width</span>
						<div class="seg-group" role="radiogroup" aria-label="Tiny house build type">
							<button
								type="button"
								role="radio"
								aria-checked={mode === 'thow'}
								class="seg-btn"
								class:active={mode === 'thow'}
								onclick={() => (mode = 'thow')}
							>
								Trailer THOW (8.5' wide)
							</button>
							<button
								type="button"
								role="radio"
								aria-checked={mode === 'cabin'}
								class="seg-btn"
								class:active={mode === 'cabin'}
								onclick={() => (mode = 'cabin')}
							>
								Foundation Cabin (12-16')
							</button>
						</div>
					</div>

					{#if mode === 'cabin'}
						<div class="field-group">
							<label class="field-label" for="cabin-width">
								Cabin Exterior Width: <span class="mono">{calc.extWidthFt}'-0"</span>
							</label>
							<input
								id="cabin-width"
								type="range"
								min="12"
								max="16"
								step="1"
								bind:value={cabinWidthFt}
								class="range-input"
							/>
							<div class="range-marks mono">
								<span>12'</span>
								<span>14'</span>
								<span>16'</span>
							</div>
						</div>
					{:else}
						<div class="info-pill">
							<span class="mono">8'-6" (102")</span> US highway-legal exterior width modeled with
							<span class="mono">4.5"</span> 2x4 insulated walls.
						</div>
					{/if}

					<div class="field-group">
						<label class="field-label" for="tiny-length">
							Exterior Length: <span class="mono">{calc.extLengthFt}'-0"</span>
						</label>
						<input
							id="tiny-length"
							type="range"
							min="16"
							max="36"
							step="2"
							bind:value={lengthFt}
							class="range-input"
						/>
						<div class="range-marks mono">
							<span>16'</span>
							<span>24'</span>
							<span>30'</span>
							<span>36'</span>
						</div>
					</div>

					<label class="toggle-row">
						<input type="checkbox" bind:checked={includeLoft} />
						<span>Include Elevated Sleeping Loft (+{calc.loftSqFt} sq ft)</span>
					</label>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Interior Clear Width</span>
							<span class="kpi-val mono accent">{formatFtIn(calc.clearWidthFt)}</span>
							<span class="kpi-sub">After {calc.wallThicknessIn}" walls both sides</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Ground Floor Net Area</span>
							<span class="kpi-val mono">{calc.netGroundSqFt} sq ft</span>
							<span class="kpi-sub mono">{calc.grossGroundSqFt} sq ft gross footprint</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Sleeping Loft Area</span>
							<span class="kpi-val mono">{includeLoft ? `${calc.loftSqFt} sq ft` : 'None'}</span>
							<span class="kpi-sub">
								{includeLoft ? `${formatFtIn(calc.loftDepthFt)} deep loft deck` : 'Single-level layout'}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Total Usable Space</span>
							<span class="kpi-val mono">{calc.totalHabitableSqFt} sq ft</span>
							<span class="kpi-sub">Ground + loft combined</span>
						</div>
					</div>

					<div class="alloc-card">
						<div class="alloc-head">Kitchen, Bath &amp; Living Clearance Breakdown</div>
						<table class="alloc-table">
							<tbody>
								{#each calc.clearances as item}
									<tr>
										<td class="cell-strong">{item.zone}</td>
										<td class="mono cell-accent">{item.clearance}</td>
										<td class="alloc-note">{item.note}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div class="result-cta">
						<a href="/studio?template=backyard-adu" class="btn btn-primary">
							Open Backyard Cottage Starter
						</a>
						<a href="/studio?blank=1" class="btn">Start Blank {calc.extWidthFt}' x {calc.extLengthFt}' Plan</a>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Precision CAD Tools for Compact Homes</h2>
			<p class="section-sub">
				When every inch counts, drag-and-drop room sketchers fall short. TrueDraft CAD gives
				self-builders and tiny house designers real CAD snapping, 3D walkthroughs, and physical
				scale model exports.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th>Specification</th>
							<th>Why It Matters for Tiny Houses &amp; Cabins</th>
						</tr>
					</thead>
					<tbody>
						{#each tinyFeatures as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="mono cell-accent">{row.spec}</td>
								<td>{row.detail}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="code-notice">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates scaled architectural
				floor plans, CAD files, and material estimates for space planning and contractor
				communication. Verify all measurements, trailer axle weight distribution, egress openings,
				and local IRC Appendix Q (Tiny Houses) or NOAH/RVIA standards before construction. Permit
				submissions may require a licensed architect or engineer stamp.
			</div>
		</section>

		<section class="section">
			<div class="pricing-strip">
				<div class="pricing-head">
					<div>
						<h2>One-Time Pricing, Zero Subscriptions</h2>
						<p class="section-sub">
							Draft your tiny house or cabin, walk through in 3D, and download a watermarked proof
							PDF free with zero signup. Pay once only when you export clean files.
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
				heading="Watch: Design Compact Tiny House & ADU Floor Plans in 2D/3D with .DXF & 3D-Print .STL (38s)"
				subheading="See compact ADU and cabin footprints drafted with live dimensions in 2D and 3D cutaway, then exported to scaled Blueprint PDF, AutoCAD R12 .DXF, and watertight 3D-printable .STL."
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
		min-width: 0;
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

	.seg-group {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	.seg-btn {
		padding: 9px 10px;
		font-size: 13px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		cursor: pointer;
	}

	.seg-btn.active {
		background: var(--td-accent);
		border-color: var(--td-accent);
		color: #ffffff;
	}

	.info-pill {
		padding: 10px 12px;
		background: var(--td-accent-soft);
		border: 1px solid var(--td-accent-border);
		border-radius: var(--radius-sm);
		font-size: 12.5px;
		color: var(--td-ink);
		line-height: 1.45;
	}

	.range-input {
		width: 100%;
		accent-color: var(--td-accent);
	}

	.range-marks {
		display: flex;
		justify-content: space-between;
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.toggle-row {
		display: flex;
		align-items: center;
		gap: 9px;
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
		cursor: pointer;
		padding: 10px 12px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
	}

	.toggle-row input {
		width: 16px;
		height: 16px;
		accent-color: var(--td-accent);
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

	.alloc-card {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		overflow-x: auto;
	}

	.alloc-head {
		padding: 9px 14px;
		background: var(--td-bg);
		border-bottom: 1px solid var(--td-line);
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.alloc-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}

	.alloc-table td {
		padding: 9px 14px;
		border-bottom: 1px solid var(--td-line);
		vertical-align: top;
	}

	.alloc-table tr:last-child td {
		border-bottom: none;
	}

	.alloc-note {
		color: var(--td-ink-secondary);
		font-size: 12.5px;
	}

	.result-cta {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 10px;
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
		.tier-grid,
		.faq-list {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.seg-group,
		.kpi-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
