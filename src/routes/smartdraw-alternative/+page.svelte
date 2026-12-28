<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type SmartDrawPlan = 'individual' | 'team3' | 'team5';
	type RateMode = 'standard' | 'intro';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<SmartDrawPlan>('individual');
	let rateMode = $state<RateMode>('standard');
	let years = $state<HorizonYears>(2);
	let projectBucket = $state<ProjectBucket>('2-5');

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

	// Verified Dec 2026 SmartDraw pricing (smartdraw.com/buy, billed annually)
	const SD_RATES = {
		individual: {
			label: 'Individual (1 user)',
			seats: 1,
			introYearTotal: 5.75 * 12,
			renewalYearTotal: 10.95 * 12,
			introMonthly: '$5.75/mo',
			renewalMonthly: '$10.95/mo'
		},
		team3: {
			label: 'Team (3-user min)',
			seats: 3,
			introYearTotal: 4.95 * 12 * 3,
			renewalYearTotal: 10.95 * 12 * 3,
			introMonthly: '$4.95/user/mo',
			renewalMonthly: '$10.95/user/mo'
		},
		team5: {
			label: 'Team (5 users)',
			seats: 5,
			introYearTotal: 4.95 * 12 * 5,
			renewalYearTotal: 10.95 * 12 * 5,
			introMonthly: '$4.95/user/mo',
			renewalMonthly: '$10.95/user/mo'
		}
	} as const;

	const sdRate = $derived(SD_RATES[plan]);

	const sdTotal = $derived.by(() => {
		if (rateMode === 'standard') {
			return sdRate.renewalYearTotal * years;
		}
		return sdRate.introYearTotal + sdRate.renewalYearTotal * Math.max(0, years - 1);
	});

	const sdRateLabel = $derived(
		rateMode === 'standard'
			? `${sdRate.renewalMonthly} billed annually (${formatUsdExact(sdRate.renewalYearTotal)}/yr)`
			: `${sdRate.introMonthly} Yr 1 (${formatUsdExact(sdRate.introYearTotal)}), then ${sdRate.renewalMonthly} renewal`
	);

	const truedraftTier = $derived.by(() => {
		if (plan !== 'individual') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI sketch traces, firm branding, and unlimited clean CAD & 3D exports'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time export unlock for 1 complete project across scaled PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, 4K PNG, SVG, and .CSV (+ 5 AI traces)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, multi-sheet PDF packets, Split-by-Floor .STL, 25 AI traces, and cloud save'
		};
	});

	const dollarSavings = $derived(Math.max(0, sdTotal - truedraftTier.price));

	const percentSaved = $derived(sdTotal > 0 ? Math.round((dollarSavings / sdTotal) * 100) : 0);

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	function formatUsdExact(amount: number): string {
		const rounded = Math.round(amount * 100) / 100;
		return (
			'$' +
			rounded.toLocaleString('en-US', {
				minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
				maximumFractionDigits: 2
			})
		);
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		smartdraw: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Free Tier',
			truedraft:
				'Permanent free browser CAD Studio with zero signup. Pay once for clean exports: $9 Single Project, $29 Pro Lifetime, or $79 Studio & Contractor (5 seats).',
			smartdraw:
				'No free plan (trial only). Individual renews at $10.95/mo ($131.40/yr; $5.75/mo intro Year 1); Team requires a 3-user minimum ($4.95/user/mo intro, $10.95/user/mo renewal). All plans billed annually.'
		},
		{
			feature: 'Real-Time 3D Walkthrough',
			truedraft:
				'Built-in WebGL 3D cutaway and first-person WASD walkthrough synced live with every 2D wall, door, window, and multi-story level.',
			smartdraw:
				'2D diagramming tool only. Does not generate 3D cutaways, 3D architectural models, or interactive 3D walkthroughs.'
		},
		{
			feature: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Free browser AutoCAD R12 .DXF import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS).',
			smartdraw:
				'Exports PDF, SVG, PNG, JPEG, and native SDR formats. Does not export native AutoCAD .DXF or .DWG floor plan files.'
		},
		{
			feature: 'True-Scale 1/4"=1\' Blueprint PDF & Schedules',
			truedraft:
				'Deterministic scaled architectural PDF sheets (Letter, Tabloid, Arch D) with title block, scale bar, and automated A2.0 door and window schedules.',
			smartdraw:
				'Supports scaled 2D floor plan PDF printing and templates, without automated architectural A2.0 door/window schedule sheets.'
		},
		{
			feature: '3D .OBJ & Watertight .STL Printing',
			truedraft:
				'Exports stacked 3D .OBJ meshes and manifold FDM 3D-print .STL scale models (1:50, 1:100, 1:200, plus Split-by-Floor .STL on Pro).',
			smartdraw:
				'No 3D .OBJ or 3D-printable .STL export.'
		},
		{
			feature: 'AI Sketch & PDF Floor Plan Tracing',
			truedraft:
				'Upload a hand-drawn sketch, photo, or existing PDF floor plan to detect editable walls and openings automatically (2 free traces/24h, no account needed).',
			smartdraw:
				'Manual drag-and-drop wall drawing or static template editing; no automatic photo/PDF-to-CAD wall tracer.'
		},
		{
			feature: 'Material Takeoff .CSV',
			truedraft:
				'Automatic room area, drywall sheet count, paint gallons, flooring area, and perimeter calculations with downloadable .CSV schedules.',
			smartdraw:
				'Displays room dimensions and area labels; no built-in drywall, paint, or flooring .CSV takeoff calculator.'
		},
		{
			feature: 'Open Source & Local Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Save local .truedraft.json files anytime with zero subscription lock-in.',
			smartdraw:
				'Closed proprietary SaaS platform using its native .SDR file format inside an active annual subscription.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'General business diagrams and flowcharts',
			detail:
				'If you mainly build org charts, process flowcharts, UML diagrams, AWS/Azure network topologies, or swimlane charts alongside occasional room sketches.'
		},
		{
			title: 'Microsoft Visio (.VSDX) file exchange',
			detail:
				'If your IT or operations team imports and exports native Microsoft Visio files across Windows and Mac browsers.'
		},
		{
			title: 'Atlassian Confluence, Jira, and Microsoft 365 embeds',
			detail:
				'If you need live diagram widgets embedded directly inside Confluence wikis, Jira tickets, SharePoint, or Microsoft Teams.'
		},
		{
			title: 'Enterprise SSO and shared diagram libraries',
			detail:
				'If a corporate team needs centralized SSO governance across dozens of non-architectural business diagram templates.'
		}
	];

	const faqs = [
		{
			q: 'Does SmartDraw support 3D floor plans or AutoCAD .DXF export?',
			a: 'No. SmartDraw is a 2D diagramming application that exports PDF, SVG, PNG, JPEG, and native SDR files without 3D walkthroughs or native .DXF/.DWG export. TrueDraft CAD drafts in 2D and live 3D simultaneously and exports AIA-layered AutoCAD R12 .DXF, true-scale vector PDF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and CSV takeoffs.'
		},
		{
			q: 'Does TrueDraft CAD require an annual subscription or 3-seat minimum?',
			a: 'No. SmartDraw bills all plans annually and requires a 3-user minimum on its Team plan. TrueDraft CAD has a permanent free browser Studio with no signup, plus one-time licenses ($9 Single Project Pack, $29 Pro Lifetime, or $79 Studio & Contractor covering up to 5 seats).'
		},
		{
			q: 'Can I import a PDF or sketch of an existing floor plan into TrueDraft CAD?',
			a: 'Yes. Open AI Sketch Trace inside the free Studio to upload a PNG, JPG, or multi-page PDF floor plan and convert it into editable 2D/3D walls and openings. Every visitor gets 2 free AI traces per 24 hours without creating an account.'
		},
		{
			q: 'What is the refund policy if TrueDraft CAD does not fit my project?',
			a: 'Every one-time license ($9, $29, and $79) includes 14-day easy refunds through the Refunds page.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/templates', label: 'Browse 14 Starter Templates' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D Walkthrough' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/cedreo-alternative', label: 'Cedreo Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/open-source', label: 'AGPL-3.0 Open Source Code' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: SmartDraw Floor Plan Alternative With 3D & AutoCAD .DXF',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/smartdraw-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to SmartDraw with no annual subscription. Includes real-time 3D walkthroughs, AI sketch tracing, true-scale vector PDF, AutoCAD .DXF, 3D .OBJ, and watertight .STL export for a one-time fee ($9, $29, or $79).',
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
				'@type': 'FAQPage',
				mainEntity: faqs.map((item) => ({
					'@type': 'Question',
					name: item.q,
					acceptedAnswer: {
						'@type': 'Answer',
						text: item.a
					}
				}))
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
						name: 'SmartDraw Alternative',
						item: 'https://www.truedraftcad.com/smartdraw-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>SmartDraw Floor Plan Alternative (No Annual Plan) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare SmartDraw ($69-$131.40/yr Individual, 3-seat Team minimum, 2D-only, no .DXF) vs TrueDraft CAD ($9/$29/$79 once, 2D+3D, AutoCAD .DXF, .STL, AGPL-3.0)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/smartdraw-alternative" />
	<meta
		property="og:title"
		content="SmartDraw Floor Plan Alternative (No Annual Plan) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Draft real 2D and 3D floor plans free in your browser with no annual subscription. Export AIA-layered AutoCAD .DXF, true-scale 1/4&quot;=1' PDF, .OBJ, and .STL for one flat fee."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/smartdraw-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="SmartDraw Floor Plan Alternative (No Annual Plan) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Compare SmartDraw annual subscriptions vs TrueDraft CAD one-time licenses ($9/$29/$79) with live 3D walkthroughs, AutoCAD .DXF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>SmartDraw Floor Plan Alternative With Real 3D and AutoCAD .DXF</h1>
			<p class="lead">
				Skip annual-only diagram subscriptions and 2D-only exports. Draft multi-story 2D and live 3D
				floor plans free in your browser with zero signup, then unlock clean production exports once
				(<span class="mono">$9</span> Single Project, <span class="mono">$29</span> Pro Lifetime, or
				<span class="mono">$79</span> Studio for 5 seats) for true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span>, AIA-layered AutoCAD
				<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>, watertight
				<span class="mono">.STL</span>, and <span class="mono">.CSV</span> material takeoffs.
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
				> · 2 free AI sketch/PDF traces every 24h · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE CALCULATOR -->
		<section class="section">
			<h2>SmartDraw vs. TrueDraft CAD Floor Plan Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 SmartDraw annual subscription pricing (Individual and 3- or 5-seat
				Team tiers) against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">SmartDraw Plan</span>
						<div class="seg-row" role="group" aria-label="SmartDraw plan">
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'individual'}
								onclick={() => (plan = 'individual')}
							>
								Individual (1 user)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'team3'}
								onclick={() => (plan = 'team3')}
							>
								Team (3-user min)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'team5'}
								onclick={() => (plan = 'team5')}
							>
								Team (5 users)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">SmartDraw Rate</span>
						<div class="seg-row" role="group" aria-label="SmartDraw rate mode">
							<button
								type="button"
								class="seg-btn"
								class:active={rateMode === 'standard'}
								onclick={() => (rateMode = 'standard')}
							>
								Standard ($10.95/mo)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={rateMode === 'intro'}
								onclick={() => (rateMode = 'intro')}
							>
								Yr 1 Intro + Renewal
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

					{#if plan === 'individual'}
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
					{/if}
				</div>

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD: {truedraftTier.name}</div>
						<div class="mono kpi-val">{formatUsd(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">SmartDraw {sdRate.label}</div>
						<div class="mono kpi-val">{formatUsdExact(sdTotal)}</div>
						<div class="kpi-sub mono">Billed annually · {years} {years === 1 ? 'yr' : 'yrs'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdExact(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">CAD &amp; 3D Formats Added</div>
						<div class="mono kpi-val">3D · DXF · STL</div>
						<div class="kpi-sub mono">Not supported in SmartDraw</div>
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
									<th>Billing Rate</th>
									<th>{years}-Year Total</th>
									<th>3D &amp; CAD Output</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">
										Live 3D + PDF, AutoCAD .DXF, .OBJ, .STL, SVG, CSV
									</td>
								</tr>
								<tr>
									<td class="cell-strong">SmartDraw {sdRate.label}</td>
									<td>{sdRate.seats} {sdRate.seats === 1 ? 'user' : 'users'} · Annual billing</td>
									<td class="mono">{sdRateLabel}</td>
									<td class="mono cell-strong">{formatUsdExact(sdTotal)}</td>
									<td class="mono">2D only (PDF, SVG, PNG, JPEG, SDR); no 3D or .DXF</td>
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
				<strong>Verified Dec 2026 SmartDraw Pricing:</strong> No free plan (trial only). Individual
				starts at <span class="mono">$5.75/month</span> introductory (<span class="mono">$69/yr</span
				>) for new customers and renews at <span class="mono">$10.95/month</span> (<span
					class="mono">$131.40/yr</span
				>), billed annually. Team starts at <span class="mono">$4.95/user/month</span> introductory
				and renews at <span class="mono">$10.95/user/month</span> with a 3-user minimum, billed
				annually.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. SmartDraw</h2>
			<p class="section-sub">
				SmartDraw is a general-purpose 2D diagram suite that happens to include floor plan shapes.
				TrueDraft CAD is purpose-built for architectural floor plans, live 3D walkthroughs, AutoCAD
				.DXF interoperability, and one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>SmartDraw</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.smartdraw}</td>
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
						<li>Multi-story PDF packets (A1.1-A1.N + A2.0)</li>
						<li>Stacked <span class="mono">.OBJ</span> &amp; Split-by-Floor <span class="mono">.STL</span></li>
						<li>Combined multi-floor <span class="mono">.CSV</span> takeoff</li>
						<li>25 AI sketch/photo traces &amp; cloud save</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Choose SmartDraw Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built specifically for architectural floor plans and CAD outputs. SmartDraw
				remains the better tool if your team relies on general diagramming workflows:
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
				subheading="See how TrueDraft CAD turns sketches and walls into live 3D walkthroughs, scaled Blueprint PDFs, and AIA-layered AutoCAD .DXF files without an annual subscription."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About Switching From SmartDraw</h2>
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
