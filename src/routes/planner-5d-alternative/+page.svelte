<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type BillingCycle = 'annual' | 'monthly';
	type HorizonYears = 1 | 2 | 3;
	type TrueDraftOption = 'single' | 'pro';

	let billing = $state<BillingCycle>('monthly');
	let years = $state<HorizonYears>(2);
	let tdOption = $state<TrueDraftOption>('pro');

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	// Verified Dec 2026 official US Planner 5D Premium pricing
	const P5D_MONTHLY = 19.99;
	const P5D_ANNUAL = 59.99;

	const TRUEDRAFT_OPTIONS = {
		single: {
			name: 'Single Project Pack',
			price: 9,
			note: 'One-time export unlock for 1 complete project across true-scale PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, PNG, SVG, and CSV'
		},
		pro: {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects forever, Split-by-Floor .STL, and 25 AI traces'
		}
	} as const;

	const selectedTrueDraft = $derived(TRUEDRAFT_OPTIONS[tdOption]);

	const p5dTotal = $derived(
		billing === 'annual' ? P5D_ANNUAL * years : P5D_MONTHLY * 12 * years
	);

	const p5dRateLabel = $derived(
		billing === 'annual'
			? `$${P5D_ANNUAL.toFixed(2)}/yr ($${(P5D_ANNUAL / 12).toFixed(2)}/mo avg)`
			: `$${P5D_MONTHLY.toFixed(2)}/mo ($${(P5D_MONTHLY * 12).toFixed(2)}/yr)`
	);

	const dollarSavings = $derived(Math.max(0, p5dTotal - selectedTrueDraft.price));

	function formatUsdExact(amount: number): string {
		const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
		return (
			'$' +
			amount.toLocaleString('en-US', {
				minimumFractionDigits: isWhole ? 0 : 2,
				maximumFractionDigits: isWhole ? 0 : 2
			})
		);
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		competitor: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Subscription Model',
			truedraft:
				'Free browser drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio (5 seats). Zero recurring renewals.',
			competitor:
				'Free tier with locked catalog items and watermarked renders; Planner 5D Premium is $19.99/mo or $59.99/yr recurring subscription.'
		},
		{
			feature: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Free browser AutoCAD R12 .DXF import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS).',
			competitor:
				'Lacks native AutoCAD .DXF export. Designed for interior visualization rather than contractor or architect CAD file handoff.'
		},
		{
			feature: 'True-Scale 1/4"=1\' Vector PDF + A2.0 Schedules',
			truedraft:
				'Deterministic true-scale 1/4"=1\' and metric vector PDF sheets (Sheet A1.0 floor plan + automated A2.0 door/window schedules; multi-story on Pro).',
			competitor:
				'Lacks deterministic 1/4"=1\' architectural vector blueprint sheets with title blocks and automated A2.0 door/window schedules.'
		},
		{
			feature: 'Watertight 3D-Print .STL Export',
			truedraft:
				'Native watertight binary .STL export (1:50 to 1:200) with automatic 1.2 mm minimum wall enforcement, solid baseplates, and Split-by-Floor plates.',
			competitor:
				'No watertight FDM 3D-print .STL export for architectural scale models.'
		},
		{
			feature: 'Precision Drafting & Dimensioning',
			truedraft:
				'Parametric architectural walls, automatic corner mitering, snap guides, real-time dimension chains, and live room area sq-ft detection.',
			competitor:
				'Drag-and-drop room blocks geared toward home decor and visual staging rather than precision architectural drafting.'
		},
		{
			feature: 'Material Takeoff CSV',
			truedraft:
				'Live drywall sheet, interior paint gallon, baseboard linear feet, and flooring area takeoff with downloadable .CSV schedules.',
			competitor:
				'Basic room area display; no built-in drywall, paint, baseboard, and flooring .CSV takeoff export.'
		},
		{
			feature: 'AI Sketch & Photo-to-CAD Trace',
			truedraft:
				'2 free AI sketch/photo traces every 24 hours with zero account; +5 traces on Single Project, 25 on Pro Lifetime, 500 on Studio.',
			competitor:
				'Plan recognition available inside paid Planner 5D subscriptions; outputs stay locked inside the Planner 5D editor.'
		},
		{
			feature: 'Open Source & File Ownership',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Save local .truedraft.json backups anytime plus standard .DXF, .PDF, .OBJ, .STL, .SVG, and .CSV.',
			competitor:
				'Closed proprietary cloud platform; editable floor plans remain tied to a Planner 5D account.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Interior decor and furniture styling catalogs',
			detail:
				'If your main goal is browsing thousands of decorative sofas, rugs, lighting fixtures, and paint textures for mood boards.'
		},
		{
			title: 'Photorealistic Snapshot 3D room renderings',
			detail:
				'If you want staged, lit 3D interior room snapshots with textured fabrics and decor rather than technical CAD sheets.'
		},
		{
			title: 'Mobile iOS / Android casual room decorating',
			detail:
				'If you prefer designing rooms on a phone app with AR scanning and consumer furniture presets.'
		},
		{
			title: 'Visualizing decor before buying furniture',
			detail:
				'If you do not need AutoCAD .DXF files, true-scale architectural PDFs, material takeoffs, or 3D-printable .STL models.'
		}
	];

	const faqs = [
		{
			q: 'Does Planner 5D export AutoCAD .DXF or true-scale 1/4"=1\' blueprint PDFs?',
			a: 'No. Planner 5D is built for visual interior decorating and does not export AIA-layered AutoCAD .DXF files, deterministic 1/4"=1\' vector blueprint sheets with A2.0 door/window schedules, or watertight FDM 3D-print .STL models. TrueDraft CAD exports all of these formats for a single one-time payment starting at $9.'
		},
		{
			q: 'How does Planner 5D Premium pricing compare to TrueDraft CAD?',
			a: 'At verified Dec 2026 official US pricing, Planner 5D Premium costs $19.99/month ($239.88/year) or $59.99/year recurring. TrueDraft CAD lets you draft unlimited 2D/3D floor plans free with no account, then unlock clean exports once for $9 (Single Project) or $29 (Pro Lifetime, unlimited projects forever).'
		},
		{
			q: 'Can I 3D print my floor plan from TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD exports watertight binary .STL files scaled from 1:50 to 1:200 with automatic 1.2 mm minimum wall thickness enforcement for FDM printers like Bambu Lab, Prusa, and Ender, plus Split-by-Floor plates on Pro Lifetime.'
		},
		{
			q: 'Is there a refund guarantee if I buy a TrueDraft CAD license?',
			a: 'Yes. Every one-time TrueDraft CAD license ($9 Single Project Pack, $29 Pro Lifetime, and $79 Studio & Contractor) includes a 14-day 100% money-back guarantee.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: '3D-Print Floor Plan .STL' },
		{ href: '/sketchup-alternative', label: 'SketchUp Alternative' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/magicplan-alternative', label: 'magicplan Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: Planner 5D Alternative With Real CAD Exports and No Subscription',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/planner-5d-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to Planner 5D Premium ($19.99/mo or $59.99/yr). Pay once ($9 or $29) for AutoCAD .DXF, true-scale 1/4"=1\' vector PDF sheets + A2.0 schedules, 3D .OBJ, and watertight 3D-print .STL.',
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
						name: 'Planner 5D Alternative',
						item: 'https://www.truedraftcad.com/planner-5d-alternative'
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
	<title>Planner 5D Alternative With AutoCAD .DXF, Scaled PDF &amp; .STL | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Planner 5D Premium ($19.99/mo or $59.99/yr) vs TrueDraft CAD ($9/$29 one-time). Get real AutoCAD .DXF export, true-scale 1/4&quot;=1' vector PDF sheets + A2.0 schedules, and watertight FDM .STL 3D prints."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/planner-5d-alternative" />
	<meta
		property="og:title"
		content="Planner 5D Alternative With AutoCAD .DXF, Scaled PDF & .STL | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Need real architectural outputs instead of decor renders? Draft free in TrueDraft CAD and unlock AutoCAD .DXF, true-scale PDF + schedules, and 3D-print .STL for $9 or $29 once."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/planner-5d-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>Planner 5D Alternative With Real CAD Exports and Zero Subscription</h1>
			<p class="lead">
				Planner 5D Premium charges <span class="mono">$19.99/mo</span> or
				<span class="mono">$59.99/yr</span> for interior decor renders, yet still lacks AutoCAD
				<span class="mono">.DXF</span> export, deterministic <span class="mono">1/4"=1'</span>
				architectural PDF sheets with A2.0 schedules, and watertight FDM
				<span class="mono">.STL</span> 3D-print export. Draft free in TrueDraft CAD with zero signup
				and unlock every real CAD format once for <span class="mono">$9</span> Single Project or
				<span class="mono">$29</span> Pro Lifetime.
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
			<h2>Planner 5D vs. TrueDraft CAD Savings Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 official US Planner 5D Premium pricing (monthly vs. annual)
				against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Planner 5D Billing</span>
						<div class="seg-row" role="group" aria-label="Planner 5D billing cycle">
							<button
								type="button"
								class="seg-btn"
								class:active={billing === 'monthly'}
								onclick={() => (billing = 'monthly')}
							>
								Monthly ($19.99/mo)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={billing === 'annual'}
								onclick={() => (billing = 'annual')}
							>
								Annual ($59.99/yr)
							</button>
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
								Pro Lifetime ($29)
							</button>
						</div>
					</div>
				</div>

				<!-- KPI STRIP -->
				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD ({selectedTrueDraft.name})</div>
						<div class="mono kpi-val">{formatUsdExact(selectedTrueDraft.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">
							Planner 5D Premium ({billing === 'annual' ? 'Annual' : 'Monthly'})
						</div>
						<div class="mono kpi-val">{formatUsdExact(p5dTotal)}</div>
						<div class="kpi-sub mono">{p5dRateLabel} · {years} {years === 1 ? 'yr' : 'yrs'}</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdExact(dollarSavings)}</div>
						<div class="kpi-sub mono">Over {years * 12} months</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Production CAD Formats</div>
						<div class="mono kpi-val">DXF · PDF · STL</div>
						<div class="kpi-sub mono">Missing from Planner 5D</div>
					</div>
				</div>

				<!-- BREAKDOWN TABLE -->
				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Platform</th>
									<th>Billing Model</th>
									<th>Recurring Rate</th>
									<th>{years}-Year Total</th>
									<th>CAD &amp; 3D-Print Output</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{selectedTrueDraft.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">
										{formatUsdExact(selectedTrueDraft.price)}
									</td>
									<td class="mono cell-accent highlight">
										1/4"=1' PDF + A2.0, AIA .DXF, .OBJ, Watertight .STL
									</td>
								</tr>
								<tr>
									<td class="cell-strong">Planner 5D Premium</td>
									<td>{billing === 'annual' ? 'Annual subscription' : 'Monthly subscription'}</td>
									<td class="mono">{p5dRateLabel}</td>
									<td class="mono cell-strong">{formatUsdExact(p5dTotal)}</td>
									<td class="mono">No .DXF, no scaled A2.0 PDF, no FDM .STL</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Selected TrueDraft tier:</strong> {selectedTrueDraft.name} ({formatUsdExact(
								selectedTrueDraft.price
							)} once): {selectedTrueDraft.note}.
						</p>
						<a href="/studio" class="btn btn-primary btn-sm">Draft Free in Studio →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Official US Planner 5D Pricing:</strong> Planner 5D Premium is
				<span class="mono">$19.99/mo</span> or <span class="mono">$59.99/yr</span>. It focuses on
				interior decor renders and lacks AutoCAD <span class="mono">.DXF</span> export,
				deterministic <span class="mono">1/4"=1'</span> vector architectural PDF sheets with A2.0
				door/window schedules, and watertight FDM <span class="mono">.STL</span> 3D-print export.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Planner 5D</h2>
			<p class="section-sub">
				Planner 5D is geared toward home decorating and staged 3D room snapshots. TrueDraft CAD is
				built for contractors, homeowners, and makers who need accurate scaled floor plans, CAD
				files, and 3D-printable models.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Planner 5D (Free / Premium)</th>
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
				Draw your real floor plan, check room square footage and drywall takeoffs, and inspect the
				live 3D cutaway before deciding whether to unlock clean exports.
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

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Keep Using Planner 5D vs. Switch to TrueDraft CAD</h2>
			<p class="section-sub">
				Switch to TrueDraft CAD when you need contractor-ready blueprints, AutoCAD .DXF files,
				material takeoffs, or 3D-printable .STL scale models without a subscription. Keep using
				Planner 5D if your priority is:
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
				heading="Watch: True-Scale 2D Drafting, Live 3D Walkthrough & Clean AutoCAD .DXF Without Monthly Fees (40s)"
				subheading="See precision 2D floor plan drafting and live 3D cutaway walkthroughs in the browser, exporting scaled Blueprint PDFs and layered AutoCAD R12 .DXF with zero recurring subscription."
			/>
		</section>

		<!-- FAQ ACCORDION -->
		<section class="section">
			<h2>Questions About Switching From Planner 5D</h2>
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
				<a href="/floor-plan-to-stl" class="btn">Inspect 3D-Print .STL Export</a>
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
