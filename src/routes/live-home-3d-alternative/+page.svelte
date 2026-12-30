<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type LiveHomePlan = 'std_sub' | 'pro_sub' | 'std_life' | 'pro_life';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<LiveHomePlan>('pro_life');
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

	// Verified Dec 2026 Live Home 3D pricing (livehome3d.com/store)
	const LH3D_RATES = {
		std_sub: {
			label: 'Standard Subscription',
			isSubscription: true,
			amount: 24.99,
			rateNote: '$24.99/yr (or $6.99/mo in-app)',
			billingLabel: 'Annual subscription',
			exportNote: 'NO .DXF/.DWG export, NO watertight .STL, NO AI trace, NO .CSV takeoff'
		},
		pro_sub: {
			label: 'Pro Subscription',
			isSubscription: true,
			amount: 49.99,
			rateNote: '$49.99/yr (or $14.99/mo in-app)',
			billingLabel: 'Annual subscription',
			exportNote: 'OBJ/USDZ/glTF/FBX/Collada; STILL NO .DXF/.DWG, NO .STL, NO AI trace'
		},
		std_life: {
			label: 'Standard Lifetime',
			isSubscription: false,
			amount: 59.99,
			rateNote: '$59.99 once (discounted from $79.99)',
			billingLabel: 'One-time license',
			exportNote: 'NO .DXF/.DWG export, NO watertight .STL, NO AI trace, NO .CSV takeoff'
		},
		pro_life: {
			label: 'Pro Lifetime',
			isSubscription: false,
			amount: 129.99,
			rateNote: '$129.99 once (discounted from $149.99)',
			billingLabel: 'One-time license',
			exportNote: 'OBJ/USDZ/glTF/FBX/Collada; STILL NO .DXF/.DWG, NO .STL, NO AI trace'
		}
	} as const;

	const lhRate = $derived(LH3D_RATES[plan]);

	const lhTotal = $derived(lhRate.isSubscription ? lhRate.amount * years : lhRate.amount);

	const truedraftTier = $derived.by(() => {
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

	const dollarDiff = $derived(lhTotal - truedraftTier.price);
	const dollarSavings = $derived(Math.max(0, dollarDiff));
	const percentSaved = $derived(lhTotal > 0 && dollarSavings > 0 ? Math.round((dollarSavings / lhTotal) * 100) : 0);

	function formatUsd(amount: number): string {
		return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		livehome: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Licenses',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 seats); $0/month recurring forever',
			livehome: 'Lifetime: Standard $59.99 (reg. $79.99), Pro $129.99 (reg. $149.99); Subscriptions: Standard $6.99/mo or $24.99/yr, Pro $14.99/mo or $49.99/yr'
		},
		{
			feature: 'AutoCAD .DXF / .DWG Export',
			truedraft: 'Bidirectional AutoCAD R12 .DXF import and AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS) from $9 once',
			livehome: 'Does NOT support AutoCAD .DXF or .DWG export, even on Pro Lifetime ($129.99) or Pro Subscription ($49.99/yr)'
		},
		{
			feature: 'Zero-Install Browser Access',
			truedraft: 'Runs directly in Safari, Chrome, Edge, or Firefox on macOS, Windows, Linux, and Chromebook with zero download or signup',
			livehome: 'Requires desktop or mobile app download (macOS, Windows, iOS, iPadOS, visionOS); no browser-native CAD studio'
		},
		{
			feature: 'Free Tier Story & Export Limits',
			truedraft: 'Unlimited free multi-story drafting (up to 6 floors + Basement), local .truedraft.json save, .DXF import, and proof PDF preview',
			livehome: 'Free version is capped at 2 stories with lower-resolution watermarked renders and exports'
		},
		{
			feature: '3D Mesh & 3D-Print .STL Export',
			truedraft: 'Full-scene 3D .OBJ plus watertight manifold binary .STL (1:50 to 1:200, 1.2 mm FDM walls, Split-by-Floor plates)',
			livehome: 'Exports 3D meshes (OBJ, USDZ on Mac/iOS, glTF, FBX, Collada) but has no native watertight 3D-print .STL floor-plan export'
		},
		{
			feature: 'AI Sketch / PDF-to-CAD Trace',
			truedraft: 'Built-in AI sketch, photo, and PDF floor plan tracing (2 free every 24h; 5/25/500 included in paid packs)',
			livehome: 'No built-in AI sketch or PDF-to-CAD wall tracing workflow'
		},
		{
			feature: 'Material Takeoff & BOM',
			truedraft: 'Automatic framing, drywall sheets, flooring area, paint, baseboard trim, and door/window schedule exported to .CSV',
			livehome: 'No automatic drywall, framing, or flooring .CSV material takeoff export'
		},
		{
			feature: 'Source Code & File Ownership',
			truedraft: 'Open-source GNU AGPL-3.0 on GitHub; open human-readable .truedraft.json stored locally on your machine',
			livehome: 'Closed-source proprietary desktop and mobile application'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Native Offline macOS, Windows, iPadOS & visionOS App',
			detail: 'Live Home 3D runs as a native installed app across Apple Silicon Macs, Windows PCs, iPads, and Apple Vision Pro without needing a web browser.'
		},
		{
			title: 'Photorealistic Ray-Traced Renders & Lighting',
			detail: 'If your primary goal is interior photography, realistic sunlight studies, shadows, and high-resolution rendered walkthrough videos, Live Home 3D offers built-in ray-traced rendering.'
		},
		{
			title: 'Terrain Elevation Sculpting & Site Topography',
			detail: 'Live Home 3D Pro includes terrain elevation tools for sloped lots, driveways, pools, and exterior landscaping that go beyond interior floor-plan CAD.'
		},
		{
			title: 'Rich 3D Interior Furniture & Material Packs',
			detail: 'Decorators who want extensive 3D furniture catalogs, textured fabrics, and USDZ/glTF/FBX mesh exports for visual staging may prefer Live Home 3D.'
		}
	];

	const faqs = [
		{
			q: 'Does Live Home 3D Pro ($129.99) export AutoCAD .DXF or .DWG files?',
			a: 'No. Even on Live Home 3D Pro Lifetime ($129.99) or Pro Subscription ($49.99/year), Live Home 3D does not support AutoCAD .DXF or .DWG export. It focuses on 3D mesh formats (OBJ, USDZ on Mac/iOS, glTF, FBX, Collada) and raster/PDF visuals. TrueDraft CAD exports clean AutoCAD R12 .DXF on standard AIA layers starting at $9 once (Single Project) or $29 once (Pro Lifetime).'
		},
		{
			q: 'Does TrueDraft CAD work on Mac without installing software?',
			a: 'Yes. TrueDraft CAD runs natively in Safari, Chrome, and Firefox on Apple Silicon (M1, M2, M3, M4) and Intel Macs as well as Windows, Linux, and Chromebooks. There is no desktop installer, no App Store lock-in, and no account required to draft.'
		},
		{
			q: 'Can TrueDraft CAD export watertight .STL files for 3D printing?',
			a: 'Yes. TrueDraft CAD generates watertight binary .STL architectural scale models (1:50 to 1:200 with 1.2 mm minimum FDM wall enforcement and Split-by-Floor plates for multi-story builds) ready for Bambu Studio, PrusaSlicer, and Cura.'
		},
		{
			q: 'How does TrueDraft CAD compare on price with Live Home 3D?',
			a: 'Live Home 3D Pro Lifetime costs $129.99 once (discounted from $149.99) and Standard Lifetime costs $59.99 once (discounted from $79.99), while subscriptions run $24.99/yr (Standard) or $49.99/yr (Pro). TrueDraft CAD is $9 once for a single complete project or $29 once for Pro Lifetime unlimited projects, while adding AutoCAD .DXF, watertight .STL, AI sketch/PDF tracing, and .CSV material takeoffs.'
		},
		{
			q: 'What if I buy TrueDraft CAD and need a refund?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) license is backed by a straightforward 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/floor-plan-software-for-mac', label: 'Floor Plan Software for Mac' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Live Home 3D Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/live-home-3d-alternative',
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
						name: 'Live Home 3D Alternative',
						item: 'https://www.truedraftcad.com/live-home-3d-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Live Home 3D Alternative With Browser CAD &amp; .DXF Export | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Live Home 3D ($59.99-$129.99 lifetime or $24.99-$49.99/yr, no DXF/DWG) vs TrueDraft CAD ($9/$29/$79 one-time, browser CAD, AutoCAD .DXF, .STL, AI trace)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/live-home-3d-alternative" />
	<meta property="og:title" content="Live Home 3D Alternative With Browser CAD & .DXF Export | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare Live Home 3D Standard and Pro licenses against TrueDraft CAD ($9/$29 one-time): zero-install browser CAD, AutoCAD .DXF, watertight 3D-print .STL, AI sketch trace, and .CSV takeoffs."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/live-home-3d-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Live Home 3D Alternative With Browser CAD & .DXF Export | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Live Home 3D (no DXF/DWG even in $129.99 Pro) vs TrueDraft CAD ($9/$29/$79 one-time) with zero-install browser 2D/3D CAD, AutoCAD .DXF, .STL, and AI trace."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Live Home 3D Alternative With Browser CAD &amp; AutoCAD .DXF Export</h1>
			<p class="lead">
				Draft multi-story 2D and 3D floor plans directly in your browser on Mac, Windows, Linux, or
				Chromebook with zero desktop download and no 2-story free limit. Even Live Home 3D Pro
				(<span class="mono">$129.99</span>) cannot export AutoCAD <span class="mono">.DXF</span> or
				<span class="mono">.DWG</span>. TrueDraft CAD unlocks true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span> blueprints,
				AIA-layered <span class="mono">.DXF</span>, watertight 3D-print <span class="mono">.STL</span>,
				AI sketch/PDF tracing, and <span class="mono">.CSV</span> material takeoffs for
				<span class="mono">$9</span> once or <span class="mono">$29</span> Pro Lifetime.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/floor-plan-software-for-mac" class="btn">Browser CAD on Mac</a>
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
			<h2>Live Home 3D vs. TrueDraft CAD Ownership Cost &amp; Workflow Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Live Home 3D subscription and lifetime options against TrueDraft CAD
				one-time licenses, alongside the CAD export and zero-install browser workflow gap.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Live Home 3D Option</span>
						<div class="seg-row" role="group" aria-label="Live Home 3D option">
							<button type="button" class="seg-btn" class:active={plan === 'std_sub'} onclick={() => (plan = 'std_sub')}>
								Standard Sub ($24.99/yr)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'pro_sub'} onclick={() => (plan = 'pro_sub')}>
								Pro Sub ($49.99/yr)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'std_life'} onclick={() => (plan = 'std_life')}>
								Standard Lifetime ($59.99)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'pro_life'} onclick={() => (plan = 'pro_life')}>
								Pro Lifetime ($129.99)
							</button>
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
				</div>

				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD: {truedraftTier.name}</div>
						<div class="mono kpi-val">{formatUsdWhole(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Zero install</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Live Home 3D {lhRate.label}</div>
						<div class="mono kpi-val">{formatUsd(lhTotal)}</div>
						<div class="kpi-sub mono">
							{#if lhRate.isSubscription}
								{years} {years === 1 ? 'yr' : 'yrs'} subscription total
							{:else}
								One-time license (desktop/app)
							{/if}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Cash Saved With TrueDraft</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">
							{#if dollarSavings > 0}
								{percentSaved}% lower cost
							{:else}
								$4.01 more in Yr 1, $0/yr after
							{/if}
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">TrueDraft Exclusive CAD Stack</div>
						<div class="mono kpi-val">DXF · STL · AI</div>
						<div class="kpi-sub mono">Zero-install browser + .CSV BOM</div>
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
									<th>CAD &amp; Workflow Scope</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">Browser-native + AutoCAD .DXF, .STL, AI Trace, .CSV takeoff</td>
								</tr>
								<tr>
									<td class="cell-strong">Live Home 3D {lhRate.label}</td>
									<td>{lhRate.billingLabel}</td>
									<td class="mono">{lhRate.rateNote}</td>
									<td class="mono cell-strong">{formatUsd(lhTotal)}</td>
									<td class="mono">{lhRate.exportNote}</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsdWhole(truedraftTier.price)} once): {truedraftTier.note}.
						</p>
						<a href="/studio" class="btn btn-primary btn-sm">Draft Free in Studio →</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Live Home 3D Pricing:</strong> Published store prices (<span class="mono">livehome3d.com/store</span>)
				are <span class="mono">$59.99</span> for Standard Lifetime (discounted from <span class="mono">$79.99</span>)
				and <span class="mono">$129.99</span> for Pro Lifetime (discounted from <span class="mono">$149.99</span>)
				across Mac, Windows, and iOS/iPadOS/visionOS. In-app subscriptions are
				<span class="mono">$6.99/mo</span> or <span class="mono">$24.99/yr</span> (Standard) and
				<span class="mono">$14.99/mo</span> or <span class="mono">$49.99/yr</span> (Pro). The Free
				version is capped at 2 stories with watermarked lower-resolution exports. Live Home 3D does
				not support AutoCAD <span class="mono">.DXF</span> or <span class="mono">.DWG</span> export
				in any tier.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Live Home 3D</h2>
			<p class="section-sub">
				Live Home 3D excels at native desktop interior visualization and ray-traced renders. TrueDraft
				CAD is built for zero-install browser drafting, <a href="/floor-plan-to-dxf" class="inline-link">AutoCAD .DXF</a>
				interoperability, <a href="/floor-plan-to-stl" class="inline-link">watertight 3D-print .STL</a>,
				and automatic material takeoffs.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Live Home 3D</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.livehome}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Draft multi-story plans in your browser, trace sketches or PDFs, and preview your scaled
				<a href="/free-blueprint-maker" class="inline-link">Blueprint PDF</a> sheet before deciding on
				a one-time export license.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting (no 2-story cap)</li>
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
			<h2>When to Choose Live Home 3D Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for browser-native CAD drafting, AutoCAD .DXF export, 3D-print .STL,
				and construction material takeoffs. Live Home 3D remains the stronger choice when you need:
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
				subheading="See how TrueDraft CAD turns sketches and walls into scaled vector Blueprint PDFs, AIA-layered AutoCAD .DXF files, and watertight 3D-print .STL exports directly in the browser."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Live Home 3D</h2>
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
				<a href="/pricing" class="btn">View One-Time Pricing</a>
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
