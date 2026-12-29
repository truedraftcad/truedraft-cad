<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type SeatCount = 1 | 3 | 5;
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2+';

	let rooms = $state(6);
	let openings = $state(14);
	let fixtures = $state(18);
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

	// Verified Dec 2026 Lucidchart US pricing
	const LUCID_FREE_OBJECT_LIMIT = 75;
	const LUCID_INDIVIDUAL_ANNUAL = 108; // $9/mo billed annually
	const LUCID_TEAM_ANNUAL_PER_SEAT = 120; // $10/user/mo billed annually

	// Estimated CAD objects: wall segments + doors/windows + fixtures/furniture + room/dimension annotations
	const wallSegments = $derived(Math.round(rooms * 3.5) + 4);
	const annotationObjects = $derived(Math.round(rooms * 2));
	const totalCadElements = $derived(wallSegments + openings + fixtures + annotationObjects);
	const exceedsFreeLimit = $derived(totalCadElements > LUCID_FREE_OBJECT_LIMIT);
	const objectsOverLimit = $derived(Math.max(0, totalCadElements - LUCID_FREE_OBJECT_LIMIT));

	const lucidPlanLabel = $derived(seats === 1 ? 'Lucidchart Individual' : `Lucidchart Team (${seats} seats)`);
	const lucidRateDisplay = $derived(
		seats === 1 ? '$9/mo billed annually ($108/yr)' : '$10/user/mo billed annually ($120/user/yr)'
	);

	const lucidTotal = $derived.by(() => {
		if (seats === 1) {
			return LUCID_INDIVIDUAL_ANNUAL * years;
		}
		return LUCID_TEAM_ANNUAL_PER_SEAT * seats * years;
	});

	const truedraftTier = $derived.by(() => {
		if (seats > 1) {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for up to 5 seats, 500 AI sketch traces, custom firm title blocks, and unlimited clean CAD & 3D exports'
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

	const dollarSavings = $derived(Math.max(0, lucidTotal - truedraftTier.price));
	const percentSaved = $derived(lucidTotal > 0 ? Math.round((dollarSavings / lucidTotal) * 100) : 0);

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		lucidchart: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Free Tier Limits',
			truedraft: 'Unlimited walls, fixtures, rooms, and multi-story projects in the browser with zero signup',
			lucidchart: 'Free plan is capped at 3 editable documents and 75 objects/shapes per document'
		},
		{
			feature: 'Paid Pricing & Renewals',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-Seat); $0/month renewal forever',
			lucidchart: 'Individual $9/mo billed annually ($108/yr); Team $10/user/mo billed annually ($120/user/yr)'
		},
		{
			feature: 'CAD Wall Engine vs. 2D Shapes',
			truedraft: 'Parametric architectural walls with mitered corners, 1/16" snapping, door swings, wall thickness, and live room sq ft',
			lucidchart: '2D flowcharting canvas with dragged shape stencils; no parametric wall joins or architectural openings'
		},
		{
			feature: 'Live 3D Cutaway & 3D-Print .STL',
			truedraft: 'Instant Three.js 3D cutaway, first-person walkthrough, full-scene .OBJ, and watertight 3D-print .STL',
			lucidchart: '2D diagramming only; no 3D view, no .OBJ mesh, and no .STL export'
		},
		{
			feature: 'AutoCAD .DXF & Scaled Blueprint PDF',
			truedraft: 'Bidirectional AutoCAD R12 .DXF on AIA layers (A-WALL, A-DOOR, A-GLAZ) plus 1/4"=1\' vector PDF sheets (A1.0 + A2.0)',
			lucidchart: 'Exports PDF/PNG/SVG/VSDX for diagrams; no AIA-layered AutoCAD .DXF or architectural door/window schedules'
		},
		{
			feature: 'AI Sketch / PDF to CAD Trace',
			truedraft: 'Trace hand sketches, photos, or existing PDFs into editable CAD walls (2 free every 24h; 5/25/500 in paid tiers)',
			lucidchart: 'No architectural sketch-to-CAD wall tracing or 2-point blueprint scale calibration'
		},
		{
			feature: 'Source Code & File Portability',
			truedraft: 'Open-source GNU AGPL-3.0 with local .truedraft.json backup you own forever',
			lucidchart: 'Closed-source cloud SaaS; editing locks if you exceed free document/object limits after canceling'
		}
	];

	const whenLucidchartItems = [
		{
			title: 'Software Architecture, Flowcharts & ERDs',
			detail: 'Lucidchart is built for engineering teams mapping microservices, cloud infrastructure, database schemas, and process swimlanes.'
		},
		{
			title: 'Real-Time Multiplayer Whiteboarding in Confluence & Jira',
			detail: 'If your primary goal is embedding collaborative diagrams inside Atlassian, Slack, or Google Workspace docs with live cursors, Lucidchart fits that workflow.'
		},
		{
			title: 'Quick Non-Scaled Concept Boxes',
			detail: 'For rough bubble diagrams that never need true 1/4"=1\' architectural scale, AutoCAD .DXF handoff, or 3D inspection, a general diagrammer is sufficient.'
		}
	];

	const faqs = [
		{
			q: 'Why do floor plans hit Lucidchart’s 75-object free limit so quickly?',
			a: 'A single 2-bedroom home or small office floor plan typically contains 20 to 30 wall segments, 10 to 16 doors and windows, 15 to 25 fixtures and furniture blocks, plus room and dimension labels. That easily crosses 75 objects before the plan is half finished. TrueDraft CAD has no object cap or document cap in the free browser studio.'
		},
		{
			q: 'Does TrueDraft CAD require an account to draft a floor plan?',
			a: 'No. Launch /studio immediately without creating an account, draft unlimited walls and rooms across multiple stories, test 2 free AI sketch/PDF traces every 24 hours, and download a watermarked proof PDF before deciding on a one-time license.'
		},
		{
			q: 'Can I export AutoCAD .DXF and scaled 1/4"=1\' Blueprint PDFs from TrueDraft CAD?',
			a: 'Yes. Every paid one-time tier ($9 Single Project, $29 Pro Lifetime, or $79 Studio 5-Seat) unlocks clean vector Blueprint PDF sheets (Letter, Tabloid 11x17, Arch D 24x36 at 1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, or 1:100) plus AIA-layered AutoCAD R12 .DXF files.'
		},
		{
			q: 'Does TrueDraft CAD also generate 3D views and material takeoffs?',
			a: 'Yes. Every 2D wall, door, window, and stair renders live in a Three.js 3D cutaway and first-person walkthrough, and automatically computes drywall sheets, paint gallons, baseboard linear feet, and flooring square footage.'
		},
		{
			q: 'Is TrueDraft CAD backed by a refund guarantee?',
			a: 'Yes. All one-time licenses are backed by a 14-day 100% money-back guarantee. Email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/visio-floor-plan-alternative', label: 'Visio Floor Plan Alternative' },
		{ href: '/smartdraw-alternative', label: 'SmartDraw Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Comparison' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Lucidchart Floor Plan Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/lucidchart-floor-plan-alternative',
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
						name: 'Lucidchart Floor Plan Alternative',
						item: 'https://www.truedraftcad.com/lucidchart-floor-plan-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Lucidchart Floor Plan Alternative (No 75-Object Limit) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Hit Lucidchart's 3-document or 75-object free limit? Switch to TrueDraft CAD for unlimited browser 2D/3D floor plan drafting, AutoCAD .DXF, scaled PDF, and one-time $9/$29/$79 pricing."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/lucidchart-floor-plan-alternative" />
	<meta property="og:title" content="Lucidchart Floor Plan Alternative (No 75-Object Limit) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare Lucidchart Free (75-object cap), Individual ($108/yr), and Team ($120/user/yr) vs TrueDraft CAD one-time licenses with real 2D/3D architectural CAD and .DXF export."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/lucidchart-floor-plan-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Lucidchart Floor Plan Alternative (No 75-Object Limit) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Estimate your floor plan object count against Lucidchart's 75-object free cap and compare 3-year costs vs TrueDraft CAD ($9/$29/$79 one-time)."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Lucidchart Floor Plan Alternative Without the 75-Object Limit</h1>
			<p class="lead">
				Stop fighting 2D flowchart shapes and Lucidchart's 3-document / 75-object free cap. Draft
				unlimited walls, doors, windows, fixtures, and multi-story levels in a real architectural
				CAD engine right in your browser with live 3D cutaways. Pay once (<span class="mono">$9</span>
				Single Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span>
				Studio 5-Seat) for clean <span class="mono">1/4"=1'</span> Blueprint PDFs, AIA-layered
				AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ/.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary">Open 2-Bed House Plan →</a>
				<a href="/studio?template=studio-office" class="btn">Open Office Plan</a>
				<a href="/studio?modal=trace" class="btn">Trace Sketch or PDF</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Zero signup required · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>Floor Plan Object-Count &amp; 3-Year Cost Estimator</h2>
			<p class="section-sub">
				Dial in your room count, doors/windows, and fixtures to check whether your floor plan
				exceeds Lucidchart Free's 75-object cap, then compare 1- to 3-year subscription costs
				against TrueDraft CAD one-time licenses.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group slider-group">
						<div class="ctrl-top">
							<label class="ctrl-label" for="lc-rooms">Rooms</label>
							<span class="mono ctrl-val">{rooms} rooms</span>
						</div>
						<input id="lc-rooms" type="range" min="3" max="12" step="1" bind:value={rooms} />
						<div class="mono range-ticks"><span>3</span><span>6</span><span>12</span></div>
					</div>

					<div class="ctrl-group slider-group">
						<div class="ctrl-top">
							<label class="ctrl-label" for="lc-openings">Doors &amp; Windows</label>
							<span class="mono ctrl-val">{openings}</span>
						</div>
						<input id="lc-openings" type="range" min="4" max="30" step="1" bind:value={openings} />
						<div class="mono range-ticks"><span>4</span><span>14</span><span>30</span></div>
					</div>

					<div class="ctrl-group slider-group">
						<div class="ctrl-top">
							<label class="ctrl-label" for="lc-fixtures">Fixtures &amp; Furniture</label>
							<span class="mono ctrl-val">{fixtures}</span>
						</div>
						<input id="lc-fixtures" type="range" min="4" max="40" step="2" bind:value={fixtures} />
						<div class="mono range-ticks"><span>4</span><span>18</span><span>40</span></div>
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

				<div class="limit-banner" class:exceeded={exceedsFreeLimit}>
					{#if exceedsFreeLimit}
						<strong>Exceeds Lucidchart Free 75-object limit by {objectsOverLimit} objects:</strong>
						Your layout requires ~<span class="mono">{totalCadElements}</span> CAD elements
						(<span class="mono">{wallSegments}</span> walls + <span class="mono">{openings}</span> doors/windows +
						<span class="mono">{fixtures}</span> fixtures + <span class="mono">{annotationObjects}</span> labels).
						Lucidchart forces a paid upgrade; TrueDraft CAD drafts unlimited objects free in the browser.
					{:else}
						<strong>Within 75-object cap ({totalCadElements} / 75 elements), but 2D-only:</strong>
						Even smaller layouts lack parametric wall joins, live 3D cutaway, AutoCAD <span class="mono">.DXF</span>,
						and true <span class="mono">1/4"=1'</span> blueprint title blocks in Lucidchart.
					{/if}
				</div>

				<div class="kpi-grid">
					<div class="kpi-box">
						<div class="kpi-label">Estimated CAD Elements</div>
						<div class="mono kpi-val" class:kpi-warn={exceedsFreeLimit}>{totalCadElements}</div>
						<div class="kpi-sub mono">
							{exceedsFreeLimit ? `Over 75-object Lucidchart cap` : `${75 - totalCadElements} below 75-object cap`}
						</div>
					</div>
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD: {truedraftTier.name}</div>
						<div class="mono kpi-val">{formatUsdWhole(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">{lucidPlanLabel}</div>
						<div class="mono kpi-val">{formatUsdWhole(lucidTotal)}</div>
						<div class="kpi-sub mono">{years}-{years === 1 ? 'yr' : 'yr'} billed annually</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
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
									<th>Floor Plan Scope</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo forever</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">Unlimited objects · 2D+3D · AIA .DXF · 1/4"=1' PDF · .OBJ/.STL</td>
								</tr>
								<tr>
									<td class="cell-strong">{lucidPlanLabel}</td>
									<td>{seats} {seats === 1 ? 'user' : 'users'} · Annual plan</td>
									<td class="mono">{lucidRateDisplay}</td>
									<td class="mono cell-strong">{formatUsdWhole(lucidTotal)}</td>
									<td class="mono">2D diagramming only; no live 3D, no .DXF, no .STL, no material takeoff</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsdWhole(truedraftTier.price)} once): {truedraftTier.note}.
						</p>
						<a href="/studio?template=craftsman-2br" class="btn btn-primary btn-sm">Draft Free in Studio →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Lucidchart US Pricing:</strong> Lucidchart Free is capped at
				<span class="mono">3</span> editable documents and <span class="mono">75</span> objects/shapes
				per document. Lucidchart Individual is <span class="mono">$9/mo</span> billed annually
				(<span class="mono">$108/yr</span>), and Lucidchart Team is <span class="mono">$10/user/mo</span>
				billed annually (<span class="mono">$120/user/yr</span>). All tiers are 2D diagramming only.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Lucidchart</h2>
			<p class="section-sub">
				Lucidchart treats floor plans as boxes on a flowchart canvas. TrueDraft CAD uses a real
				parametric wall, opening, 3D extrusion, and AIA-layered DXF drafting engine.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Lucidchart</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.lucidchart}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>When to Choose Lucidchart Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for scaled residential and commercial floor plans, CAD handoff, and
				3D models. Lucidchart remains the better choice if your team needs:
			</p>
			<div class="honest-grid">
				{#each whenLucidchartItems as item}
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
				heading="Watch: Real 2D/3D Floor Plan CAD vs. 2D Flowchart Shapes (40s)"
				subheading="See how TrueDraft CAD draws corner-snapped walls, live 3D cutaways, scaled vector Blueprint PDFs, and AIA-layered AutoCAD .DXF files with zero object caps."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Lucidchart</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary">Open 2-Bed House Plan →</a>
				<a href="/studio?template=studio-office" class="btn">Open Office Plan</a>
				<a href="/studio?modal=trace" class="btn">Trace Sketch or PDF</a>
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

	.slider-group {
		min-width: 190px;
		flex: 1 1 200px;
	}

	.ctrl-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
	}

	.ctrl-label {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.ctrl-val {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-accent);
	}

	input[type='range'] {
		width: 100%;
		accent-color: var(--td-accent);
		cursor: pointer;
	}

	.range-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 10.5px;
		color: var(--td-ink-muted);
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

	.limit-banner {
		margin-top: 18px;
		padding: 12px 14px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.5;
	}

	.limit-banner.exceeded {
		background: #fffbeb;
		border-color: #fde68a;
		border-left-color: #b45309;
		color: #78350f;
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

	.kpi-val.kpi-warn {
		color: #b45309;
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
