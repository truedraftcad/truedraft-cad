<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type ProductChoice = 'premier' | 'home-designer';
	type BillingMode = 'annual' | 'monthly';
	type DurationMonths = 3 | 12 | 24 | 36;
	type SeatOption = '1' | '2-5';

	let product = $state<ProductChoice>('premier');
	let billing = $state<BillingMode>('annual');
	let duration = $state<DurationMonths>(36);
	let seats = $state<SeatOption>('1');

	const DURATION_OPTIONS: Array<{ value: DurationMonths; label: string }> = [
		{ value: 3, label: '3 months' },
		{ value: 12, label: '12 months' },
		{ value: 24, label: '24 months' },
		{ value: 36, label: '36 months' }
	];

	// Verified Dec 2026 Chief Architect & Home Designer subscription pricing
	const CA_PRODUCTS = {
		premier: {
			name: 'Chief Architect Premier',
			annualRate: 1995,
			annualMonthlyAvg: 166.25,
			monthlyRate: 229
		},
		'home-designer': {
			name: 'Home Designer',
			annualRate: 495,
			annualMonthlyAvg: 41.25,
			monthlyRate: 79
		}
	} as const;

	const selectedProduct = $derived(CA_PRODUCTS[product]);
	const modeledSeats = $derived(seats === '2-5' ? 3 : 1);
	const billedYears = $derived(Math.max(1, Math.ceil(duration / 12)));

	const competitorPerSeatTotal = $derived(
		billing === 'annual'
			? selectedProduct.annualRate * billedYears
			: selectedProduct.monthlyRate * duration
	);

	const competitorTotal = $derived(competitorPerSeatTotal * modeledSeats);

	const competitorRateLabel = $derived(
		billing === 'annual'
			? `$${selectedProduct.annualRate.toLocaleString('en-US')}/yr ($${selectedProduct.annualMonthlyAvg.toFixed(2)}/mo avg)`
			: `$${selectedProduct.monthlyRate}/mo month-to-month`
	);

	const truedraftTier = $derived.by(() => {
		if (seats === '2-5') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license covering up to 5 seats, 500 AI traces, firm branding, and commercial deliverables'
			};
		}
		if (duration === 3) {
			return {
				name: 'Single Project Pack (or $29 Pro Lifetime)',
				price: 9,
				note: 'One-time $9 unlock for 1 complete project across PDF, DXF, OBJ, STL, PNG, SVG, and CSV (upgrade to $29 Pro Lifetime for unlimited projects)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, 25 AI traces, and cloud save'
		};
	});

	const totalSavings = $derived(Math.max(0, competitorTotal - truedraftTier.price));

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		capability: string;
		truedraft: string;
		chiefPremier: string;
		homeDesigner: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			capability: 'Licensing & Pricing (Dec 2026)',
			truedraft:
				'Free drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio & Contractor (5 seats).',
			chiefPremier:
				'Subscription only for new customers: $1,995/year ($166.25/mo avg) or $229/month month-to-month.',
			homeDesigner:
				'Subscription only for new customers: $495/year ($41.25/mo avg) or $79/month month-to-month.'
		},
		{
			capability: 'Installation & Platform',
			truedraft:
				'Runs immediately in modern desktop browsers (Windows, macOS, Linux, Chromebook) with zero install or account.',
			chiefPremier:
				'Heavy desktop workstation installation (Windows/macOS) with dedicated GPU requirements.',
			homeDesigner:
				'Desktop workstation installation (Windows/macOS) with multi-gigabyte library downloads.'
		},
		{
			capability: 'Conceptual vs. Permit-Engineering Scope',
			truedraft:
				'Conceptual architectural drafting: scaled floor plans, room layouts, multi-story stacking, 3D cutaway, and contractor takeoff sheets. Not a structural/MEP permit-stamping suite.',
			chiefPremier:
				'Full residential BIM and construction documents: automated roof framing, structural trusses, cross-sections, foundation plans, and layout sets.',
			homeDesigner:
				'Mid-tier residential DIY/remodeling CAD with automated roofs, cabinets, framing previews, and basic layout sheets.'
		},
		{
			capability: 'True-Scale Vector PDF + Schedules',
			truedraft:
				'Yes: deterministic 1/4"=1\' and metric vector PDF packets (A1.0 floor plan + A2.0 door/window schedules; multi-story A1.1–A1.N on Pro).',
			chiefPremier:
				'Yes: full multi-page construction layout sheets, custom title blocks, and parametric schedules.',
			homeDesigner:
				'Yes: scaled architectural printing and layout sheets (varies by edition workflow).'
		},
		{
			capability: 'AutoCAD .DXF & 3D .OBJ/.STL Export',
			truedraft:
				'Yes: free .DXF import plus 1:1 AIA-layered AutoCAD R12 .DXF export, stacked 3D .OBJ, and watertight FDM 3D-print .STL (including Split-by-Floor .STL).',
			chiefPremier:
				'Yes: full DWG/DXF import/export, 3D OBJ/COLLADA/3DS export, and BIM interoperability.',
			homeDesigner:
				'Supports DXF/DWG import and export on current subscription editions; no dedicated 1.2 mm FDM-enforced Split-by-Floor .STL workflow.'
		},
		{
			capability: 'Material Takeoff CSV',
			truedraft:
				'Yes: live drywall, paint, flooring, and perimeter calculations with downloadable .CSV schedules (combined multi-floor CSV on Pro).',
			chiefPremier:
				'Yes: comprehensive structural lumber, concrete, roofing, and finish materials lists.',
			homeDesigner:
				'Yes: built-in residential materials list estimating.'
		},
		{
			capability: 'AI Sketch / Photo Trace',
			truedraft:
				'Yes: 2 free AI sketch/photo traces per 24 hours with zero signup (+5 on Single Project, 25 on Pro, 500 on Studio).',
			chiefPremier:
				'Manual trace over imported image/PDF or mobile Room Planner LiDAR scan workflow.',
			homeDesigner:
				'Manual trace over imported blueprint image or Room Planner scan workflow.'
		},
		{
			capability: 'File Format & Source Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Plain local .truedraft.json backups plus standard .DXF, .PDF, .OBJ, .STL, .SVG, and .CSV exports.',
			chiefPremier:
				'Closed proprietary .PLAN and .LAYOUT file formats tied to an active subscription for continued editing.',
			homeDesigner:
				'Closed proprietary .PLAN file format tied to an active subscription for continued editing.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Automated structural roof trusses and framing schedules',
			detail:
				'If you need software that auto-generates rafters, engineered roof trusses, joist framing plans, and structural member schedules.'
		},
		{
			title: 'Foundation engineering and cross-section details',
			detail:
				'If your deliverable requires stem-wall or pier-and-beam foundation plans, live elevation callouts, and wall section assemblies.'
		},
		{
			title: 'Manufacturer cabinet catalogs and raytraced renderings',
			detail:
				'If you specify brand-name kitchen cabinetry, millwork profiles, and physically based raytraced interior renderings for luxury clients.'
		},
		{
			title: 'Full residential permit construction documents',
			detail:
				'If you are a licensed residential designer, architect, or design-build firm producing complete permit-ready construction sets directly in one desktop BIM suite.'
		}
	];

	const faqs = [
		{
			q: 'Can TrueDraft CAD replace Chief Architect for permit drawings?',
			a: 'No, and we state that plainly. TrueDraft CAD is built for conceptual architectural drafting, remodeling layouts, ADU/barndominium planning, material takeoffs, and handing clean AIA-layered AutoCAD .DXF files to an architect, engineer, or contractor. Full permit construction documents requiring structural engineering, framing, or MEP stamps still require a licensed professional or full BIM suite.'
		},
		{
			q: 'Why do Chief Architect and Home Designer cost so much more over 3 years?',
			a: 'Both Chief Architect Premier ($1,995/year or $229/month) and Home Designer ($495/year or $79/month) are sold exclusively as recurring subscriptions for new customers. Over 36 months, a single annual seat totals $5,985 for Premier or $1,485 for Home Designer. TrueDraft CAD runs locally in your browser under GNU AGPL-3.0 and charges once ($9, $29, or $79) only when you export clean files.'
		},
		{
			q: 'Can my architect or drafter open TrueDraft CAD exports in Chief Architect or AutoCAD?',
			a: 'Yes. TrueDraft CAD exports 1:1 model-space AutoCAD R12 .DXF files organized onto standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS). Any drafter using AutoCAD, Chief Architect, BricsCAD, or LibreCAD can import that .DXF directly as an accurate base plan.'
		},
		{
			q: 'Can I test TrueDraft CAD on a 2-story house or ADU before paying?',
			a: 'Yes. Open the CAD Studio with zero signup. Free visits include unlimited 2D/3D multi-story drafting, 14 starter templates, 2 free AI sketch/photo traces per 24 hours, AutoCAD .DXF import, live 3D cutaway and WASD walkthrough, live material takeoff, watermarked proof PDF preview, and local .truedraft.json backup.'
		}
	];

	const crossLinks = [
		{ href: '/two-story-house-plan-maker', label: '2-Story House Plan Maker' },
		{ href: '/adu-floor-plan-maker', label: 'ADU Floor Plan Maker' },
		{ href: '/barndominium-floor-plan-maker', label: 'Barndominium Plan Maker' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/home-designer-alternative', label: 'Home Designer 2027 Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/studio', label: 'Launch CAD Studio Free' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: Chief Architect & Home Designer Alternative With One-Time Pricing',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/chief-architect-alternative',
				description:
					'Open-source browser 2D/3D multi-story floor plan CAD alternative to Chief Architect ($1,995/yr) and Home Designer ($495/yr) with one-time $9, $29, or $79 pricing for true-scale PDF, AutoCAD .DXF, .OBJ, and .STL export.',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: [
					{
						'@type': 'Offer',
						name: 'Single Project Pack',
						price: '9',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					},
					{
						'@type': 'Offer',
						name: 'Pro Lifetime',
						price: '29',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					},
					{
						'@type': 'Offer',
						name: 'Studio & Contractor (5 Seats)',
						price: '79',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					}
				]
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
						name: 'Chief Architect & Home Designer Alternative',
						item: 'https://www.truedraftcad.com/chief-architect-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Chief Architect &amp; Home Designer Alternative (No Subscription) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Chief Architect Premier ($1,995/yr or $229/mo) and Home Designer ($495/yr or $79/mo) vs TrueDraft CAD ($9/$29/$79 one-time). Open-source browser CAD for conceptual floor plans, AutoCAD .DXF, and true-scale PDF."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/chief-architect-alternative" />
	<meta
		property="og:title"
		content="Chief Architect & Home Designer Alternative (No Subscription) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Need accurate conceptual floor plans, AutoCAD .DXF, and scaled PDF blueprints without a $495/yr or $1,995/yr subscription? Compare Chief Architect & Home Designer vs TrueDraft CAD."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/chief-architect-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>Chief Architect &amp; Home Designer Alternative With One-Time Pricing</h1>
			<p class="lead">
				For conceptual house plans, ADUs, barndominiums, and remodels, you do not need a heavy
				desktop workstation install or a <span class="mono">$495/yr</span> to
				<span class="mono">$1,995/yr</span> subscription. Draft multi-story 2D/3D floor plans free
				in your browser with zero signup, then pay once (<span class="mono">$9</span> Single
				Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span> Studio
				for 5 seats) for true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span>, AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D
				<span class="mono">.OBJ</span>, watertight <span class="mono">.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio?template=two-story-house-1840" class="btn btn-primary"
					>Open 2-Story House Plan Free →</a
				>
				<a href="/floor-plan-to-dxf" class="btn">Inspect AutoCAD .DXF Layers</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Zero recurring renewals ·
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE CALCULATOR -->
		<section class="section">
			<h2>Chief Architect &amp; Home Designer 3-Year Subscription Savings Calculator</h2>
			<p class="section-sub">
				Select product, billing cadence, duration, and seat count to compare verified Dec 2026
				subscription totals against TrueDraft CAD one-time licensing.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Product</span>
						<div class="seg-row" role="group" aria-label="Competitor product">
							<button
								type="button"
								class="seg-btn"
								class:active={product === 'premier'}
								onclick={() => (product = 'premier')}
							>
								Chief Architect Premier
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={product === 'home-designer'}
								onclick={() => (product = 'home-designer')}
							>
								Home Designer
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Billing</span>
						<div class="seg-row" role="group" aria-label="Billing mode">
							<button
								type="button"
								class="seg-btn"
								class:active={billing === 'annual'}
								onclick={() => (billing = 'annual')}
							>
								Annual
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={billing === 'monthly'}
								onclick={() => (billing = 'monthly')}
							>
								Month-to-Month
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Duration</span>
						<div class="seg-row" role="group" aria-label="Usage duration">
							{#each DURATION_OPTIONS as opt}
								<button
									type="button"
									class="seg-btn"
									class:active={duration === opt.value}
									onclick={() => (duration = opt.value)}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Seats</span>
						<div class="seg-row" role="group" aria-label="Seats needed">
							<button
								type="button"
								class="seg-btn"
								class:active={seats === '1'}
								onclick={() => (seats = '1')}
							>
								1 seat
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={seats === '2-5'}
								onclick={() => (seats = '2-5')}
							>
								2–5 seats
							</button>
						</div>
					</div>
				</div>

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD ({truedraftTier.name})</div>
						<div class="mono kpi-val">{formatUsd(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/yr renewal · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">
							{selectedProduct.name} ({billing === 'annual' ? 'Annual' : 'Monthly'})
						</div>
						<div class="mono kpi-val">{formatUsd(competitorTotal)}</div>
						<div class="kpi-sub mono">
							{seats === '2-5' ? 'Modeled at 3 seats · ' : '1 seat · '}{duration} mo
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Cumulative Savings</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(totalSavings)}</div>
						<div class="kpi-sub mono">
							{billing === 'annual' && duration === 3
								? 'Annual plan bills 1 full year'
								: `Over ${duration} months`}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">3-Year Annual Benchmark (1 Seat)</div>
						<div class="mono kpi-val">
							{formatUsd(selectedProduct.annualRate * 3)}
						</div>
						<div class="kpi-sub mono">
							vs. $29 Pro Lifetime (save {formatUsd(selectedProduct.annualRate * 3 - 29)})
						</div>
					</div>
				</div>

				<!-- BREAKDOWN TABLE -->
				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Software</th>
									<th>Licensing Terms</th>
									<th>Published Rate (Per Seat)</th>
									<th>Total ({duration} Months)</th>
									<th>Difference vs. TrueDraft</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">
										{seats === '2-5' ? 'Studio & Contractor (up to 5 seats)' : truedraftTier.name}
									</td>
									<td class="mono highlight">$0 / mo recurring</td>
									<td class="mono cell-strong highlight">{formatUsd(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">Baseline ($0 renewal)</td>
								</tr>
								<tr>
									<td class="cell-strong">{selectedProduct.name}</td>
									<td>
										Subscription only{seats === '2-5' ? ' (modeled at 3 seats)' : ' (1 seat)'}{billing ===
											'annual' && duration === 3
											? ' · 1-year annual minimum'
											: ''}
									</td>
									<td class="mono">{competitorRateLabel}</td>
									<td class="mono cell-strong">{formatUsd(competitorTotal)}</td>
									<td class="mono cell-savings">Save {formatUsd(totalSavings)}</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsd(
								truedraftTier.price
							)} once): {truedraftTier.note}.
						</p>
						<a href="/studio" class="btn btn-primary btn-sm">Launch CAD Studio Free →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Pricing:</strong> Both Chief Architect Premier and Home Designer
				are sold exclusively as subscriptions for new customers. Chief Architect Premier is
				<span class="mono">$1,995/year</span> (<span class="mono">$166.25/mo</span> average) or
				<span class="mono">$229/month</span> month-to-month. Home Designer is
				<span class="mono">$495/year</span> (<span class="mono">$41.25/mo</span> average) or
				<span class="mono">$79/month</span> month-to-month. Team calculations model a 3-seat
				midpoint while TrueDraft Studio &amp; Contractor covers up to 5 seats for one flat
				<span class="mono">$79</span> fee.
			</div>
		</section>

		<!-- CONCEPTUAL VS PERMIT-ENGINEERING DISTINCTION -->
		<section class="section">
			<h2>Conceptual Drafting vs. Permit-Engineering Software</h2>
			<p class="section-sub">
				Choosing the right tool depends on which stage of a residential project you are in. Most
				homeowners, investors, and remodelers pay for full BIM subscriptions when they only need
				accurate conceptual plans and clean CAD handoff files.
			</p>
			<div class="split-grid">
				<div class="split-card split-featured">
					<div class="mono split-tag">Conceptual Planning &amp; CAD Handoff</div>
					<h3>Where TrueDraft CAD Fits Best</h3>
					<ul>
						<li>Drafting exact-dimension floor plans, room layouts, and multi-story stacks in minutes</li>
						<li>Tracing an existing sketch, realtor plan, or scanned blueprint (2 free AI traces/24h)</li>
						<li>Walking through the live 3D cutaway with clients or family before paying an architect</li>
						<li>Exporting true-scale <span class="mono">1/4"=1'</span> PDF packets (A1.0 + A2.0) and material takeoff <span class="mono">.CSV</span> estimates</li>
						<li>Sending AIA-layered AutoCAD R12 <span class="mono">.DXF</span> files to a licensed architect, engineer, or contractor</li>
					</ul>
				</div>
				<div class="split-card">
					<div class="mono split-tag">Full Residential BIM &amp; Construction Docs</div>
					<h3>Where Chief Architect / Home Designer Fits Best</h3>
					<ul>
						<li>Automated structural roof trusses, hip/valley roof planes, and lumber framing schedules</li>
						<li>Foundation engineering details, cross-sections, and structural load path coordination</li>
						<li>Manufacturer-specific kitchen cabinet catalogs and custom millwork specifications</li>
						<li>Physically based raytraced interior renderings for high-end design-build presentations</li>
						<li>Complete municipal permit construction document sets produced by licensed professionals</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- DETAILED COMPARISON TABLE -->
		<section class="section">
			<h2>Side-by-Side Comparison: TrueDraft CAD vs. Chief Architect &amp; Home Designer</h2>
			<div class="table-scroll">
				<table class="spec-table compare-table three-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Chief Architect Premier</th>
							<th>Home Designer</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.capability}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.chiefPremier}</td>
								<td>{row.homeDesigner}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Choose Chief Architect or Home Designer Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is intentionally focused on fast, open-format conceptual architectural
				drafting. Choose Chief Architect or Home Designer if your project requires:
			</p>
			<div class="honest-grid">
				{#each whenCompetitorItems as item}
					<div class="honest-card">
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: Browser Floor Plan CAD with Live 3D Cutaway, AutoCAD .DXF & Scaled PDF Sheets (35s)"
				subheading="See TrueDraft CAD draft multi-story conceptual floor plans in the browser, inspect live 3D cutaways, and export scaled architectural PDF sheets, AIA-layered .DXF, and watertight .STL."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About Switching From Chief Architect or Home Designer</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?template=two-story-house-1840" class="btn btn-primary"
					>Open 2-Story House Plan in Studio →</a
				>
				<a href="/open-source" class="btn">Inspect AGPL-3.0 Open Source</a>
			</div>
		</section>

		<!-- CROSS LINKS -->
		<section class="section">
			<h2>Related Plan Makers &amp; Alternatives</h2>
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

	.hero {
		max-width: 860px;
		padding-bottom: 40px;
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
		font-size: 16px;
		color: var(--td-ink-secondary);
		margin: 0 0 24px;
		line-height: 1.6;
	}

	.actions {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.hero-note {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-muted);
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

	/* CALCULATOR */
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

	.ctrl-label {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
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
		font-size: 22px;
		font-weight: 700;
		color: var(--td-ink);
		line-height: 1.2;
		margin-bottom: 4px;
	}

	.kpi-val.kpi-savings {
		color: var(--td-success);
	}

	.kpi-sub {
		font-size: 11.5px;
		color: var(--td-accent);
	}

	.calc-table-wrap {
		padding-top: 20px;
	}

	.calc-footer-row {
		margin-top: 16px;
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

	.benchmark-notice {
		margin-top: 14px;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	/* SPLIT DISTINCTION */
	.split-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.split-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 22px;
	}

	.split-card.split-featured {
		background: var(--td-accent-soft);
		border-color: var(--td-accent-border);
	}

	.split-tag {
		font-size: 12px;
		font-weight: 600;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.split-card ul {
		margin: 10px 0 0;
		padding-left: 18px;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.65;
	}

	/* TABLES */
	.table-scroll {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 13.5px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 11px 14px;
		border-bottom: 1px solid var(--td-line);
		border-right: 1px solid var(--td-line);
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.spec-table td {
		color: var(--td-ink-secondary);
		line-height: 1.5;
	}

	.three-col-table th,
	.three-col-table td {
		min-width: 180px;
	}

	.compare-table .highlight {
		background: var(--td-accent-soft);
		color: var(--td-ink);
	}

	.cell-ink {
		color: var(--td-ink);
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.cell-accent {
		font-weight: 600;
		color: var(--td-accent);
		white-space: nowrap;
	}

	.cell-savings {
		font-weight: 600;
		color: var(--td-success);
		white-space: nowrap;
	}

	/* HONEST SECTION */
	.honest-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.honest-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.honest-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	/* Q&A */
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

	/* CROSS LINKS */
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
		.kpi-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 720px) {
		.split-grid,
		.honest-grid {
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
