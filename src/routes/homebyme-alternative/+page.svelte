<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type HomeByMePlan = 'essentials' | 'pro';
	type BillingCycle = 'annual' | 'monthly';
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let plan = $state<HomeByMePlan>('pro');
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

	// Verified Dec 2026 HomeByMe US pricing (home.by.me/en/offers/)
	const HBM_RATES = {
		essentials: {
			label: 'Essentials',
			annualTotal: 299.0,
			monthlyRate: 29.0,
			exportNote: 'Watermark-free 2D plans & renders; NO CAD export, NO .DXF, NO .STL'
		},
		pro: {
			label: 'Pro',
			annualTotal: 639.99,
			monthlyRate: 65.0,
			exportNote: 'Watermark-free 2D plans + DraftSight CAD handoff; no native .DXF, .OBJ, or .STL'
		}
	} as const;

	const hbmRate = $derived(HBM_RATES[plan]);

	const hbmTotal = $derived.by(() => {
		if (billing === 'annual') {
			return hbmRate.annualTotal * years;
		}
		return hbmRate.monthlyRate * 12 * years;
	});

	const hbmRateLabel = $derived.by(() => {
		if (billing === 'annual') {
			return `$${hbmRate.annualTotal.toFixed(2)}/yr billed annually`;
		}
		return `$${hbmRate.monthlyRate.toFixed(2)}/mo billed monthly`;
	});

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

	const dollarSavings = $derived(Math.max(0, hbmTotal - truedraftTier.price));

	const percentSaved = $derived(hbmTotal > 0 ? Math.round((dollarSavings / hbmTotal) * 100) : 0);

	function formatUsd(amount: number): string {
		return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		homebyme: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Billing',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-seat); $0/month recurring',
			homebyme: 'Essentials $29/mo ($299/yr) with no CAD export; Pro $65/mo ($639.99/yr) for DraftSight CAD export'
		},
		{
			feature: 'Free Tier Project Cap',
			truedraft: 'Unlimited free 2D/3D drafting projects saved locally as .truedraft.json with zero account required',
			homebyme: 'Starter Free plan is capped at 2 projects with watermarked 2D floor plans and no CAD export'
		},
		{
			feature: 'AutoCAD .DXF & Scaled PDF',
			truedraft: 'Direct browser export to AIA-layered AutoCAD R12 .DXF and true-scale 1/4"=1\' vector PDF blueprints',
			homebyme: 'No native browser .DXF export; CAD workflow requires Pro tier ($639.99/yr) plus DraftSight handoff'
		},
		{
			feature: '3D .OBJ & 3D-Print .STL Export',
			truedraft: 'Full-scene 3D .OBJ and watertight manifold .STL (including Split-by-Floor plates for multi-story models)',
			homebyme: 'Built for cloud screenshots, 360 views, and render videos; no watertight .STL or .OBJ mesh export'
		},
		{
			feature: 'Sketch / PDF to CAD Tracing',
			truedraft: 'Built-in AI sketch, photo, and PDF floor plan tracing (2 free every 24h; 5/25/500 included in paid packs)',
			homebyme: 'Manual underlay tracing or paid human drawing add-on service billed separately per floor plan'
		},
		{
			feature: 'Framing & Material Takeoff',
			truedraft: 'Automatic studs, drywall sheets, flooring sq ft, baseboard trim, and door/window schedule exported to .CSV',
			homebyme: 'Focuses on interior product shopping lists rather than contractor framing and drywall material takeoffs'
		},
		{
			feature: 'Account & Privacy',
			truedraft: 'Zero signup before drafting; files run in your browser and export directly to your disk',
			homebyme: 'Mandatory Dassault Systemes account login with cloud-hosted project storage'
		},
		{
			feature: 'Source Code & License',
			truedraft: 'Open-source GNU AGPL-3.0 on GitHub; inspect every geometry, PDF, DXF, and STL routine',
			homebyme: 'Closed-source proprietary web application'
		}
	];

	const whenCompetitorItems = [
		{
			title: '90,000+ Retail Brand Furniture Catalog',
			detail: 'HomeByMe pairs floor plans with real retail brand furniture, kitchen cabinets, and appliances plus MakeByMe DIY furniture assembly plans.'
		},
		{
			title: 'Cloud 4K Stills, 360 Views & Walkthrough Videos',
			detail: 'Interior designers pitching finished decor palettes with ray-traced 4K images and client walkthrough clips benefit from HomeByMe cloud render credits.'
		},
		{
			title: 'Existing Dassault DraftSight Pipeline',
			detail: 'Studios already paying for DraftSight seats who want direct Dassault ecosystem handoff from staged 3D rooms can stay on HomeByMe Pro.'
		}
	];

	const faqs = [
		{
			q: 'Does HomeByMe Essentials ($29/mo) include CAD or DXF export?',
			a: 'No. Per HomeByMe published plans (checked Dec 2026), Essentials ($29/mo or $299/yr) removes 2D floor plan watermarks and lifts the 2-project limit, but CAD export (to DraftSight) is locked behind the Pro plan ($65/mo or $639.99/yr). TrueDraft CAD includes AutoCAD .DXF, scaled PDF, .OBJ, and .STL starting at $9 one-time.'
		},
		{
			q: 'Can I build more than 2 floor plans free in TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD has no 2-project free cap. Save unlimited local .truedraft.json floor plans on your computer, open any of 14 starter templates, and pay only when you want clean watermark-free production exports.'
		},
		{
			q: 'Do TrueDraft CAD .DXF files open in AutoCAD, DraftSight, LibreCAD, and QCAD?',
			a: 'Yes. TrueDraft CAD writes standard AutoCAD R12 (AC1009) .DXF files organized onto AIA architectural layers (A-WALL, A-DOOR, A-GLAZ, A-FLOR-FIXT, A-AREA-IDEN, A-ANNO-DIMS) compatible with AutoCAD, DraftSight, LibreCAD, QCAD, BricsCAD, and Rhino.'
		},
		{
			q: 'Can I 3D-print my house floor plan directly from TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD exports watertight manifold .STL models scaled directly for Bambu Studio, PrusaSlicer, and Cura, including Split-by-Floor plates for multi-story buildings.'
		},
		{
			q: 'How does the refund guarantee work if I unlock a license?',
			a: 'Every TrueDraft CAD purchase ($9 Single Project, $29 Pro Lifetime, or $79 Studio 5-seat) includes a 14-day 100% money-back guarantee. Email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/homestyler-alternative', label: 'Homestyler Alternative' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' },
		{ href: '/cedreo-alternative', label: 'Cedreo Alternative' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Comparison' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (HomeByMe Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/homebyme-alternative',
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
						name: 'HomeByMe Alternative',
						item: 'https://www.truedraftcad.com/homebyme-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>HomeByMe Alternative With Direct .DXF &amp; No Subscription | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare HomeByMe ($29/mo Essentials, $65/mo Pro for CAD export) vs TrueDraft CAD ($9/$29/$79 one-time, unlimited free projects, AutoCAD .DXF, scaled PDF, 3D-print .STL)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/homebyme-alternative" />
	<meta property="og:title" content="HomeByMe Alternative With Direct .DXF &amp; No Subscription | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Compare HomeByMe Essentials and Pro subscriptions against TrueDraft CAD one-time pricing. Unlimited free browser projects with AutoCAD .DXF, vector PDF, .OBJ, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/homebyme-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="HomeByMe Alternative With Direct .DXF &amp; No Subscription | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare HomeByMe ($299-$639.99/yr) vs TrueDraft CAD ($9/$29/$79 one-time) with direct AutoCAD .DXF, scaled PDF, 3D-print .STL, and AGPL-3.0 open-source code."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>HomeByMe Alternative With Direct .DXF Export &amp; One-Time Pricing</h1>
			<p class="lead">
				Skip the 2-project free cap and <span class="mono">$639.99/year</span> Pro paywall for CAD
				exports. Draft unlimited multi-story 2D and 3D floor plans free in your browser with zero
				signup, then unlock clean production exports once (<span class="mono">$9</span> Single Project,
				<span class="mono">$29</span> Pro Lifetime, or <span class="mono">$79</span> Studio for 5
				seats) across true-scale <span class="mono">1/4"=1'</span> vector
				<span class="mono">.PDF</span> blueprints, AIA-layered AutoCAD
				<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>, watertight 3D-print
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

		<section class="section">
			<h2>HomeByMe vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 2026 HomeByMe US Essentials and Pro subscriptions (annual and monthly)
				against TrueDraft CAD one-time licenses over 1 to 3 years.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">HomeByMe Plan</span>
						<div class="seg-row" role="group" aria-label="HomeByMe plan">
							<button type="button" class="seg-btn" class:active={plan === 'essentials'} onclick={() => (plan = 'essentials')}>
								Essentials (No CAD)
							</button>
							<button type="button" class="seg-btn" class:active={plan === 'pro'} onclick={() => (plan = 'pro')}>
								Pro (CAD Export)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Billing Cycle</span>
						<div class="seg-row" role="group" aria-label="HomeByMe billing cycle">
							<button type="button" class="seg-btn" class:active={billing === 'annual'} onclick={() => (billing = 'annual')}>
								Annual
							</button>
							<button type="button" class="seg-btn" class:active={billing === 'monthly'} onclick={() => (billing = 'monthly')}>
								Monthly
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
						<div class="kpi-sub mono">$0/mo recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">HomeByMe {hbmRate.label} · {billing === 'annual' ? 'Annual' : 'Monthly'}</div>
						<div class="mono kpi-val">{formatUsd(hbmTotal)}</div>
						<div class="kpi-sub mono">{years} {years === 1 ? 'yr' : 'yrs'} total</div>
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
									<td class="cell-strong">HomeByMe {hbmRate.label}</td>
									<td>1 user · {billing === 'annual' ? 'Annual billing' : 'Monthly billing'}</td>
									<td class="mono">{hbmRateLabel}</td>
									<td class="mono cell-strong">{formatUsd(hbmTotal)}</td>
									<td class="mono">{hbmRate.exportNote}</td>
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
				<strong>Verified Dec 2026 HomeByMe Pricing:</strong> Starter Free includes up to 2 projects with
				watermarked 2D plans and no CAD export. Essentials is <span class="mono">$29/month</span>
				(<span class="mono">$299/year</span> US) for unlimited projects and watermark-free 2D plans
				(still without CAD export). Pro is <span class="mono">$65/month</span>
				(<span class="mono">$639.99/year</span> US) and is the only plan that unlocks DraftSight CAD
				export.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. HomeByMe</h2>
			<p class="section-sub">
				HomeByMe is designed around branded interior product catalogs and cloud rendering. TrueDraft
				CAD is built for direct architectural drafting, AutoCAD .DXF interchange, 3D printing, and
				one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>HomeByMe</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.homebyme}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Draft and verify your actual floor plan, dimensions, 3D cutaway, and scaled blueprint proof
				free in your browser before unlocking clean production exports.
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
			<h2>When to Choose HomeByMe Instead</h2>
			<p class="section-sub">
				TrueDraft CAD focuses on precision architectural drafting, open CAD file formats, and flat
				one-time pricing. HomeByMe remains the stronger fit if your workflow depends on:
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
				heading="Watch: Trace or Draft 2D/3D Floor Plans & Export Scaled Blueprints + .DXF (40s)"
				subheading="See how TrueDraft CAD turns sketches and walls into scaled Blueprint PDFs, AIA-layered AutoCAD .DXF files, and live 3D cutaways without a $639.99/year subscription."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From HomeByMe</h2>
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
