<script lang="ts">
	type VideoVariant = 'stl-dxf' | 'barndo-adu' | 'sketch-dxf-3d';

	interface VideoPreset {
		videoId: string;
		poster: string;
		posterAlt: string;
		durationLabel: string;
		durationIso: string;
		uploadDate: string;
		schemaName: string;
		schemaDescription: string;
		defaultHeading: string;
		defaultSubheading: string;
		caption: string;
		iframeTitle: string;
	}

	const VIDEO_PRESETS: Record<VideoVariant, VideoPreset> = {
		'stl-dxf': {
			videoId: 'OVR4Bs4YrZY',
			poster: '/demo-stl-dxf-poster.jpg',
			posterAlt: 'TrueDraft CAD demo preview: Floor Plan to 3D-Print .STL and AutoCAD .DXF',
			durationLabel: '0:35',
			durationIso: 'PT35S',
			uploadDate: '2026-12-02T16:26:00Z',
			schemaName: 'Floor Plan to 3D-Print .STL & AutoCAD .DXF | Free Browser CAD (No Subscription)',
			schemaDescription:
				'35-second walkthrough showing TrueDraft CAD converting a 2D/3D architectural floor plan into a watertight 3D-print .STL model (1:50 to 1:200, Split-by-Floor) and an AIA-layered AutoCAD R12 .DXF file in the browser with no subscription.',
			defaultHeading: 'Watch: Floor Plan to 3D-Print .STL & AutoCAD .DXF in 35 seconds',
			defaultSubheading:
				'See a multi-story floor plan edited in TrueDraft CAD, inspected in 3D cutaway, and exported to watertight FDM .STL and AIA-layered AutoCAD R12 .DXF with zero subscription.',
			caption: 'Watch: Floor Plan to 3D-Print .STL & AutoCAD .DXF in 35 seconds',
			iframeTitle: 'Floor Plan to 3D-Print .STL & AutoCAD .DXF | TrueDraft CAD'
		},
		'barndo-adu': {
			videoId: 'XpJcYWnkOZw',
			poster: '/demo-barndo-adu-poster.jpg',
			posterAlt: 'TrueDraft CAD 60x40 Barndominium and Backyard ADU 2D and 3D cutaway demo preview',
			durationLabel: '0:38',
			durationIso: 'PT38S',
			uploadDate: '2026-12-03T19:15:00Z',
			schemaName: '60x40 Barndominium & Backyard ADU Floor Plan Maker in 3D (Browser CAD, No Subscription)',
			schemaDescription:
				'38-second walkthrough showing TrueDraft CAD editing a 60x40 3-bedroom barndominium with a 960 sq ft high-bay shop and a 960 sq ft 2-bedroom backyard ADU in 2D and live 3D cutaway, then exporting scaled Blueprint PDFs, AutoCAD .DXF, 3D .OBJ, and watertight .STL scale models.',
			defaultHeading: 'Watch: 60x40 Barndominium & Backyard ADU Floor Plan in 2D and 3D (38 seconds)',
			defaultSubheading:
				'See a 60x40 3-bedroom barndominium and a 960 sq ft 2-bedroom backyard ADU edited in browser CAD, inspected in live 3D cutaway, and exported to scaled Blueprint PDF, AutoCAD .DXF, and watertight .STL.',
			caption: 'Watch: 60x40 Barndominium & Backyard ADU in 2D & Live 3D Cutaway (38s)',
			iframeTitle: '60x40 Barndominium & Backyard ADU Floor Plan Maker in 3D | TrueDraft CAD'
		},
		'sketch-dxf-3d': {
			videoId: 'N8re7-DuOVw',
			poster: '/demo-sketch-dxf-3d-poster.jpg',
			posterAlt: 'TrueDraft CAD demo preview: Sketch or PDF Floor Plan to AutoCAD .DXF and Live 3D',
			durationLabel: '0:40',
			durationIso: 'PT40S',
			uploadDate: '2026-12-04T09:15:00Z',
			schemaName: 'Convert Sketch or PDF Floor Plan to AutoCAD .DXF & Live 3D (Browser CAD, No Subscription)',
			schemaDescription:
				'40-second walkthrough showing TrueDraft CAD converting a hand-drawn floor plan sketch or PDF blueprint into editable vector walls, live 3D cutaway and walkthrough, and AIA-layered AutoCAD R12 .DXF plus scaled vector Blueprint PDF directly in the browser with no subscription.',
			defaultHeading: 'Watch: Sketch or PDF Floor Plan to AutoCAD .DXF & Live 3D in 40 seconds',
			defaultSubheading:
				'See a scanned floor plan traced into parametric walls in the browser, inspected in live 3D cutaway, and exported to AIA-layered AutoCAD R12 .DXF and scaled vector Blueprint PDF.',
			caption: 'Watch: Sketch or PDF Floor Plan to AutoCAD .DXF & Live 3D (40s)',
			iframeTitle: 'Convert Sketch or PDF Floor Plan to AutoCAD .DXF & Live 3D | TrueDraft CAD'
		}
	};

	interface Props {
		variant?: VideoVariant;
		heading?: string;
		subheading?: string;
	}

	let { variant = 'stl-dxf', heading, subheading }: Props = $props();

	let playing = $state(false);
	let preset = $derived(VIDEO_PRESETS[variant]);
	let resolvedHeading = $derived(heading ?? preset.defaultHeading);
	let resolvedSubheading = $derived(subheading ?? preset.defaultSubheading);

	let videoSchemaJson = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'VideoObject',
			name: preset.schemaName,
			description: preset.schemaDescription,
			thumbnailUrl: `https://www.truedraftcad.com${preset.poster}`,
			uploadDate: preset.uploadDate,
			duration: preset.durationIso,
			contentUrl: `https://youtu.be/${preset.videoId}`,
			embedUrl: `https://www.youtube-nocookie.com/embed/${preset.videoId}`
		}).replace(/</g, '\\u003c')
	);
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${videoSchemaJson}</script>`}
</svelte:head>

<div class="demo-video-block">
	<div class="demo-video-head">
		<h2>{resolvedHeading}</h2>
		{#if resolvedSubheading}
			<p class="demo-video-sub">{resolvedSubheading}</p>
		{/if}
	</div>

	<div class="demo-video-frame">
		<div class="demo-video-stage">
			{#if playing}
				<iframe
					class="demo-video-iframe"
					src={`https://www.youtube-nocookie.com/embed/${preset.videoId}?autoplay=1&rel=0`}
					title={preset.iframeTitle}
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
					allowfullscreen
				></iframe>
			{:else}
				<button
					type="button"
					class="demo-video-facade"
					onclick={() => (playing = true)}
					aria-label={`Play video: ${preset.caption}`}
				>
					<img
						src={preset.poster}
						alt={preset.posterAlt}
						width="1280"
						height="720"
						loading="lazy"
						decoding="async"
						class="demo-video-poster"
					/>
					<span class="demo-video-scrim" aria-hidden="true"></span>
					<span class="demo-video-play" aria-hidden="true">
						<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
							<path d="M8 5.5V18.5L19 12L8 5.5Z" fill="currentColor" />
						</svg>
					</span>
					<span class="demo-video-duration mono" aria-hidden="true">{preset.durationLabel}</span>
				</button>
			{/if}
		</div>
		<div class="demo-video-caption-bar">
			<span class="demo-video-caption">
				{preset.caption}
			</span>
			<span class="demo-video-meta mono">1280×720 · {preset.durationLabel} · Click to play</span>
		</div>
	</div>
