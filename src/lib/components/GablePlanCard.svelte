<script lang="ts">
	export type GablePlanVariant = 'adu' | 'garage-adu' | 'addition' | 'pdf-3d';

	interface Props {
		variant?: GablePlanVariant;
	}

	let { variant = 'adu' }: Props = $props();

	interface VariantConfig {
		heading: string;
		lead: string;
		ctaLabel: string;
		href: string;
	}

	const CONFIGS: Record<GablePlanVariant, VariantConfig> = {
		adu: {
			heading: 'Want a Photorealistic Furnished 3D Cutaway of Your ADU Floor Plan?',
			lead: 'Once your scaled 2D ADU blueprint PDF is exported from TrueDraft CAD, our partner GablePlan transforms your 2D floor plan PDF into photorealistic furnished 3D cutaways and 24mm eye-level interior renders across five finish palettes right in your browser — starting with 2 free previews, no signup required.',
			ctaLabel: 'Preview Your ADU in 3D on GablePlan →',
			href: 'https://www.gableplan.com/adu-floor-plan-3d?utm_source=partner&utm_campaign=truedraft'
		},
		'garage-adu': {
			heading: 'See Your Garage Conversion ADU as a Photorealistic Furnished 3D Cutaway',
			lead: 'After drafting your scaled 20×22 or 24×24 garage ADU blueprint PDF in TrueDraft CAD, our partner GablePlan converts any 2D floor plan PDF into photorealistic furnished 3D cutaways and 24mm eye-level interior views across five finish palettes in the browser — starting with 2 free previews, no signup required.',
			ctaLabel: 'Preview Your Garage ADU in 3D on GablePlan →',
			href: 'https://www.gableplan.com/adu-floor-plan-3d?utm_source=partner&utm_campaign=truedraft'
		},
		addition: {
			heading: 'Need a Photorealistic Furnished 3D Cutaway of Your Home Addition?',
			lead: 'Once your scaled home addition blueprint PDF is exported from TrueDraft CAD, our partner GablePlan turns your 2D floor plan PDF into photorealistic furnished 3D cutaways and 24mm eye-level interior renders across five finish palettes right in your browser — starting with 2 free previews, no signup required.',
			ctaLabel: 'Preview Your Addition in 3D on GablePlan →',
			href: 'https://www.gableplan.com/home-addition-floor-plan-3d?utm_source=partner&utm_campaign=truedraft'
		},
		'pdf-3d': {
			heading: 'Need Photorealistic Furnished Interior Renders?',
			lead: 'TrueDraft CAD gives you an instant architectural WebGL 3D cutaway, walkthrough, .OBJ mesh, and watertight .STL model. If you also want photorealistic furnished 3D cutaways and 24mm eye-level interior renders across five finish palettes from your exported 2D floor plan PDF, our partner GablePlan renders them in your browser starting with 2 free previews, no signup required.',
			ctaLabel: 'Preview Photorealistic 3D on GablePlan →',
			href: 'https://www.gableplan.com/?utm_source=partner&utm_campaign=truedraft'
		}
	};

	const cfg = $derived(CONFIGS[variant]);
</script>

<section class="gable-section" aria-label="Companion photorealistic 3D rendering partner">
	<div class="gable-card">
		<figure class="gable-media">
			<img
				src="/gableplan-craftsman-cutaway.webp"
				alt="Photorealistic 3D cutaway rendered by GablePlan directly from TrueDraft CAD's Sheet A1.1 floor plan PDF"
				width="760"
				height="570"
				loading="lazy"
			/>
			<figcaption>Rendered by GablePlan from TrueDraft CAD Sheet A1.1 PDF</figcaption>
		</figure>

		<div class="gable-copy">
			<h2>{cfg.heading}</h2>
			<p>{cfg.lead}</p>
			<p class="gable-offer">
				Enter code <strong>TRUEDRAFT</strong> at checkout for 10% off (e.g.
				<strong>$35.10</strong> for a one-time Project Pass).
			</p>
			<div class="gable-actions">
				<a href={cfg.href} target="_blank" rel="noopener noreferrer" class="btn">
					{cfg.ctaLabel}
				</a>
				<span class="gable-disclosure">Partner link · Referral partnership</span>
			</div>
		</div>
	</div>
</section>

<style>
	.gable-section {
		margin-top: 20px;
	}

	.gable-card {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr);
		gap: 24px;
		align-items: center;
		padding: 22px 24px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.gable-media {
		margin: 0;
	}

	.gable-media img {
		width: 100%;
		height: auto;
		display: block;
		border-radius: 4px;
		border: 1px solid var(--td-line);
	}

	.gable-media figcaption {
		margin-top: 6px;
		font-size: 11px;
		line-height: 1.35;
		color: var(--td-ink-muted);
		text-align: center;
	}

	.gable-copy h2 {
		font-size: 19px;
		line-height: 1.3;
		margin: 0 0 8px;
		color: var(--td-ink);
	}

	.gable-copy p {
		margin: 0 0 10px;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.gable-offer {
		font-size: 13.5px;
	}

	.gable-actions {
		display: flex;
		align-items: center;
		gap: 14px;
		flex-wrap: wrap;
		margin-top: 14px;
	}

	.gable-disclosure {
		font-size: 12px;
		color: var(--td-ink-muted);
	}

	@media (max-width: 780px) {
		.gable-card {
			grid-template-columns: 1fr;
			padding: 18px;
		}
	}
</style>
