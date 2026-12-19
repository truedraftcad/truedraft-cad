<script lang="ts">
	import { onMount } from 'svelte';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { PRICING_TIERS } from '#lib/cad/types.js';
	import { captureAttribution, getSessionId, trackBeginCheckout } from '#lib/analytics.js';
	import {
		applyPromoCents,
		capturePromoFromUrl,
		clearStoredPromoCode,
		formatUsdCents,
		savePromoCode,
		type PromoOffer
	} from '#lib/promo.js';

	let checkoutBusyTier = $state<string | null>(null);
	let checkoutError = $state('');
	let activePromo = $state<PromoOffer | null>(null);
	let showPromoInput = $state(false);
	let promoInput = $state('');
	let promoError = $state('');

	onMount(() => {
		activePromo = capturePromoFromUrl();
	});

	function tierFinalCents(priceUsd: number): number {
		return applyPromoCents(Math.round(priceUsd * 100), activePromo);
	}

	function applyPromoForm(e: SubmitEvent) {
		e.preventDefault();
		promoError = '';
		const resolved = savePromoCode(promoInput);
		if (!resolved) {
			promoError = 'Invalid or expired partner code.';
			return;
		}
		activePromo = resolved;
		promoInput = '';
		showPromoInput = false;
	}

	function removePromo() {
		clearStoredPromoCode();
		activePromo = null;
		promoError = '';
	}

	async function buyDirect(tier: 'single' | 'pro' | 'studio', priceUsd: number) {
		checkoutBusyTier = tier;
		checkoutError = '';
		const finalCents = tierFinalCents(priceUsd);
		try {
			trackBeginCheckout(tier, finalCents / 100);
			const res = await fetch('/api/checkout', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					tier,
					promoCode: activePromo?.code,
					utm: { ...captureAttribution(), sessionId: getSessionId() }
				})
			});
			const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
			if (!res.ok || !data.url) {
				throw new Error(data.error ?? 'Could not start checkout. Please try again.');
			}
			window.location.assign(data.url);
		} catch (err) {
			checkoutError = (err as Error).message;
			checkoutBusyTier = null;
		}
	}

	let horizonYears = $state<1 | 2 | 3>(3);

	interface CompetitorRate {
		name: string;
		billingNote: string;
		annualCostUsd: number;
	}

	const COMPETITORS: CompetitorRate[] = [
		{ name: 'Chief Architect Premier', billingNote: '$199/mo subscription', annualCostUsd: 199 * 12 },
		{ name: 'AutoCAD LT', billingNote: '$515/yr subscription', annualCostUsd: 515 },
		{ name: 'SketchUp Pro', billingNote: '$399/yr subscription', annualCostUsd: 399 },
		{ name: 'RoomSketcher Pro', billingNote: '$24/mo subscription', annualCostUsd: 24 * 12 },
		{ name: 'Planner 5D Premium', billingNote: '$19.99/mo subscription', annualCostUsd: 19.99 * 12 }
	];

	const TRUEDRAFT_PRO_USD = 29;

	function fmtUsd(amount: number): string {
		const rounded = Math.round(amount * 100) / 100;
		const hasCents = Math.abs(rounded - Math.round(rounded)) > 0.001;
		return (
			'$' +
			rounded.toLocaleString('en-US', {
				minimumFractionDigits: hasCents ? 2 : 0,
				maximumFractionDigits: hasCents ? 2 : 0
			})
		);
	}

	let savingsRows = $derived(
		COMPETITORS.map((c) => {
			const total = c.annualCostUsd * horizonYears;
			const savings = Math.max(0, total - TRUEDRAFT_PRO_USD);
			return {
				...c,
				total,
				savings
			};
		})
	);

	interface MatrixRow {
		feature: string;
		free: string;
		single: string;
		pro: string;
		studio: string;
	}

	const FEATURE_MATRIX: MatrixRow[] = [
		{
			feature: 'Price & Billing',
			free: '$0 (No signup)',
			single: '$9 one-time',
			pro: '$29 one-time',
			studio: '$79 one-time'
		},
		{
			feature: 'Projects & Floor Plans',
			free: 'Unlimited drafts',
			single: '1 clean export pack',
			pro: 'Unlimited forever',
			studio: 'Unlimited (5 seats)'
		},
		{
			feature: '2D CAD Drafting & 3D Walkthrough',
			free: 'Included',
			single: 'Included',
			pro: 'Included',
			studio: 'Included'
		},
		{
			feature: '14 Architectural Starter Templates',
			free: 'Included',
			single: 'Included',
			pro: 'Included',
			studio: 'Included'
		},
		{
			feature: 'AutoCAD .DXF Import (up to 1,200 walls)',
			free: 'Included',
			single: 'Included',
			pro: 'Included',
			studio: 'Included'
		},
		{
			feature: 'Scaled Blueprint PDF (A1.0 + A2.0)',
			free: 'Watermarked proof',
			single: 'Clean 1-floor PDF',
			pro: 'Clean multi-story packet',
			studio: 'Clean multi-story + firm block'
		},
		{
			feature: 'Layered AutoCAD .DXF (AIA R12)',
			free: 'Preview in Studio',
			single: 'Clean .DXF export',
			pro: 'Unlimited .DXF exports',
			studio: 'Unlimited .DXF exports'
		},
		{
			feature: '3D .OBJ Mesh & Watertight .STL (3D Print)',
			free: 'Live 3D viewport',
			single: 'Clean .OBJ + .STL',
			pro: 'Stacked & Split-by-Floor .STL',
			studio: 'Stacked & Split-by-Floor .STL'
		},
		{
			feature: '4K PNG, Vector SVG & .CSV Material Takeoff',
			free: 'Live takeoff panel',
			single: 'Included',
			pro: 'Multi-floor combined CSV',
			studio: 'Multi-floor combined CSV'
		},
		{
			feature: 'AI Sketch & Photo-to-CAD Traces',
			free: '2 free / 24h',
			single: '5 traces',
			pro: '25 traces',
			studio: '500 traces (fair use)'
		},
		{
			feature: 'Custom Title Block & Commercial Rights',
			free: 'Personal drafting',
			single: 'Personal project',
			pro: 'Custom title block + commercial',
			studio: 'Firm branding + client deliverables'
		},
		{
			feature: 'License Recovery & Cloud Save',
			free: 'Local JSON backup',
			single: 'License key by email',
			pro: 'Cloud save + portable key',
			studio: '5 team seats + portable key'
		}
	];

	const FAQS = [
		{
			q: 'Are any TrueDraft CAD licenses recurring subscriptions?',
			a: 'No. Single Project Pack ($9), Pro Lifetime ($29), and Studio & Contractor ($79) are strictly one-time payments. Nothing auto-renews and no card is kept on file for future charges.'
		},
		{
			q: 'Can I draw and test my floor plan before paying?',
			a: 'Yes. Open the Studio with zero signup required, draft your walls and rooms in imperial or metric units, load any of the 14 starter templates, import an existing AutoCAD .DXF file, inspect the 3D cutaway and walkthrough, and download a watermarked proof PDF before deciding to unlock clean exports.'
		},
		{
			q: 'How does the 14-day refund guarantee work?',
			a: 'If your blueprints, AutoCAD .DXF files, or 3D exports do not fit your project, submit your checkout email on the Refunds page (/refunds) or email anders@truedraftcad.com within 14 days for a full refund to your original payment method.'
		},
		{
			q: 'What is the difference between Single Project Pack ($9) and Pro Lifetime ($29)?',
			a: 'Single Project Pack ($9) unlocks clean, unwatermarked PDF, AutoCAD .DXF, 3D .OBJ, watertight .STL, 4K PNG, SVG, and .CSV takeoff exports plus 5 AI sketch traces for one project. Pro Lifetime ($29) unlocks unlimited clean exports across unlimited single- and multi-story projects forever, Split-by-Floor 3D-print .STL plates, 25 AI traces, custom title blocks, cloud save, and commercial rights.'
		},
		{
			q: 'How do I recover my license key on another computer?',
			a: 'Visit /account and enter the email address you used at Stripe Checkout. You can view your portable license key, restore Pro or Studio access in any browser, and access your saved cloud projects.'
		}
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/pricing',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				description:
					'Open-source browser 2D/3D architectural floor plan CAD with one-time licensing: Free Studio ($0), Single Project Pack ($9), Pro Lifetime ($29), and Studio & Contractor ($79 for 5 seats).',
				offers: [
					{
						'@type': 'Offer',
						name: 'Free Studio',
						price: '0',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock',
						url: 'https://www.truedraftcad.com/studio'
					},
					{
						'@type': 'Offer',
						name: 'Single Project Pack',
						price: '9',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock',
						url: 'https://www.truedraftcad.com/pricing'
					},
					{
						'@type': 'Offer',
						name: 'Pro Lifetime',
						price: '29',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock',
						url: 'https://www.truedraftcad.com/pricing'
					},
					{
						'@type': 'Offer',
						name: 'Studio & Contractor (5 Seats)',
						price: '79',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock',
						url: 'https://www.truedraftcad.com/pricing'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: FAQS.map((item) => ({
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
	<title>Pricing: One-Time Floor Plan CAD Licenses (No Subscription) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Draft free in the browser with no signup, or unlock clean Blueprint PDF, AutoCAD .DXF, 3D .OBJ, and watertight .STL exports with one-time pricing: $9 Single Pack, $29 Pro Lifetime, or $79 Studio (5 seats)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/pricing" />
	<meta property="og:title" content="Pricing: One-Time Floor Plan CAD Licenses (No Subscription) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Draft free in the browser with no signup, or unlock clean Blueprint PDF, AutoCAD .DXF, 3D .OBJ, and watertight .STL exports with one-time pricing: $9 Single Pack, $29 Pro Lifetime, or $79 Studio (5 seats)."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/pricing" />
	<meta name="twitter:title" content="Pricing: One-Time Floor Plan CAD Licenses (No Subscription) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Draft free in the browser with no signup, or unlock clean Blueprint PDF, AutoCAD .DXF, 3D .OBJ, and watertight .STL exports with one-time pricing: $9 Single Pack, $29 Pro Lifetime, or $79 Studio (5 seats)."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader active="pricing" />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Simple One-Time Pricing. Zero Subscriptions.</h1>
			<p class="lead">
				Start drafting in the 2D/3D CAD Studio for free with zero account required. Upgrade once
				when you want clean, unwatermarked scaled Blueprint PDFs, AIA-layered AutoCAD
				<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>, and watertight 3D-print
				<span class="mono">.STL</span> exports.
			</p>
			<div class="hero-actions">
				<a href="/studio" class="btn btn-primary btn-lg">Try Free in Studio First (No Signup)</a>
				<a href="/account" class="btn btn-lg">Recover Existing License</a>
			</div>
		</section>

		{#if checkoutError}
			<div class="checkout-err" role="alert">{checkoutError}</div>
		{/if}

		{#if activePromo}
			<div class="promo-active-bar" role="status">
				<div>
					<strong>{activePromo.headline}</strong>
					<span class="mono promo-code-pill">{activePromo.code}</span>
					<span class="promo-applied-note">Applied automatically at checkout (and carried into Studio).</span>
				</div>
				<button type="button" class="promo-remove-btn" onclick={removePromo}>Remove</button>
			</div>
		{/if}

		<!-- 4-TIER PRICING GRID -->
		<section class="section">
			<div class="pricing-grid">
				<!-- Free Tier Card -->
				<div class="price-card">
					<div class="price-top">
						<div class="price-name-row">
							<h2>Free Studio</h2>
							<span class="badge mono">No Signup</span>
						</div>
						<div class="price-figure">
							<span class="amount">$0</span>
							<span class="cadence">forever</span>
						</div>
						<p class="price-summary">
							Full browser 2D/3D floor plan drafting, templates, and DXF import with zero account.
						</p>
					</div>

					<ul class="price-list">
						<li>Unlimited 2D drafting in imperial (ft-in) or metric (m/mm)</li>
						<li>All 14 architectural starter templates + live 3D walkthrough</li>
						<li>AutoCAD .DXF import (up to 1,200 walls) + 2 free AI traces / 24h</li>
						<li>Watermarked proof PDF, live material takeoff &amp; .json backups</li>
					</ul>

					<div class="price-actions">
						<a href="/studio" class="btn" style="width: 100%;">Try Free in Studio First</a>
						<span class="try-note">Opens immediately, no card required</span>
					</div>
				</div>

				<!-- Paid One-Time Tiers -->
				{#each PRICING_TIERS as tier}
					<div class="price-card" class:featured={tier.tier === 'pro'}>
						<div class="price-top">
							<div class="price-name-row">
								<h2>{tier.name}</h2>
								{#if tier.badge}
									<span class="badge mono" class:badge-featured={tier.tier === 'pro'}>
										{tier.badge}
									</span>
								{/if}
							</div>
							<div class="price-figure">
								{#if activePromo}
									<span class="amount">{formatUsdCents(tierFinalCents(tier.priceUsd))}</span>
									<span class="amount-regular mono">${tier.priceUsd}</span>
								{:else}
									<span class="amount">${tier.priceUsd}</span>
								{/if}
								<span class="cadence">one-time</span>
							</div>
							<p class="price-summary">{tier.summary}</p>
						</div>

						<ul class="price-list">
							{#each tier.features as feat}
								<li>{feat}</li>
							{/each}
						</ul>

						<div class="price-actions">
							<button
								type="button"
								class="btn {tier.tier === 'pro' ? 'btn-primary' : 'btn-dark'}"
								style="width: 100%;"
								disabled={checkoutBusyTier !== null}
								onclick={() => buyDirect(tier.tier, tier.priceUsd)}
							>
								{checkoutBusyTier === tier.tier
									? 'Opening Stripe Checkout...'
									: `Buy ${tier.tier === 'single' ? 'Single Pack' : tier.tier === 'pro' ? 'Pro Lifetime' : 'Studio'} - ${formatUsdCents(tierFinalCents(tier.priceUsd))}`}
							</button>
							<a href="/studio" class="try-link">Or try free in Studio first &rarr;</a>
						</div>
					</div>
				{/each}
			</div>

			<div class="guarantee-bar">
				<div>
					<strong>14-Day Easy Refund Guarantee:</strong> Not satisfied with your blueprints, DXF, or
					3D exports? Request a full refund in 30 seconds at
					<a href="/refunds" class="inline-link">/refunds</a>. Already purchased? Recover your key
					at <a href="/account" class="inline-link">/account</a>.
				</div>
				<div class="guarantee-right">
					<div class="mono guarantee-meta">Stripe Checkout · Instant Unlock · Zero Auto-Renewal</div>
					{#if !activePromo}
						{#if showPromoInput}
							<form class="promo-inline-form" onsubmit={applyPromoForm}>
								<input
									type="text"
									class="promo-input mono"
									placeholder="Partner code"
									bind:value={promoInput}
									aria-label="Partner promo code"
								/>
								<button type="submit" class="btn btn-sm">Apply</button>
							</form>
							{#if promoError}
								<div class="promo-err">{promoError}</div>
							{/if}
						{:else}
							<button
								type="button"
								class="promo-toggle-btn"
								onclick={() => {
									showPromoInput = true;
									promoError = '';
								}}
							>
								Have a partner code?
							</button>
						{/if}
					{/if}
				</div>
			</div>
		</section>

		<!-- MULTI-YEAR SUBSCRIPTION SAVINGS CALCULATOR -->
		<section class="section">
			<div class="calc-head">
				<div>
					<h2>Multi-Year Subscription Savings Calculator</h2>
					<p class="section-sub">
						Compare TrueDraft CAD Pro Lifetime (<span class="mono">$29</span> paid once) against
						recurring floor plan and CAD subscriptions over 1, 2, or 3 years.
					</p>
				</div>
				<div class="horizon-toggle" role="group" aria-label="Comparison horizon">
					<button
						type="button"
						class="toggle-btn"
						class:active={horizonYears === 1}
						onclick={() => (horizonYears = 1)}
					>
						1 Year
					</button>
					<button
						type="button"
						class="toggle-btn"
						class:active={horizonYears === 2}
						onclick={() => (horizonYears = 2)}
					>
						2 Years
					</button>
					<button
						type="button"
						class="toggle-btn"
						class:active={horizonYears === 3}
						onclick={() => (horizonYears = 3)}
					>
						3 Years
					</button>
				</div>
			</div>

			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Software</th>
							<th>Published Rate</th>
							<th>{horizonYears}-Year Total</th>
							<th>TrueDraft Pro Lifetime</th>
							<th>You Keep ({horizonYears} yr)</th>
						</tr>
					</thead>
					<tbody>
						{#each savingsRows as row}
							<tr>
								<td class="cell-strong">{row.name}</td>
								<td class="mono">{row.billingNote}</td>
								<td class="mono">{fmtUsd(row.total)}</td>
								<td class="mono cell-accent">$29 once</td>
								<td class="mono cell-savings">Save {fmtUsd(row.savings)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="calc-footnote">
				Competitor pricing reflects standard published list rates for comparison purposes. TrueDraft
				CAD is an open-source (AGPL-3.0) conceptual drafting studio; verify all dimensions on site
				before construction.
			</p>
		</section>

		<!-- FULL FEATURE MATRIX -->
		<section class="section">
			<h2>Full Plan Comparison</h2>
			<p class="section-sub">
				Every tier includes the same precision 2D/3D CAD engine. Paid licenses unlock clean
				unwatermarked exports, higher AI trace allowances, and commercial rights.
			</p>
			<div class="table-scroll">
				<table class="spec-table matrix-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th>Free Studio ($0)</th>
							<th>Single Pack ($9)</th>
							<th class="col-featured">Pro Lifetime ($29)</th>
							<th>Studio 5 Seats ($79)</th>
						</tr>
					</thead>
					<tbody>
						{#each FEATURE_MATRIX as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td>{row.free}</td>
								<td>{row.single}</td>
								<td class="col-featured">{row.pro}</td>
								<td>{row.studio}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Pricing &amp; Licensing FAQ</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- BOTTOM CTA -->
		<section class="bottom-cta">
			<div>
				<h2>Try the CAD Studio Free Before You Buy</h2>
				<p>
					Draft your rooms, test AutoCAD .DXF import, and walk through your plan in 3D right now
					with zero signup.
				</p>
			</div>
			<div class="bottom-cta-actions">
				<a href="/studio" class="btn btn-primary btn-lg">Launch Free CAD Studio</a>
				<a href="/templates" class="btn btn-lg">Browse 14 Templates</a>
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 44px 0 64px;
	}

	.hero {
		max-width: 780px;
		margin-bottom: 32px;
	}

	.hero h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.12;
		margin-bottom: 14px;
	}

	.lead {
		font-size: 16.5px;
		line-height: 1.6;
		color: var(--td-ink-secondary);
		margin: 0 0 22px;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}

	.checkout-err {
		margin-bottom: 18px;
		padding: 12px 14px;
		background: var(--td-danger-soft);
		border: 1px solid #fecaca;
		color: var(--td-danger);
		font-size: 14px;
		border-radius: var(--radius-md);
	}

	.section {
		margin-top: 48px;
	}

	.section h2 {
		font-size: clamp(22px, 2.6vw, 28px);
		margin-bottom: 8px;
	}

	.section-sub {
		color: var(--td-ink-secondary);
		margin: 0 0 20px;
		max-width: 720px;
		font-size: 15px;
	}

	.pricing-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
		align-items: stretch;
	}

	.price-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 22px 20px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 18px;
		min-width: 0;
	}

	.price-card.featured {
		border: 2px solid var(--td-accent);
		box-shadow: 0 8px 24px rgba(29, 78, 216, 0.08);
	}

	.price-name-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 10px;
	}

	.price-name-row h2 {
		font-size: 18px;
		margin: 0;
	}

	.badge {
		font-size: 11px;
		font-weight: 600;
		padding: 3px 7px;
		border-radius: var(--radius-sm);
		background: var(--td-surface-muted);
		color: var(--td-ink-secondary);
		border: 1px solid var(--td-line);
		white-space: nowrap;
	}

	.badge-featured {
		background: var(--td-accent-soft);
		color: var(--td-accent);
		border-color: var(--td-accent-border);
	}

	.price-figure {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin-bottom: 10px;
	}

	.amount {
		font-family: var(--font-display);
		font-size: 36px;
		font-weight: 700;
		line-height: 1;
		color: var(--td-ink);
	}

	.cadence {
		font-size: 13px;
		color: var(--td-ink-muted);
	}

	.price-summary {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.5;
	}

	.price-list {
		margin: 0;
		padding: 0 0 0 18px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 13.5px;
		color: var(--td-ink);
		flex: 1;
	}

	.price-list li {
		line-height: 1.45;
	}

	.price-actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
		align-items: center;
	}

	.try-link {
		font-size: 13px;
		color: var(--td-accent);
		font-weight: 500;
	}

	.try-link:hover {
		text-decoration: underline;
	}

	.try-note {
		font-size: 12.5px;
		color: var(--td-ink-muted);
	}

	.guarantee-bar {
		margin-top: 20px;
		padding: 16px 20px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		font-size: 14px;
	}

	.guarantee-meta {
		font-size: 12px;
		color: var(--td-ink-muted);
	}

	.guarantee-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 6px;
	}

	.amount-regular {
		font-size: 17px;
		color: var(--td-ink-muted);
		text-decoration: line-through;
	}

	.promo-active-bar {
		margin-bottom: 18px;
		padding: 12px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-success);
		border-left: 4px solid var(--td-success);
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		font-size: 14px;
	}

	.promo-code-pill {
		display: inline-block;
		margin: 0 8px;
		padding: 2px 7px;
		font-size: 12px;
		font-weight: 700;
		background: var(--td-bg);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		color: var(--td-ink);
	}

	.promo-applied-note {
		color: var(--td-ink-secondary);
		font-size: 13px;
	}

	.promo-remove-btn,
	.promo-toggle-btn {
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		font-size: 12.5px;
		color: var(--td-ink-muted);
		text-decoration: underline;
		cursor: pointer;
	}

	.promo-remove-btn:hover,
	.promo-toggle-btn:hover {
		color: var(--td-ink);
	}

	.promo-inline-form {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.promo-input {
		width: 136px;
		padding: 5px 8px;
		font-size: 12.5px;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		text-transform: uppercase;
	}

	.promo-err {
		font-size: 12px;
		color: var(--td-danger, #b42318);
	}

	.inline-link {
		color: var(--td-accent);
		font-weight: 600;
		text-decoration: underline;
	}

	.calc-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}

	.calc-head .section-sub {
		margin-bottom: 0;
	}

	.horizon-toggle {
		display: inline-flex;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		background: var(--td-surface);
		overflow: hidden;
	}

	.toggle-btn {
		padding: 8px 16px;
		font-size: 13.5px;
		font-weight: 600;
		border: none;
		border-right: 1px solid var(--td-line);
		background: transparent;
		color: var(--td-ink-secondary);
		cursor: pointer;
	}

	.toggle-btn:last-child {
		border-right: none;
	}

	.toggle-btn.active {
		background: var(--td-accent);
		color: #ffffff;
	}

	.table-scroll {
		width: 100%;
		overflow-x: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		min-width: 620px;
	}

	.spec-table th,
	.spec-table td {
		padding: 12px 14px;
		text-align: left;
		border-bottom: 1px solid var(--td-line);
		vertical-align: top;
	}

	.spec-table thead th {
		background: var(--td-bg);
		font-weight: 600;
		font-size: 13px;
		color: var(--td-ink);
	}

	.spec-table tbody tr:last-child td {
		border-bottom: none;
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.cell-accent {
		color: var(--td-accent);
		font-weight: 600;
	}

	.cell-savings {
		color: var(--td-success);
		font-weight: 700;
	}

	.col-featured {
		background: var(--td-accent-soft);
	}

	.calc-footnote {
		margin: 10px 0 0;
		font-size: 12.5px;
		color: var(--td-ink-muted);
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		margin-top: 16px;
	}

	.faq-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
		min-width: 0;
	}

	.faq-card h3 {
		font-size: 16px;
		margin-bottom: 8px;
	}

	.faq-card p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.bottom-cta {
		margin-top: 48px;
		padding: 28px 24px;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
	}

	.bottom-cta h2 {
		font-size: 22px;
		margin-bottom: 6px;
	}

	.bottom-cta p {
		margin: 0;
		color: var(--td-ink-secondary);
		font-size: 14.5px;
	}

	.bottom-cta-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	@media (max-width: 1060px) {
		.pricing-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 680px) {
		.pricing-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
