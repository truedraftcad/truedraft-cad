<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type HomestylerPlan = 'pro' | 'master' | 'team5';
	type RateMode = 'intro' | 'standard';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<HomestylerPlan>('pro');
	let rateMode = $state<RateMode>('intro');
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

	// Verified Dec 2026 Homestyler US/global monthly auto-renew pricing (homestyler.com/llms-full.txt)
	const HS_RATES = {
		pro: {
			label: 'Pro+',
			seats: 1,
			seatsLabel: '1 user',
			introFirstMonth: 6.8,
			renewalMonth: 29.0,
			exportNote: '2D DWG, PDF, PNG/JPG; no .DXF R12, no full-scene 3D .OBJ or .STL'
		},
		master: {
			label: 'Master+',
			seats: 1,
			seatsLabel: '1 user',
			introFirstMonth: 11.8,
			renewalMonth: 49.0,
			exportNote: '2D DWG, PDF, 4K renders & AI credits; no .DXF R12 or full-scene .OBJ/.STL'
		},
		team5: {
			label: 'Team (5 seats)',
			seats: 5,
			seatsLabel: '5 users',
			introFirstMonth: 19.9,
			renewalMonth: 54.9,
			exportNote: 'Shared cloud space & 2D DWG/PDF; no .DXF R12 or watertight .STL'
		}
	} as const;

	const hsRate = $derived(HS_RATES[plan]);

	const hsTotal = $derived.by(() => {
		const totalMonths = years * 12;
		if (rateMode === 'standard') {
			return hsRate.renewalMonth * totalMonths * hsRate.seats;
		}
		return (hsRate.introFirstMonth + hsRate.renewalMonth * (totalMonths - 1)) * hsRate.seats;
	});

	const hsRateLabel = $derived.by(() => {
		const seatSuffix = hsRate.seats > 1 ? '/seat' : '';
		if (rateMode === 'standard') {
			return `$${hsRate.renewalMonth.toFixed(2)}${seatSuffix}/mo standard renewal`;
		}
		return `$${hsRate.introFirstMonth.toFixed(2)}${seatSuffix} Mo 1, then $${hsRate.renewalMonth.toFixed(2)}${seatSuffix}/mo renewal`;
	});

	const truedraftTier = $derived.by(() => {
		if (plan === 'team5') {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for 5 seats, 500 AI sketch traces, custom firm title-block branding, and unlimited clean CAD & 3D exports'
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

	const dollarSavings = $derived(Math.max(0, hsTotal - truedraftTier.price));

	const percentSaved = $derived(hsTotal > 0 ? Math.round((dollarSavings / hsTotal) * 100) : 0);

	function formatUsd(amount: number): string {
		return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		homestyler: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Auto-Renewal',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-seat); $0/month renewal forever',
			homestyler: 'Introductory Month 1 ($6.80 Pro+, $11.80 Master+, $19.90/seat Team) then renews monthly at $29, $49, or $54.90/seat'
		},
		{
			feature: 'Account Required Before Drafting',
			truedraft: 'No signup required: open /studio, draw full multi-story plans, and trace sketches before paying or creating an account',
			homestyler: 'Account registration required to save, manage projects, and access paid export tiers'
		},
		{
			feature: 'CAD & Blueprint Export',
			truedraft: 'True-scale 1/4"=1\' vector PDF sheets (A1.0 + A2.0) and AIA-layered AutoCAD R12 .DXF import & export',
			homestyler: '2D DWG, PDF, and PNG/JPG exports tied to paid memberships; AutoCAD .DXF R12 is not a standard export format'
		},
		{
			feature: '3D Model & 3D-Print Export',
			truedraft: 'Full-scene 3D .OBJ and watertight manifold .STL (including Split-by-Floor plates for multi-story 3D printing)',
			homestyler: 'Cloud rendering focused; GLB export applies only to individual AI Modeler assets, not full floor plan scenes, .OBJ, or .STL'
		},
		{
			feature: 'Sketch / PDF to CAD Tracing',
			truedraft: 'Built-in AI sketch, photo, and PDF floor plan tracing (2 free every 24h; 5/25/500 included in paid packs)',
			homestyler: 'Supports floor plan image upload and paid AI styling/modeling credits capped monthly by tier'
		},
		{
			feature: 'Material Takeoff & BOM',
			truedraft: 'Instant framing studs, drywall sheets, flooring area, trim, and door/window schedule exported to .CSV',
			homestyler: 'Designed for interior staging and furniture catalogs rather than framing lumber and drywall sheet takeoffs'
		},
		{
			feature: 'File Ownership & Local Backup',
			truedraft: 'Open human-readable .truedraft.json stored locally on your machine with optional cloud sync',
			homestyler: 'Cloud-hosted proprietary scenes inside Homestyler servers'
		},
		{
			feature: 'Source Code & License',
			truedraft: 'Open-source GNU AGPL-3.0 on GitHub; inspect the CAD math, DXF generator, and STL exporter directly',
			homestyler: 'Closed-source proprietary web and mobile platform'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Photorealistic 4K/8K Interior Stills & Panoramas',
			detail: 'Homestyler includes cloud ray-traced rendering, lighting presets, and 360-degree panoramas tailored to interior decorators pitching finishes and lighting mood boards.'
		},
		{
			title: 'Massive Branded Decor & Furniture Libraries',
			detail: 'If your deliverable is staging rooms with thousands of real-world sofa, rug, lamp, and cabinetry SKUs rather than producing architectural wall drawings, Homestyler excels at decor catalogs.'
		},
		{
			title: 'AI Interior Restyling & Video Walkthroughs',
			detail: 'Teams that bill specifically for AI-styled interior concept photos and animated marketing videos may prefer Homestyler Master+ rendering credits.'
		}
	];

	const faqs = [
		{
			q: 'Why did my Homestyler monthly bill jump after the first month?',
			a: 'Per Homestyler published pricing (checked Dec 2026), Pro+ ($6.80), Master+ ($11.80), and Team ($19.90/seat) show introductory first-month rates and then auto-renew at standard monthly prices of $29/mo, $49/mo, or $54.90/seat/mo from month two onward. TrueDraft CAD charges a flat one-time unlock ($9, $29, or $79) with zero recurring renewals.'
		},
		{
			q: 'Can TrueDraft CAD export full 3D floor plans for Blender or 3D printing?',
			a: 'Yes. Every paid TrueDraft CAD tier exports full-scene 3D .OBJ meshes and watertight manifold .STL files scaled for slicer software (Bambu Studio, PrusaSlicer, Cura), including Split-by-Floor plates for multi-story models.'
		},
		{
			q: 'Does TrueDraft CAD open in AutoCAD, LibreCAD, and QCAD?',
			a: 'Yes. TrueDraft CAD exports clean AutoCAD R12 (AC1009) .DXF files organized onto standard AIA layers (A-WALL, A-DOOR, A-GLAZ, A-FLOR-FIXT, A-AREA-IDEN, A-ANNO-DIMS) and can also import existing .DXF floor plans directly in the browser.'
		},
		{
			q: 'Do I have to create an account to test TrueDraft CAD?',
			a: 'No. Launch /studio immediately with no signup or credit card, draw walls to 1/16-inch precision, test 2 free AI sketch/PDF traces every 24 hours, inspect your live 3D model, and preview a scaled blueprint PDF before unlocking clean exports.'
		},
		{
			q: 'What if I buy a license and decide TrueDraft CAD is not right for my project?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) license is backed by a straightforward 14-day 100% money-back guarantee. Email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/homebyme-alternative', label: 'HomeByMe Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' },
		{ href: '/planner-5d-alternative', label: 'Planner 5D Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Comparison' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (Homestyler Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/homestyler-alternative',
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
						name: 'Homestyler Alternative',
						item: 'https://www.truedraftcad.com/homestyler-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Homestyler Alternative Without $29/mo Renewals | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Homestyler ($29/mo Pro+, $49/mo Master+, $54.90/seat Team renewals) vs TrueDraft CAD ($9/$29/$79 one-time, AutoCAD .DXF, vector PDF, 3D-print .STL, AGPL-3.0)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/homestyler-alternative" />
	<meta property="og:title" content="Homestyler Alternative Without $29/mo Renewals | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare Homestyler Pro+, Master+, and Team monthly renewals against TrueDraft CAD one-time licenses. Draft 2D/3D floor plans free and export PDF, .DXF, .OBJ, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/homestyler-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Homestyler Alternative Without $29/mo Renewals | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare Homestyler monthly renewals vs TrueDraft CAD ($9/$29/$79 one-time) with live 2D/3D browser CAD, AutoCAD .DXF, scaled PDF, and watertight .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Homestyler Alternative Without $29/Month Renewals</h1>
			<p class="lead">
				Draft multi-story 2D and 3D floor plans free in your browser with custom 1/16-inch
				dimensions, zero signup, and zero monthly renewal jumps. When your layout is ready, pay
				once (<span class="mono">$9</span> Single Project, <span class="mono">$29</span> Pro
				Lifetime, or <span class="mono">$79</span> Studio for 5 seats) for true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span> blueprints,
				AIA-layered AutoCAD <span class="mono">.DXF</span>, full-scene 3D
				<span class="mono">.OBJ</span>, watertight 3D-print <span class="mono">.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs.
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

		<section class="section">
			<h2>Homestyler vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 Homestyler introductory first-month and standard monthly renewal
				rates against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Homestyler Plan</span>
						<div class="seg-row" role="group" aria-label="Homestyler plan">
							<button type="button" class="seg-btn" class:active={plan === 'pro'} onclick={() => (plan = 'pro')}>
								Pro+ ($29/mo)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'master'} onclick={() => (plan = 'master')}>
								Master+ ($49/mo)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'team5'} onclick={() => (plan = 'team5')}>
								Team (5 seats)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Rate Basis</span>
						<div class="seg-row" role="group" aria-label="Homestyler rate basis">
							<button type="button" class="seg-btn" class:active={rateMode === 'intro'} onclick={() => (rateMode = 'intro')}>
								Intro Mo 1 + Renewal
							</button>
							<button type="button" class="seg-btn" class:active={rateMode === 'standard'} onclick={() => (rateMode = 'standard')}>
								Standard Renewal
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

					{#if plan !== 'team5'}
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
						<div class="kpi-label">Homestyler {hsRate.label}</div>
						<div class="mono kpi-val">{formatUsd(hsTotal)}</div>
						<div class="kpi-sub mono">{years} {years === 1 ? 'yr' : 'yrs'} auto-renew total</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsd(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Open CAD &amp; 3D Formats</div>
						<div class="mono kpi-val">PDF · DXF · STL</div>
						<div class="kpi-sub mono">Full-scene .OBJ, SVG &amp; CSV</div>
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
									<td class="cell-strong">Homestyler {hsRate.label}</td>
									<td>{hsRate.seatsLabel} · Monthly auto-renew</td>
									<td class="mono">{hsRateLabel}</td>
									<td class="mono cell-strong">{formatUsd(hsTotal)}</td>
									<td class="mono">{hsRate.exportNote}</td>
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
				<strong>Verified Dec 2026 Homestyler Pricing:</strong> Published US/standard monthly auto-renew
				rates are <span class="mono">$6.80</span> Month 1 then <span class="mono">$29.00/mo</span> for
				Pro+, <span class="mono">$11.80</span> Month 1 then <span class="mono">$49.00/mo</span> for
				Master+, and <span class="mono">$19.90/seat</span> Month 1 then
				<span class="mono">$54.90/seat/mo</span> for Team. Homestyler exports 2D DWG, PDF, and PNG/JPG,
				while 3D GLB export is restricted to individual AI Modeler assets rather than full scenes or
				manifold <span class="mono">.STL</span> files.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. Homestyler</h2>
			<p class="section-sub">
				Homestyler focuses on cloud interior staging and render subscriptions. TrueDraft CAD focuses on
				precision architectural drafting, open CAD and 3D-print file formats, and one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Homestyler</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.homestyler}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Verify your exact floor plan, dimensions, 3D cutaway, and scaled blueprint proof in the browser
				before deciding whether you need clean production exports.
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
			<h2>When to Choose Homestyler Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for architectural plans, open CAD interoperability, 3D printing, and
				one-time ownership. Homestyler remains the better fit if your work centers on:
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
				subheading="See how TrueDraft CAD turns sketches and walls into scaled vector Blueprint PDFs, AIA-layered AutoCAD .DXF files, and full-scene 3D exports for a flat one-time fee."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From Homestyler</h2>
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
				<a href="/floor-plan-to-stl" class="btn">Inspect 3D-Print .STL Export</a>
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
