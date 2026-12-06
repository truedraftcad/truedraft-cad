<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type SketchUpTier = 'go' | 'pro' | 'studio';
	type HorizonYears = 1 | 2 | 3;
	type TrueDraftOption = 'single' | 'pro' | 'studio';

	let sketchupTier = $state<SketchUpTier>('pro');
	let years = $state<HorizonYears>(3);
	let tdOption = $state<TrueDraftOption>('pro');

	const HORIZON_OPTIONS: Array<{ value: HorizonYears; label: string }> = [
		{ value: 1, label: '1 year' },
		{ value: 2, label: '2 years' },
		{ value: 3, label: '3 years' }
	];

	// Verified Dec 2026 Trimble SketchUp US pricing (perpetual licenses discontinued)
	const SKETCHUP_RATES = {
		go: {
			name: 'SketchUp Go',
			annualUsd: 129,
			detail: 'Web & iPad only; no desktop LayOut or offline DWG/DXF desktop plugins'
		},
		pro: {
			name: 'SketchUp Pro',
			annualUsd: 399,
			detail: 'Desktop + LayOut 2D sheets + DXF/DWG import/export (annual subscription)'
		},
		studio: {
			name: 'SketchUp Studio',
			annualUsd: 859,
			detail: 'Pro + V-Ray, Revit Importer, Scan Essentials (Windows-only extras)'
		}
	} as const;

	const TRUEDRAFT_OPTIONS = {
		single: {
			name: 'Single Project Pack',
			price: 9,
			note: 'One-time export unlock for 1 complete project across PDF, DXF, OBJ, STL, PNG, SVG, and CSV (+ 5 AI traces)'
		},
		pro: {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, Split-by-Floor .STL, and 25 AI traces'
		},
		studio: {
			name: 'Studio & Contractor (5 Seats)',
			price: 79,
			note: 'One-time license for 5 seats, 500 AI traces, custom firm title blocks, and commercial deliverables'
		}
	} as const;

	const selectedSketchUp = $derived(SKETCHUP_RATES[sketchupTier]);
	const selectedTrueDraft = $derived(TRUEDRAFT_OPTIONS[tdOption]);
	const sketchupTotal = $derived(selectedSketchUp.annualUsd * years);
	const dollarSavings = $derived(Math.max(0, sketchupTotal - selectedTrueDraft.price));
	const renewalsAvoided = $derived(years);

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
			feature: 'Pricing & Ownership',
			truedraft:
				'Free browser drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio (5 seats). No subscriptions.',
			competitor:
				'Perpetual Classic licenses discontinued. SketchUp Free (web) has limited exports; SketchUp Go $129/yr, Pro $399/yr, Studio $859/yr.'
		},
		{
			feature: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Free browser .DXF R12 import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) starting at $9 once.',
			competitor:
				'SketchUp Free cannot import or export .DXF/.DWG. Requires paid SketchUp Go ($129/yr) or Pro ($399/yr) subscription.'
		},
		{
			feature: 'True-Scale Architectural PDF + Schedules',
			truedraft:
				'Deterministic true-scale 1/4"=1\' and metric vector PDF sheets (A1.0 floor plan + A2.0 door/window schedules; multi-story on Pro).',
			competitor:
				'SketchUp Free cannot print true-scale architectural sheets. Requires SketchUp Pro ($399/yr) with LayOut for scaled 2D documentation.'
		},
		{
			feature: 'Watertight 3D-Print .STL Export',
			truedraft:
				'Native watertight binary .STL export (1:50 to 1:200) with automatic 1.2 mm minimum wall enforcement, solid baseplates, and Split-by-Floor plates.',
			competitor:
				'Exports .STL, but walls, door cutouts, and thickness must be manually modeled as solid manifold groups before slicing.'
		},
		{
			feature: 'Parametric Floor Plan Drafting',
			truedraft:
				'Purpose-built architectural walls, automatic corner mitering, snapping doors/windows, live dimension chains, and auto room sq-ft detection.',
			competitor:
				'General-purpose push/pull surface modeler: walls, door swings, and room area schedules must be constructed manually or via paid extensions.'
		},
		{
			feature: 'Multi-Story & Material Takeoff CSV',
			truedraft:
				'Aligned multi-level drafting with 2D Ghost Below reference, stacked 3D cutaway, and live drywall, paint, baseboard, and flooring .CSV takeoff.',
			competitor:
				'Multi-floor organization via tags/groups; material takeoffs require Pro ($399/yr) Generate Report setup or paid third-party plugins.'
		},
		{
			feature: 'AI Sketch & Photo-to-CAD Trace',
			truedraft:
				'2 free AI sketch/photo traces every 24 hours with no account; +5 traces on Single Project, 25 on Pro Lifetime, and 500 on Studio.',
			competitor:
				'No built-in AI sketch-to-parametric-wall floor plan tracer; reference images must be scaled and traced manually.'
		},
		{
			feature: 'Open Source & File Portability',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Download local .truedraft.json backups anytime plus standard .DXF, .PDF, .OBJ, .STL, .SVG, and .CSV.',
			competitor:
				'Proprietary closed-source .SKP format tied to Trimble account sign-in and active subscription renewals.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Freeform 3D architectural massing and custom furniture',
			detail:
				'If you model custom roofs, terrain grading, cabinetry joinery, curved staircases, or bespoke 3D objects outside standard 2D/3D floor plans.'
		},
		{
			title: '3D Warehouse and Ruby extension ecosystem',
			detail:
				'If your workflow relies heavily on Trimble 3D Warehouse manufacturer models or specialized Ruby plugins for structural framing and rendering.'
		},
		{
			title: 'Photorealistic V-Ray or Enscape visualization',
			detail:
				'If you deliver ray-traced interior lighting renders, material studies, or client presentation animations through V-Ray in SketchUp Studio.'
		},
		{
			title: 'Multi-page LayOut construction drawing sets',
			detail:
				'If you assemble full architectural elevations, sections, and custom detail callouts across multi-sheet LayOut binders for permitting.'
		}
	];

	const faqs = [
		{
			q: 'Can SketchUp Free export AutoCAD .DXF or true-scale architectural PDFs?',
			a: 'No. SketchUp Free (web) does not support AutoCAD .DXF/.DWG import or export and does not produce true-scale architectural PDF sheets. Unlocking .DXF export requires SketchUp Go ($129/year) or SketchUp Pro ($399/year), and LayOut scaled 2D PDF sheets require SketchUp Pro ($399/year). TrueDraft CAD includes free browser .DXF import and one-time clean .DXF, scaled PDF, .OBJ, and .STL exports starting at $9.'
		},
		{
			q: 'Is TrueDraft CAD a one-time purchase like the old SketchUp Classic perpetual license?',
			a: 'Yes. Trimble discontinued SketchUp perpetual licenses in favor of annual subscriptions ($129 to $859/year). TrueDraft CAD is free to draft in your browser with zero signup, and clean export licenses are one-time payments: $9 Single Project Pack, $29 Pro Lifetime (unlimited projects forever), or $79 Studio & Contractor (5 seats).'
		},
		{
			q: 'How does TrueDraft CAD compare to SketchUp for 3D printing a floor plan?',
			a: 'In SketchUp, architectural walls often produce non-manifold edges or walls too thin for a 0.4 mm FDM nozzle when scaled down. TrueDraft CAD compiles your floor plan directly into a watertight binary .STL at 1:50 to 1:200 scale with automatic 1.2 mm minimum wall enforcement, solid baseplates, and Split-by-Floor removable story plates.'
		},
		{
			q: 'What if I try TrueDraft CAD and decide it does not fit my project?',
			a: 'You can draft your full floor plan, inspect the 3D cutaway, and download a free watermarked proof PDF before paying anything. Every one-time license ($9, $29, or $79) is also backed by a 14-day 100% money-back guarantee.'
		}
	];

	const crossLinks = [
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: '3D-Print Floor Plan .STL' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/planner-5d-alternative', label: 'Planner 5D Alternative' },
		{ href: '/magicplan-alternative', label: 'magicplan Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: SketchUp Alternative for Floor Plans Without Annual Subscriptions',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/sketchup-alternative',
				description:
					'Open-source browser 2D/3D floor plan CAD alternative to SketchUp Go, Pro, and Studio. Free drafting with zero signup and one-time $9, $29, or $79 licenses for AutoCAD .DXF, true-scale PDF, 3D .OBJ, and watertight 3D-print .STL.',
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
						name: 'SketchUp Alternative',
						item: 'https://www.truedraftcad.com/sketchup-alternative'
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
	<title>SketchUp Alternative for Floor Plans (No Annual Subscription) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare SketchUp Free, Go ($129/yr), Pro ($399/yr), and Studio ($859/yr) vs TrueDraft CAD ($9/$29/$79 one-time). Export AutoCAD .DXF, true-scale 1/4&quot;=1' PDF, 3D .OBJ, and watertight .STL in your browser."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/sketchup-alternative" />
	<meta
		property="og:title"
		content="SketchUp Alternative for Floor Plans (No Annual Subscription) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="SketchUp discontinued perpetual licenses and locked .DXF and scaled PDF exports behind paid subscriptions. Draft floor plans free in your browser and pay once ($9/$29/$79) for clean CAD exports."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/sketchup-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>SketchUp Alternative for Floor Plans Without Annual Subscriptions</h1>
			<p class="lead">
				SketchUp Free cannot import or export AutoCAD <span class="mono">.DXF</span> or print
				true-scale architectural PDFs, and perpetual licenses are gone. Draft single- and
				multi-story floor plans free in TrueDraft CAD with zero signup, then pay once (<span
					class="mono">$9</span
				> Single Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span
				> Studio for 5 seats) for true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span>, AIA-layered <span class="mono">.DXF</span>, 3D
				<span class="mono">.OBJ</span>, and watertight 3D-print <span class="mono">.STL</span>.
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
			<h2>SketchUp vs. TrueDraft CAD Multi-Year Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 SketchUp annual subscription tiers (Go, Pro, and Studio) against
				TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">SketchUp Subscription Tier</span>
						<div class="seg-row" role="group" aria-label="SketchUp tier">
							<button
								type="button"
								class="seg-btn"
								class:active={sketchupTier === 'go'}
								onclick={() => (sketchupTier = 'go')}
							>
								Go ($129/yr)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={sketchupTier === 'pro'}
								onclick={() => (sketchupTier = 'pro')}
							>
								Pro ($399/yr)
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={sketchupTier === 'studio'}
								onclick={() => (sketchupTier = 'studio')}
							>
								Studio ($859/yr)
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
						<div class="kpi-sub mono">$0/yr renewal · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">{selectedSketchUp.name}</div>
						<div class="mono kpi-val">{formatUsd(sketchupTotal)}</div>
						<div class="kpi-sub mono">
							{formatUsd(selectedSketchUp.annualUsd)}/yr · {years} {years === 1 ? 'yr' : 'yrs'}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">Over {years * 12} months</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Annual Renewals Avoided</div>
						<div class="mono kpi-val">{renewalsAvoided} {renewalsAvoided === 1 ? 'cycle' : 'cycles'}</div>
						<div class="kpi-sub mono">Permanent .DXF, .PDF &amp; .STL files</div>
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
									<th>Annual Rate</th>
									<th>{years}-Year Total</th>
									<th>DXF &amp; Scaled PDF Status</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{selectedTrueDraft.name}</td>
									<td class="mono highlight">$0 / yr</td>
									<td class="mono cell-strong highlight">{formatUsd(selectedTrueDraft.price)}</td>
									<td class="mono cell-accent highlight">Included (DXF + PDF + STL + OBJ)</td>
								</tr>
								<tr>
									<td class="cell-strong">{selectedSketchUp.name}</td>
									<td>{selectedSketchUp.detail}</td>
									<td class="mono">{formatUsd(selectedSketchUp.annualUsd)} / yr</td>
									<td class="mono cell-strong">{formatUsd(sketchupTotal)}</td>
									<td class="mono">
										{sketchupTier === 'go' ? 'DXF via web; no LayOut PDF' : 'Included while subscribed'}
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
				<strong>Verified Dec 2026 SketchUp Pricing:</strong> SketchUp Free (web) is
				<span class="mono">$0</span> but cannot import/export AutoCAD <span class="mono">.DXF</span>/<span
					class="mono">.DWG</span
				> and cannot print true-scale architectural PDFs. Paid annual subscriptions are SketchUp Go
				at <span class="mono">$129/yr</span>, SketchUp Pro at <span class="mono">$399/yr</span>, and
				SketchUp Studio at <span class="mono">$859/yr</span>. Perpetual SketchUp Classic licenses
				have been discontinued.
			</div>
		</section>

		<!-- FEATURE COMPARISON TABLE -->
		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. SketchUp</h2>
			<p class="section-sub">
				SketchUp is a general-purpose 3D surface modeler sold by annual subscription. TrueDraft CAD
				is purpose-built for fast, scaled 2D/3D architectural floor plans, CAD interoperability, and
				one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>SketchUp (Free / Go / Pro / Studio)</th>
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
				Draft your real floor plan, import an existing .DXF, inspect the 3D cutaway, and review your
				scaled blueprint preview before deciding whether to unlock clean exports.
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
			<h2>When to Keep Using SketchUp vs. Switch to TrueDraft CAD</h2>
			<p class="section-sub">
				Switch to TrueDraft CAD when you need fast 2D/3D architectural floor plans, true-scale PDF
				blueprints, AIA-layered .DXF, and watertight .STL exports without paying $129 to $859 every
				year. Keep using SketchUp if your projects depend on:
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
				heading="Watch: Parametric 2D Walls, Live 3D Cutaway & Watertight .STL + AutoCAD .DXF (35s)"
				subheading="See how TrueDraft CAD replaces manual push-pull modeling for floor plans with parametric walls, instant 3D cutaways, watertight 3D-print .STL, and AIA-layered AutoCAD .DXF—zero subscription."
			/>
		</section>

		<!-- FAQ ACCORDION -->
		<section class="section">
			<h2>Questions About Switching From SketchUp</h2>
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
