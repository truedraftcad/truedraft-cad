<script lang="ts">
	import { trackEvent } from '#lib/analytics.js';

	export type PrintMyPlansVariant = 'barndominium' | 'blueprint-maker';

	interface Props {
		variant?: PrintMyPlansVariant;
	}

	let { variant = 'blueprint-maker' }: Props = $props();

	const PRINT_MY_PLANS_URL = 'https://printmyplans.com/order/?promo=TRUEDRAFT5';

	interface VariantConfig {
		heading: string;
		lead: string;
		ctaLabel: string;
		sheetCaption: string;
	}

	const CONFIGS: Record<PrintMyPlansVariant, VariantConfig> = {
		barndominium: {
			heading: 'Need Full-Size 24" x 36" Arch D Prints of Your Barndominium Plan?',
			lead: 'After exporting your true-scale 1/4" = 1\'-0" Arch D vector PDF from TrueDraft CAD, our US printing partner Print My Plans plots crisp full-size bond sheets (17" x 22" up to 36" x 48") at a flat $1.95 per sheet in black & white or $3.75 in color, without local copy-shop scaling errors. Orders placed by 3 PM ET ship the same business day.',
			ctaLabel: 'Print Full-Size Arch D Copies (5% Off) →',
			sheetCaption: '24" x 36" Arch D bond print spec · $1.95 B&W / $3.75 color'
		},
		'blueprint-maker': {
			heading: 'Need Full-Size 24" x 36" Bond Blueprint Prints Shipped to Your Job Site?',
			lead: 'TrueDraft CAD exports deterministic true-scale Arch D (24" x 36") vector blueprint PDFs and A2.0 schedules ready for wide-format plotting. Upload your exported PDF to our US printing partner Print My Plans for flat-rate large-format sheets ($1.95/sheet black & white, $3.75/sheet color across 17" x 22" to 36" x 48"), with same-day shipping on orders placed by 3 PM ET.',
			ctaLabel: 'Order 24" x 36" Blueprint Prints (5% Off) →',
			sheetCaption: 'True-scale wide-format bond sheets · Same-day US shipping by 3 PM ET'
		}
	};

	const cfg = $derived(CONFIGS[variant]);

	function handlePartnerClick() {
		trackEvent('partner_click', {
			meta: { partner: 'print_my_plans', placement: variant }
		});
	}
</script>

