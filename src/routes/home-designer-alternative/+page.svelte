<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type BillingCycle = 'annual' | 'monthly';
	type SeatCount = 1 | 2 | 3 | 5;
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let billing = $state<BillingCycle>('annual');
	let seats = $state<SeatCount>(1);
	let years = $state<HorizonYears>(2);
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

	// Verified Dec 31, 2026 Chief Architect Home Designer 2027 pricing (homedesignersoftware.com/products/home-designer/)
	const HD_RATES = {
		annual: {
			label: 'Home Designer 2027 (Annual)',
			perSeatPerYear: 495,
			rateNote: '$495/yr per seat ($41.25/mo billed annually)'
		},
		monthly: {
			label: 'Home Designer 2027 (Monthly)',
			perSeatPerYear: 79 * 12,
			rateNote: '$79/mo per seat ($948/yr billed monthly)'
		}
	} as const;

	const hdRate = $derived(HD_RATES[billing]);
	const hdTotal = $derived(hdRate.perSeatPerYear * seats * years);

	const truedraftTier = $derived.by(() => {
		if (seats > 1) {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for up to 5 seats, 500 AI sketch traces, custom firm title blocks, and unlimited clean PDF, AutoCAD .DXF, .OBJ, .STL, SVG, and .CSV exports'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time unlock for 1 complete project across scaled vector PDF, AIA-layered AutoCAD .DXF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV takeoff (+ 5 AI traces)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, multi-sheet PDF packets, Split-by-Floor .STL, 25 AI traces, and cloud save'
		};
	});

	const dollarSavings = $derived(Math.max(0, hdTotal - truedraftTier.price));
	const percentSaved = $derived(hdTotal > 0 ? Math.round((dollarSavings / hdTotal) * 100) : 0);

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
			feature: 'Pricing & Billing Model',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 seats); $0/month recurring forever',
			competitor: 'Unified Home Designer 2027 subscription at $79/month ($948/yr) or $495/year ($41.25/mo annual); individual perpetual Suite/Architectural/Pro sales discontinued'
		},
		{
			feature: 'Platform & Installation',
			truedraft: 'Runs directly in Chrome, Safari, Firefox, or Edge on Windows, macOS, Linux, and Chromebook with zero install',
			competitor: 'Windows and macOS desktop installation required; no Linux or Chromebook support'
		},
		{
			feature: 'Free Drafting & Trial Access',
			truedraft: 'Draft unlimited 2D/3D plans free with zero signup, 14 starter templates, .DXF import, and 2 free AI traces every 24h',
			competitor: 'Time-limited trial without saving or exporting; full use requires an active subscription'
		},
		{
			feature: 'Scaled PDF & AutoCAD .DXF',
			truedraft: 'True-scale 1/4"=1\' vector PDF sheets (A1.0 + A2.0) and AIA-layered AutoCAD R12 .DXF import and export from $9 once',
			competitor: 'Full desktop layout printing and CAD export tied to active $495/yr or $79/mo subscription'
		},
		{
			feature: '3D Cutaway, .OBJ & 3D-Print .STL',
			truedraft: 'Live Three.js 3D cutaway and walkthrough, full-scene 3D .OBJ, and watertight binary .STL with 1:50-1:200 Split-by-Floor plates',
			competitor: 'Full 3D exterior, roof, terrain, and ray-traced interior rendering; no browser 3D walkthrough or one-click Split-by-Floor FDM .STL exporter'
		},
		{
			feature: 'AI Sketch & PDF Floor Plan Trace',
			truedraft: 'Built-in AI tracing converts hand sketches, photos, and PDF floor plans into editable walls (2 free per 24h; 5/25/500 in paid packs)',
			competitor: 'Manual image underlay tracing only; no built-in AI sketch or PDF wall recognizer'
		},
		{
			feature: 'Room Sq-Ft & Material Takeoff (.CSV)',
			truedraft: 'Automatic planar half-edge room sq-ft detection with opening-subtracted drywall, flooring, paint, baseboard, and schedule .CSV export',
			competitor: 'Detailed framing, lumber, and construction materials list tied to desktop subscription'
		},
		{
			feature: 'File Format & Source License',
			truedraft: 'Open human-readable .truedraft.json saved locally; open-source GNU AGPL-3.0 on GitHub with zero vendor lock-in',
			competitor: 'Proprietary binary .plan project format; closed-source commercial desktop software'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Automatic Roof Trusses & Framing Models',
			detail: 'Home Designer automatically generates roof planes, rafters, trusses, wall studs, floor joists, and foundation sections for full structural framing documentation.'
		},
		{
			title: 'Terrain Grading & Site Elevation',
			detail: 'If your residential project requires sloped lot topography, retaining walls, driveways, and sun-shadow site studies, Home Designer includes dedicated terrain modeling tools.'
		},
		{
			title: 'Photo-Realistic Ray-Traced Cabinetry',
			detail: 'Kitchen and bath designers who need catalog-accurate cabinet profiles, custom molding, countertop textures, and ray-traced 3D interior renders benefit from Home Designer.'
		},
		{
			title: 'Direct .plan Exchange With Chief Architect Premier',
			detail: 'If you routinely hand native .plan files directly to an architect or builder working inside Chief Architect Premier, staying inside the native .plan ecosystem avoids DXF re-import.'
		}
	];

	const faqs = [
		{
			q: 'Did Chief Architect discontinue perpetual licenses for Home Designer Suite, Architectural, and Pro?',
			a: 'Yes. Per official Home Designer product documentation (verified Dec 31, 2026), Chief Architect discontinued individual perpetual sales of Home Designer Suite, Architectural, and Pro and consolidated them into a unified Home Designer 2027 subscription at $79/month or $495/year ($41.25/month billed annually). Legacy upgrade customers were offered a 50% first-year upgrade discount through January 4, 2027.'
		},
		{
			q: 'How much do I save switching from Home Designer 2027 to TrueDraft CAD?',
			a: 'A single Home Designer 2027 annual seat costs $495/year ($990 over 2 years, $1,485 over 3 years), and monthly billing costs $79/month ($948/year). TrueDraft CAD Pro Lifetime costs $29 one-time for unlimited projects ($0/month recurring), saving $466 in year one and $1,456 over three years compared to the annual plan.'
		},
		{
			q: 'Can I still draft multi-story floor plans and export AutoCAD .DXF without a subscription?',
			a: 'Yes. TrueDraft CAD supports multi-story residential plans (up to 6 levels (including basement) with Ghost Below alignment) right in your browser. Draft free without an account, and unlock true-scale 1/4"=1\' vector Blueprint PDF sheets, AIA-layered AutoCAD R12 .DXF, 3D .OBJ, watertight .STL, and .CSV material takeoffs for $9 (Single Project) or $29 (Pro Lifetime).'
		},
		{
			q: 'Can I share TrueDraft CAD drawings with a contractor or architect using Chief Architect?',
			a: 'Yes. TrueDraft CAD exports standard AutoCAD R12 .DXF files organized onto AIA architectural layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-AREA, A-ANNO-DIMS). Chief Architect Premier, Home Designer, AutoCAD, and DraftSight all import .DXF floor plans directly at true 1:1 scale.'
		},
		{
			q: 'Does TrueDraft CAD run on Mac, Windows, Linux, and Chromebook?',
			a: 'Yes. Because TrueDraft CAD runs natively in Chrome, Safari, Firefox, and Edge using WebGL and local client-side geometry, there is no 3 GB desktop installer and no OS lock-in. Your .truedraft.json project files stay on your own device.'
		},
		{
			q: 'What if I purchase a one-time license and later decide I need full Home Designer framing?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) license is covered by a 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/chief-architect-alternative', label: 'Chief Architect Premier Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/two-story-house-plan-maker', label: '2-Story House Plan Maker' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D-Print .STL' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Home Designer Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/home-designer-alternative',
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
						name: 'No-Subscription CAD',
						item: 'https://www.truedraftcad.com/floor-plan-software-no-subscription'
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'Home Designer Alternative',
						item: 'https://www.truedraftcad.com/home-designer-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Home Designer Alternative Without $79/mo Subscriptions | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Chief Architect Home Designer 2027 ($79/mo or $495/yr) vs TrueDraft CAD ($9/$29/$79 one-time, browser 2D/3D CAD, AutoCAD .DXF, vector PDF, 3D-print .STL, AGPL-3.0)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/home-designer-alternative" />
	<meta property="og:title" content="Home Designer Alternative Without $79/mo Subscriptions | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Chief Architect discontinued perpetual Home Designer licenses in favor of $79/mo or $495/yr subscriptions. Compare against TrueDraft CAD ($9/$29/$79 one-time) with .DXF, PDF, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/home-designer-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Home Designer Alternative Without $79/mo Subscriptions | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Home Designer 2027 ($79/mo or $495/yr) vs TrueDraft CAD ($9/$29/$79 one-time) with browser 2D/3D floor plan CAD, AutoCAD .DXF, scaled PDF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Home Designer Alternative Without $79/Month or $495/Year Subscriptions</h1>
			<p class="lead">
				Chief Architect retired perpetual licenses for Home Designer Suite, Architectural, and Pro in
				favor of a unified <span class="mono">$79/month</span> or <span class="mono">$495/year</span>
				subscription. TrueDraft CAD lets you draft multi-story 2D and 3D floor plans free in any
				browser with zero signup and pay once (<span class="mono">$9</span> Single Project,
				<span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span> Studio for 5 seats)
				for true-scale <span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span>
				blueprints, AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>,
				watertight <span class="mono">.STL</span>, and <span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary">Open 2-Bed Craftsman Demo -></a>
				<a href="/studio?action=trace" class="btn">Trace a Sketch or PDF Free</a>
				<a href="/pricing" class="btn">Compare One-Time Licenses</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Runs on Windows, macOS, Linux &amp; Chromebook · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>Home Designer 2027 vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 31, 2026 Home Designer 2027 subscription rates ($495/year annual or
				$79/month monthly) across 1 to 5 seats over 1 to 3 years against TrueDraft CAD one-time licenses.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Home Designer Billing</span>
						<div class="seg-row" role="group" aria-label="Home Designer billing cycle">
							<button type="button" class="seg-btn" class:active={billing === 'annual'} onclick={() => (billing = 'annual')}>
								Annual ($495/yr)
							</button>
							<button type="button" class="seg-btn" class:active={billing === 'monthly'} onclick={() => (billing = 'monthly')}>
								Monthly ($79/mo)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Seats</span>
						<div class="seg-row" role="group" aria-label="Number of seats">
							{#each SEAT_OPTIONS as opt}
								<button type="button" class="seg-btn" class:active={seats === opt.value} onclick={() => (seats = opt.value)}>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Horizon</span>
						<div class="seg-row" role="group" aria-label="Usage horizon">
							{#each HORIZON_OPTIONS as opt}
								<button type="button" class="seg-btn" class:active={years === opt.value} onclick={() => (years = opt.value)}>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					{#if seats === 1}
						<div class="ctrl-group">
							<span class="ctrl-label">Projects</span>
							<div class="seg-row" role="group" aria-label="Number of projects">
								{#each PROJECT_OPTIONS as opt}
									<button type="button" class="seg-btn" class:active={projectBucket === opt.value} onclick={() => (projectBucket = opt.value)}>
										{opt.label}
									</button>
								{/each}
							</div>
						</div>
					{/if}
				</div>

				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD: {truedraftTier.name}</div>
						<div class="mono kpi-val">{formatUsdWhole(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">{hdRate.label} ({seats} {seats === 1 ? 'seat' : 'seats'})</div>
						<div class="mono kpi-val">{formatUsdWhole(hdTotal)}</div>
						<div class="kpi-sub mono">{years} {years === 1 ? 'yr' : 'yrs'} subscription total</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Included Open Exports</div>
						<div class="mono kpi-val">PDF · DXF · STL</div>
						<div class="kpi-sub mono">Plus 3D .OBJ, SVG &amp; .CSV takeoff</div>
					</div>
				</div>

				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Selected Tier</th>
									<th>Rate</th>
									<th>{years}-Year Total</th>
									<th>File &amp; Export Access</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">Unlimited re-exports (PDF, .DXF, .OBJ, .STL, SVG, CSV)</td>
								</tr>
								<tr>
									<td class="cell-strong">{hdRate.label}</td>
									<td>{seats} {seats === 1 ? 'seat' : 'seats'} · Desktop Subscription</td>
									<td class="mono">{hdRate.rateNote}</td>
									<td class="mono cell-strong">{formatUsdWhole(hdTotal)}</td>
									<td class="mono">Proprietary .plan desktop format; Windows &amp; macOS install required</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsdWhole(truedraftTier.price)} once): {truedraftTier.note}.
						</p>
						<a href="/studio?template=barndominium-3br" class="btn btn-primary btn-sm">Open Barndominium Demo -></a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 31, 2026 Home Designer Pricing:</strong> Per official Home Designer
				documentation (<span class="mono">homedesignersoftware.com/products/home-designer/</span>),
				Chief Architect discontinued individual perpetual sales of Home Designer Suite, Architectural,
				and Pro, consolidating them into Home Designer 2027 at <span class="mono">$79/month</span>
				(monthly billing) or <span class="mono">$495/year</span> (<span class="mono">$41.25/month</span>
				billed annually). Legacy upgrade customers were offered a 50% first-year upgrade discount
				through January 4, 2027.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Home Designer 2027</h2>
			<p class="section-sub">
				Home Designer is a full desktop residential framing and cabinetry suite on a recurring
				subscription. TrueDraft CAD focuses on fast browser-native 2D/3D floor plans, open
				<a href="/floor-plan-to-dxf" class="inline-link">.DXF</a> and
				<a href="/floor-plan-to-stl" class="inline-link">.STL</a> exports, AI sketch tracing, and
				permanent one-time licensing.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Home Designer 2027</th>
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
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Draft your real floor plan, inspect the live 3D cutaway in
				<a href="/blueprint-to-3d" class="inline-link">2D-to-3D mode</a>, and preview your true-scale
				<a href="/free-blueprint-maker" class="inline-link">Blueprint PDF</a> sheet before unlocking
				clean production exports.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Custom 1/16" imperial and metric dimensions</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/photo traces per 24 hours</li>
						<li>AutoCAD <span class="mono">.DXF</span> import</li>
						<li>Live material takeoff &amp; watermarked proof PDF</li>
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
						<li>4K PNG, SVG, and <span class="mono">.CSV</span> material takeoff</li>
						<li>+5 AI sketch/photo traces included</li>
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
						<li>25 AI sketch/photo traces &amp; cloud save</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>When to Choose Home Designer Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for conceptual residential floor plans, remodeling layouts, open CAD
				exports, and one-time ownership. Home Designer 2027 remains the better fit if your project
				specifically requires:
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
				variant="sketch-dxf-3d"
				heading="Watch: Draft 2D/3D Floor Plans & Export Scaled Blueprints + .DXF (40s)"
				subheading="See how TrueDraft CAD turns sketches and walls into scaled vector Blueprint PDFs, AIA-layered AutoCAD .DXF files, and watertight 3D-print .STL exports for a flat one-time fee."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Home Designer</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary">Open CAD Studio Free -></a>
				<a href="/floor-plan-to-dxf" class="btn">Inspect AutoCAD .DXF Export</a>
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

	.cell-accent {
		font-weight: 600;
		color: var(--td-accent);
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
	}
</style>
