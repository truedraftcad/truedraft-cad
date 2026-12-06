<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type FloorplannerTier = 'plus' | 'pro';
	type HorizonMonths = 12 | 24 | 36;
	type ScopeMode = 'single' | 'unlimited' | 'team';

	let fpTier = $state<FloorplannerTier>('pro');
	let months = $state<HorizonMonths>(24);
	let scope = $state<ScopeMode>('unlimited');

	const HORIZON_OPTIONS: Array<{ value: HorizonMonths; label: string }> = [
		{ value: 12, label: '12 months' },
		{ value: 24, label: '24 months' },
		{ value: 36, label: '36 months' }
	];

	const SCOPE_OPTIONS: Array<{ value: ScopeMode; label: string }> = [
		{ value: 'single', label: '1 project' },
		{ value: 'unlimited', label: 'Unlimited projects' },
		{ value: 'team', label: 'Team up to 5 seats' }
	];

	// Verified Dec 2026 Floorplanner pricing
	const FP_PLANS = {
		plus: {
			name: 'Floorplanner Plus',
			monthlyRate: 5,
			annualRate: 60,
			monthlyCredits: 4
		},
		pro: {
			name: 'Floorplanner Pro',
			monthlyRate: 29,
			annualRate: 348,
			monthlyCredits: 25
		}
	} as const;

	const selectedFp = $derived(FP_PLANS[fpTier]);
	const fpTotal = $derived(selectedFp.monthlyRate * months);
	const fpCreditsTotal = $derived(selectedFp.monthlyCredits * months);

	const truedraftTier = $derived.by(() => {
		if (scope === 'team') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI traces, firm branding, and commercial deliverables'
			};
		}
		if (scope === 'single') {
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

	const netDiff = $derived(fpTotal - truedraftTier.price);

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		capability: string;
		truedraft: string;
		floorplanner: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			capability: 'Pricing & Credit Model (Dec 2026)',
			truedraft:
				'Free drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio & Contractor (5 seats). Zero per-project export credits.',
			floorplanner:
				'Free tier: SD watermarked exports only, 3 floors max (per-project credit fee required to unlock PDF/FML/DXF, remove watermarks, and allow up to 7 floors). Plus: $5/month ($60/year, 4 credits/month). Pro: $29/month ($348/year, 25 credits/month).'
		},
		{
			capability: 'True-Scale Vector PDF + Door/Window Schedules',
			truedraft:
				'Yes: true-scale 1/4"=1\' and metric vector PDF packets (A1.0 floor plan + A2.0 door/window schedules; multi-story A1.1–A1.N on Pro) with zero watermark after one-time unlock.',
			floorplanner:
				'Free exports are SD and watermarked; unlocking clean PDF export requires spending credits to upgrade each project.'
		},
		{
			capability: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Yes: free AutoCAD R12 .DXF import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) with zero credit cost.',
			floorplanner:
				'DXF export requires upgrading a project with credits beyond the free SD tier.'
		},
		{
			capability: 'Watertight FDM 3D-Print .STL & 3D .OBJ',
			truedraft:
				'Yes: real-time WebGL cutaway, WASD walkthrough, stacked 3D .OBJ export, and watertight FDM 3D-print .STL (including Split-by-Floor .STL on Pro).',
			floorplanner:
				'No watertight FDM 3D-print .STL exporter. Focuses on cloud-rendered 2D/3D marketing images.'
		},
		{
			capability: 'Material Takeoff CSV (Drywall/Paint/Flooring)',
			truedraft:
				'Yes: live drywall sheet, paint gallon, flooring area, and perimeter takeoff with downloadable .CSV schedule (combined multi-floor CSV on Pro).',
			floorplanner:
				'No built-in drywall, paint, or flooring CSV material takeoff.'
		},
		{
			capability: 'AI Sketch / Photo Trace',
			truedraft:
				'Yes: 2 free AI sketch/photo traces per 24 hours with zero account (+5 on Single Project, 25 on Pro Lifetime, 500 on Studio).',
			floorplanner:
				'Manual background image tracing or paid third-party redraw workflows.'
		},
		{
			capability: 'Open Source & Local Backups',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Save plain local .truedraft.json backups anytime with zero cloud lock-in.',
			floorplanner:
				'Closed proprietary cloud platform; projects remain hosted inside your Floorplanner account.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Large branded 3D furniture staging catalogs',
			detail:
				'If your goal is staging rooms with thousands of branded interior furniture items, decor accessories, and realistic upholstery finishes.'
		},
		{
			title: 'Photorealistic cloud-rendered marketing images',
			detail:
				'If you need high-resolution, raytraced cloud renders with staged lighting and shadows for real estate listings or interior design pitches.'
		},
		{
			title: 'Real estate agency presentation templates',
			detail:
				'If your brokerage already runs on Floorplanner project-level credits and FML presentation workflows for property marketing.'
		},
		{
			title: 'Interior color-scheme and decor exploration',
			detail:
				'If you care more about furniture styling and visual staging than AIA-layered CAD .DXF exports, material takeoffs, or watertight .STL models.'
		}
	];

	const faqs = [
		{
			q: 'How do Floorplanner credits differ from TrueDraft CAD licensing?',
			a: 'On Floorplanner, the Free tier only provides SD watermarked exports (up to 3 floors), and upgrading a project to unlock PDF/FML/DXF export and remove watermarks costs credits per project. Paid Plus ($5/month, 4 credits/month) and Pro ($29/month, 25 credits/month) plans bill monthly for recurring credit allowances. TrueDraft CAD charges zero credits: draft free with no signup, then pay once ($9 Single Project, $29 Pro Lifetime, or $79 Studio for 5 seats) for unlimited clean exports.'
		},
		{
			q: 'Can I draft multi-story floor plans in TrueDraft CAD without paying per project?',
			a: 'Yes. Free browser drafting supports unlimited multi-story layouts with 2D Ghost Below alignment, live 3D cutaway, and local .truedraft.json backup. A single $29 Pro Lifetime license unlocks unlimited single- and multi-story projects forever, including multi-story PDF packets (A1.1–A1.N + A2.0), stacked .OBJ, Split-by-Floor .STL, and combined multi-floor CSV takeoffs.'
		},
		{
			q: 'Does TrueDraft CAD include drywall, paint, and flooring takeoffs?',
			a: 'Yes. TrueDraft CAD calculates live room areas, wall lengths, drywall sheets, paint gallons, and flooring quantities inside the browser Studio and exports them as clean .CSV files. Floorplanner does not include a drywall/paint/flooring CSV material takeoff.'
		},
		{
			q: 'What if TrueDraft CAD does not fit my workflow after purchasing?',
			a: 'Every TrueDraft CAD one-time license ($9, $29, and $79) is backed by 14-day easy refunds via the Refunds page.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/templates', label: 'Browse 14 Starter Templates' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/open-source', label: 'AGPL-3.0 Open Source Code' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: Floorplanner Alternative Without Credits or Subscriptions',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/floorplanner-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to Floorplanner with no per-project credit upgrades or monthly subscriptions. Pay once ($9, $29, or $79) for true-scale PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, and CSV takeoffs.',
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
						name: 'Floorplanner Alternative',
						item: 'https://www.truedraftcad.com/floorplanner-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Floorplanner Alternative Without Credits or Subscriptions | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Floorplanner (Plus $5/mo, Pro $29/mo, per-project credit upgrades for PDF/DXF) vs TrueDraft CAD ($9/$29/$79 one-time, zero export credits, AutoCAD .DXF, watertight .STL, CSV material takeoff, AGPL-3.0 open source)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/floorplanner-alternative" />
	<meta
		property="og:title"
		content="Floorplanner Alternative Without Credits or Subscriptions | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Draft unlimited multi-story floor plans free in your browser without per-project credit fees or monthly subscriptions. Export true-scale PDF, AutoCAD .DXF, .OBJ, .STL, and CSV takeoffs."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/floorplanner-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>Floorplanner Alternative Without Per-Project Credits or Monthly Plans</h1>
			<p class="lead">
				Draft multi-story 2D/3D floor plans free in your browser with zero signup and zero
				per-project credit upgrades. Unlock clean production exports once (<span class="mono"
					>$9</span
				> Single Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span
				> Studio for 5 seats) for true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span>, AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D
				<span class="mono">.OBJ</span>, watertight 3D-print <span class="mono">.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/material-takeoff-calculator" class="btn">Preview Material Takeoff CSV</a>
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
			<h2>Floorplanner Plan vs. TrueDraft CAD Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Floorplanner Plus (<span class="mono">$5/mo</span>) and Pro (<span
					class="mono">$29/mo</span
				>) subscription totals against TrueDraft CAD one-time licensing.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Floorplanner Tier</span>
						<div class="seg-row" role="group" aria-label="Floorplanner tier">
							<button
								type="button"
								class="seg-btn"
								class:active={fpTier === 'plus'}
								onclick={() => (fpTier = 'plus')}
							>
								Plus $5/mo
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={fpTier === 'pro'}
								onclick={() => (fpTier = 'pro')}
							>
								Pro $29/mo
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
									class:active={months === opt.value}
									onclick={() => (months = opt.value)}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Project Scope</span>
						<div class="seg-row" role="group" aria-label="Project scope">
							{#each SCOPE_OPTIONS as opt}
								<button
									type="button"
									class="seg-btn"
									class:active={scope === opt.value}
									onclick={() => (scope = opt.value)}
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
						<div class="kpi-sub mono">$0/mo · Zero export credits</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">{selectedFp.name} ({months} Months)</div>
						<div class="mono kpi-val">{formatUsd(fpTotal)}</div>
						<div class="kpi-sub mono">
							${selectedFp.monthlyRate}/mo · {selectedFp.monthlyCredits} credits/mo
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">
							{netDiff >= 0 ? 'Subscription Savings' : '5-Seat Effective Cost'}
						</div>
						<div class="mono kpi-val" class:kpi-savings={netDiff >= 0}>
							{netDiff >= 0 ? formatUsd(netDiff) : '$15.80/seat'}
						</div>
						<div class="kpi-sub mono">
							{netDiff >= 0
								? `Over ${months} months (plus per-project credits avoided)`
								: 'TrueDraft Studio covers 5 seats once vs. 1-seat Plus'}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Floorplanner Credits Tracked</div>
						<div class="mono kpi-val">{fpCreditsTotal.toLocaleString('en-US')} credits</div>
						<div class="kpi-sub mono">Per-project upgrade fees still apply in Floorplanner</div>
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
									<th>Recurring Fee</th>
									<th>Total ({months} Months)</th>
									<th>Credit &amp; Export Rules</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">0 export credits · All formats unlocked</td>
								</tr>
								<tr>
									<td class="cell-strong">{selectedFp.name}</td>
									<td>1 seat ({selectedFp.monthlyCredits} monthly credits)</td>
									<td class="mono">${selectedFp.monthlyRate}/mo (${selectedFp.annualRate}/yr)</td>
									<td class="mono cell-strong">{formatUsd(fpTotal)}</td>
									<td class="mono">Per-project credit upgrades still apply for PDF/DXF</td>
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
				<strong>Verified Dec 2026 Floorplanner Pricing:</strong> Free tier allows SD watermarked
				exports only and up to 3 floors; upgrading a project beyond free SD requires a one-time
				credit fee per project to unlock PDF/FML/DXF export, remove watermarks, and allow up to 7
				floors. Plus is <span class="mono">$5/month</span> (<span class="mono">$60/year</span>)
				with 4 monthly credits. Pro is <span class="mono">$29/month</span> (<span class="mono"
					>$348/year</span
				>) with 25 monthly credits.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Floorplanner</h2>
			<p class="section-sub">
				Floorplanner excels at cloud-rendered real estate staging. TrueDraft CAD is engineered for
				architectural CAD exports, contractor material takeoffs, and 3D-printable floor plan
				geometry without credit gates.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Floorplanner</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.capability}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.floorplanner}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Choose Floorplanner Instead</h2>
			<p class="section-sub">
				TrueDraft CAD focuses on technical drafting, CAD interoperability, and one-time ownership.
				Floorplanner is a better fit if your primary need is:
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
				heading="Watch: Edit 2D/3D Floor Plans in Your Browser & Export PDF, .DXF, .OBJ & .STL (35s)"
				subheading="See TrueDraft CAD draft multi-story floor plans, inspect live 3D cutaways, and export clean Blueprint PDF, AIA-layered AutoCAD .DXF, 3D .OBJ, and watertight .STL with zero subscription."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About Switching From Floorplanner</h2>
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
				<a href="/templates" class="btn">Browse 14 Starter Templates</a>
			</div>
		</section>

		<!-- CROSS LINKS -->
		<section class="section">
			<h2>Related Comparisons &amp; CAD Tools</h2>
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
