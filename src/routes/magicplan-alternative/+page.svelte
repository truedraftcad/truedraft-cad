<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type HorizonYears = 1 | 2 | 3;
	type TrueDraftOption = 'pro' | 'studio';

	let extraProjectsPerMonth = $state(0);
	let years = $state<HorizonYears>(2);
	let tdOption = $state<TrueDraftOption>('pro');

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	const EXTRA_PROJECT_OPTIONS = [0, 2, 5, 10] as const;

	// Verified Dec 2026 official US magicplan PRO pricing
	// Minimum commitment: 10 projects/month from $25/project on 24-month plan = $250/mo base; $40/project overage
	const MP_BASE_PROJECTS = 10;
	const MP_BASE_MONTHLY = 250;
	const MP_OVERAGE_PER_PROJECT = 40;

	const TRUEDRAFT_OPTIONS = {
		pro: {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects forever, 25 AI traces, and commercial use'
		},
		studio: {
			name: 'Studio & Contractor (5 Seats)',
			price: 79,
			note: 'One-time license for 5 team seats, 500 AI sketch/photo traces, custom firm branding, and commercial deliverables'
		}
	} as const;

	const selectedTrueDraft = $derived(TRUEDRAFT_OPTIONS[tdOption]);
	const totalProjectsPerMonth = $derived(MP_BASE_PROJECTS + extraProjectsPerMonth);
	const mpMonthlyRate = $derived(MP_BASE_MONTHLY + extraProjectsPerMonth * MP_OVERAGE_PER_PROJECT);
	const mpTotal = $derived(mpMonthlyRate * 12 * years);
	const dollarSavings = $derived(Math.max(0, mpTotal - selectedTrueDraft.price));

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
			feature: 'Pricing & Minimum Commitment',
			truedraft:
				'Free browser drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime (unlimited projects), or $79 Studio & Contractor (5 seats, 500 AI traces).',
			competitor:
				'magicplan PRO requires a 10 projects/month minimum commitment (from $25/project on a 24-month contract = $250/month minimum; $40/project overage).'
		},
		{
			feature: 'Per-Project & Overage Fees',
			truedraft:
				'Zero per-project billing on Pro Lifetime ($29) and Studio ($79). Draft, revise, and export unlimited floor plans forever.',
			competitor:
				'Metered by monthly project quota. Exceeding 10 projects in a busy month adds $40 per extra project on top of the $250/month base.'
		},
		{
			feature: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Free browser AutoCAD R12 .DXF import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS).',
			competitor:
				'.DXF export requires active PRO subscription and project allocation; no free browser CAD editor for editing existing .DXF drawings.'
		},
		{
			feature: 'True-Scale 1/4"=1\' Vector PDF + A2.0 Schedules',
			truedraft:
				'Deterministic true-scale 1/4"=1\' and metric vector PDF packets (Sheet A1.0 floor plan + A2.0 door/window schedules; multi-story A1.1–A1.N on Pro).',
			competitor:
				'PDF floor plan reports and field documentation focused on restoration, insurance claims, and mobile jobsite estimates.'
		},
		{
			feature: '3D Cutaway, .OBJ & Watertight .STL',
			truedraft:
				'Real-time WebGL 3D cutaway, WASD walkthrough, stacked 3D .OBJ mesh, and watertight FDM 3D-print .STL (including Split-by-Floor plates).',
			competitor:
				'3D model viewing and .OBJ export on paid plans; no watertight FDM 3D-print .STL with 1.2 mm nozzle wall enforcement.'
		},
		{
			feature: 'Material Takeoff CSV',
			truedraft:
				'Automatic drywall sheets, interior paint gallons, baseboard linear feet, and flooring area with downloadable .CSV schedules (combined multi-floor CSV on Pro).',
			competitor:
				'Strong field estimating and Xactimate ESX integration built for restoration and insurance contractors.'
		},
		{
			feature: 'AI Sketch & Photo-to-CAD Trace',
			truedraft:
				'Convert paper jobsite sketches or reference photos into editable CAD walls: 2 free traces/24h, 25 on Pro ($29), 500 on Studio ($79).',
			competitor:
				'LiDAR / camera mobile room scanning on iOS/Android devices rather than browser-based sketch-to-CAD drafting.'
		},
		{
			feature: 'Open Source & File Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Download local .truedraft.json backups anytime with zero contract lock-in.',
			competitor:
				'Closed proprietary SaaS platform with multi-year contract pricing for the lowest per-project rates.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Insurance restoration and Xactimate ESX handoffs',
			detail:
				'If your water, fire, or mold mitigation crews require direct Xactimate ESX exports, moisture logs, and standardized insurance claim reports.'
		},
		{
			title: 'On-site mobile LiDAR camera scanning',
			detail:
				'If field technicians walk through properties scanning rooms with iPhone/iPad LiDAR sensors and attaching geotagged damage photos.'
		},
		{
			title: 'High-volume field inspection forms',
			detail:
				'If your organization runs standardized multi-crew inspection checklists, custom field forms, and CRM dispatch integrations.'
		},
		{
			title: 'Enterprise restoration estimator workflows',
			detail:
				'If your team builds line-item insurance restoration estimates directly inside magicplan and bills software overhead into claims.'
		}
	];

	const faqs = [
		{
			q: 'How much does magicplan PRO cost compared to TrueDraft CAD?',
			a: 'At verified Dec 2026 official US pricing, magicplan PRO requires a minimum commitment of 10 projects/month starting from $25/project on a 24-month plan ($250/month minimum, or $6,000 over 2 years), plus $40 per extra project overage. TrueDraft CAD Pro Lifetime is $29 once for unlimited projects forever, and Studio & Contractor is $79 once for 5 seats and 500 AI traces.'
		},
		{
			q: 'Can contractors use TrueDraft CAD for client remodels and takeoffs?',
			a: 'Yes. Both Pro Lifetime ($29 one-time) and Studio & Contractor ($79 one-time for 5 seats) include commercial use rights, true-scale 1/4"=1\' blueprint PDFs with A2.0 door/window schedules, AIA-layered AutoCAD .DXF, 3D .OBJ/.STL, and drywall/paint/baseboard/flooring .CSV material takeoffs.'
		},
		{
			q: 'How do I bring a rough jobsite sketch into TrueDraft CAD without LiDAR?',
			a: 'Snap a photo of your hand-drawn jobsite sketch or existing blueprint and upload it into TrueDraft CAD AI Sketch Trace. You get 2 free traces every 24 hours with zero signup, 25 traces with Pro Lifetime ($29), and 500 traces with Studio & Contractor ($79).'
		},
		{
			q: 'Does TrueDraft CAD lock me into an annual or 24-month contract?',
			a: 'Never. There are no contracts, no monthly minimums, and no per-project overages. Every one-time license is backed by a 14-day 100% money-back guarantee.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD Trace' },
		{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' },
		{ href: '/sketchup-alternative', label: 'SketchUp Alternative' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/planner-5d-alternative', label: 'Planner 5D Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: magicplan Alternative Without Monthly Project Minimums',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/magicplan-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to magicplan PRO ($250/mo minimum for 10 projects/mo, $40/project overage). Pay once ($29 Pro Lifetime or $79 Studio 5 Seats) for unlimited floor plans, AutoCAD .DXF, scaled PDF, 3D-print .STL, and .CSV material takeoffs.',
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
						name: 'magicplan Alternative',
						item: 'https://www.truedraftcad.com/magicplan-alternative'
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
	<title>magicplan Alternative With Unlimited Projects &amp; One-Time Pricing | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare magicplan PRO ($250/mo minimum for 10 projects/mo, $40/project overage) vs TrueDraft CAD ($29 Pro Lifetime unlimited projects or $79 Studio 5 seats + 500 AI traces). Export PDF, AutoCAD .DXF, .STL, and .CSV."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/magicplan-alternative" />
	<meta
		property="og:title"
		content="magicplan Alternative With Unlimited Projects & One-Time Pricing | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Skip magicplan's $250/month minimum commitment and $40/project overages. Draft unlimited floor plans and export scaled PDF, AutoCAD .DXF, 3D-print .STL, and .CSV takeoffs for $29 or $79 once."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/magicplan-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>magicplan Alternative Without $250/Month Project Minimums</h1>
			<p class="lead">
				magicplan PRO requires a minimum commitment of 10 projects/month (from
				<span class="mono">$25/project</span> on a 24-month plan = <span class="mono">$250/mo</span>
				minimum, plus <span class="mono">$40/project</span> overage). For remodelers, contractors,
				and designers who need accurate floor plans without monthly quotas, TrueDraft CAD offers free
				browser drafting and one-time licenses: <span class="mono">$29</span> Pro Lifetime (unlimited
				projects forever) or <span class="mono">$79</span> Studio &amp; Contractor (5 seats + 500 AI
				sketch traces).
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/studio?modal=trace" class="btn">Try AI Sketch-to-CAD Trace Free</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Zero contracts or overages · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE CALCULATOR -->
		<section class="section">
			<h2>magicplan PRO vs. TrueDraft CAD Savings Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 magicplan PRO base commitment (10 projects/mo at $250/mo) plus
				optional extra projects ($40/project overage) over 1 to 3 years against TrueDraft CAD
				one-time licenses.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Extra Projects / Month Above 10 Base</span>
						<div class="seg-row" role="group" aria-label="Extra monthly projects">
							{#each EXTRA_PROJECT_OPTIONS as extra}
								<button
									type="button"
									class="seg-btn"
									class:active={extraProjectsPerMonth === extra}
									onclick={() => (extraProjectsPerMonth = extra)}
								>
									{extra === 0 ? '0 extra (10/mo)' : `+${extra} (${10 + extra}/mo)`}
								</button>
							{/each}
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Usage Horizon</span>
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
						<span class="ctrl-label">TrueDraft CAD License</span>
						<div class="seg-row" role="group" aria-label="TrueDraft CAD license">
							<button
								type="button"
								class="seg-btn"
								class:active={tdOption === 'pro'}
								onclick={() => (tdOption = 'pro')}
							>
								Pro Lifetime ($29)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={tdOption === 'studio'}
								onclick={() => (tdOption = 'studio')}
							>
								Studio 5 Seats ($79)
							</button>
						</div>
					</div>
				</div>

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD ({selectedTrueDraft.name})</div>
						<div class="mono kpi-val">{formatUsd(selectedTrueDraft.price)}</div>
						<div class="kpi-sub mono">Unlimited projects · $0/mo</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">magicplan PRO ({totalProjectsPerMonth} proj/mo)</div>
						<div class="mono kpi-val">{formatUsd(mpTotal)}</div>
						<div class="kpi-sub mono">
							{formatUsd(mpMonthlyRate)}/mo · {years} {years === 1 ? 'yr' : 'yrs'}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">Over {years * 12} months</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Per-Project Overage Fees</div>
						<div class="mono kpi-val">$0</div>
						<div class="kpi-sub mono">vs. $40/project overage on magicplan</div>
					</div>
				</div>

				<!-- BREAKDOWN TABLE -->
				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Project Allowance</th>
									<th>Monthly Rate</th>
									<th>{years}-Year Total</th>
									<th>Overage &amp; Contract Terms</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">
										Unlimited projects ({tdOption === 'studio' ? '5 seats, 500 AI traces' : '1 seat, 25 AI traces'})
									</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(selectedTrueDraft.price)}</td>
									<td class="mono cell-accent highlight">$0 overage · Zero contract</td>
								</tr>
								<tr>
									<td class="cell-strong">magicplan PRO</td>
									<td>
										10 base/mo{extraProjectsPerMonth > 0
											? ` + ${extraProjectsPerMonth} extra/mo`
											: ''}
									</td>
									<td class="mono">{formatUsd(mpMonthlyRate)} / mo</td>
									<td class="mono cell-strong">{formatUsd(mpTotal)}</td>
									<td class="mono">$40/extra project · 24-mo rate basis</td>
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
				<strong>Verified Dec 2026 Official US magicplan PRO Pricing:</strong> magicplan PRO requires
				a minimum commitment of <span class="mono">10 projects/month</span> starting from
				<span class="mono">$25/project</span> on a 24-month plan (<span class="mono">$250/month</span
				> minimum), with <span class="mono">$40/project</span> overage fees for additional projects.
				TrueDraft CAD Pro Lifetime (<span class="mono">$29</span> once) and Studio &amp; Contractor
				(<span class="mono">$79</span> once, 5 seats, 500 AI traces) include unlimited floor plans
				with zero recurring billing.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. magicplan PRO</h2>
			<p class="section-sub">
				magicplan is specialized for mobile LiDAR restoration scanning and insurance claim
				estimating. TrueDraft CAD is built for remodelers, contractors, and studios who want fast
				browser CAD drafting, clean .DXF/.PDF/.STL deliverables, and flat one-time pricing.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>magicplan PRO</th>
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
				Test jobsite sketch tracing, multi-story floor plan drafting, live material takeoffs, and
				scaled blueprint previews before spending a dollar.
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
				<div class="tier-card tier-featured">
					<div class="mono tier-price">$29 · One-Time</div>
					<h3>Pro Lifetime</h3>
					<ul>
						<li>Unlimited single- and multi-story projects forever</li>
						<li>Multi-sheet PDF packets, AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span></li>
						<li>Stacked &amp; Split-by-Floor 3D-print <span class="mono">.STL</span></li>
						<li>25 AI traces, Custom Title Block, Commercial Use</li>
						<li>Single Project option also available at <span class="mono">$9</span> once</li>
					</ul>
				</div>
				<div class="tier-card">
					<div class="mono tier-price">$79 · One-Time · 5 Seats</div>
					<h3>Studio &amp; Contractor</h3>
					<ul>
						<li>Everything in Pro Lifetime for up to 5 team members</li>
						<li>500 AI Sketch / Photo-to-CAD traces (fair use)</li>
						<li>Custom Firm Branding &amp; Client Title Blocks on every sheet</li>
						<li>Commercial client deliverable rights</li>
						<li>14-day 100% money-back guarantee</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Keep Using magicplan vs. Switch to TrueDraft CAD</h2>
			<p class="section-sub">
				Switch to TrueDraft CAD when you are a remodeler, contractor, or studio paying high monthly
				minimums just to produce scaled floor plans, .DXF files, and material takeoffs. Keep using
				magicplan if your crews rely on:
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
				heading="Watch: Convert Field Sketches or Floor Plan Scans to CAD Walls, 3D Cutaway & Layered .DXF (40s)"
				subheading="See how a field sketch or scanned floor plan becomes editable dimensioned walls, a live 3D cutaway, and clean AIA-layered AutoCAD .DXF + Blueprint PDF without per-project subscription fees."
			/>
		</section>

		<!-- FAQ ACCORDION -->
		<section class="section">
			<h2>Questions About Switching From magicplan</h2>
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
				<a href="/material-takeoff-calculator" class="btn">Try Material Takeoff Calculator</a>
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