</div>

<style>
	.demo-video-block {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.demo-video-head h2 {
		font-size: clamp(20px, 2.5vw, 26px);
		margin: 0 0 8px;
		line-height: 1.2;
	}

	.demo-video-sub {
		margin: 0;
		font-size: 14.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		line-height: 1.6;
	}

	.demo-video-frame {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		overflow: hidden;
	}

	.demo-video-stage {
		position: relative;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111418;
	}

	.demo-video-iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		display: block;
	}

	.demo-video-facade {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: #111418;
		cursor: pointer;
		text-align: left;
		overflow: hidden;
	}

	.demo-video-poster {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 200ms ease;
	}

	.demo-video-facade:hover .demo-video-poster {
		transform: scale(1.01);
	}

	.demo-video-scrim {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to top,
			rgba(17, 20, 24, 0.36) 0%,
			rgba(17, 20, 24, 0.12) 45%,
			rgba(17, 20, 24, 0.08) 100%
		);
		transition: background 150ms ease;
	}

	.demo-video-facade:hover .demo-video-scrim {
		background: linear-gradient(
			to top,
			rgba(17, 20, 24, 0.44) 0%,
			rgba(17, 20, 24, 0.18) 45%,
			rgba(17, 20, 24, 0.12) 100%
		);
	}

	.demo-video-play {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 68px;
		height: 68px;
		border-radius: var(--radius-sm);
		background: var(--td-accent);
		color: #ffffff;
		border: 1px solid rgba(255, 255, 255, 0.28);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 12px 30px rgba(17, 20, 24, 0.32);
		transition: background 150ms ease, transform 150ms ease;
	}

	.demo-video-facade:hover .demo-video-play,
	.demo-video-facade:focus-visible .demo-video-play {
		background: var(--td-accent-hover);
		transform: translate(-50%, -50%) scale(1.04);
	}

	.demo-video-facade:focus-visible {
		outline: 2px solid var(--td-accent);
		outline-offset: -2px;
	}

	.demo-video-duration {
		position: absolute;
		right: 14px;
		bottom: 14px;
		padding: 4px 8px;
		font-size: 12px;
		font-weight: 600;
		color: #ffffff;
		background: rgba(17, 20, 24, 0.86);
		border: 1px solid rgba(255, 255, 255, 0.18);
		border-radius: var(--radius-sm);
	}

	.demo-video-caption-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		padding: 12px 16px;
		border-top: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.demo-video-caption {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.demo-video-meta {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	@media (max-width: 560px) {
		.demo-video-play {
			width: 54px;
			height: 54px;
		}
		.demo-video-caption-bar {
			padding: 10px 12px;
		}
	}
</style>
