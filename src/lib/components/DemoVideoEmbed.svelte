<script lang="ts">
	interface Props {
		heading?: string;
		subheading?: string;
	}

	let {
		heading = 'Watch: Floor Plan to 3D-Print .STL & AutoCAD .DXF in 35 seconds',
		subheading = 'See a multi-story floor plan edited in TrueDraft CAD, inspected in 3D cutaway, and exported to watertight FDM .STL and AIA-layered AutoCAD R12 .DXF with zero subscription.'
	}: Props = $props();

	let playing = $state(false);

	const VIDEO_SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'VideoObject',
		name: 'Floor Plan to 3D-Print .STL & AutoCAD .DXF | Free Browser CAD (No Subscription)',
		description:
			'35-second walkthrough showing TrueDraft CAD converting a 2D/3D architectural floor plan into a watertight 3D-print .STL model (1:50 to 1:200, Split-by-Floor) and an AIA-layered AutoCAD R12 .DXF file in the browser with no subscription.',
		thumbnailUrl: 'https://www.truedraftcad.com/demo-stl-dxf-poster.jpg',
		uploadDate: '2026-12-02T16:26:00Z',
		duration: 'PT35S',
		contentUrl: 'https://youtu.be/OVR4Bs4YrZY',
		embedUrl: 'https://www.youtube-nocookie.com/embed/OVR4Bs4YrZY'
	}).replace(/</g, '\\u003c');
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${VIDEO_SCHEMA_JSON}</script>`}
</svelte:head>

<div class="demo-video-block">
	<div class="demo-video-head">
		<h2>{heading}</h2>
		{#if subheading}
			<p class="demo-video-sub">{subheading}</p>
		{/if}
	</div>

	<div class="demo-video-frame">
		<div class="demo-video-stage">
			{#if playing}
				<iframe
					class="demo-video-iframe"
					src="https://www.youtube-nocookie.com/embed/OVR4Bs4YrZY?autoplay=1&rel=0"
					title="Floor Plan to 3D-Print .STL & AutoCAD .DXF | TrueDraft CAD"
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
					allowfullscreen
				></iframe>
			{:else}
				<button
					type="button"
					class="demo-video-facade"
					onclick={() => (playing = true)}
					aria-label="Play video: Floor Plan to 3D-Print .STL and AutoCAD .DXF in 35 seconds"
				>
					<img
						src="/demo-stl-dxf-poster.jpg"
						alt="TrueDraft CAD demo preview: Floor Plan to 3D-Print .STL and AutoCAD .DXF"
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
					<span class="demo-video-duration mono" aria-hidden="true">0:35</span>
				</button>
			{/if}
		</div>
		<div class="demo-video-caption-bar">
			<span class="demo-video-caption">
				Watch: Floor Plan to 3D-Print .STL &amp; AutoCAD .DXF in 35 seconds
			</span>
			<span class="demo-video-meta mono">1280×720 · 0:35 · Click to play</span>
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