<section class="pmp-section" aria-label="Large-format blueprint printing partner">
	<div class="pmp-card">
		<figure class="pmp-media">
			<svg
				viewBox="0 0 280 200"
				class="pmp-svg"
				role="img"
				aria-label="Full-size 24 by 36 inch Arch D architectural blueprint sheet specification diagram"
			>
				<rect x="0" y="0" width="280" height="200" fill="#F7F7F5" />
				<!-- Subtle drafting grid -->
				<g stroke="#E6E8EC" stroke-width="0.75">
					<line x1="20" y1="0" x2="20" y2="200" />
					<line x1="60" y1="0" x2="60" y2="200" />
					<line x1="100" y1="0" x2="100" y2="200" />
					<line x1="140" y1="0" x2="140" y2="200" />
					<line x1="180" y1="0" x2="180" y2="200" />
					<line x1="220" y1="0" x2="220" y2="200" />
					<line x1="260" y1="0" x2="260" y2="200" />
					<line x1="0" y1="40" x2="280" y2="40" />
					<line x1="0" y1="80" x2="280" y2="80" />
					<line x1="0" y1="120" x2="280" y2="120" />
					<line x1="0" y1="160" x2="280" y2="160" />
				</g>

				<!-- Stacked secondary sheet shadow (Sheet A2.0) -->
				<rect x="44" y="34" width="202" height="134" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />

				<!-- Primary Arch D Sheet (Sheet A1.0) -->
				<rect x="36" y="26" width="202" height="134" fill="#FFFFFF" stroke="#111418" stroke-width="1.3" />
				<rect x="42" y="32" width="190" height="122" fill="none" stroke="#111418" stroke-width="0.8" />

				<!-- Title block strip on right side of Arch D sheet -->
				<rect x="198" y="32" width="34" height="122" fill="#F7F7F5" stroke="#111418" stroke-width="0.8" />
				<line x1="198" y1="112" x2="232" y2="112" stroke="#111418" stroke-width="0.8" />
				<line x1="198" y1="134" x2="232" y2="134" stroke="#111418" stroke-width="0.8" />
				<text
					x="215"
					y="126"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8.5"
					font-weight="700"
					fill="#111418"
				>
					A1.0
				</text>
				<text
					x="215"
					y="146"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="6.5"
					fill="#1D4ED8"
				>
					ARCH D
				</text>

				<!-- Crisp schematic floor plan inside Arch D drawing field -->
				<g stroke="#111418" fill="none" stroke-width="1.6">
					<rect x="60" y="50" width="120" height="84" />
					<line x1="118" y1="50" x2="118" y2="134" stroke-width="1.2" />
					<line x1="60" y1="92" x2="118" y2="92" stroke-width="1.2" />
					<line x1="118" y1="100" x2="180" y2="100" stroke-width="1.2" />
				</g>
				<!-- Shop / living zone accent tint -->
				<rect x="119" y="51" width="60" height="48" fill="#EFF6FF" opacity="0.8" />
				<text
					x="149"
					y="78"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="7"
					font-weight="700"
					fill="#1D4ED8"
				>
					1/4&quot; = 1&#39;-0&quot;
				</text>
				<text
					x="89"
					y="74"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="6.5"
					fill="#525B66"
				>
					PLAN
				</text>
				<text
					x="89"
					y="116"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="6.5"
					fill="#525B66"
				>
					20 LB BOND
				</text>

				<!-- Top width dimension line: 36" -->
				<g stroke="#1D4ED8" stroke-width="1">
					<line x1="36" y1="15" x2="238" y2="15" />
					<line x1="36" y1="11" x2="36" y2="21" />
					<line x1="238" y1="11" x2="238" y2="21" />
				</g>
				<rect x="118" y="8" width="38" height="13" fill="#F7F7F5" />
				<text
					x="137"
					y="17.5"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8.5"
					font-weight="700"
					fill="#1D4ED8"
				>
					36&quot; W
				</text>

				<!-- Left height dimension line: 24" -->
				<g stroke="#1D4ED8" stroke-width="1">
					<line x1="22" y1="26" x2="22" y2="160" />
					<line x1="18" y1="26" x2="28" y2="26" />
					<line x1="18" y1="160" x2="28" y2="160" />
				</g>
				<rect x="6" y="85" width="30" height="15" fill="#F7F7F5" />
				<text
					x="21"
					y="95.5"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8"
					font-weight="700"
					fill="#1D4ED8"
				>
					24&quot; H
				</text>

				<!-- Bottom callout bar -->
				<text
					x="140"
					y="186"
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8.5"
					font-weight="600"
					fill="#111418"
				>
					PRINT MY PLANS · $1.95 B&amp;W · $3.75 COLOR
				</text>
			</svg>
			<figcaption>{cfg.sheetCaption}</figcaption>
		</figure>

		<div class="pmp-copy">
			<h2>{cfg.heading}</h2>
			<p>{cfg.lead}</p>
			<p class="pmp-offer">
				Your 5% partner discount code <strong class="mono">TRUEDRAFT5</strong> applies
				automatically through the link below.
			</p>
			<div class="pmp-actions">
				<a
					href={PRINT_MY_PLANS_URL}
					target="_blank"
					rel="sponsored noopener noreferrer"
					class="btn"
					onclick={handlePartnerClick}
				>
					{cfg.ctaLabel}
				</a>
				<span class="pmp-disclosure">Partner link · Referral partnership</span>
			</div>
		</div>
	</div>
</section>

<style>
	.pmp-section {
		margin-top: 20px;
	}

	.pmp-card {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr);
		gap: 24px;
		align-items: center;
		padding: 22px 24px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.pmp-media {
		margin: 0;
	}

	.pmp-svg {
		width: 100%;
		height: auto;
		display: block;
		border-radius: 4px;
		border: 1px solid var(--td-line);
		background: #f7f7f5;
	}

	.pmp-media figcaption {
		margin-top: 6px;
		font-size: 11px;
		line-height: 1.35;
		color: var(--td-ink-muted);
		text-align: center;
	}

	.pmp-copy h2 {
		font-size: 19px;
		line-height: 1.3;
		margin: 0 0 8px;
		color: var(--td-ink);
	}

	.pmp-copy p {
		margin: 0 0 10px;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.pmp-offer {
		font-size: 13.5px;
	}

	.pmp-actions {
		display: flex;
		align-items: center;
		gap: 14px;
		flex-wrap: wrap;
		margin-top: 14px;
	}

	.pmp-disclosure {
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	@media (max-width: 760px) {
		.pmp-card {
			grid-template-columns: 1fr;
			padding: 18px;
		}
	}
</style>
