<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type BillingCycle = 'annual' | 'monthly';
	type PlanTier = 'pro' | 'team';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let billing = $state<BillingCycle>('annual');
	let plan = $state<PlanTier>('pro');
	let years = $state<HorizonYears>(2);
	let projectBucket = $state<ProjectBucket>('2-5');

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	const PROJECT_OPTIONS: Array<{ value: ProjectBucket; label: string }> = [
		{ value: '1', label: '1 project' },
		{ value: '2-5', label: '2–5 projects' },
		{ value: '6+', label: '6+ projects' }
	];

	// Verified Dec 2026 RoomSketcher pricing
	const RS_RATES = {
		pro: {
			annualPerYear: 144,
			monthlyPerMonth: 24,
			creditsPerMonth: 5,
			seatsLabel: '1 user'
		},
		team: {
			annualPerYear: 420,
			monthlyPerMonth: 70,
			creditsPerMonth: 20,
			seatsLabel: '5 users'
		}
	} as const;

	const rsRate = $derived(RS_RATES[plan]);

	const rsTotal = $derived(
		billing === 'annual' ? rsRate.annualPerYear * years : rsRate.monthlyPerMonth * 12 * years
	);

	const rsRecurringLabel = $derived(
		billing === 'annual'
			? `$${rsRate.annualPerYear}/yr ($${(rsRate.annualPerYear / 12).toFixed(0)}/mo avg)`
			: `$${rsRate.monthlyPerMonth}/mo`
	);

	const creditsEliminated = $derived(rsRate.creditsPerMonth * 12 * years);

	const truedraftTier = $derived.by(() => {
		if (plan === 'team') {
			return {
				name: 'Studio & Contractor, 5 Seats',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI traces, firm branding, and commercial deliverables'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time export unlock for 1 complete project across PDF, DXF, OBJ, STL, PNG, SVG, and CSV (+ 5 AI traces)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, 25 AI traces, and cloud save'
		};
	});

	const dollarSavings = $derived(Math.max(0, rsTotal - truedraftTier.price));

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		roomsketcher: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing',
			truedraft:
				'Free drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio & Contractor (5 seats). No subscriptions or export credits.',
			roomsketcher:
				'Free ($0, 2 starter credits); Pro $24/month or $144/year (5 credits/month); Team $70/month or $420/year (20 credits/month, 5 users). 2D plans free on Pro/Team, 3D outputs cost credits.'
		},
		{
			feature: 'AutoCAD .DXF Import/Export',
			truedraft:
				'Yes: free AutoCAD R12 .DXF import in the browser plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS).',
			roomsketcher:
				'No native AutoCAD .DXF export. Outputs focus on visual 2D/3D raster and PDF presentation plans.'
		},
		{
			feature: 'True-Scale 1/4"=1\' Vector PDF + Schedules',
			truedraft:
				'Yes: deterministic true-scale 1/4"=1\' and metric vector PDF packets (A1.0 floor plan + A2.0 door/window schedules; multi-story A1.1–A1.N on Pro).',
			roomsketcher:
				'Scaled 2D PDF floor plans included on Pro/Team; no automated architectural A2.0 door and window schedule sheets.'
		},
		{
			feature: '3D Walkthrough & .OBJ/.STL Export',
			truedraft:
				'Yes: real-time WebGL cutaway, WASD walkthrough, stacked 3D .OBJ mesh export, and watertight FDM 3D-print .STL (including Split-by-Floor .STL on Pro).',
			roomsketcher:
				'Interactive Live 3D viewer and 3D floor plan renders (3D outputs spend monthly credits); no watertight FDM 3D-print .STL export.'
		},
		{
			feature: 'Multi-Story Support',
			truedraft:
				'Yes: unlimited multi-story drafting on the free tier with 2D Ghost Below alignment, stacked 3D cutaway, and multi-sheet PDF/CSV exports on Pro.',
			roomsketcher:
				'Multi-level projects supported on paid tiers; generating 3D floor plan views across multiple levels consumes additional credits.'
		},
		{
			feature: 'Material Takeoff CSV',
			truedraft:
				'Yes: live drywall sheet, paint gallon, flooring area, and perimeter calculations with downloadable .CSV schedules (combined multi-floor CSV on Pro).',
			roomsketcher:
				'Room area measurements and dimension labels are supported; no built-in drywall, paint, or flooring CSV material takeoff.'
		},
		{
			feature: 'AI Sketch Trace',
			truedraft:
				'Yes: 2 free AI sketch/photo traces per 24 hours with no account; +5 traces on Single Project, 25 on Pro Lifetime, and 500 on Studio.',
			roomsketcher:
				'Offers a paid human Floor Plan Services redraw workflow (credit-based turnaround) rather than instant browser AI CAD wall tracing.'
		},
		{
			feature: 'Open Source & File Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Save local .truedraft.json backups anytime and keep standard .DXF, .PDF, .OBJ, .STL, .SVG, and .CSV files forever.',
			roomsketcher:
				'Closed proprietary cloud platform. Editable project files live inside your RoomSketcher account.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Real estate marketing 3D dollhouse photography',
			detail:
				'If your primary deliverable is glossy, furnished 3D dollhouse imagery for MLS property listings and residential brokerage marketing.'
		},
		{
			title: 'Branded furniture staging and decor catalogs',
			detail:
				'If you need thousands of styled furniture pieces, fabrics, and interior finishes to stage rooms for homebuyers or interior design mood boards.'
		},
		{
			title: 'Interactive Live 3D virtual tours for listings',
			detail:
				'If you want hosted, shareable Live 3D listing walkthroughs built specifically for real estate buyers browsing online.'
		},
		{
			title: 'Paid human redraw services',
			detail:
				'If you prefer uploading a rough sketch and paying credits for a human drafter to redraw the marketing floor plan for you by the next business day.'
		}
	];

	const faqs = [
		{
			q: 'How does TrueDraft CAD compare to RoomSketcher credits?',
			a: 'RoomSketcher includes 2 starter credits on Free, 5 credits/month on Pro ($24/month or $144/year), and 20 credits/month on Team ($70/month or $420/year), where 3D outputs spend credits. TrueDraft CAD uses zero credits and zero recurring billing: draft for free with no signup, then pay once ($9 Single Project, $29 Pro Lifetime, or $79 Studio for 5 seats) for unlimited clean exports.'
		},
		{
			q: 'Can I try TrueDraft CAD without creating an account?',
			a: 'Yes. Open the CAD Studio in your browser immediately with zero signup. You get unlimited 2D/3D multi-story drafting, 14 starter templates, 2 free AI sketch/photo traces per 24 hours, AutoCAD .DXF import, live 3D cutaway and WASD walkthrough, live material takeoff, watermarked proof PDF preview, and local .truedraft.json backup.'
		},
		{
			q: 'Does TrueDraft CAD export real AutoCAD .DXF and 3D-print .STL files?',
			a: 'Yes. Unlike RoomSketcher, TrueDraft CAD exports 1:1 model-space AutoCAD R12 .DXF files organized on standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) plus watertight .STL meshes ready for FDM 3D printers, alongside true-scale 1/4"=1\' vector PDFs, .OBJ meshes, 4K PNG, SVG, and CSV takeoffs.'
		},
		{
			q: 'What is the refund policy on TrueDraft CAD licenses?',
			a: 'All one-time licenses ($9 Single Project Pack, $29 Pro Lifetime, and $79 Studio & Contractor) include 14-day easy refunds via the Refunds page.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/templates', label: 'Browse 14 Starter Templates' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: '3D-Print Floor Plan .STL' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/open-source', label: 'AGPL-3.0 Open Source Code' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: RoomSketcher Alternative Without Subscriptions or Credits',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/roomsketcher-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to RoomSketcher with no monthly subscription or export credits. Pay once ($9, $29, or $79) for true-scale vector PDF, AutoCAD .DXF, 3D .OBJ, and watertight .STL export.',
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
						name: 'RoomSketcher Alternative',
						item: 'https://www.truedraftcad.com/roomsketcher-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>RoomSketcher Alternative With No Subscription or Credits | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare RoomSketcher ($24/mo Pro, $70/mo Team, credit-based 3D outputs) vs TrueDraft CAD ($9/$29/$79 one-time, zero credits, AutoCAD .DXF, true-scale PDF, watertight .STL, AGPL-3.0 open source)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/roomsketcher-alternative" />
	<meta
		property="og:title"
		content="RoomSketcher Alternative With No Subscription or Credits | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Stop paying monthly subscriptions and credits for floor plan exports. Draft free in your browser and unlock true-scale PDF, AutoCAD .DXF, .OBJ, and .STL exports for one flat fee."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/roomsketcher-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>RoomSketcher Alternative Without Monthly Subscriptions or Credits</h1>
			<p class="lead">
				Draft multi-story 2D/3D floor plans free in your browser with zero signup, zero monthly
				renewals, and zero credit metering. When you need clean production files, pay once (<span
					class="mono">$9</span
				> Single Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span
				> Studio for 5 seats) for true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span>, AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D
				<span class="mono">.OBJ</span>, watertight <span class="mono">.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/templates" class="btn">Browse 14 Starter Templates</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · 2 free AI sketch traces every 24h · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE CALCULATOR -->
		<section class="section">
			<h2>RoomSketcher vs. TrueDraft CAD Cost &amp; Credit Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 RoomSketcher subscription tiers (Pro and Team, annual or monthly)
				against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Billing Cycle</span>
						<div class="seg-row" role="group" aria-label="RoomSketcher billing cycle">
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
						<span class="ctrl-label">RoomSketcher Plan</span>
						<div class="seg-row" role="group" aria-label="RoomSketcher plan">
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'pro'}
								onclick={() => (plan = 'pro')}
							>
								Pro (1 user)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'team'}
								onclick={() => (plan = 'team')}
							>
								Team (5 users)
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
						<span class="ctrl-label">Projects</span>
						<div class="seg-row" role="group" aria-label="Number of projects">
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

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD ({truedraftTier.name})</div>
						<div class="mono kpi-val">{formatUsd(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">
							RoomSketcher {plan === 'pro' ? 'Pro' : 'Team'} ({billing === 'annual'
								? 'Annual'
								: 'Monthly'})
						</div>
						<div class="mono kpi-val">{formatUsd(rsTotal)}</div>
						<div class="kpi-sub mono">{rsRecurringLabel} · {years} {years === 1 ? 'yr' : 'yrs'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">Over {years * 12} months</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Credit Metering Eliminated</div>
						<div class="mono kpi-val">{creditsEliminated.toLocaleString('en-US')} credits</div>
						<div class="kpi-sub mono">
							{rsRate.creditsPerMonth} credits/mo replaced by unlimited exports
						</div>
					</div>
				</div>

				<!-- BREAKDOWN TABLE -->
				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Selected Tier</th>
									<th>Recurring Rate</th>
									<th>{years}-Year Total</th>
									<th>Export Credit Limits</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">0 credits required (unlimited)</td>
								</tr>
								<tr>
									<td class="cell-strong">RoomSketcher ({plan === 'pro' ? 'Pro' : 'Team'})</td>
									<td>{rsRate.seatsLabel} · {billing === 'annual' ? 'Annual billing' : 'Monthly billing'}</td>
									<td class="mono">{rsRecurringLabel}</td>
									<td class="mono cell-strong">{formatUsd(rsTotal)}</td>
									<td class="mono">
										{rsRate.creditsPerMonth}/mo ({creditsEliminated} total); 3D outputs spend credits
									</td>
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
						<a href="/studio" class="btn btn-primary btn-sm">Draft Free in Studio →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 RoomSketcher Pricing:</strong> Free tier is <span class="mono">$0</span>
				with 2 starter credits (limited outputs). Pro is <span class="mono">$24/month</span> or
				<span class="mono">$144/year</span> (5 credits/month; 2D floor plans are free to generate on
				Pro/Team while 3D outputs cost credits). Team is <span class="mono">$70/month</span> or
				<span class="mono">$420/year</span> (20 credits/month, includes 5 users).
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. RoomSketcher</h2>
			<p class="section-sub">
				RoomSketcher is built around marketing floor plans and credit-metered 3D visuals. TrueDraft
				CAD is built for open-format architectural drafting, CAD interoperability, and one-time
				ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>RoomSketcher</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.roomsketcher}</td>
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
				Test your actual floor plan, dimensions, 3D cutaway, and scaled blueprint preview before
				deciding whether you need clean production exports.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/photo traces per 24 hours</li>
						<li>AutoCAD <span class="mono">.DXF</span> import</li>
						<li>Live 3D cutaway &amp; WASD walkthrough</li>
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
						<li>3D <span class="mono">.OBJ</span> &amp; watertight 3D-print <span class="mono">.STL</span></li>
						<li>4K PNG, SVG, and <span class="mono">.CSV</span> material takeoff</li>
						<li>+5 AI sketch/photo traces included</li>
					</ul>
				</div>
				<div class="tier-card tier-featured">
					<div class="mono tier-price">$29 · One-Time</div>
					<h3>Pro Lifetime</h3>
					<ul>
						<li>Unlimited single- and multi-story projects</li>
						<li>Multi-story PDF packets (A1.1–A1.N + A2.0)</li>
						<li>Stacked <span class="mono">.OBJ</span> &amp; Split-by-Floor <span class="mono">.STL</span></li>
						<li>Combined multi-floor <span class="mono">.CSV</span> takeoff</li>
						<li>25 AI sketch/photo traces &amp; cloud save</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- HONEST SECTION: WHEN TO CHOOSE ROOMSKETCHER INSTEAD -->
		<section class="section">
			<h2>When to Choose RoomSketcher Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is not designed to replace every real estate marketing platform. RoomSketcher
				remains the better choice if your workflow depends on any of the following:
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
				variant="sketch-dxf-3d"
				heading="Watch: Trace or Draft Floor Plans in 2D/3D & Export True-Scale Blueprints + .DXF (40s)"
				subheading="See how TrueDraft CAD traces floor plans into editable walls, renders live 3D cutaways, and exports scaled Blueprint PDFs and AIA-layered AutoCAD .DXF with one-time pricing instead of credits."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About Switching From RoomSketcher</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio" class="btn btn-primary">Open CAD Studio Free →</a>
				<a href="/floor-plan-to-dxf" class="btn">Inspect AutoCAD .DXF Export</a>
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
