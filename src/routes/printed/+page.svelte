<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { formatUsdCents } from '#lib/promo.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	function safeTrackingHref(raw: string | null): string | null {
		if (!raw) return null;
		try {
			const u = new URL(raw);
			return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
		} catch {
			return null;
		}
	}

	function formatStatus(status: string): string {
		switch (status) {
			case 'completed':
			case 'accepted':
				return 'Order Confirmed';
			case 'in_production':
				return 'In Production';
			case 'shipped':
				return 'Shipped';
			case 'delivered':
				return 'Delivered';
			case 'cancelled':
				return 'Cancelled';
			case 'refunded':
				return 'Refunded';
			case 'expired':
				return 'Checkout Expired';
			default:
				return 'Checkout Started';
		}
	}
</script>

<svelte:head>
	<title>3D-Printed Scale Model Order | TrueDraft CAD</title>
	<meta name="robots" content="noindex, nofollow" />
	<meta
		name="description"
		content="Confirmation and fulfillment status for your 3D-printed architectural scale model ordered through Printlooper."
	/>
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container narrow">
		<div class="card">
			<h1>Thank you for your 3D print order</h1>
			<p class="lead">
				Your architectural scale model order is handled, printed, and shipped by Printlooper.
				Order confirmation emails, shipping updates, and receipts come directly from Printlooper.
			</p>

			{#if data.order}
				<div class="status-grid">
					<div class="row">
						<span class="k">Status</span>
						<span class="v mono">{formatStatus(data.order.status)}</span>
					</div>
					{#if data.order.planName}
						<div class="row">
							<span class="k">Floor Plan</span>
							<span class="v">{data.order.planName}</span>
						</div>
					{/if}
					{#if data.order.scaleDenominator}
						<div class="row">
							<span class="k">Architectural Scale</span>
							<span class="v mono">1:{data.order.scaleDenominator}</span>
						</div>
					{/if}
					{#if data.order.material}
						<div class="row">
							<span class="k">Material &amp; Strength</span>
							<span class="v">
								{data.order.material}{#if data.order.strength} ({data.order.strength}){/if}
							</span>
						</div>
					{/if}
					<div class="row">
						<span class="k">Quantity</span>
						<span class="v mono">{data.order.quantity}</span>
					</div>
					{#if data.order.supplierName}
						<div class="row">
							<span class="k">US Print Shop</span>
							<span class="v">{data.order.supplierName}</span>
						</div>
					{/if}
					{#if data.order.totalCents !== null}
						<div class="row">
							<span class="k">Order Total</span>
							<span class="v mono">{formatUsdCents(data.order.totalCents)}</span>
						</div>
					{/if}
					{#if data.order.trackingNumber}
						{@const safeHref = safeTrackingHref(data.order.trackingUrl)}
						<div class="row">
							<span class="k">Shipping Tracking</span>
							<span class="v mono">
								{#if safeHref}
									<a
										href={safeHref}
										target="_blank"
										rel="noopener noreferrer"
										class="link"
									>
										{data.order.carrier ? `${data.order.carrier} ` : ''}{data.order.trackingNumber}
									</a>
								{:else}
									{data.order.carrier ? `${data.order.carrier} ` : ''}{data.order.trackingNumber}
								{/if}
							</span>
						</div>
					{/if}
					<div class="row">
						<span class="k">Checkout Reference</span>
						<span class="v mono">{data.order.checkoutId}</span>
					</div>
				</div>
			{:else}
				<div class="notice">
					Printlooper emails your receipt and tracking updates as soon as payment is confirmed and your scale model enters production.
				</div>
			{/if}

			<div class="actions">
				<a href="/studio" class="btn btn-primary">Return to TrueDraft Studio</a>
				<a href="/floor-plan-to-stl" class="btn">3D Print Scale Guide</a>
			</div>

			<p class="fine">
				Need to change your shipping address or check a print refund? Contact Printlooper support via the link in your Printlooper order email. For floor plan CAD help, email
				<a href="mailto:anders@truedraftcad.com" class="link">anders@truedraftcad.com</a>.
			</p>
		</div>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 56px 0 80px;
	}

	.narrow {
		max-width: 680px;
	}

	.card {
		background: #ffffff;
		border: 1px solid #dcdfe4;
		border-radius: 4px;
		padding: 28px;
	}

	h1 {
		margin: 0 0 10px;
		font-size: 28px;
		letter-spacing: -0.025em;
	}

	.lead {
		margin: 0 0 24px;
		font-size: 15px;
		line-height: 1.55;
		color: #525b66;
	}

	.status-grid {
		border-top: 1px solid #dcdfe4;
		border-bottom: 1px solid #dcdfe4;
		margin-bottom: 24px;
	}

	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		padding: 10px 0;
		border-top: 1px solid #eef0f3;
		font-size: 14px;
	}

	.row:first-child {
		border-top: 0;
	}

	.k {
		color: #525b66;
	}

	.v {
		color: #111418;
		font-weight: 500;
		text-align: right;
	}

	.notice {
		padding: 14px 16px;
		background: #f7f7f5;
		border: 1px solid #dcdfe4;
		border-radius: 3px;
		font-size: 14px;
		color: #111418;
		margin-bottom: 24px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 20px;
	}

	.fine {
		margin: 0;
		font-size: 12.5px;
		line-height: 1.55;
		color: #525b66;
	}

	.link {
		color: #1d4ed8;
		text-decoration: underline;
	}
</style>
