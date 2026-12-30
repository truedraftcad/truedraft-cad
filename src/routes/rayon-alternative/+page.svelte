<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type RayonPlan = 'solo' | 'studio3' | 'studio5';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<RayonPlan>('solo');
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

	// Verified Dec 29, 2026 Rayon.design pricing (rayon.design/pricing)
	const RAYON_RATES = {
		solo: {
			label: 'Solo (1 seat)',
			seats: 1,
			seatsLabel: '1 seat',
			monthlyTotal: 45,
			rateNote: '$45/mo ($540/yr at monthly rate)',
			exportNote: 'Unlocks PDF, DWG, and DXF export; 3D in BETA; no watertight .STL or .CSV takeoff'
		},
		studio3: {
			label: 'Studio (3 seats)',
			seats: 3,
			seatsLabel: '3 seats',
			monthlyTotal: 96,
			rateNote: '$96/mo for 3 seats ($1,152/yr at monthly rate)',
			exportNote: 'Shared workspaces + PDF, DWG, DXF export; 3D in BETA; no .STL or .CSV takeoff'
		},
		studio5: {
			label: 'Studio (5 seats)',
			seats: 5,
			seatsLabel: '5 seats',
			monthlyTotal: 186,
			rateNote: '$96/mo (3 seats) + 2 x $45/mo = $186/mo ($2,232/yr)',
			exportNote: 'Shared workspaces + PDF, DWG, DXF export; 3D in BETA; no .STL or .CSV takeoff'
		}
	} as const;

	const rayonRate = $derived(RAYON_RATES[plan]);

	const rayonTotal = $derived(rayonRate.monthlyTotal * 12 * years);

	const truedraftTier = $derived.by(() => {
		if (plan === 'studio3' || plan === 'studio5') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for up to 5 seats, 500 AI sketch traces, custom firm title-block branding, and unlimited clean CAD, 3D, and material takeoff exports'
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

	const dollarSavings = $derived(Math.max(0, rayonTotal - truedraftTier.price));

	const percentSaved = $derived(rayonTotal > 0 ? Math.round((dollarSavings / rayonTotal) * 100) : 0);

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		rayon: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Billing Model',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 seats); $0/month recurring forever',
			rayon: 'Solo $45/mo (1 seat, $540/yr), Studio $96/mo (3 seats, $1,152/yr) + $45/mo per extra seat ($186/mo for 5 seats), Business custom annual'
		},
		{
			feature: 'Free Tier Export Access',
			truedraft: 'Draft unlimited plans free with zero signup, preview scaled PDF proofs, import .DXF, and save open .truedraft.json locally',
			rayon: 'Free ($0/mo, 1 seat) allows .ry download only: NO PDF, DWG, or DXF export, 7-day version history, limited libraries, welcome AI credits only'
		},
		{
			feature: 'CAD & Blueprint Export',
			truedraft: 'True-scale 1/4"=1\' vector PDF sheets (A1.0 + A2.0) and AIA-layered AutoCAD R12 .DXF import and export from $9 once',
			rayon: 'PDF, DWG, and DXF export require upgrading to Solo ($45/mo) or Studio ($96/mo+)'
		},
		{
			feature: '3D Cutaway & 3D-Print .STL',
			truedraft: 'Real-time Three.js 3D cutaway and walkthrough, full-scene 3D .OBJ, and watertight binary .STL with Split-by-Floor plates',
			rayon: '3D mode is listed as "3D, free for everyone, BETA"; no watertight 3D-printable .STL export'
		},
		{
			feature: 'Material Takeoff & BOM',
			truedraft: 'Automatic framing studs, drywall sheets, flooring area, paint, baseboard trim, and door/window schedule exported to .CSV',
			rayon: 'No automatic framing, drywall, or flooring .CSV material takeoff generator'
		},
		{
			feature: 'Sketch / PDF to CAD Trace',
			truedraft: 'Built-in AI sketch, photo, and PDF floor plan tracing (2 free every 24h; 5/25/500 included in paid packs)',
			rayon: 'Welcome AI credits on Free tier; ongoing access tied to paid subscription plans'
		},
		{
			feature: 'Local File Ownership',
			truedraft: 'Plain human-readable .truedraft.json saved locally on your computer with optional cloud sync and zero account lock-in',
			rayon: 'Proprietary .ry format inside a closed-source cloud SaaS workspace'
		},
		{
			feature: 'Source Code & License',
			truedraft: 'Open-source GNU AGPL-3.0 on GitHub: inspect the CAD geometry engine, DXF writer, and STL exporter directly',
			rayon: 'Closed-source proprietary SaaS platform'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Real-Time Figma-Style Multi-User Collaboration',
			detail: 'Rayon is built around live multiplayer browser editing where multiple designers comment, style, and edit the same architectural canvas simultaneously.'
		},
		{
			title: 'Native .DWG Export Requirements',
			detail: 'If a downstream consultant strictly requires native binary .DWG files rather than standard AutoCAD R12 .DXF (which opens directly in AutoCAD, BricsCAD, LibreCAD, and QCAD), Rayon Solo and Studio export .DWG directly.'
		},
		{
			title: 'Styled Interior Presentation Boards',
			detail: 'Teams that spend most of their week assembling color-filled interior design mood boards, styled furniture block sets, and client presentation sheets may prefer Rayon presentation styling tools.'
		}
	];

	const faqs = [
		{
			q: 'Can you export PDF, DWG, or DXF on the Rayon Free plan?',
			a: 'No. Per Rayon.design official pricing (verified Dec 29, 2026), the Free plan ($0/mo, 1 seat) supports .ry download only and does not include PDF, DWG, or DXF export. Unlocking PDF, DWG, and DXF export requires Rayon Solo at $45/month ($540/year at the monthly rate). TrueDraft CAD lets you draft free without an account and unlock clean scaled PDF, AutoCAD .DXF, .OBJ, .STL, and .CSV exports for $9 once (Single Project) or $29 once (Pro Lifetime).'
		},
		{
			q: 'How much does a 5-seat team save switching from Rayon Studio to TrueDraft CAD?',
			a: 'On Rayon Studio, 3 seats cost $96/month and each extra seat adds $45/month, bringing a 5-seat team to $186/month ($2,232/year or $4,464 over 2 years at the monthly rate). TrueDraft CAD Studio & Contractor covers 5 seats for $79 one-time with $0/month renewals, saving $2,153 in year one alone.'
		},
		{
			q: 'Will TrueDraft CAD .DXF files open in AutoCAD and other desktop CAD software?',
			a: 'Yes. TrueDraft CAD exports clean AutoCAD R12 (AC1009) .DXF files with 1:1 model-space coordinates organized onto standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-FLOR-FIXT, A-AREA-IDEN, A-ANNO-DIMS). They open cleanly in AutoCAD, AutoCAD LT, DraftSight, BricsCAD, LibreCAD, and QCAD.'
		},
		{
			q: 'Does TrueDraft CAD include 3D-printable .STL export and material takeoffs?',
			a: 'Yes. Unlike Rayon (where 3D is listed in BETA with no watertight .STL export or automatic construction takeoff), TrueDraft CAD includes live Three.js 3D cutaways, full-scene 3D .OBJ export, watertight binary .STL plates (1:50 to 1:200 with Split-by-Floor support), and automatic framing, drywall, paint, baseboard, and flooring .CSV material takeoffs.'
		},
		{
			q: 'What if I buy a TrueDraft CAD license and it does not fit my workflow?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) one-time license includes a 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to Live 3D' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Rayon Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/rayon-alternative',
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
						name: 'Rayon Alternative',
						item: 'https://www.truedraftcad.com/rayon-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Rayon Alternative Without $45/mo CAD Subscriptions | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Rayon.design ($45/mo Solo, $96/mo Studio 3 seats, $186/mo 5 seats) vs TrueDraft CAD ($9/$29/$79 one-time, AutoCAD .DXF, vector PDF, 3D-print .STL, AGPL-3.0)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/rayon-alternative" />
	<meta property="og:title" content="Rayon Alternative Without $45/mo CAD Subscriptions | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare Rayon Solo ($45/mo) and Studio ($96/mo-$186/mo) subscriptions against TrueDraft CAD one-time licenses ($9/$29/$79) with AutoCAD .DXF, scaled PDF, .STL, and .CSV takeoffs."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/rayon-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Rayon Alternative Without $45/mo CAD Subscriptions | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Rayon.design monthly seat subscriptions vs TrueDraft CAD ($9/$29/$79 one-time) with browser 2D/3D CAD, AutoCAD .DXF, scaled PDF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Rayon Alternative Without $45/Month CAD Subscriptions</h1>
			<p class="lead">
				Draft multi-story 2D and 3D floor plans free in your browser with zero signup, open local
				<span class="mono">.truedraft.json</span> files, and no paywall blocking basic PDF or CAD
				exports at <span class="mono">$45/month</span>. Pay once (<span class="mono">$9</span> Single
				Project, <span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span> Studio
				for 5 seats) for true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span> blueprints, AIA-layered AutoCAD
				<span class="mono">.DXF</span>, full-scene 3D <span class="mono">.OBJ</span>, watertight
				3D-print <span class="mono">.STL</span>, and <span class="mono">.CSV</span> material takeoffs.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/pricing" class="btn">Compare One-Time Licenses</a>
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
			<h2>Rayon.design vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 29, 2026 Rayon Solo and Studio monthly seat pricing against TrueDraft CAD
				one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Rayon Plan</span>
						<div class="seg-row" role="group" aria-label="Rayon plan">
							<button type="button" class="seg-btn" class:active={plan === 'solo'} onclick={() => (plan = 'solo')}>
								Solo 1 seat ($45/mo)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'studio3'} onclick={() => (plan = 'studio3')}>
								Studio 3 seats ($96/mo)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'studio5'} onclick={() => (plan = 'studio5')}>
								Studio 5 seats ($186/mo)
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

					{#if plan === 'solo'}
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
					{/if}
				</div>

				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD: {truedraftTier.name}</div>
						<div class="mono kpi-val">{formatUsdWhole(truedraftTier.price)}</div>
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Rayon {rayonRate.label}</div>
						<div class="mono kpi-val">{formatUsdWhole(rayonTotal)}</div>
						<div class="kpi-sub mono">{years} {years === 1 ? 'yr' : 'yrs'} at monthly rate</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Included Open Exports</div>
						<div class="mono kpi-val">PDF · DXF · STL</div>
						<div class="kpi-sub mono">Plus 3D .OBJ, SVG &amp; .CSV takeoff</div>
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
									<th>Export Scope</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / mo</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">Unlimited re-exports (PDF, .DXF, .OBJ, .STL, SVG, CSV)</td>
								</tr>
								<tr>
									<td class="cell-strong">Rayon {rayonRate.label}</td>
									<td>{rayonRate.seatsLabel} · Subscription</td>
									<td class="mono">{rayonRate.rateNote}</td>
									<td class="mono cell-strong">{formatUsdWhole(rayonTotal)}</td>
									<td class="mono">{rayonRate.exportNote}</td>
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
				<strong>Verified Dec 29, 2026 Rayon.design Pricing:</strong> Rayon Free (<span class="mono">$0/mo</span>,
				1 seat) supports <span class="mono">.ry</span> download only with no PDF, DWG, or DXF export,
				7-day version history, limited blocks/styles/templates/libraries, and welcome AI credits only.
				Solo is <span class="mono">$45/month</span> (<span class="mono">$540/yr</span> at monthly rate)
				and unlocks PDF, DWG, and DXF export. Studio is <span class="mono">$96/month</span> for 3 seats
				(<span class="mono">$1,152/yr</span> at monthly rate) plus <span class="mono">$45/month</span>
				per extra seat (5 seats = <span class="mono">$186/month</span> or <span class="mono">$2,232/yr</span>).
				Business offers custom annual pricing for 5+ seats. Rayon 3D mode is listed as "3D, free for everyone, BETA".
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Rayon</h2>
			<p class="section-sub">
				Rayon targets collaborative cloud presentation drafting on recurring seat plans. TrueDraft CAD
				focuses on precision 2D/3D architectural floor plans, open <a href="/floor-plan-to-dxf" class="inline-link">.DXF</a>
				and <a href="/floor-plan-to-stl" class="inline-link">.STL</a> exports, automatic material
				takeoffs, and permanent one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Rayon.design</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.rayon}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Draft your real floor plan, inspect the live 3D cutaway in <a href="/blueprint-to-3d" class="inline-link">2D-to-3D mode</a>,
				and preview your true-scale <a href="/free-blueprint-maker" class="inline-link">Blueprint PDF</a>
				sheet before unlocking production exports.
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
			<h2>When to Choose Rayon Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for standalone architectural floor plans, open CAD interoperability,
				3D printing, and one-time ownership. Rayon remains the better fit if your team specifically needs:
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
				subheading="See how TrueDraft CAD turns sketches and walls into scaled vector Blueprint PDFs, AIA-layered AutoCAD .DXF files, and watertight 3D-print .STL exports for a flat one-time fee."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Rayon</h2>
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
