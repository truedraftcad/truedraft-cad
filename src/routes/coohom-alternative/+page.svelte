<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type CoohomPlan = 'pro' | 'elite' | 'collab5';
	type BillingCycle = 'annual' | 'monthly';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<CoohomPlan>('elite');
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

	// Verified Dec 2026 Coohom pricing (coohom.com/pricing)
	const COOHOM_RATES = {
		pro: {
			label: 'Pro (1 seat)',
			seats: 1,
			seatsLabel: '1 seat',
			annualTotal: 300,
			annualMonthlyEq: 25,
			monthlyRate: 29,
			annualOnly: false,
			exportNote: 'Unlimited projects & no watermark, but STILL NO CAD/construction drawing export, NO .STL'
		},
		elite: {
			label: 'Elite (1 seat)',
			seats: 1,
			seatsLabel: '1 seat',
			annualTotal: 699,
			annualMonthlyEq: 58,
			monthlyRate: 69,
			annualOnly: false,
			exportNote: 'First tier unlocking CAD/construction drawings; NO watertight .STL, NO local JSON, NO .CSV takeoff'
		},
		collab5: {
			label: 'Collab (5 seats)',
			seats: 5,
			seatsLabel: '5 seats',
			annualTotal: 3495,
			annualMonthlyEq: 291,
			monthlyRate: 0,
			annualOnly: true,
			exportNote: 'Team CAD export at $699/yr per seat; NO watertight .STL, NO offline local JSON, NO .CSV takeoff'
		}
	} as const;

	const coohomRate = $derived(COOHOM_RATES[plan]);

	const effectiveBilling = $derived<BillingCycle>(coohomRate.annualOnly ? 'annual' : billing);

	const coohomTotal = $derived.by(() => {
		if (effectiveBilling === 'annual') {
			return coohomRate.annualTotal * years;
		}
		return coohomRate.monthlyRate * 12 * years;
	});

	const coohomRateLabel = $derived.by(() => {
		if (plan === 'collab5') {
			return '$699/yr per seat ($3,495/yr for 5 seats)';
		}
		if (effectiveBilling === 'annual') {
			return `$${coohomRate.annualTotal}/yr ($${coohomRate.annualMonthlyEq}/mo billed yearly)`;
		}
		return `$${coohomRate.monthlyRate}/mo billed monthly`;
	});

	const truedraftTier = $derived.by(() => {
		if (plan === 'collab5') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI sketch traces, custom firm title-block branding, and unlimited clean CAD, 3D, and material takeoff exports'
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

	const dollarSavings = $derived(Math.max(0, coohomTotal - truedraftTier.price));

	const percentSaved = $derived(coohomTotal > 0 ? Math.round((dollarSavings / coohomTotal) * 100) : 0);

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		coohom: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & CAD Export Paywall',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 seats); $0/month recurring forever',
			coohom: 'Pro ($29/mo or $300/yr) has NO CAD export; CAD/construction drawings require Elite ($69/mo or $699/yr) or Collab ($699/yr/seat)'
		},
		{
			feature: 'Free Tier Project Cap',
			truedraft: 'Unlimited free 2D/3D drafting projects saved locally as .truedraft.json with zero signup required',
			coohom: 'Basic (Free) is capped at 3 design projects with watermarked 1K renders and no CAD/construction drawing export'
		},
		{
			feature: 'AutoCAD .DXF & Scaled PDF',
			truedraft: 'True-scale 1/4"=1\' vector PDF sheets (A1.0 + A2.0) and AIA-layered AutoCAD R12 .DXF import and export from $9 once',
			coohom: 'Technical documentation CAD export and downloadable construction drawings are locked to Elite ($699/yr) and Collab ($699/yr/seat)'
		},
		{
			feature: '3D .OBJ & 3D-Print .STL Export',
			truedraft: 'Full-scene 3D .OBJ and watertight binary .STL (1:50 to 1:200, 1.2 mm FDM walls, Split-by-Floor plates)',
			coohom: 'Cloud interior rendering focus; no watertight 3D-printable .STL floor-plan export'
		},
		{
			feature: 'Material Takeoff & BOM',
			truedraft: 'Automatic framing, drywall sheets, flooring area, paint, baseboard trim, and door/window schedule exported to .CSV',
			coohom: 'No automatic framing and drywall .CSV material takeoff export'
		},
		{
			feature: 'Zero-Signup Drafting & File Ownership',
			truedraft: 'Instant zero-signup browser CAD drafting with plain offline .truedraft.json files you own locally',
			coohom: 'Closed-source cloud platform requiring account registration with no local offline .truedraft.json ownership'
		},
		{
			feature: 'Source Code & License',
			truedraft: 'Open-source GNU AGPL-3.0 on GitHub: inspect the CAD geometry engine, DXF writer, and STL exporter directly',
			coohom: 'Closed-source proprietary cloud SaaS platform'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Photorealistic 4K/8K Cloud Interior Marketing Renders',
			detail: 'Coohom excels at GPU-accelerated cloud interior photography, lighting presets, and marketing visuals for interior studios and furniture brands.'
		},
		{
			title: '720-Degree Virtual Panoramas & Interactive Tours',
			detail: 'If your client deliverable is a browser-hosted 720-degree virtual tour or staged real-estate walkthrough rather than architectural CAD plans, Coohom is built for that.'
		},
		{
			title: 'Custom Cabinetry & Millwork Showroom Catalogs',
			detail: 'Kitchen and closet showrooms that configure branded modular cabinetry SKUs and millwork quotes benefit from Coohom catalog workflows.'
		},
		{
			title: 'Interior Staging Photography & Decor Libraries',
			detail: 'Teams staging rooms with curated sofas, textiles, lighting, and decor assets for e-commerce or client mood boards may prefer Coohom.'
		}
	];

	const faqs = [
		{
			q: 'Does Coohom Pro ($29/mo or $300/yr) include CAD or construction drawing export?',
			a: 'No. Per Coohom official pricing (verified Dec 2026), Coohom Pro ($29/month or $300/year) removes watermarks and project limits but still does not include CAD or construction drawing export. You must upgrade to Coohom Elite ($69/month or $699/year) or Collab ($699/year per seat) to unlock technical CAD drawings. TrueDraft CAD includes AIA-layered AutoCAD R12 .DXF and true-scale 1/4"=1\' vector PDF blueprints starting at $9 once (Single Project) or $29 once (Pro Lifetime).'
		},
		{
			q: 'How much does a 5-seat team save switching from Coohom Collab to TrueDraft CAD?',
			a: 'Coohom Collab costs $699/year per seat, which is $3,495/year ($6,990 over 2 years) for 5 seats. TrueDraft CAD Studio & Contractor covers 5 seats for $79 one-time with $0/month renewals, saving $3,416 in the first year alone.'
		},
		{
			q: 'Can I own my floor plan files offline without a cloud subscription?',
			a: 'Yes. TrueDraft CAD lets you draft immediately with zero signup and save plain human-readable .truedraft.json files locally on your computer. All paid exports are standard open formats (AutoCAD .DXF, vector .PDF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV) that work forever offline.'
		},
		{
			q: 'Does TrueDraft CAD support 3D-printable .STL models and material takeoffs?',
			a: 'Yes. TrueDraft CAD exports watertight binary .STL architectural scale models (1:50 to 1:200 with 1.2 mm minimum wall enforcement and Split-by-Floor plates) and automatic framing, drywall, paint, baseboard, and flooring .CSV material takeoffs.'
		},
		{
			q: 'What if I purchase a license and TrueDraft CAD does not fit my project?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) one-time license includes a 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to Live 3D' },
		{ href: '/homestyler-alternative', label: 'Homestyler Alternative' },
		{ href: '/homebyme-alternative', label: 'HomeByMe Alternative' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Coohom Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/coohom-alternative',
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
						name: 'Coohom Alternative',
						item: 'https://www.truedraftcad.com/coohom-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Coohom Alternative Without $699/yr CAD Paywalls | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Coohom (Pro $29/mo no CAD, Elite $69/mo or $699/yr for CAD, Collab $699/yr/seat) vs TrueDraft CAD ($9/$29/$79 one-time, AutoCAD .DXF, PDF, .STL)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/coohom-alternative" />
	<meta property="og:title" content="Coohom Alternative Without $699/yr CAD Paywalls | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare Coohom Pro ($300/yr, no CAD), Elite ($699/yr), and Collab ($699/yr/seat) against TrueDraft CAD one-time licenses ($9/$29/$79) with AutoCAD .DXF, scaled PDF, .STL, and .CSV takeoffs."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/coohom-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Coohom Alternative Without $699/yr CAD Paywalls | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Coohom Elite ($699/yr) and Collab ($3,495/yr for 5 seats) vs TrueDraft CAD ($9/$29/$79 one-time) with zero-signup browser CAD, AutoCAD .DXF, scaled PDF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Coohom Alternative Without $699/Year CAD Paywalls</h1>
			<p class="lead">
				Coohom Basic caps you at 3 projects and even Coohom Pro (<span class="mono">$29/mo</span> or
				<span class="mono">$300/yr</span>) excludes CAD and construction drawing exports until you pay
				<span class="mono">$699/year</span> for Elite. TrueDraft CAD lets you draft unlimited
				multi-story floor plans free with zero signup, own local
				<span class="mono">.truedraft.json</span> files, and unlock true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span> blueprints,
				AIA-layered AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>,
				watertight <span class="mono">.STL</span>, and <span class="mono">.CSV</span> material
				takeoffs for <span class="mono">$9</span>, <span class="mono">$29</span>, or
				<span class="mono">$79</span> once.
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
			<h2>Coohom vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Coohom Pro, Elite, and Collab subscription totals against TrueDraft
				CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Coohom Plan</span>
						<div class="seg-row" role="group" aria-label="Coohom plan">
							<button type="button" class="seg-btn" class:active={plan === 'pro'} onclick={() => (plan = 'pro')}>
								Pro 1 seat (No CAD)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'elite'} onclick={() => (plan = 'elite')}>
								Elite 1 seat (CAD)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'collab5'} onclick={() => (plan = 'collab5')}>
								Collab 5 seats ($3,495/yr)
							</button>
						</div>
					</div>

					{#if !coohomRate.annualOnly}
						<div class="ctrl-group">
							<span class="ctrl-label">Billing Cadence</span>
							<div class="seg-row" role="group" aria-label="Coohom billing cadence">
								<button type="button" class="seg-btn" class:active={billing === 'annual'} onclick={() => (billing = 'annual')}>
									Annual
								</button>
								<button type="button" class="seg-btn" class:active={billing === 'monthly'} onclick={() => (billing = 'monthly')}>
									Monthly
								</button>
							</div>
						</div>
					{/if}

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

					{#if plan !== 'collab5'}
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
						<div class="kpi-label">Coohom {coohomRate.label}</div>
						<div class="mono kpi-val">{formatUsdWhole(coohomTotal)}</div>
						<div class="kpi-sub mono">
							{years} {years === 1 ? 'yr' : 'yrs'} ({effectiveBilling === 'annual' ? 'annual' : 'monthly'} billing)
						</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Open CAD &amp; 3D Formats</div>
						<div class="mono kpi-val">PDF · DXF · STL</div>
						<div class="kpi-sub mono">Offline JSON + .OBJ &amp; .CSV BOM</div>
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
									<td class="cell-strong">Coohom {coohomRate.label}</td>
									<td>{coohomRate.seatsLabel} · {effectiveBilling === 'annual' ? 'Annual' : 'Monthly'}</td>
									<td class="mono">{coohomRateLabel}</td>
									<td class="mono cell-strong">{formatUsdWhole(coohomTotal)}</td>
									<td class="mono">{coohomRate.exportNote}</td>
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
				<strong>Verified Dec 2026 Coohom Pricing:</strong> Published plans (<span class="mono">coohom.com/pricing</span>)
				list Basic (Free) at 3 design projects with watermarked 1K renders and no CAD export; Pro at
				<span class="mono">$29/month</span> or <span class="mono">$300/year</span> (<span class="mono">$25/mo</span>
				billed yearly) with unlimited projects and no watermark, but still no CAD or construction
				drawing export; Elite at <span class="mono">$69/month</span> or <span class="mono">$699/year</span>
				(<span class="mono">$58/mo</span> billed yearly), the first tier unlocking CAD export for
				technical documentation and downloadable construction drawings; and Collab at
				<span class="mono">$699/year</span> per seat (5 seats = <span class="mono">$3,495/year</span>).
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Coohom</h2>
			<p class="section-sub">
				Coohom focuses on cloud interior staging and high-resolution showroom rendering. TrueDraft CAD
				focuses on instant browser architectural drafting, <a href="/floor-plan-to-dxf" class="inline-link">AutoCAD .DXF</a>,
				true-scale <a href="/free-blueprint-maker" class="inline-link">Blueprint PDFs</a>, live
				<a href="/blueprint-to-3d" class="inline-link">2D-to-3D</a> cutaways, watertight .STL, and
				one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Coohom</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.coohom}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Verify your exact wall dimensions, room areas, 3D cutaway, and scaled blueprint proof in the
				browser with zero signup before unlocking clean production exports.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting (no 3-project cap)</li>
						<li>Custom 1/16" imperial and metric dimensions</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/photo traces per 24 hours</li>
						<li>AutoCAD <span class="mono">.DXF</span> import</li>
						<li>Live material takeoff &amp; watermarked proof PDF</li>
						<li>Local offline <span class="mono">.truedraft.json</span> ownership</li>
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
			<h2>When to Choose Coohom Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for architectural plans, open CAD interoperability, 3D printing, and
				one-time ownership. Coohom remains the stronger fit when your business centers on:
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
			<h2>Questions About Switching From Coohom</h2>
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
