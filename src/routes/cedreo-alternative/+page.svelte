<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type BillingCycle = 'annual' | 'monthly';
	type CedreoPlan = 'personal' | 'pro' | 'enterprise';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<CedreoPlan>('pro');
	let billing = $state<BillingCycle>('annual');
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

	// Verified Dec 2026 Cedreo US pricing (cedreo.com/pricing)
	const CEDREO_RATES = {
		personal: {
			label: 'Personal',
			seats: 1,
			seatsLabel: '1 user, 1 project',
			oneTime: 139,
			annualPerUserYear: 0,
			monthlyPerUserMonth: 0,
			exportNote: '1 project included; PDF/DXF/JPG export + 20 renders + 3 AI renders'
		},
		pro: {
			label: 'Pro',
			seats: 1,
			seatsLabel: '1 user',
			oneTime: 0,
			annualPerUserYear: 79 * 12,
			monthlyPerUserMonth: 129,
			exportNote: 'PDF/DXF/JPG + presentation PDF + 40 renders/mo'
		},
		enterprise: {
			label: 'Enterprise (5 seats)',
			seats: 5,
			seatsLabel: '5 users',
			oneTime: 0,
			annualPerUserYear: 119 * 12,
			monthlyPerUserMonth: 159,
			exportNote: 'PDF/DXF/JPG + presentation PDF + 80 renders/user/mo'
		}
	} as const;

	const cedreoRate = $derived(CEDREO_RATES[plan]);

	const cedreoTotal = $derived.by(() => {
		if (plan === 'personal') return cedreoRate.oneTime;
		if (billing === 'annual') {
			return cedreoRate.annualPerUserYear * cedreoRate.seats * years;
		}
		return cedreoRate.monthlyPerUserMonth * 12 * cedreoRate.seats * years;
	});

	const cedreoRateLabel = $derived.by(() => {
		if (plan === 'personal') return '$139 once (1 project)';
		if (plan === 'pro') {
			return billing === 'annual' ? '$79/mo billed annually ($948/yr)' : '$129/mo billed monthly';
		}
		return billing === 'annual'
			? '$119/user/mo billed annually ($7,140/yr for 5 seats)'
			: '$159/user/mo billed monthly ($9,540/yr for 5 seats)';
	});

	const truedraftTier = $derived.by(() => {
		if (plan === 'enterprise') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI sketch traces, firm title-block branding, and unlimited clean exports'
			};
		}
		if (plan === 'personal' || projectBucket === '1') {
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

	const dollarSavings = $derived(Math.max(0, cedreoTotal - truedraftTier.price));

	const percentSaved = $derived(
		cedreoTotal > 0 ? Math.round((dollarSavings / cedreoTotal) * 100) : 0
	);

	function formatUsd(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		cedreo: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Billing',
			truedraft:
				'Free browser drafting with zero signup. Pay once when exporting clean files: $9 Single Project, $29 Pro Lifetime (unlimited projects), or $79 Studio & Contractor (5 seats).',
			cedreo:
				'Free tier ($0, 1 project, no downloads), Personal $139 one-time (1 project), Pro $79/mo annual ($948/yr) or $129/mo monthly, Enterprise $119/user/mo annual or $159/user/mo monthly.'
		},
		{
			feature: 'Free Tier Access',
			truedraft:
				'Full 2D/3D multi-story drafting, custom 1/16" dimensions, 14 templates, 2 free AI sketch traces per 24 hours, AutoCAD .DXF import, live takeoff, watermarked proof PDF, and local .truedraft.json backup.',
			cedreo:
				'1 project with basic drawing tools and limited objects. Plan downloads (PDF/DXF/JPG), custom measurements, standard/AI renders, terrain tools, and presentation exports require a paid plan.'
		},
		{
			feature: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Free browser AutoCAD R12 .DXF import plus clean 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) starting at $9 once.',
			cedreo:
				'Imports JPEG, PNG, PDF, DWG, and DXF across tiers; downloading DXF and PDF plans requires Personal ($139) or Pro/Enterprise subscriptions.'
		},
		{
			feature: 'True-Scale 1/4"=1\' Vector PDF & Schedules',
			truedraft:
				'Deterministic true-scale 1/4"=1\' and metric architectural PDF sheets (A1.0 floor plan + A2.0 door and window schedules; multi-story A1.1-A1.N packets on Pro).',
			cedreo:
				'Plan PDF export included on paid tiers; multi-page presentation PDF documents require Pro ($79-$129/mo) or Enterprise.'
		},
		{
			feature: '3D Walkthrough & 3D-Print .STL / .OBJ',
			truedraft:
				'Real-time WebGL 3D cutaway and WASD walkthrough, stacked 3D .OBJ mesh export, and watertight scale-model .STL meshes (1:50, 1:100, 1:200, plus Split-by-Floor .STL on Pro).',
			cedreo:
				'Real-time 3D visualization and photorealistic cloud renders (20-80 renders depending on plan); no watertight FDM 3D-print .STL mesh export.'
		},
		{
			feature: 'AI Sketch & PDF Floor Plan Tracing',
			truedraft:
				'Upload a hand sketch, photo, or PDF floor plan to detect editable walls, doors, and windows automatically. 2 free traces/24h, +5 on Single ($9), 25 on Pro ($29), 500 on Studio ($79).',
			cedreo:
				'Supports raster/PDF/DWG background underlay tracing manually; AI quota focuses on photorealistic interior rendering rather than automatic sketch-to-CAD wall tracing.'
		},
		{
			feature: 'Material Takeoff .CSV',
			truedraft:
				'Live room area, drywall sheet count, paint gallons, flooring sq ft, and wall perimeter with clean .CSV export (combined multi-story CSV on Pro).',
			cedreo:
				'Room surface areas and dimension annotations are shown on plans; no dedicated drywall, paint, and flooring .CSV takeoff export.'
		},
		{
			feature: 'Open Source & File Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Draft locally in your browser with zero mandatory cloud account and keep open .truedraft.json, .DXF, .PDF, .OBJ, and .STL files forever.',
			cedreo:
				'Closed proprietary cloud SaaS. Projects stay hosted inside your Cedreo account (Personal plan specifies 10-year access for its single project).'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Photorealistic client sales renders',
			detail:
				'If your homebuilding or remodeling sales process relies on staged interior and exterior 3D photography with custom lighting and sun angles.'
		},
		{
			title: 'Large furniture and material staging catalogs',
			detail:
				'If you need Cedreo’s library of 8,500+ branded furnishings and 5,300+ surface materials to pitch decor packages to residential buyers.'
		},
		{
			title: 'Site terrain sculpting and exterior landscaping',
			detail:
				'If you model sloped lots, pools, driveways, and exterior elevation views as part of early custom-home sales presentations.'
		},
		{
			title: 'Branded multi-page sales proposal decks',
			detail:
				'If you want an all-in-one cloud sales deck combining staged perspectives and floor plans for client pitch meetings.'
		}
	];

	const faqs = [
		{
			q: 'How much cheaper is TrueDraft CAD than Cedreo Personal or Pro?',
			a: 'Cedreo Personal costs $139 one-time for 1 project, while TrueDraft CAD Single Project Pack costs $9 once for full scaled PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, SVG, PNG, and CSV exports (saving $130). For ongoing work, Cedreo Pro costs $79/month billed annually ($948/year) or $129/month monthly, compared to TrueDraft CAD Pro Lifetime at $29 once for unlimited projects.'
		},
		{
			q: 'Can I test TrueDraft CAD on my own floor plan before paying?',
			a: 'Yes. Launch the CAD Studio immediately with no account or credit card. You can draw walls to 1/16-inch precision, run 2 free AI sketch/PDF traces every 24 hours, import an AutoCAD .DXF file, walk through your layout in 3D, inspect the live material takeoff, and download a watermarked proof PDF before paying anything.'
		},
		{
			q: 'Does TrueDraft CAD export real AutoCAD .DXF and scaled PDF drawings?',
			a: 'Yes. TrueDraft CAD exports 1:1 model-space AutoCAD R12 .DXF files organized onto standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) plus deterministic true-scale 1/4"=1\' and metric vector PDF packets (A1.0 plan sheet plus A2.0 door and window schedules), 3D .OBJ meshes, and watertight 3D-print .STL models.'
		},
		{
			q: 'Are TrueDraft CAD one-time licenses refundable?',
			a: 'Yes. Every one-time purchase ($9 Single Project Pack, $29 Pro Lifetime, and $79 Studio & Contractor 5-Seat) is covered by 14-day easy refunds through the Refunds page.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/templates', label: 'Browse 14 Starter Templates' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: '3D-Print Floor Plan .STL' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/smartdraw-alternative', label: 'SmartDraw Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/open-source', label: 'AGPL-3.0 Open Source Code' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: Cedreo Alternative Without Monthly Subscriptions',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/cedreo-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to Cedreo with one-time pricing ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-Seat), true-scale vector PDF, AutoCAD .DXF, 3D .OBJ, and watertight 3D-print .STL export.',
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
						name: 'Cedreo Alternative',
						item: 'https://www.truedraftcad.com/cedreo-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Cedreo Alternative Without $79/mo Subscriptions | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Cedreo ($139 Personal, $79/mo Pro, $119/user/mo Enterprise) vs TrueDraft CAD ($9/$29/$79 one-time, AutoCAD .DXF, vector PDF, 3D-print .STL, AGPL-3.0)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/cedreo-alternative" />
	<meta
		property="og:title"
		content="Cedreo Alternative Without $79/mo Subscriptions | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Compare Cedreo Personal, Pro, and Enterprise costs against TrueDraft CAD one-time licenses. Draft 2D/3D plans free in your browser and export vector PDF, .DXF, .OBJ, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/cedreo-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="Cedreo Alternative Without $79/mo Subscriptions | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Compare Cedreo ($139 Personal, $79/mo Pro) vs TrueDraft CAD ($9/$29/$79 one-time) with live 2D/3D drafting, AutoCAD .DXF, true-scale PDF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>Cedreo Alternative Without $79/Month Subscriptions</h1>
			<p class="lead">
				Draft multi-story 2D and 3D floor plans free in your browser with custom 1/16-inch
				dimensions, zero signup, and zero recurring billing. When your layout is ready, pay once
				(<span class="mono">$9</span> Single Project, <span class="mono">$29</span> Pro Lifetime, or
				<span class="mono">$79</span> Studio for 5 seats) for true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span> blueprints,
				AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>,
				watertight 3D-print <span class="mono">.STL</span>, and <span class="mono">.CSV</span>
				material takeoffs.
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
			<h2>Cedreo vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Cedreo tiers (Personal one-time, Pro subscription, and 5-seat
				Enterprise subscription) against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Cedreo Plan</span>
						<div class="seg-row" role="group" aria-label="Cedreo plan">
							<button
								type="button"
								class="seg-btn"
								class:active={plan === 'personal'}
								onclick={() => (plan = 'personal')}
							>
								Personal (1 project)
							</button>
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
								class:active={plan === 'enterprise'}
								onclick={() => (plan = 'enterprise')}
							>
								Enterprise (5 seats)
							</button>
						</div>
					</div>

					{#if plan !== 'personal'}
						<div class="ctrl-group">
							<span class="ctrl-label">Billing Cycle</span>
							<div class="seg-row" role="group" aria-label="Cedreo billing cycle">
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
					{/if}

					{#if plan === 'pro'}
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
						<div class="kpi-label">
							Cedreo {cedreoRate.label}{plan !== 'personal'
								? ` · ${billing === 'annual' ? 'Annual' : 'Monthly'}`
								: ''}
						</div>
						<div class="mono kpi-val">{formatUsd(cedreoTotal)}</div>
						<div class="kpi-sub mono">
							{plan === 'personal'
								? '1 project only · $139 once'
								: `${years} ${years === 1 ? 'yr' : 'yrs'} total`}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Open CAD &amp; 3D Formats</div>
						<div class="mono kpi-val">PDF · DXF · STL</div>
						<div class="kpi-sub mono">Plus .OBJ, SVG, 4K PNG &amp; CSV</div>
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
									<th>Rate</th>
									<th>{plan === 'personal' ? 'Total Cost' : `${years}-Year Total`}</th>
									<th>Export Scope</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsd(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">
										Unlimited re-exports (PDF, .DXF, .OBJ, .STL, SVG, CSV)
									</td>
								</tr>
								<tr>
									<td class="cell-strong">Cedreo {cedreoRate.label}</td>
									<td>
										{cedreoRate.seatsLabel}{plan !== 'personal'
											? ` · ${billing === 'annual' ? 'Annual billing' : 'Monthly billing'}`
											: ''}
									</td>
									<td class="mono">{cedreoRateLabel}</td>
									<td class="mono cell-strong">{formatUsd(cedreoTotal)}</td>
									<td class="mono">{cedreoRate.exportNote}</td>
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
				<strong>Verified Dec 2026 Cedreo Pricing:</strong> Free tier is <span class="mono">$0</span>
				(1 project, basic drawing tools, no plan downloads or custom measurements). Personal is
				<span class="mono">$139</span> one-time for 1 project (10-year access, PDF/DXF/JPG export, 20
				renders, 3 AI renders). Pro is <span class="mono">$79/month</span> billed annually (<span
					class="mono">$948/year</span
				>) or <span class="mono">$129/month</span> billed monthly. Enterprise is
				<span class="mono">$119/user/month</span> billed annually or
				<span class="mono">$159/user/month</span> monthly.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Cedreo</h2>
			<p class="section-sub">
				Cedreo is built around staged sales presentations and cloud rendering subscriptions for
				homebuilders. TrueDraft CAD is built for fast open-format architectural drafting, CAD
				interoperability, 3D printing, and one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Cedreo</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.cedreo}</td>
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
				Verify your actual floor plan, wall lengths, 3D cutaway, and scaled blueprint preview in the
				browser before deciding whether you need clean production exports.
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
			<h2>When to Choose Cedreo Instead</h2>
			<p class="section-sub">
				TrueDraft CAD focuses on precision drafting, open CAD file formats, and low one-time cost.
				Cedreo remains the better fit if your business depends on the following presentation tools:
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
				subheading="See how TrueDraft CAD turns sketches and walls into scaled Blueprint PDFs, AIA-layered AutoCAD .DXF files, and live 3D cutaways for one flat fee instead of a monthly subscription."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About Switching From Cedreo</h2>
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
