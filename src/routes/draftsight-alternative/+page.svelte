<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type DraftSightTier = 'pro' | 'enterprise' | 'premium';
	type SeatCount = 1 | 2 | 3 | 5;
	type HorizonYears = 1 | 2 | 3;
	type ProjectBucket = '1' | '2-5' | '6+';

	let dsTier = $state<DraftSightTier>('pro');
	let seats = $state<SeatCount>(1);
	let years = $state<HorizonYears>(2);
	let projectBucket = $state<ProjectBucket>('2-5');

	const SEAT_OPTIONS: Array<{ value: SeatCount; label: string }> = [
		{ value: 1, label: '1 seat' },
		{ value: 2, label: '2 seats' },
		{ value: 3, label: '3 seats' },
		{ value: 5, label: '5 seats' }
	];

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

	// Verified Dec 31, 2026 Dassault DraftSight pricing (draftsight.com/how-to-buy/)
	const DS_RATES = {
		pro: {
			label: 'DraftSight Professional',
			perSeatPerYear: 299,
			rateNote: '$299/yr per seat (2D CAD; Standard merged into Pro)',
			scopeNote: '2D desktop CAD only; no live 3D architectural cutaway, AI trace, or room BOM'
		},
		enterprise: {
			label: 'DraftSight Enterprise',
			perSeatPerYear: 399,
			rateNote: 'From $399/yr per seat (network license)',
			scopeNote: '2D network licensing + API; no built-in architectural wall/3D walkthrough or BOM'
		},
		premium: {
			label: 'DraftSight Premium',
			perSeatPerYear: 599,
			rateNote: '$599/yr per seat (2D + 3D desktop CAD)',
			scopeNote: 'General 2D/3D desktop CAD; manual 3D modeling, no AI PDF trace or drywall takeoff'
		}
	} as const;

	const dsRate = $derived(DS_RATES[dsTier]);
	const dsTotal = $derived(dsRate.perSeatPerYear * seats * years);

	const truedraftTier = $derived.by(() => {
		if (seats > 1) {
			return {
				name: 'Studio & Contractor (5 Seats)',
				price: 79,
				note: 'One-time license for up to 5 seats, 500 AI sketch traces, custom firm title blocks, and unlimited clean AutoCAD R12 .DXF, scaled PDF, 3D .OBJ, watertight .STL, SVG, and .CSV exports'
			};
		}
		if (projectBucket === '1') {
			return {
				name: 'Single Project Pack',
				price: 9,
				note: 'One-time export unlock for 1 complete project across AIA-layered AutoCAD .DXF, scaled vector PDF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV takeoff (+ 5 AI traces)'
			};
		}
		return {
			name: 'Pro Lifetime',
			price: 29,
			note: 'One-time license for unlimited single- and multi-story projects, multi-sheet PDF packets, Split-by-Floor .STL, 25 AI traces, and cloud save'
		};
	});

	const dollarSavings = $derived(Math.max(0, dsTotal - truedraftTier.price));
	const percentSaved = $derived(dsTotal > 0 ? Math.round((dollarSavings / dsTotal) * 100) : 0);

	function formatUsdWhole(amount: number): string {
		return '$' + Math.round(amount).toLocaleString('en-US');
	}

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		competitor: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Pricing & Subscription Model',
			truedraft: 'One-time unlocks ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 seats); $0/year recurring forever',
			competitor: 'Free edition discontinued; Professional $299/yr, Enterprise from $399/yr, Premium (2D+3D) $599/yr per seat; 30-day trial only'
		},
		{
			feature: 'Platform & Installation',
			truedraft: 'Zero-install browser CAD running locally on Windows, macOS, Linux, and Chromebook',
			competitor: 'Requires 64-bit Windows 10/11 or macOS 12+ desktop installation; no Linux or browser runtime'
		},
		{
			feature: 'AutoCAD .DXF Import & AIA Layers',
			truedraft: 'Free client-side ASCII .DXF import (up to 1,200 walls) and clean R12 .DXF export across standard AIA layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-FURN, A-ELEC, A-PLMB, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT)',
			competitor: 'Full native DWG, DXF, DGN, and STEP import/export with manual layer setup'
		},
		{
			feature: 'Architectural Floor Plan Primitives',
			truedraft: 'Parametric walls with mitered corners, doors/windows that auto-cut openings, 76 US architectural & MEP symbols, and stepped/spiral stairs',
			competitor: 'Generic 2D line, polyline, arc, and block drafting; walls and openings are drawn manually'
		},
		{
			feature: 'Live 3D Cutaway & 3D-Print .STL',
			truedraft: 'Automatic real-time Three.js 3D cutaway and walkthrough, full-scene .OBJ, and watertight binary .STL (1:50-1:200 with Split-by-Floor plates)',
			competitor: '2D only in Professional ($299/yr); general 3D solid modeling requires Premium ($599/yr) and manual extrusion'
		},
		{
			feature: 'AI PDF & Sketch-to-CAD Trace',
			truedraft: 'Built-in AI tracing converts PDF floor plans, photos, and hand sketches into scaled editable CAD walls (2 free per 24h)',
			competitor: 'Manual raster underlay tracing; no built-in AI floor plan wall recognition'
		},
		{
			feature: 'Room Sq-Ft & Material Takeoff (.CSV)',
			truedraft: 'Automatic planar half-edge room area detection with opening-subtracted drywall, flooring, paint, baseboard, and schedule .CSV export',
			competitor: 'No automatic architectural room area solver or drywall/flooring material takeoff generator'
		},
		{
			feature: 'File Ownership & Source License',
			truedraft: 'Plain local .truedraft.json + open .DXF; open-source GNU AGPL-3.0 on GitHub',
			competitor: 'Closed-source commercial software with online license activation and annual renewals'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Mechanical 2D & 3D Part Engineering',
			detail: 'DraftSight is designed for mechanical schematics, tolerance callouts, sheet-metal drawings, and general engineering layouts where architectural wall primitives do not apply.'
		},
		{
			title: 'Native Binary .DWG Editing Without Conversion',
			detail: 'If your organization strictly edits binary .DWG files in place without converting to or from standard AutoCAD .DXF, DraftSight opens and saves native .DWG directly.'
		},
		{
			title: 'LISP, VBA & C++ API Automation',
			detail: 'Teams relying on custom AutoLISP routines, batch plot scripts, or SOLIDWORKS PDM integrations need DraftSight Professional, Enterprise, or Premium.'
		},
		{
			title: 'DGN & STEP Multi-CAD Interoperability',
			detail: 'Civil and manufacturing workflows that routinely import MicroStation .DGN files or 3D .STEP mechanical assemblies require a full desktop multi-CAD package like DraftSight.'
		}
	];

	const faqs = [
		{
			q: 'Is DraftSight still free for 2D floor plan drafting?',
			a: 'No. Dassault Systemes discontinued the free version of DraftSight and merged Standard into DraftSight Professional at $299 USD/year, with Enterprise network licenses starting at $399/year and DraftSight Premium (2D + 3D) at $599/year (verified Dec 31, 2026). Only a 30-day Premium trial is offered. TrueDraft CAD lets you draft unlimited 2D/3D floor plans free in your browser and unlock clean exports once for $9 or $29.'
		},
		{
			q: 'Can I import my existing .DXF floor plans into TrueDraft CAD for free?',
			a: 'Yes. TrueDraft CAD includes a pure client-side ASCII .DXF importer (R12 through R2018, up to 1,200 walls) that runs locally in your browser with automatic unit detection, live per-layer filtering, parallel double-line wall collapse, and room label extraction at $0 with zero signup.'
		},
		{
			q: 'Will TrueDraft CAD .DXF exports open cleanly in DraftSight and AutoCAD?',
			a: 'Yes. TrueDraft CAD exports clean AutoCAD R12 (AC1009) .DXF files at true 1:1 scale organized onto standard AIA architectural layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-FURN, A-ELEC, A-PLMB, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT). They open directly in DraftSight, AutoCAD, AutoCAD LT, BricsCAD, and LibreCAD.'
		},
		{
			q: 'How does TrueDraft CAD compare to DraftSight Premium ($599/yr) for 3D floor plans?',
			a: 'DraftSight Professional ($299/yr) is 2D only, so getting 3D modeling requires upgrading to DraftSight Premium at $599/year per seat and manually extruding geometry. TrueDraft CAD automatically extrudes every wall, door, window, and staircase into a real-time Three.js 3D cutaway and walkthrough while you draw in 2D, and exports 3D .OBJ and watertight binary .STL for $9 or $29 one-time.'
		},
		{
			q: 'How much does a 5-seat drafting team save over 3 years switching from DraftSight?',
			a: 'Five seats of DraftSight Professional ($299/yr) cost $1,495/year or $4,485 over 3 years, and five seats of DraftSight Premium ($599/yr) cost $8,985 over 3 years. TrueDraft CAD Studio & Contractor covers 5 seats for $79 one-time with $0/year renewals, saving $4,406 against Professional and $8,906 against Premium over 3 years.'
		},
		{
			q: 'Does TrueDraft CAD include a refund guarantee if it does not fit my workflow?',
			a: 'Yes. Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) one-time license is backed by a 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Floor Plan Alternative' },
		{ href: '/revit-floor-plan-alternative', label: 'Revit Floor Plan Alternative' },
		{ href: '/qcad-alternative', label: 'QCAD Floor Plan Alternative' },
		{ href: '/librecad-alternative', label: 'LibreCAD Architectural Alternative' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Floor Plan Editor' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (DraftSight Alternative)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/draftsight-alternative',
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
						name: 'DraftSight Alternative',
						item: 'https://www.truedraftcad.com/draftsight-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>DraftSight Alternative for Floor Plans Without $299/yr Fees | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare Dassault DraftSight ($299/yr Pro, $599/yr Premium, $399/yr Enterprise) vs TrueDraft CAD ($9/$29/$79 one-time, browser .DXF import/export, 3D cutaway, PDF, .STL)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/draftsight-alternative" />
	<meta property="og:title" content="DraftSight Alternative for Floor Plans Without $299/yr Fees | TrueDraft CAD" />
	<meta
		property="og:description"
		content="DraftSight discontinued its free tier in favor of $299/yr-$599/yr desktop subscriptions. Compare against TrueDraft CAD ($9/$29/$79 one-time) with browser .DXF, 3D cutaway, PDF, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/draftsight-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="DraftSight Alternative for Floor Plans Without $299/yr Fees | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare DraftSight Professional ($299/yr) and Premium ($599/yr) vs TrueDraft CAD ($9/$29/$79 one-time) with native browser .DXF import/export, live 3D, and scaled PDF."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>DraftSight Alternative for Floor Plans Without $299/Year Subscriptions</h1>
			<p class="lead">
				Dassault Systemes discontinued free DraftSight and merged Standard into annual desktop
				subscriptions starting at <span class="mono">$299/year</span> (Professional) and
				<span class="mono">$599/year</span> (Premium 2D+3D). TrueDraft CAD runs directly in your
				browser with zero install, imports ASCII AutoCAD <span class="mono">.DXF</span> files free
				client-side, and unlocks AIA-layered R12 <span class="mono">.DXF</span>, true-scale
				<span class="mono">1/4"=1'</span> vector <span class="mono">.PDF</span>, live 3D
				<span class="mono">.OBJ</span>, watertight <span class="mono">.STL</span>, and
				<span class="mono">.CSV</span> material takeoffs for <span class="mono">$9</span>,
				<span class="mono">$29</span>, or <span class="mono">$79</span> once.
			</p>
			<div class="actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import a .DXF Floor Plan Free -></a>
				<a href="/studio?template=craftsman-2br" class="btn">Open 2D/3D Floor Plan Demo</a>
				<a href="/studio?action=trace" class="btn">Trace PDF or Sketch to CAD</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Zero desktop install · 2 free AI traces every 24h · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>DraftSight vs. TrueDraft CAD Ownership Cost Calculator</h2>
			<p class="section-sub">
				Compare verified Dec 31, 2026 DraftSight annual seat subscriptions (Professional $299/yr,
				Enterprise $399/yr, Premium $599/yr) across 1 to 5 seats over 1 to 3 years against TrueDraft CAD
				one-time licenses.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">DraftSight Tier</span>
						<div class="seg-row" role="group" aria-label="DraftSight tier">
							<button type="button" class="seg-btn" class:active={dsTier === 'pro'} onclick={() => (dsTier = 'pro')}>
								Professional ($299/yr)
							</button>
							<button type="button" class="seg-btn" class:active={dsTier === 'enterprise'} onclick={() => (dsTier = 'enterprise')}>
								Enterprise ($399/yr)
							</button>
							<button type="button" class="seg-btn" class:active={dsTier === 'premium'} onclick={() => (dsTier = 'premium')}>
								Premium 2D+3D ($599/yr)
							</button>
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Seats</span>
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
						<div class="kpi-sub mono">$0/yr recurring · Pay once</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">{dsRate.label} ({seats} {seats === 1 ? 'seat' : 'seats'})</div>
						<div class="mono kpi-val">{formatUsdWhole(dsTotal)}</div>
						<div class="kpi-sub mono">{years} {years === 1 ? 'yr' : 'yrs'} annual renewal total</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Total Cash Saved</div>
						<div class="mono kpi-val kpi-savings">{formatUsdWhole(dollarSavings)}</div>
						<div class="kpi-sub mono">{percentSaved}% lower cost</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Included CAD &amp; 3D Exports</div>
						<div class="mono kpi-val">DXF · PDF · STL</div>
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
									<th>Architectural Scope</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td class="cell-strong highlight">TrueDraft CAD (One-Time)</td>
									<td class="highlight">{truedraftTier.name}</td>
									<td class="mono highlight">$0 / yr</td>
									<td class="mono cell-strong highlight">{formatUsdWhole(truedraftTier.price)}</td>
									<td class="mono cell-accent highlight">AIA-layered .DXF, 1/4"=1' PDF, live 3D, .OBJ, .STL, .CSV BOM</td>
								</tr>
								<tr>
									<td class="cell-strong">{dsRate.label}</td>
									<td>{seats} {seats === 1 ? 'seat' : 'seats'} · Annual Subscription</td>
									<td class="mono">{dsRate.rateNote}</td>
									<td class="mono cell-strong">{formatUsdWhole(dsTotal)}</td>
									<td class="mono">{dsRate.scopeNote}</td>
								</tr>
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Recommended TrueDraft tier:</strong> {truedraftTier.name} ({formatUsdWhole(truedraftTier.price)} once): {truedraftTier.note}.
						</p>
						<a href="/studio?modal=dxf" class="btn btn-primary btn-sm">Open .DXF Importer Free -></a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 31, 2026 DraftSight Pricing:</strong> Per official Dassault Systemes
				pricing (<span class="mono">draftsight.com/how-to-buy/</span>), DraftSight discontinued its free
				version and merged Standard into DraftSight Professional at <span class="mono">$299 USD/year</span>,
				DraftSight Premium (2D + 3D) at <span class="mono">$599 USD/year</span>, and Enterprise Network
				licenses starting at <span class="mono">$399 USD/year</span> (30-day Premium trial only). Requires
				64-bit Windows 10/11 or macOS 12+ desktop installation.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. DraftSight</h2>
			<p class="section-sub">
				DraftSight is a general-purpose desktop DWG/DXF drafting package priced on annual seat
				renewals. TrueDraft CAD is purpose-built for architectural floor plans with free browser
				<a href="/free-dxf-floor-plan-editor" class="inline-link">.DXF editing</a>, instant
				<a href="/dxf-to-3d-floor-plan" class="inline-link">DXF-to-3D</a> extrusion, automatic room
				takeoffs, and one-time ownership.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>Dassault DraftSight</th>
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

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Import your existing <span class="mono">.DXF</span> floor plan or draft from scratch, inspect
				the live 3D cutaway in <a href="/blueprint-to-3d" class="inline-link">2D-to-3D mode</a>, and
				preview your scaled <a href="/free-blueprint-maker" class="inline-link">Blueprint PDF</a>
				before unlocking clean exports.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Native client-side AutoCAD <span class="mono">.DXF</span> import</li>
						<li>Custom 1/16" imperial and metric dimensions</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/PDF traces per 24 hours</li>
						<li>Live room sq-ft &amp; drywall/flooring takeoff</li>
						<li>Local <span class="mono">.truedraft.json</span> project backup</li>
					</ul>
				</div>
				<div class="tier-card">
					<div class="mono tier-price">$9 · One-Time</div>
					<h3>Single Project Pack</h3>
					<ul>
						<li>All clean formats for 1 complete project</li>
						<li>AIA-layered AutoCAD R12 <span class="mono">.DXF</span> export</li>
						<li>True-scale <span class="mono">1/4"=1'</span> vector PDF (A1.0 + A2.0)</li>
						<li>Full-scene 3D <span class="mono">.OBJ</span> &amp; watertight <span class="mono">.STL</span></li>
						<li>4K PNG, SVG, and <span class="mono">.CSV</span> material takeoff</li>
						<li>+5 AI sketch/PDF traces included</li>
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
						<li>25 AI sketch/PDF traces &amp; cloud save</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>When to Choose DraftSight Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is engineered specifically for architectural floor plans, remodeling layouts,
				3D walk-throughs, and one-time CAD exports. DraftSight remains the better fit if your
				engineering workflow specifically requires:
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
				heading="Watch: Draft or Trace Floor Plans & Export AIA-Layered AutoCAD .DXF + 3D (40s)"
				subheading="See how TrueDraft CAD turns 2D walls, sketches, and imported .DXF drawings into scaled vector Blueprint PDFs, AutoCAD R12 .DXF files, and watertight 3D-print .STL plates."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From DraftSight</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import .DXF in Studio Free -></a>
				<a href="/floor-plan-to-dxf" class="btn">Inspect AIA Layer Spec</a>
			</div>
		</section>

		<section class="section">
			<h2>Related Comparisons &amp; CAD Workflows</h2>
			<div class="cross-links">
				{#each crossLinks as item}
					<a href={item.href} class="cross-link">{item.label} -></a>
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
