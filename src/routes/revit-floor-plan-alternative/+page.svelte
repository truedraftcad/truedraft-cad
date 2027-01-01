<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type RevitEdition = 'lt' | 'revit' | 'aec';
	type BillingCycle = 'annual' | 'monthly';
	type SeatCount = 1 | 2 | 3 | 5;
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let edition = $state<RevitEdition>('lt');
	let billing = $state<BillingCycle>('annual');
	let seats = $state<SeatCount>(1);
	let years = $state<HorizonYears>(3);
	let projectBucket = $state<ProjectBucket>('2-5');

	const SEAT_OPTIONS: Array<{ value: SeatCount; label: string }> = [
		{ value: 1, label: '1 seat' },
		{ value: 2, label: '2 seats' },
		{ value: 3, label: '3 seats' },
		{ value: 5, label: '5 seats' }
	];

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	const PROJECT_OPTIONS: Array<{ value: ProjectBucket; label: string }> = [
		{ value: '1', label: '1 project' },
		{ value: '2-5', label: '2-5 projects' },
		{ value: '6+', label: '6+ projects' }
	];

	// Verified Revit 2027 US pricing (autodesk.com/products/revit/compare)
	const REVIT_PLANS = {
		lt: {
			label: 'Autodesk Revit LT',
			monthlyRate: 70,
			annualRate: 560,
			threeYearAnnualTotal: 1680,
			rateNote: '$70/mo or $560/yr per seat (Windows-only natively)',
			scopeNote: 'Simplified architectural BIM without worksharing, MEP/structural tools, or native macOS support'
		},
		revit: {
			label: 'Autodesk Revit (Full)',
			monthlyRate: 380,
			annualRate: 3005,
			threeYearAnnualTotal: 9020,
			rateNote: '$380/mo, $3,005/yr, or $9,020 for 3 years (3 annual payments)',
			scopeNote: 'Full multi-discipline BIM (Arch, Structure, MEP); Windows-only natively'
		},
		aec: {
			label: 'Autodesk AEC Collection',
			monthlyRate: 460,
			annualRate: 3675,
			threeYearAnnualTotal: 11025,
			rateNote: '$460/mo or $3,675/yr per seat',
			scopeNote: 'Enterprise suite (Revit, AutoCAD, Civil 3D, Navisworks); overkill for conceptual floor plans'
		}
	} as const;

	const activePlan = $derived(REVIT_PLANS[edition]);

	const revitTotal = $derived.by(() => {
		if (billing === 'monthly') {
			return activePlan.monthlyRate * 12 * years * seats;
		}
		if (years === 3) {
			return activePlan.threeYearAnnualTotal * seats;
		}
		return activePlan.annualRate * years * seats;
	});

	const truedraftTier = $derived.by(() => {
		if (seats > 1) {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for up to 5 seats, 500 AI sketch/PDF traces, custom firm title blocks, and unlimited clean AutoCAD R12 .DXF, scaled vector PDF, 3D .OBJ, watertight .STL, SVG, and .CSV exports.'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time export unlock for 1 complete project across AIA-layered AutoCAD .DXF, true-scale 1/4"=1\' PDF (A1.0 + A2.0), 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV takeoff (+ 5 AI traces).'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, multi-sheet PDF packets, stacked .OBJ, Split-by-Floor .STL, 25 AI traces, and cloud save.'
		};
	});

	const dollarSavings = $derived(Math.max(0, revitTotal - truedraftTier.price));
	const percentSaved = $derived(
		revitTotal > 0 ? Math.min(99, Math.round((dollarSavings / revitTotal) * 100)) : 0
	);

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		competitor: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & 3-Year Cost (1 Seat)',
			truedraft: '$9 (Single Project), $29 (Pro Lifetime), or $79 (Studio 5 seats) paid once; $0/year recurring forever',
			competitor: 'Revit LT: $70/mo or $560/yr ($1,680 over 3 yrs). Full Revit: $380/mo, $3,005/yr, or $9,020 for 3 yrs. AEC Collection: $460/mo or $3,675/yr ($11,025 over 3 yrs)'
		},
		{
			feature: 'Operating System & Mac Support',
			truedraft: 'Runs natively in any modern browser on macOS (Apple Silicon & Intel), Windows, Linux, and Chromebook with zero virtualization',
			competitor: 'Windows-only natively for both Revit and Revit LT; macOS requires Boot Camp or Parallels Desktop virtualization per Autodesk documentation'
		},
		{
			feature: 'Setup Time & Learning Curve',
			truedraft: 'Instant browser launch with zero signup; draft residential, ADU, barndominium, or remodel floor plans in minutes',
			competitor: 'Multi-gigabyte Windows installer plus steep BIM template, family (.RFA), and view-range setup curve'
		},
		{
			feature: 'AI Sketch, Photo & PDF Floor Plan Trace',
			truedraft: 'Built-in AI tracing converts hand sketches, photos, and PDF floor plans into scaled editable CAD walls (2 free traces every 24h)',
			competitor: 'No built-in AI sketch/PDF-to-wall conversion; manual underlay tracing or paid third-party add-ins required'
		},
		{
			feature: '2D Blueprints, Live 3D & .DXF Round-Trip',
			truedraft: 'Free client-side ASCII .DXF import, live Three.js 3D cutaway & WASD walkthrough, true-scale 1/4"=1\' PDF (A1.0 + A2.0 schedules), and AIA-layered R12 .DXF export',
			competitor: 'Full parametric plans, elevations, sections, schedules, and DWG/DXF/IFC export inside desktop BIM'
		},
		{
			feature: '3D-Printable .STL Scale Models',
			truedraft: 'One-click watertight binary .STL (1:50 to 1:200) with 1.2 mm FDM minimum wall enforcement and Split-by-Floor plates',
			competitor: 'Requires third-party .STL export plug-ins plus external mesh thickening and repair for thin walls'
		},
		{
			feature: 'Room Sq-Ft & Drywall/Flooring BOM (.CSV)',
			truedraft: 'Automatic geometric room detection computes opening-subtracted drywall sheets, paint gallons, baseboard LF, and flooring +10% waste to .CSV',
			competitor: 'Customizable BIM material takeoffs and schedules (powerful, but requires building family parameters and schedule templates)'
		},
		{
			feature: 'File Ownership & Source License',
			truedraft: 'Plain local .truedraft.json + open .DXF; open-source GNU AGPL-3.0 on GitHub',
			competitor: 'Proprietary closed-source .RVT/.RFA files tied to active Autodesk subscription renewals'
		}
	];

	const workflowSteps = [
		{
			step: '01',
			title: 'Launch on Mac, Windows, Linux, or Chromebook',
			detail: 'Open /studio in your browser without Windows virtualization or multi-gigabyte installers. Start from 14 residential/ADU/barndominium templates, AI-trace a sketch or PDF (/studio?action=trace), or import an existing .DXF (/studio?modal=dxf).'
		},
		{
			step: '02',
			title: 'Draft Dimensioned Walls & Multi-Story Levels',
			detail: 'Draw imperial (1/16") or metric walls with automatic corner mitering, place doors, windows, stairs, and 76 US architectural/MEP symbols, and align upper floors with Ghost Below.'
		},
		{
			step: '03',
			title: 'Walk Clients Through Live 3D Cutaways',
			detail: 'Switch instantly between 2D drafting, 3D architectural cutaway, and first-person WASD walkthroughs while room sq-ft labels and drywall/flooring material takeoffs update live.'
		},
		{
			step: '04',
			title: 'Hand Off Clean .DXF, Scaled PDF, .CSV & .STL',
			detail: 'Export true-scale 1/4"=1\' Blueprint PDFs with Sheet A2.0 schedules, AIA-layered AutoCAD R12 .DXF files ready for architects using Revit or AutoCAD, .CSV takeoffs, and watertight 3D-print .STL scale models.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Multi-Discipline BIM Coordination & MEP Clash Detection',
			detail: 'Licensed architecture, structural, and MEP engineering firms coordinating ductwork, plumbing risers, steel framing, and clash detection across teams require full Autodesk Revit or the AEC Collection.'
		},
		{
			title: 'Permit-Stamped Enterprise Construction Documents (CDs)',
			detail: 'When a project requires full code-referenced sections, wall-assembly details, keynotes, and permit-stamped CD sets produced under a licensed architect\'s or engineer\'s seal, Revit and Revit LT remain industry standard.'
		},
		{
			title: 'Native .RVT & .RFA Parametric Family Libraries',
			detail: 'If your clients or contractors mandate deliverable .RVT models populated with manufacturer-supplied .RFA BIM families and COBie/IFC metadata, keep Autodesk Revit.'
		},
		{
			title: 'Cloud Worksharing & Large Commercial Teams',
			detail: 'Multi-office commercial, institutional, or healthcare projects using Autodesk Construction Cloud (BIM Collaborate Pro) central models require full Revit seats.'
		}
	];

	const faqs = [
		{
			q: 'How much do Autodesk Revit and Revit LT cost over 3 years in 2027?',
			a: 'Per Autodesk\'s official Revit 2027 comparison page (autodesk.com/products/revit/compare), Autodesk Revit LT costs $70/month or $560/year ($1,680 over 3 years on annual billing). Full Autodesk Revit costs $380/month, $3,005/year, or $9,020 for 3 years (3 annual payments). The Autodesk AEC Collection costs $460/month or $3,675/year ($11,025 over 3 years). By comparison, TrueDraft CAD is $9 (Single Project), $29 (Pro Lifetime), or $79 (Studio 5 seats) paid once with $0 renewals.'
		},
		{
			q: 'Does Autodesk Revit or Revit LT run natively on macOS?',
			a: 'No. Per Autodesk\'s official documentation, both Revit and Revit LT are Windows-only natively; running them on a Mac requires Boot Camp (Intel Macs) or Parallels Desktop Windows virtualization. TrueDraft CAD runs natively in Safari, Chrome, Firefox, or Edge on macOS (Apple Silicon and Intel), Windows, Linux, and Chromebook.'
		},
		{
			q: 'Can an architect using Revit open floor plans I draft in TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD exports clean AutoCAD R12 (AC1009) .DXF files at true 1:1 scale organized onto 11 standard AIA layers (0, A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-FURN, A-ELEC, A-PLMB, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT). Architects can link or import that .DXF directly into Autodesk Revit or Revit LT as a clean underlay for permit-ready BIM documentation.'
		},
		{
			q: 'Is TrueDraft CAD a full BIM replacement for Revit?',
			a: 'No, and we are upfront about that. TrueDraft CAD is a fast conceptual 2D/3D floor plan CAD studio for residential layouts, ADUs, remodels, barndominiums, client previews, material estimates, and 3D-printable .STL scale models. It does not do MEP clash detection, structural analysis, .RVT/.RFA family authoring, or permit-stamped enterprise CDs.'
		},
		{
			q: 'Can I trace an existing PDF floor plan or hand sketch without buying Revit?',
			a: 'Yes. TrueDraft CAD includes built-in AI sketch, photo, and PDF-to-CAD tracing (2 free traces every 24 hours, zero signup) with 2-point scale calibration so you can convert an existing layout into editable walls, live 3D cutaway, and clean .DXF or scaled PDF.'
		},
		{
			q: 'What if I buy a TrueDraft CAD one-time license and decide I need Revit instead?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) one-time license is backed by a 14-day 100% money-back guarantee. Request a refund directly at /refunds or email anders@truedraftcad.com within 14 days.'
		}
	];

	const crossLinks = [
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Floor Plan Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/freecad-alternative', label: 'FreeCAD Floor Plan Alternative' },
		{ href: '/floor-plan-software-for-mac', label: 'Floor Plan Software for Mac' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebPage',
				name: 'Revit & Revit LT Floor Plan Alternative (No Subscription, Mac & Web) | TrueDraft CAD',
				url: 'https://www.truedraftcad.com/revit-floor-plan-alternative',
				description: 'Compare Autodesk Revit LT ($560/yr, $1,680/3yr), Full Revit ($3,005/yr, $9,020/3yr), and AEC Collection ($3,675/yr) vs TrueDraft CAD ($9-$79 one-time) for conceptual floor plans on Mac, Windows, Linux, and Chromebook.'
			},
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Revit & Revit LT Floor Plan Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (macOS, Windows, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/revit-floor-plan-alternative',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: [
					{
						'@type': 'Offer',
						name: 'Free Browser CAD Studio',
						price: '0.00',
						priceCurrency: 'USD'
					},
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
						name: 'No-Subscription CAD',
						item: 'https://www.truedraftcad.com/floor-plan-software-no-subscription'
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'Revit Floor Plan Alternative',
						item: 'https://www.truedraftcad.com/revit-floor-plan-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Revit & Revit LT Floor Plan Alternative (No Subscription, Mac & Web) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Autodesk Revit LT ($560/yr, $1,680 over 3 yrs) and Full Revit ($3,005/yr, $9,020 over 3 yrs, Windows-only) vs TrueDraft CAD ($9-$79 one-time) on Mac, Windows, Linux, and Chromebook."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/revit-floor-plan-alternative" />
	<meta property="og:title" content="Revit & Revit LT Floor Plan Alternative (No Subscription, Mac & Web) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Need conceptual residential, ADU, remodel, or contractor floor plans without $560-$3,675/yr Windows-only Revit seats? Compare 3-year costs and draft free in your browser."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/revit-floor-plan-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Revit & Revit LT Floor Plan Alternative (No Subscription, Mac & Web) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Revit LT ($1,680/3yr) & Full Revit ($9,020/3yr) vs TrueDraft CAD ($9-$79 one-time). Browser 2D/3D floor plans, .DXF round-trip, scaled PDF, and .STL on Mac, Windows, and Linux."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Revit &amp; Revit LT Alternative for Conceptual Floor Plans (Mac, Web &amp; One-Time Pricing)</h1>
			<p class="lead">
				Autodesk Revit LT (<span class="mono">$70/mo</span> or <span class="mono">$560/yr</span>), full
				Revit (<span class="mono">$380/mo</span>, <span class="mono">$3,005/yr</span>, or
				<span class="mono">$9,020</span> for 3 years), and the AEC Collection
				(<span class="mono">$460/mo</span> or <span class="mono">$3,675/yr</span>) are enterprise
				Windows-only BIM tools. If you only need conceptual residential, ADU, remodel, barndominium, or
				contractor floor plans, client 3D previews, <span class="mono">.DXF</span> handoff, and
				3D-printable <span class="mono">.STL</span> scale models on Mac, Windows, Linux, or Chromebook,
				TrueDraft CAD runs free in your browser with clean exports from <span class="mono">$9</span> once.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch Browser CAD Studio Free -></a>
				<a href="/studio?modal=dxf" class="btn">Import a .DXF Plan Free</a>
				<a href="/studio?action=trace" class="btn">Trace Sketch or PDF Free</a>
			</div>
			<p class="hero-note">
				Works natively on macOS, Windows, Linux &amp; Chromebook · Open-source GNU AGPL-3.0 on
				<a href="/open-source" class="inline-link">GitHub</a> · One-time
				<a href="/pricing" class="inline-link">$9 / $29 / $79</a> pricing ·
				<a href="/refunds" class="inline-link">14-day money-back guarantee</a>.
			</p>
		</section>

		<section class="section">
			<h2>Autodesk Revit 2027 vs. TrueDraft CAD: 3-Year Cost Calculator</h2>
			<p class="section-sub">
				Compare official Revit 2027 subscription totals across Revit LT, Full Revit, and the AEC
				Collection against TrueDraft CAD's flat one-time export licenses.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Autodesk Plan (Revit 2027)</span>
						<div class="seg-row" role="group" aria-label="Autodesk Revit edition">
							<button
								type="button"
								class="seg-btn"
								class:active={edition === 'lt'}
								onclick={() => (edition = 'lt')}
							>
								Revit LT ($560/yr)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={edition === 'revit'}
								onclick={() => (edition = 'revit')}
							>
								Full Revit ($3,005/yr)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={edition === 'aec'}
								onclick={() => (edition = 'aec')}
							>
								AEC Collection ($3,675/yr)
							</button>
						</div>
					</div>

					<div class="ctrl-row-multi">
						<div class="ctrl-group">
							<span class="ctrl-label">Billing Cycle</span>
							<div class="seg-row" role="group" aria-label="Billing cycle">
								<button
									type="button"
									class="seg-btn"
									class:active={billing === 'annual'}
									onclick={() => (billing = 'annual')}
								>
									Annual / 3-Yr
								</button>
								<button
									type="button"
									class="seg-btn"
									class:active={billing === 'monthly'}
									onclick={() => (billing = 'monthly')}
								>
									Monthly
								</button>
							</div>
						</div>

						<div class="ctrl-group">
							<span class="ctrl-label">Seats</span>
							<div class="seg-row" role="group" aria-label="Seat count">
								{#each SEAT_OPTIONS as opt}
									<button
										type="button"
										class="seg-btn"
										class:active={seats === opt.value}
										onclick={() => (seats = opt.value)}
									>
										{opt.label}
									</button>
								{/each}
							</div>
						</div>

						<div class="ctrl-group">
							<span class="ctrl-label">Horizon</span>
							<div class="seg-row" role="group" aria-label="Time horizon">
								{#each HORIZON_OPTIONS as opt}
									<button
										type="button"
										class="seg-btn"
										class:active={years === opt.value}
										onclick={() => (years = opt.value)}
									>
										{opt.label}
									</button>
								{/each}
							</div>
						</div>

						<div class="ctrl-group">
							<span class="ctrl-label">Projects</span>
							<div class="seg-row" role="group" aria-label="Project count">
								{#each PROJECT_OPTIONS as opt}
									<button
										type="button"
										class="seg-btn"
										class:active={projectBucket === opt.value}
										onclick={() => (projectBucket = opt.value)}
									>
										{opt.label}
									</button>
								{/each}
							</div>
						</div>
					</div>
				</div>

				<div class="kpi-grid">
					<div class="kpi-box">
						<div class="kpi-label">{activePlan.label} ({years} {years === 1 ? 'yr' : 'yrs'})</div>
						<div class="mono kpi-val">{formatUsdWhole(revitTotal)}</div>
						<div class="kpi-sub mono">{seats} {seats === 1 ? 'seat' : 'seats'} · {billing}</div>
					</div>
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD (One-Time)</div>
						<div class="mono kpi-val">{formatUsdWhole(truedraftTier.price)}</div>
						<div class="kpi-sub mono">{truedraftTier.name} · $0/yr after</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Savings</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower over {years} {years === 1 ? 'yr' : 'yrs'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">macOS &amp; Chromebook</div>
						<div class="mono kpi-val">Native Web</div>
						<div class="kpi-sub mono">No Parallels / Boot Camp needed</div>
					</div>
				</div>

				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Option</th>
									<th>Year 1</th>
									<th>Year 2 Total</th>
									<th>3-Year Total ({seats} {seats === 1 ? 'Seat' : 'Seats'})</th>
									<th>macOS Native?</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong">Autodesk Revit LT (Annual)</td>
									<td class="mono">{formatUsdWhole(560 * seats)}</td>
									<td class="mono">{formatUsdWhole(1120 * seats)}</td>
									<td class="mono">{formatUsdWhole(1680 * seats)}</td>
									<td>No (Windows only; Parallels/Boot Camp)</td>
								</tr>
								<tr>
									<td class="cell-strong">Autodesk Revit Full (Annual / 3-Yr)</td>
									<td class="mono">{formatUsdWhole(3005 * seats)}</td>
									<td class="mono">{formatUsdWhole(6010 * seats)}</td>
									<td class="mono">{formatUsdWhole(9020 * seats)}</td>
									<td>No (Windows only; Parallels/Boot Camp)</td>
								</tr>
								<tr>
									<td class="cell-strong">Autodesk AEC Collection (Annual)</td>
									<td class="mono">{formatUsdWhole(3675 * seats)}</td>
									<td class="mono">{formatUsdWhole(7350 * seats)}</td>
									<td class="mono">{formatUsdWhole(11025 * seats)}</td>
									<td>No (Windows only for Revit)</td>
								</tr>
								<tr class="highlight">
									<td class="cell-strong">TrueDraft CAD ({truedraftTier.name})</td>
									<td class="mono cell-ink">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-ink">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-ink">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="cell-ink">Yes (macOS, Windows, Linux, Chromebook)</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier ({truedraftTier.name}, {formatUsdWhole(truedraftTier.price)} once):</strong> {truedraftTier.note}
						</p>
						<a href="/studio" class="btn btn-primary btn-sm">Draft Free in Browser -></a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Revit 2027 Pricing &amp; OS Baseline:</strong> Per official Autodesk
				documentation (<span class="mono">autodesk.com/products/revit/compare</span>), Autodesk Revit LT
				costs <span class="mono">$70/month</span> or <span class="mono">$560/year</span>; full Autodesk
				Revit costs <span class="mono">$380/month</span>, <span class="mono">$3,005/year</span>, or
				<span class="mono">$9,020</span> for 3 years (3 annual payments); and the Autodesk AEC
				Collection costs <span class="mono">$460/month</span> or <span class="mono">$3,675/year</span>.
				Both Revit and Revit LT are Windows-only natively (macOS requires Boot Camp or Parallels Desktop
				virtualization per Autodesk documentation).
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Revit &amp; Revit LT</h2>
			<p class="section-sub">
				Revit is built for multi-discipline BIM construction documentation. TrueDraft CAD is built for
				fast conceptual floor plans, client 3D walkthroughs, clean
				<a href="/floor-plan-to-dxf" class="inline-link">.DXF</a> handoff, and
				<a href="/floor-plan-to-stl" class="inline-link">3D-printable .STL</a> models without recurring
				seat fees.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD ($9-$79 Once)</th>
							<th>Autodesk Revit / Revit LT ($560-$3,675/yr)</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.competitor}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>Real Workflow Walkthrough: Conceptual Floor Plan &amp; Client 3D Preview</h2>
			<p class="section-sub">
				Go from site measurements, an existing PDF, or a starter template to a dimensioned 2D blueprint,
				live 3D walkthrough, and Revit-compatible .DXF underlay in four steps.
			</p>
			<div class="step-grid">
				{#each workflowSteps as item}
					<div class="step-card">
						<div class="mono step-num">STEP {item.step}</div>
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>One-Time Pricing Without Seat Renewals</h2>
			<p class="section-sub">
				Draft unlimited conceptual plans free in your browser with zero signup. Unlock clean exports
				once when you are ready to hand off files to clients, builders, or your architect. See full
				details on the <a href="/pricing" class="inline-link">Pricing page</a>.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Native on macOS, Windows, Linux, Chromebook</li>
						<li>Free client-side AutoCAD <span class="mono">.DXF</span> import</li>
						<li>2 free AI sketch/PDF traces per 24 hours</li>
						<li>Live room sq-ft &amp; drywall/flooring takeoff</li>
						<li>Local <span class="mono">.truedraft.json</span> project backup</li>
					</ul>
				</div>
				<div class="tier-card">
					<div class="mono tier-price">$9 · One-Time</div>
					<h3>Single Project Pack</h3>
					<ul>
						<li>All clean formats for 1 complete project</li>
						<li>True-scale <span class="mono">1/4"=1'</span> vector PDF (A1.0 + A2.0)</li>
						<li>AIA-layered AutoCAD R12 <span class="mono">.DXF</span></li>
						<li>Full-scene 3D <span class="mono">.OBJ</span> &amp; watertight <span class="mono">.STL</span></li>
						<li>Vector <span class="mono">.SVG</span>, 4K PNG, and <span class="mono">.CSV</span> BOM</li>
						<li>14-day 100% money-back guarantee</li>
					</ul>
				</div>
				<div class="tier-card tier-featured">
					<div class="mono tier-price">$29 · One-Time</div>
					<h3>Pro Lifetime</h3>
					<ul>
						<li>Unlimited single- and multi-story projects</li>
						<li>Multi-story PDF packets (A1.1-A1.N + A2.0)</li>
						<li>Stacked <span class="mono">.OBJ</span> &amp; Split-by-Floor <span class="mono">.STL</span></li>
						<li>Combined multi-floor <span class="mono">.CSV</span> takeoff</li>
						<li>25 AI sketch/PDF traces &amp; cloud save</li>
						<li>Studio 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>When to Keep Autodesk Revit or Revit LT Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is designed for conceptual residential, ADU, remodel, barndominium, and contractor
				floor plans rather than enterprise BIM. Keep Revit or Revit LT when your firm needs:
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

		<section class="section">
			<DemoVideoEmbed
				variant="barndo-adu"
				heading="Watch: 60x40 Barndominium & Backyard ADU Floor Plan in Live 3D (38s)"
				subheading="See how TrueDraft CAD edits conceptual residential and ADU layouts in 2D and live 3D cutaway in the browser, then exports true-scale Blueprint PDFs, AutoCAD .DXF, and watertight .STL."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Revit for Floor Plans</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="disclaimer-box">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates conceptual architectural
				floor plans, true-scale drawings, and material estimates for space planning, remodeling, and
				contractor communication. It is not a permit-stamped BIM CD suite; verify all dimensions on site
				and consult a licensed architect or structural engineer for permit submissions. Every paid
				license includes a <a href="/refunds" class="inline-link">14-day full money-back guarantee</a>.
			</div>
			<div class="bottom-actions">
				<a href="/studio" class="btn btn-primary">Launch Browser CAD Studio Free -></a>
				<a href="/pricing" class="btn">View One-Time Pricing</a>
				<a href="/open-source" class="btn">Read AGPL-3.0 Source Docs</a>
			</div>
		</section>

		<section class="section">
			<h2>Related Comparisons &amp; CAD Workflows</h2>
			<div class="cross-links">
				{#each crossLinks as item}
					<a href={item.href} class="cross-link">{item.label} -></a>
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
		flex-direction: column;
		gap: 18px;
		padding-bottom: 22px;
		border-bottom: 1px solid var(--td-line);
	}

	.ctrl-row-multi {
		display: flex;
		flex-wrap: wrap;
		gap: 18px 24px;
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
		width: fit-content;
		max-width: 100%;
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
		max-width: 780px;
	}

	.benchmark-notice,
	.disclaimer-box {
		margin-top: 14px;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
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

	.two-col-table th:first-child,
	.two-col-table td:first-child {
		min-width: 185px;
		width: 24%;
	}

	.two-col-table th:not(:first-child),
	.two-col-table td:not(:first-child) {
		min-width: 240px;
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

	/* WORKFLOW STEPS */
	.step-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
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
		margin-bottom: 6px;
	}

	.step-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	/* TIER GRID */
	.tier-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.tier-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.tier-card.tier-featured {
		border-color: var(--td-accent-border);
		background: var(--td-accent-soft);
	}

	.tier-price {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.tier-card ul {
		margin: 10px 0 0;
		padding-left: 18px;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.65;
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
		.tier-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 640px) {
		.honest-grid,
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
		.tier-grid,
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
