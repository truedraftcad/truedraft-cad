<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type VisioPlan = 'plan1' | 'plan2' | 'pro2024';
	type SeatCount = 1 | 3 | 5;
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2+';

	let visioPlan = $state<VisioPlan>('plan2');
	let seats = $state<SeatCount>(1);
	let years = $state<HorizonYears>(3);
	let projectBucket = $state<ProjectBucket>('2+');

	const SEAT_OPTIONS: Array<{ value: SeatCount; label: string }> = [
		{ value: 1, label: '1 seat' },
		{ value: 3, label: '3 seats' },
		{ value: 5, label: '5 seats' }
	];

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	// Verified Dec 2026 Microsoft Visio US pricing
	const VISIO_PLANS = {
		plan1: {
			label: 'Visio Plan 1',
			billing: 'subscription',
			annualPerSeat: 60,
			monthlyDisplay: '$5.00/user/mo (billed annually)',
			platformNote: 'Web app only, 2D diagramming only; no live 3D, no .STL, no material takeoff'
		},
		plan2: {
			label: 'Visio Plan 2',
			billing: 'subscription',
			annualPerSeat: 180,
			monthlyDisplay: '$15.00/user/mo (billed annually)',
			platformNote: 'Windows desktop + web, 2D only; no native macOS desktop app, no 3D cutaway or .STL'
		},
		pro2024: {
			label: 'Visio Professional 2024',
			billing: 'onetime',
			oneTimePerSeat: 579.99,
			monthlyDisplay: '$579.99 one-time per Windows PC',
			platformNote: '1 Windows PC only; no macOS, no live 3D cutaway, no .STL, no framing/drywall takeoff, no AI trace'
		}
	} as const;

	const selectedVisio = $derived(VISIO_PLANS[visioPlan]);

	const visioTotal = $derived.by(() => {
		if (visioPlan === 'pro2024') {
			return VISIO_PLANS.pro2024.oneTimePerSeat * seats;
		}
		const annualRate = visioPlan === 'plan1' ? VISIO_PLANS.plan1.annualPerSeat : VISIO_PLANS.plan2.annualPerSeat;
		return annualRate * seats * years;
	});

	const truedraftTier = $derived.by(() => {
		if (seats > 1) {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license covering up to 5 seats on macOS, Windows, Linux, or Chromebook with 500 AI sketch traces and firm title-block branding'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time export unlock for 1 complete project across scaled Blueprint PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, 4K PNG, SVG, and .CSV (+ 5 AI traces)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story floor plans, multi-sheet PDF packets, Split-by-Floor .STL, 25 AI traces, and cloud save'
		};
	});

	const dollarSavings = $derived(Math.max(0, visioTotal - truedraftTier.price));
	const percentSaved = $derived(visioTotal > 0 ? Math.round((dollarSavings / visioTotal) * 100) : 0);

	function formatUsd(amount: number): string {
		return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		visio: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Licensing',
			truedraft: 'One-time unlock ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-Seat); $0/month renewal forever',
			visio: 'Plan 1 ($5/user/mo annual), Plan 2 ($15/user/mo annual), or Visio Pro 2024 ($579.99 one-time per Windows PC)'
		},
		{
			feature: 'macOS & Browser Support',
			truedraft: 'Runs natively in Safari, Chrome, Firefox, and Edge on macOS Apple Silicon/Intel, Windows, Linux, and Chromebook',
			visio: 'No native macOS desktop app; Mac users are limited to the stripped-down browser app or Windows VM/Parallels'
		},
		{
			feature: 'Live 3D Cutaway & Walkthrough',
			truedraft: 'Real-time 2D-to-3D Three.js cutaway, first-person walkthrough, full-scene .OBJ, and watertight 3D-print .STL',
			visio: 'Strictly 2D diagramming; no live 3D extrusion, no walkthrough camera, and no .OBJ or .STL export'
		},
		{
			feature: 'AutoCAD .DXF & Scaled Blueprint PDF',
			truedraft: 'Bidirectional AutoCAD R12 .DXF on AIA layers (A-WALL, A-DOOR, A-GLAZ) plus 1/4"=1\' vector PDF sheets (A1.0 + A2.0)',
			visio: 'Plan 1 lacks desktop CAD import/export; Plan 2 and Pro 2024 require Windows desktop for full DWG/DXF workflows'
		},
		{
			feature: 'AI Sketch & PDF Floor Plan Trace',
			truedraft: 'Built-in AI sketch, photo, and PDF floor plan tracing (2 free every 24h; 5/25/500 included in paid packs)',
			visio: 'No native AI sketch-to-CAD wall tracing from hand sketches or existing floor plan PDFs'
		},
		{
			feature: 'Material Takeoff & Schedules',
			truedraft: 'Automatic drywall sheets, paint gallons, baseboard LF, flooring area, and Sheet A2.0 door/window schedules (.CSV + PDF)',
			visio: 'General-purpose shape data tables require manual configuration; no built-in residential framing/drywall takeoff'
		},
		{
			feature: 'Signup & File Ownership',
			truedraft: 'Zero signup required to start drafting; open human-readable .truedraft.json local backup plus AGPL-3.0 open source',
			visio: 'Microsoft 365 account required for Plan 1/2; proprietary .vsdx format tied to Microsoft ecosystem'
		}
	];

	const whenVisioItems = [
		{
			title: 'IT Network Topologies, Org Charts & BPMN Diagrams',
			detail: 'Microsoft Visio shines when your primary deliverable is enterprise flowcharting, Azure/AWS architecture diagrams, org charts, or UML workflows inside Microsoft 365.'
		},
		{
			title: 'Deep SharePoint, Teams & Power BI Data Linking',
			detail: 'Organizations that bind live Excel or SQL Server tables to status-colored process diagrams inside Microsoft 365 governance policies may still standardize on Visio.'
		},
		{
			title: 'Existing Corporate .VSDX Stencil Archives',
			detail: 'If your facilities department maintains years of legacy .vsdx master stencils with custom VBA macros on Windows PCs, Visio Plan 2 or Pro 2024 preserves direct VBA compatibility.'
		}
	];

	const faqs = [
		{
			q: 'Is there a native Microsoft Visio desktop app for macOS?',
			a: 'No. Microsoft Visio desktop (Plan 2 and Visio Professional 2024) runs on Windows only. Mac users are limited to the web-only Visio app or running Windows in Parallels. TrueDraft CAD runs full 2D/3D architectural floor plan CAD directly in Safari, Chrome, or Firefox on macOS with zero installation.'
		},
		{
			q: 'How does TrueDraft CAD compare to Visio Professional 2024 ($579.99)?',
			a: 'Visio Professional 2024 costs $579.99 for a single Windows PC and remains a 2D diagramming tool with no live 3D cutaway, no watertight .STL 3D-print export, no automatic drywall/flooring material takeoff, and no AI sketch-to-CAD trace. TrueDraft CAD Pro Lifetime is $29 once for unlimited projects on any OS, or $79 once for 5 team seats.'
		},
		{
			q: 'Can I share TrueDraft CAD floor plans with architects using AutoCAD?',
			a: 'Yes. TrueDraft CAD exports clean AutoCAD R12 (AC1009) .DXF files organized onto standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-FLOR-FIXT, A-AREA-IDEN, A-ANNO-DIMS) and also imports existing .DXF floor plans directly in the browser.'
		},
		{
			q: 'Can our facilities or remodeling team use TrueDraft CAD for commercial offices?',
			a: 'Yes. Load the built-in Small Office starter template or trace an existing lease PDF to lay out workstation bays, conference rooms, and reception zones, then export scaled 1/4"=1\' or 1/8"=1\' vector Blueprint PDFs on Letter, Tabloid 11x17, or Arch D 24x36 sheets.'
		},
		{
			q: 'What if I buy a TrueDraft CAD license and decide it is not the right fit?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio 5-Seat ($79) license is backed by a 14-day 100% money-back guarantee. Email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/smartdraw-alternative', label: 'SmartDraw Alternative' },
		{ href: '/lucidchart-floor-plan-alternative', label: 'Lucidchart Floor Plan Alternative' },
		{ href: '/office-floor-plan-maker', label: 'Office Floor Plan Maker' },
		{ href: '/floor-plan-software-for-mac', label: 'Floor Plan Software for Mac' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Comparison' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Microsoft Visio Floor Plan Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (macOS, Windows, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/visio-floor-plan-alternative',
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
						name: 'Microsoft Visio Floor Plan Alternative',
						item: 'https://www.truedraftcad.com/visio-floor-plan-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Microsoft Visio Floor Plan Alternative for Mac &amp; Web | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Microsoft Visio Plan 1 ($5/mo), Plan 2 ($15/mo), and Visio Pro 2024 ($579.99 Windows-only) vs TrueDraft CAD ($9/$29/$79 one-time) with macOS support, live 3D, AutoCAD .DXF, and scaled PDF."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/visio-floor-plan-alternative" />
	<meta property="og:title" content="Microsoft Visio Floor Plan Alternative for Mac &amp; Web | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Replace Windows-only Visio floor plans with browser-native 2D/3D architectural CAD on macOS, Windows, and Linux. Export AutoCAD .DXF, scaled Blueprint PDF, and 3D .STL for a one-time fee."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/visio-floor-plan-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Microsoft Visio Floor Plan Alternative for Mac &amp; Web | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Visio Plan 1, Plan 2, and Pro 2024 against TrueDraft CAD ($9/$29/$79 once). Live 2D/3D CAD, AutoCAD .DXF, scaled PDF, and material takeoffs on Mac and Windows."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Microsoft Visio Floor Plan Alternative for Mac, Web &amp; Teams</h1>
			<p class="lead">
				Skip Windows-only Visio installs and recurring per-seat diagramming subscriptions. Draft
				true-scale 2D and live 3D floor plans directly in any browser on macOS, Windows, or Linux
				with zero signup. Unlock clean <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span> blueprints, AIA-layered AutoCAD
				<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ/.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs once for <span class="mono">$9</span>
				Single Project, <span class="mono">$29</span> Pro Lifetime, or
				<span class="mono">$79</span> Studio (5 seats).
			</p>
			<div class="actions">
				<a href="/studio?template=studio-office" class="btn btn-primary">Open Office Floor Plan →</a>
				<a href="/studio?modal=trace" class="btn">Trace Sketch or PDF</a>
				<a href="/studio?blank=1" class="btn">Start Blank Plan</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · 2 free AI sketch/PDF traces every 24h · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>Visio vs. TrueDraft CAD Team Cost &amp; Savings Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Microsoft Visio Plan 1, Plan 2, and Visio Professional 2024 US
				pricing against TrueDraft CAD one-time licenses across 1 to 5 seats and 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Microsoft Visio Tier</span>
						<div class="seg-row" role="group" aria-label="Microsoft Visio tier">
							<button type="button" class="seg-btn" class:active={visioPlan === 'plan1'} onclick={() => (visioPlan = 'plan1')}>
								Plan 1 ($5/mo)
							</button>
							<button type="button" class="seg-btn" class:active={visioPlan === 'plan2'} onclick={() => (visioPlan = 'plan2')}>
								Plan 2 ($15/mo)
							</button>
							<button type="button" class="seg-btn" class:active={visioPlan === 'pro2024'} onclick={() => (visioPlan = 'pro2024')}>
								Pro 2024 ($579.99)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Team Seats</span>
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
							<div class="seg-row" role="group" aria-label="Project count">
								<button type="button" class="seg-btn" class:active={projectBucket === '1'} onclick={() => (projectBucket = '1')}>
									1 project
								</button>
								<button type="button" class="seg-btn" class:active={projectBucket === '2+'} onclick={() => (projectBucket = '2+')}>
									2+ projects
								</button>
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
						<div class="kpi-label">{selectedVisio.label} ({seats} {seats === 1 ? 'seat' : 'seats'})</div>
						<div class="mono kpi-val">{formatUsd(visioTotal)}</div>
						<div class="kpi-sub mono">
							{visioPlan === 'pro2024' ? 'One-time Windows PC license' : `${years}-${years === 1 ? 'yr' : 'yr'} subscription total`}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Cross-Platform CAD + 3D</div>
						<div class="mono kpi-val">Mac · Win · Web</div>
						<div class="kpi-sub mono">PDF, .DXF, 3D .OBJ &amp; .STL</div>
					</div>
				</div>

				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Selected Plan</th>
									<th>Pricing Structure</th>
									<th>{years}-Year Total ({seats} {seats === 1 ? 'seat' : 'seats'})</th>
									<th>Platform &amp; CAD Capabilities</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo forever</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">macOS/Win/Linux browser · 2D+3D · AIA .DXF · 1/4"=1' PDF · .STL · Takeoff</td>
								</tr>
								<tr>
									<td class="cell-strong">{selectedVisio.label}</td>
									<td>{seats} {seats === 1 ? 'user' : 'users'}</td>
									<td class="mono">{selectedVisio.monthlyDisplay}</td>
									<td class="mono cell-strong">{formatUsd(visioTotal)}</td>
									<td class="mono">{selectedVisio.platformNote}</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsdWhole(truedraftTier.price)} once): {truedraftTier.note}.
						</p>
						<a href="/studio?template=studio-office" class="btn btn-primary btn-sm">Open Office Floor Plan →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Microsoft Visio US Pricing:</strong> Visio Plan 1 is
				<span class="mono">$5.00/user/mo</span> billed annually (<span class="mono">$60/user/yr</span>,
				web app only, 2D diagramming). Visio Plan 2 is <span class="mono">$15.00/user/mo</span> billed
				annually (<span class="mono">$180/user/yr</span>, Windows desktop + web, no native macOS desktop
				app). Visio Professional 2024 is <span class="mono">$579.99</span> one-time for 1 Windows PC
				only, with no macOS build, no live 3D cutaway, no <span class="mono">.STL</span> 3D-print export,
				no framing/drywall material takeoff, and no AI sketch-to-CAD trace.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Microsoft Visio</h2>
			<p class="section-sub">
				Visio is a general-purpose 2D business diagrammer. TrueDraft CAD is purpose-built for
				scaled architectural floor plans, live 3D cutaways, AutoCAD .DXF round-tripping, and
				material takeoffs.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Microsoft Visio</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.visio}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>When to Choose Microsoft Visio Instead</h2>
			<p class="section-sub">
				TrueDraft CAD replaces Visio for architectural floor plans, office space planning, and
				remodel drafting. Microsoft Visio remains the right tool if your workflow centers on:
			</p>
			<div class="honest-grid">
				{#each whenVisioItems as item}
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
				heading="Watch: Draft Scaled 2D/3D Floor Plans & Export AutoCAD .DXF in Your Browser (40s)"
				subheading="See how TrueDraft CAD turns sketches, lease PDFs, and precision walls into scaled vector Blueprint PDFs, AIA-layered AutoCAD .DXF files, and live 3D cutaways on Mac or Windows."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Microsoft Visio</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?template=studio-office" class="btn btn-primary">Open Office Floor Plan →</a>
				<a href="/studio?modal=trace" class="btn">Trace Sketch or PDF</a>
				<a href="/studio?blank=1" class="btn">Start Blank Plan</a>
			</div>
		</section>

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

	.honest-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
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
		.kpi-grid,
		.honest-grid,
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
