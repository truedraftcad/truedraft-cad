<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type AutoCadProduct = 'lt' | 'full';
	type BillingCycle = 'annual' | 'monthly';
	type HorizonYears = 1 | 2 | 3;
	type TrueDraftOption = 'single' | 'pro' | 'studio';

	let product = $state<AutoCadProduct>('lt');
	let billing = $state<BillingCycle>('annual');
	let years = $state<HorizonYears>(3);
	let tdOption = $state<TrueDraftOption>('pro');

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	// Verified Dec 2026 official Autodesk US standard SRP
	const AUTOCAD_RATES = {
		lt: {
			name: 'AutoCAD LT',
			annualUsd: 540,
			monthlyUsd: 70,
			detail: '2D CAD drafting only (no 3D modeling or walkthrough)'
		},
		full: {
			name: 'Full AutoCAD',
			annualUsd: 2095,
			monthlyUsd: 260,
			detail: '2D & 3D CAD + specialized toolsets (Architecture, MEP, Mechanical)'
		}
	} as const;

	const TRUEDRAFT_OPTIONS = {
		single: {
			name: 'Single Project Pack',
			price: 9,
			note: 'One-time export unlock for 1 complete project across AIA-layered .DXF, scaled PDF, .OBJ, .STL, PNG, SVG, and CSV'
		},
		pro: {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, 25 AI traces, and Split-by-Floor .STL'
		},
		studio: {
			name: 'Studio & Contractor (5 Seats)',
			price: 79,
			note: 'One-time license for 5 seats, 500 AI traces, custom firm branding, and commercial client deliverables'
		}
	} as const;

	const selectedAcad = $derived(AUTOCAD_RATES[product]);
	const selectedTrueDraft = $derived(TRUEDRAFT_OPTIONS[tdOption]);

	const acadTotal = $derived(
		billing === 'annual' ? selectedAcad.annualUsd * years : selectedAcad.monthlyUsd * 12 * years
	);

	const acadRateLabel = $derived(
		billing === 'annual'
			? `$${selectedAcad.annualUsd.toLocaleString('en-US')}/yr`
			: `$${selectedAcad.monthlyUsd}/mo ($${(selectedAcad.monthlyUsd * 12).toLocaleString('en-US')}/yr)`
	);

	const dollarSavings = $derived(Math.max(0, acadTotal - selectedTrueDraft.price));

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		competitor: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Licensing',
			truedraft:
				'Free browser drafting and .DXF import with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio (5 seats).',
			competitor:
				'Subscription only. AutoCAD LT is $70/mo or $540/yr ($1,620 over 3 years). Full AutoCAD is $260/mo or $2,095/yr ($6,285 over 3 years).'
		},
		{
			feature: 'AutoCAD .DXF R12 Import & Export',
			truedraft:
				'Free browser .DXF R12 import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) that opens directly in AutoCAD, BricsCAD, QCAD, and Revit.',
			competitor:
				'Native .DWG and .DXF authoring with full support for all AutoCAD entity types, XREFs, dynamic blocks, and custom LISP scripts.'
		},
		{
			feature: 'Architectural Floor Plan Speed',
			truedraft:
				'Purpose-built parametric walls with automatic corner mitering, snapping doors/windows, live dimension chains, and instant room area polygons.',
			competitor:
				'AutoCAD LT requires manual polylines, offset wall pairs, block insertion, and manual hatching or area commands for every room.'
		},
		{
			feature: 'Real-Time 3D Cutaway & 3D-Print .STL',
			truedraft:
				'Instant synchronized 3D cutaway, first-person WASD walkthrough, stacked 3D .OBJ, and watertight 3D-print .STL (including Split-by-Floor plates).',
			competitor:
				'AutoCAD LT is 2D only (no 3D viewport or .STL). Full AutoCAD ($2,095/yr) supports 3D solids and .STL export with manual 3D modeling.'
		},
		{
			feature: 'True-Scale Vector PDF + A2.0 Schedules',
			truedraft:
				'One-click true-scale 1/4"=1\' and metric vector PDF packets (Sheet A1.0 floor plan + automated A2.0 door/window schedules; multi-story on Pro).',
			competitor:
				'Full paperspace/layout plotting control, but title blocks, viewports, plot styles (.CTB), and door/window schedules must be set up manually.'
		},
		{
			feature: 'Material Takeoff CSV',
			truedraft:
				'Live automatic drywall sheets, interior paint gallons, baseboard linear feet, and flooring area with downloadable .CSV schedules.',
			competitor:
				'No built-in residential material takeoff in AutoCAD LT; requires DATAEXTRACTION tables in Full AutoCAD or third-party takeoff tools.'
		},
		{
			feature: 'AI Sketch & Photo-to-CAD Trace',
			truedraft:
				'2 free AI sketch/photo traces every 24 hours with no account; +5 on Single Project, 25 on Pro Lifetime, 500 on Studio.',
			competitor:
				'Manual raster underlay scaling and tracing; no built-in instant AI photo-to-parametric-wall floor plan tracer.'
		},
		{
			feature: 'Installation & Platform',
			truedraft:
				'Runs instantly in any modern desktop or tablet browser with zero install; open-source GNU AGPL-3.0 on GitHub.',
			competitor:
				'Multi-gigabyte Windows/macOS desktop installation with Autodesk account sign-in and license verification.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Full construction documents and XREF coordination',
			detail:
				'If your firm exchanges multi-discipline .DWG XREFs (structural, MEP, civil) and maintains strict company .CTB plot style standards.'
		},
		{
			title: 'Custom AutoLISP automation and dynamic blocks',
			detail:
				'If your drafting team relies on custom AutoLISP routines, sheet set managers, or specialized vertical toolsets (Civil 3D, Plant 3D, MEP).'
		},
		{
			title: 'Mechanical, civil, or survey-grade drafting',
			detail:
				'If you draft precision mechanical tolerances, topographic contours, or legal parcel surveys rather than architectural floor plans.'
		},
		{
			title: 'Client-mandated native .DWG deliverable contracts',
			detail:
				'If a contract requires authoring complex multi-layout .DWG binders directly rather than exchanging clean 1:1 AIA-layered .DXF geometry.'
		}
	];

	const faqs = [
		{
			q: 'Will TrueDraft CAD .DXF files open cleanly in AutoCAD and AutoCAD LT?',
			a: 'Yes. TrueDraft CAD exports deterministic 1:1 model-space AutoCAD R12 (AC1009) .DXF files organized onto standard AIA architectural layers (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS, A-ELEC, A-PLMB, A-AREA). Architects and contractors can open or XREF the file directly in AutoCAD, AutoCAD LT, Revit, BricsCAD, LibreCAD, and QCAD.'
		},
		{
			q: 'Can I import an existing AutoCAD .DXF floor plan into TrueDraft CAD for free?',
			a: 'Yes. Open TrueDraft CAD in your browser with zero signup, click Import .DXF, and load your existing .DXF geometry immediately. You can edit walls, inspect the plan in 3D, compute live material takeoffs, and export a watermarked proof PDF without paying anything.'
		},
		{
			q: 'How much does AutoCAD LT cost over 3 years compared to TrueDraft CAD?',
			a: 'At verified Dec 2026 official Autodesk US pricing, AutoCAD LT is $540/year ($1,620 over 3 years) or $70/month ($2,520 over 3 years). Full AutoCAD is $2,095/year ($6,285 over 3 years) or $260/month. TrueDraft CAD Pro Lifetime is a single $29 one-time payment for unlimited floor plan projects forever.'
		},
		{
			q: 'Does TrueDraft CAD include a refund guarantee?',
			a: 'Yes. Every one-time license ($9 Single Project Pack, $29 Pro Lifetime, and $79 Studio & Contractor) includes a 14-day 100% money-back guarantee.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: '3D-Print Floor Plan .STL' },
		{ href: '/sketchup-alternative', label: 'SketchUp Alternative' },
		{ href: '/planner-5d-alternative', label: 'Planner 5D Alternative' },
		{ href: '/magicplan-alternative', label: 'magicplan Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/draftsight-alternative', label: 'DraftSight Alternative' },
		{ href: '/librecad-alternative', label: 'LibreCAD Alternative' },
		{ href: '/qcad-alternative', label: 'QCAD Alternative' },
		{ href: '/freecad-alternative', label: 'FreeCAD Alternative' },
		{ href: '/revit-floor-plan-alternative', label: 'Revit Floor Plan Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: AutoCAD & AutoCAD LT Alternative for Floor Plans',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/autocad-floor-plan-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to AutoCAD LT ($540/yr) and Full AutoCAD ($2,095/yr). Free browser .DXF R12 import plus one-time $9, $29, or $79 licenses for AIA-layered .DXF export, true-scale PDF, 3D .OBJ, and watertight .STL.',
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
						name: 'AutoCAD Floor Plan Alternative',
						item: 'https://www.truedraftcad.com/autocad-floor-plan-alternative'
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
	<title>AutoCAD &amp; AutoCAD LT Alternative for Floor Plans (One-Time Price) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare AutoCAD LT ($70/mo or $540/yr) and Full AutoCAD ($260/mo or $2,095/yr) vs TrueDraft CAD ($9/$29/$79 one-time). Free browser .DXF R12 import plus AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/autocad-floor-plan-alternative" />
	<meta
		property="og:title"
		content="AutoCAD & AutoCAD LT Alternative for Floor Plans (One-Time Price) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Draft architectural floor plans in your browser with free .DXF R12 import and AIA-layered .DXF export without paying $540 to $2,095 every year."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/autocad-floor-plan-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>AutoCAD &amp; AutoCAD LT Alternative for Floor Plans</h1>
			<p class="lead">
				When your job is drafting scaled residential or light-commercial floor plans, paying
				<span class="mono">$540/yr</span> for AutoCAD LT or <span class="mono">$2,095/yr</span> for
				Full AutoCAD adds up fast. TrueDraft CAD gives you free browser
				<span class="mono">.DXF</span> R12 import and parametric 2D/3D wall drafting with zero
				signup, plus one-time licenses (<span class="mono">$9</span>, <span class="mono">$29</span>,
				or <span class="mono">$79</span>) for 1:1 AIA-layered <span class="mono">.DXF</span> export
				(<span class="mono">A-WALL</span>, <span class="mono">A-DOOR</span>,
				<span class="mono">A-GLAZ</span>, <span class="mono">A-ANNO-DIMS</span>), true-scale
				<span class="mono">1/4"=1'</span> PDFs, 3D <span class="mono">.OBJ</span>, and watertight
				<span class="mono">.STL</span>.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/studio?modal=dxf" class="btn">Import an Existing .DXF Free</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · 1:1 model-space DXF R12 · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE CALCULATOR -->
		<section class="section">
			<h2>AutoCAD vs. TrueDraft CAD Multi-Year Ownership Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Autodesk US standard SRP for AutoCAD LT and Full AutoCAD (annual
				or monthly billing) against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Autodesk Product</span>
						<div class="seg-row" role="group" aria-label="Autodesk product">
							<button
								type="button"
								class="seg-btn"
								class:active={product === 'lt'}
								onclick={() => (product = 'lt')}
							>
								AutoCAD LT
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={product === 'full'}
								onclick={() => (product = 'full')}
							>
								Full AutoCAD
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Billing Cycle</span>
						<div class="seg-row" role="group" aria-label="Autodesk billing cycle">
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
								Monthly
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Horizon</span>
						<div class="seg-row" role="group" aria-label="Usage horizon">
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
						<span class="ctrl-label">TrueDraft License</span>
						<div class="seg-row" role="group" aria-label="TrueDraft license">
							<button
								type="button"
								class="seg-btn"
								class:active={tdOption === 'single'}
								onclick={() => (tdOption = 'single')}
							>
								Single ($9)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={tdOption === 'pro'}
								onclick={() => (tdOption = 'pro')}
							>
								Pro ($29)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={tdOption === 'studio'}
								onclick={() => (tdOption = 'studio')}
							>
								Studio ($79)
							</button>
						</div>
					</div>
				</div>

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD ({selectedTrueDraft.name})</div>
						<div class="mono kpi-val">{formatUsd(selectedTrueDraft.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">
							{selectedAcad.name} ({billing === 'annual' ? 'Annual' : 'Monthly'})
						</div>
						<div class="mono kpi-val">{formatUsd(acadTotal)}</div>
						<div class="kpi-sub mono">{acadRateLabel} · {years} {years === 1 ? 'yr' : 'yrs'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">Over {years * 12} months</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">CAD Interoperability</div>
						<div class="mono kpi-val">DXF R12</div>
						<div class="kpi-sub mono">A-WALL · A-DOOR · A-GLAZ · A-ANNO-DIMS</div>
					</div>
				</div>

				<!-- BREAKDOWN TABLE -->
				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Scope</th>
									<th>Recurring Rate</th>
									<th>{years}-Year Total</th>
									<th>3D &amp; .STL Support</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{selectedTrueDraft.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(selectedTrueDraft.price)}</td>
									<td class="mono cell-accent highlight">2D + 3D Walkthrough + .OBJ &amp; .STL</td>
								</tr>
								<tr>
									<td class="cell-strong">{selectedAcad.name}</td>
									<td>{selectedAcad.detail}</td>
									<td class="mono">{acadRateLabel}</td>
									<td class="mono cell-strong">{formatUsd(acadTotal)}</td>
									<td class="mono">
										{product === 'lt' ? '2D only (no 3D or .STL)' : '3D solids included'}
									</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Selected TrueDraft tier:</strong> {selectedTrueDraft.name} ({formatUsd(
								selectedTrueDraft.price
							)} once): {selectedTrueDraft.note}.
						</p>
						<a href="/studio" class="btn btn-primary btn-sm">Draft Free in Studio →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Official Autodesk US Pricing:</strong> AutoCAD LT standard SRP is
				<span class="mono">$70/mo</span> or <span class="mono">$540/yr</span> (<span class="mono"
					>$1,620</span
				> over 3 years). Full AutoCAD standard SRP is <span class="mono">$260/mo</span> or
				<span class="mono">$2,095/yr</span> (<span class="mono">$6,285</span> over 3 years). TrueDraft
				CAD offers free browser <span class="mono">.DXF</span> R12 import and one-time AIA-layered
				<span class="mono">.DXF</span> export starting at <span class="mono">$9</span>.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. AutoCAD &amp; AutoCAD LT</h2>
			<p class="section-sub">
				AutoCAD is the industry standard for general drafting and multi-discipline engineering sets.
				TrueDraft CAD focuses specifically on fast, accurate 2D/3D architectural floor plans with
				native AIA-layered .DXF interoperability at a one-time price.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>AutoCAD LT / Full AutoCAD</th>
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

		<!-- WHAT IS INCLUDED FREE VS ONE-TIME -->
		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Import an existing .DXF or draw a floor plan from scratch in your browser before deciding
				whether you need clean AIA-layered .DXF, scaled PDF, or 3D-print .STL files.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Free AutoCAD <span class="mono">.DXF</span> R12 import</li>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/photo traces per 24 hours</li>
						<li>Live 3D cutaway &amp; WASD walkthrough</li>
						<li>Live material takeoff &amp; watermarked proof PDF</li>
						<li>Local <span class="mono">.truedraft.json</span> project backup</li>
					</ul>
				</div>
				<div class="tier-card">
					<div class="mono tier-price">$9 · One-Time</div>
					<h3>Single Project Pack</h3>
					<ul>
						<li>Clean true-scale PDF (Sheet A1.0 + A2.0 Schedules)</li>
						<li>Layered AutoCAD <span class="mono">.DXF</span> (R12 AIA layers) + 3D <span class="mono">.OBJ</span></li>
						<li>Watertight 3D-print <span class="mono">.STL</span> (1:50 to 1:200)</li>
						<li>4K PNG, vector SVG, and <span class="mono">.CSV</span> takeoff</li>
						<li>5 AI sketch/photo traces + 14-day guarantee</li>
					</ul>
				</div>
				<div class="tier-card tier-featured">
					<div class="mono tier-price">$29 · One-Time</div>
					<h3>Pro Lifetime</h3>
					<ul>
						<li>Unlimited single- and multi-story projects forever</li>
						<li>Multi-sheet PDF packets, AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span></li>
						<li>Stacked &amp; Split-by-Floor 3D-print <span class="mono">.STL</span></li>
						<li>25 AI traces, Custom Title Block, Commercial Use</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces)</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Browser Floor Plan CAD to AIA-Layered AutoCAD R12 .DXF & Live 3D (40s)"
				subheading="Draft walls to 1/16 inch precision or trace a PDF blueprint, preview live 3D cutaway, and export clean A-WALL / A-DOOR / A-GLAZ AutoCAD .DXF with zero subscription."
			/>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Keep Using AutoCAD vs. Switch to TrueDraft CAD</h2>
			<p class="section-sub">
				TrueDraft CAD replaces AutoCAD LT for residential remodels, ADUs, contractor space planning,
				and rapid .DXF floor plan handoffs. Keep using AutoCAD if your studio requires:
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

		<!-- FAQ ACCORDION -->
		<section class="section">
			<h2>Questions About Switching From AutoCAD for Floor Plans</h2>
			<div class="qa-list">
				{#each faqs as item, idx}
					<details class="qa-item" open={idx === 0}>
						<summary class="qa-summary">
							<span>{item.q}</span>
							<span class="qa-icon mono" aria-hidden="true">+</span>
						</summary>
						<p>{item.a}</p>
					</details>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio" class="btn btn-primary">Open CAD Studio Free →</a>
				<a href="/floor-plan-to-dxf" class="btn">Inspect AIA .DXF Layer Spec</a>
			</div>
		</section>

		<!-- CROSS LINKS -->
		<section class="section">
			<h2>Related Comparisons &amp; CAD Workflows</h2>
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

	.cell-accent {
		font-weight: 600;
		color: var(--td-accent);
	}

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

	.qa-list {
		display: grid;
		grid-template-columns: 1fr;
		border: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.qa-item {
		border-bottom: 1px solid var(--td-line);
	}

	.qa-item:last-child {
		border-bottom: none;
	}

	.qa-summary {
		list-style: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 18px 22px;
		font-family: var(--font-display);
		font-size: 16px;
		font-weight: 600;
		color: var(--td-ink);
		cursor: pointer;
	}

	.qa-summary::-webkit-details-marker {
		display: none;
	}

	.qa-summary:hover {
		background: var(--td-bg);
	}

	.qa-icon {
		font-size: 18px;
		font-weight: 500;
		color: var(--td-accent);
		flex-shrink: 0;
		transition: transform 150ms ease;
	}

	.qa-item[open] .qa-icon {
		transform: rotate(45deg);
	}

	.qa-item p {
		margin: 0;
		padding: 0 22px 20px;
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
		.kpi-grid,
		.tier-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 640px) {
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
		.qa-summary {
			padding: 15px 16px;
			font-size: 15px;
		}
		.qa-item p {
			padding: 0 16px 16px;
		}
	}
</style>
