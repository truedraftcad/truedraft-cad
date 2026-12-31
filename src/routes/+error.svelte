<script lang="ts">
	import { page } from '$app/state';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';

	const status = $derived(page.status || 500);
	const isNotFound = $derived(status === 404);
	const detailMessage = $derived.by(() => {
		const raw = page.error?.message?.trim() ?? '';
		if (!raw || raw.toLowerCase() === 'not found') return '';
		return raw;
	});

	const DESTINATIONS = [
		{
			href: '/studio',
			path: '/studio',
			title: '2D/3D Floor Plan CAD Studio',
			desc: 'Open the 2D/3D Floor Plan CAD Studio in your browser with zero signup.'
		},
		{
			href: '/floor-plan-to-stl',
			path: '/floor-plan-to-stl',
			title: 'Floor Plan to STL Converter',
			desc: 'Floor Plan to 3D-Printable STL Converter with print-bed fit sizing.'
		},
		{
			href: '/pdf-floor-plan-to-dxf',
			path: '/pdf-floor-plan-to-dxf',
			title: 'PDF Floor Plan to DXF',
			desc: 'PDF Floor Plan to AutoCAD DXF Converter with AIA CAD layers.'
		},
		{
			href: '/free-dxf-floor-plan-editor',
			path: '/free-dxf-floor-plan-editor',
			title: 'Free Browser DXF Editor',
			desc: 'Free Browser DXF Floor Plan Editor for walls, doors, and dimensions.'
		},
		{
			href: '/floor-plan-software-no-subscription',
			path: '/floor-plan-software-no-subscription',
			title: 'No-Subscription CAD Guide',
			desc: 'No-Subscription Floor Plan CAD Guide comparing one-time options.'
		},
		{
			href: '/templates',
			path: '/templates',
			title: 'Starter Floor Plan Templates',
			desc: 'Starter Floor Plan Templates (ADU, Ranch, 2-Story) ready to customize.'
		}
	];
</script>

<svelte:head>
	<title>{status} | TrueDraft CAD</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<SiteHeader />

<main class="error-page">
	<div class="td-container">
		<section class="sheet" aria-labelledby="error-heading">
			<div class="sheet-hero">
				<div class="status-badge mono">HTTP {status}</div>
				<h1 id="error-heading">{isNotFound ? 'Page not found' : 'Something went wrong'}</h1>
				<p class="lead">
					{#if isNotFound}
						This link may have a typo or the page may have moved. Jump straight into the browser CAD
						editor or pick a drafting tool below.
					{:else}
						We ran into an unexpected error while loading this page. Jump straight into the browser
						CAD editor or pick a drafting tool below.
					{/if}
				</p>
				{#if !isNotFound && detailMessage}
					<p class="error-detail mono">{detailMessage}</p>
				{/if}

				<div class="actions">
					<a href="/studio" class="btn btn-primary btn-lg">Open Free CAD Studio</a>
					<a href="/templates" class="btn btn-lg">Browse Templates</a>
				</div>
			</div>

			<div class="directory-wrap">
				<h2 class="directory-title">Popular TrueDraft CAD destinations</h2>
				<nav class="directory-grid" aria-label="TrueDraft CAD destinations">
					{#each DESTINATIONS as item (item.href)}
						<a href={item.href} class="dir-cell">
							<div class="dir-head">
								<span class="dir-name">{item.title}</span>
								<span class="dir-path mono">{item.path}</span>
							</div>
							<p class="dir-desc">{item.desc}</p>
						</a>
					{/each}
				</nav>
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.error-page {
		padding: 48px 0 72px;
		background: var(--td-bg);
	}

	.sheet {
		max-width: 920px;
		margin: 0 auto;
		background: var(--td-surface);
		border: 1px solid #dcdfe4;
	}

	.sheet-hero {
		padding: 40px 40px 36px;
		border-bottom: 1px solid #dcdfe4;
	}

	.status-badge {
		display: inline-block;
		padding: 4px 10px;
		margin-bottom: 18px;
		font-size: 12.5px;
		font-weight: 600;
		color: #1d4ed8;
		background: #eff4ff;
		border: 1px solid #bfdbfe;
		border-radius: var(--radius-sm);
	}

	h1 {
		font-family: var(--font-display);
		font-size: clamp(28px, 4vw, 40px);
		font-weight: 700;
		line-height: 1.12;
		letter-spacing: -0.025em;
		color: #111418;
		margin: 0 0 12px;
	}

	.lead {
		margin: 0;
		max-width: 620px;
		font-size: 15.5px;
		line-height: 1.6;
		color: #4a5260;
	}

	.error-detail {
		margin: 14px 0 0;
		padding: 8px 12px;
		font-size: 12.5px;
		color: #4a5260;
		background: var(--td-bg);
		border: 1px solid #dcdfe4;
		overflow-wrap: anywhere;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 24px;
	}

	.directory-wrap {
		padding: 28px 40px 40px;
	}

	.directory-title {
		font-family: var(--font-display);
		font-size: 17px;
		font-weight: 600;
		color: #111418;
		margin: 0 0 16px;
	}

	.directory-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-top: 1px solid #dcdfe4;
		border-left: 1px solid #dcdfe4;
	}

	.dir-cell {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px 20px;
		background: var(--td-surface);
		border-right: 1px solid #dcdfe4;
		border-bottom: 1px solid #dcdfe4;
		transition: background 120ms ease;
	}

	.dir-cell:hover {
		background: var(--td-bg);
	}

	.dir-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
	}

	.dir-name {
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 600;
		color: #111418;
	}

	.dir-cell:hover .dir-name {
		color: #1d4ed8;
	}

	.dir-path {
		font-size: 11.5px;
		color: #4a5260;
		overflow-wrap: anywhere;
	}

	.dir-desc {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.5;
		color: #4a5260;
	}

	@media (max-width: 720px) {
		.error-page {
			padding: 24px 0 48px;
		}

		.sheet-hero {
			padding: 24px 20px;
		}

		.directory-wrap {
			padding: 24px 20px 28px;
		}

		.directory-grid {
			grid-template-columns: 1fr;
		}

		.actions .btn {
			width: 100%;
		}
	}
</style>
