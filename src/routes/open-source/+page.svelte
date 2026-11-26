<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';

	const modules = [
		{
			path: 'src/lib/cad/geometry.ts',
			role: 'Planar half-edge minimal cycle room detector, T-junction wall splitter, corner mitering solver, magnetic snapping, and construction material takeoff engine.'
		},
			{
				path: 'src/lib/cad/symbols.ts',
				role: '66 scale-accurate US architectural 2D vector symbols (Kitchen, Bath, Living, Bedroom, Dining/Office, Stairs/Mechanical, Garage/Outdoor) with procedural 3D mesh specs.'
			},
			{
				path: 'src/lib/exporters/pdf.ts',
				role: 'Pure vector pdf-lib architectural blueprint compiler supporting exact 1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, and 1:100 physical scales on Letter, Tabloid 11×17, and Arch D 24×36 sheets plus Sheet A2.0 schedules.'
			},
		{
			path: 'src/lib/exporters/dxf.ts',
			role: 'Deterministic AutoCAD DXF R12 (AC1009) ASCII writer emitting AIA-standard CAD layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-FURN, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT).'
		},
		{
			path: 'src/lib/exporters/obj.ts',
			role: 'Watertight Wavefront 3D .OBJ triangulator with true door/window wall cutouts (lintels & sills), ear-clipped concave floor slabs, and rotated 3D fixture prisms.'
		},
		{
			path: 'src/lib/studio/Canvas2D.svelte & Viewport3D.svelte',
			role: 'High-DPI 60fps HTML5 2D drafting engine with direct keyboard length input + real-time Three.js WebGL 3D cutaway & first-person WASD walkthrough renderer.'
		}
	];
</script>

<svelte:head>
	<title>Open Source Architecture (AGPL-3.0) — TrueDraft CAD</title>
	<meta
		name="description"
		content="TrueDraft CAD is open-source floor plan CAD software licensed under GNU AGPL-3.0. Inspect the geometry engine, DXF compiler, and blueprint renderer."
	/>
</svelte:head>

<SiteHeader active="open-source" />

<main class="page">
	<div class="td-container">
		<div class="hero">
			<h1>Open-Source CAD. Inspectable Geometry. Zero Lock-In.</h1>
			<p class="lead">
				TrueDraft CAD is built in the open under the <strong>GNU AGPL-3.0</strong> license. Your
				floor plans are stored in readable JSON and export to open standards (PDF, AutoCAD DXF R12,
				3D OBJ, SVG, CSV) — never trapped inside a proprietary subscription cloud.
			</p>
				<div class="actions">
					<a href="/studio" class="btn btn-primary">Launch Hosted Studio</a>
					<a href="/truedraft-cad-source.tar.gz" download class="btn">
						Download Full Source (.tar.gz)
					</a>
					<a
						href="https://github.com/truedraftcad/truedraft-cad"
						target="_blank"
						rel="noopener noreferrer"
						class="btn"
					>
						GitHub Repository
					</a>
					<a href="/LICENSE.txt" class="btn">AGPL-3.0 License</a>
				</div>
		</div>

		<section class="section">
			<h2>Core Engineering Modules</h2>
			<div class="module-grid">
				{#each modules as mod}
					<div class="module-card">
						<div class="mono mod-path">{mod.path}</div>
						<p class="mod-desc">{mod.role}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section split">
			<div class="box">
				<h2>Run Locally From Source</h2>
				<p class="muted">
						TrueDraft CAD runs on SvelteKit 5, TypeScript, Three.js, pdf-lib, and Cloudflare Workers/D1.
					Clone and start the full CAD studio locally in under a minute:
				</p>
				<pre class="code mono">git clone https://github.com/truedraftcad/truedraft-cad.git
cd truedraft-cad
pnpm install
pnpm run db:migrate
pnpm test
pnpm run dev</pre>
			</div>

			<div class="box">
				<h2>Why Pay For a Hosted License?</h2>
				<p class="muted">
					You are always welcome to inspect, audit, fork, or self-host the AGPL-3.0 source code.
					Purchasing a one-time license ($9 Single Project / $29 Pro Lifetime / $79 Studio) gives
					you:
				</p>
				<ul class="list">
					<li>Instant browser access at <strong>www.truedraftcad.com</strong> — zero local setup</li>
					<li>Managed AI Sketch / Photo / Zillow-Screenshot-to-CAD tracing included</li>
					<li>Cloud project storage across devices with passwordless sign-in</li>
					<li>Commercial deliverable rights &amp; funding for ongoing open-source CAD development</li>
				</ul>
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
		max-width: 780px;
		padding-bottom: 40px;
		border-bottom: 1px solid var(--td-line);
	}

	h1 {
		font-size: clamp(28px, 4vw, 40px);
		margin-bottom: 14px;
	}

	h2 {
		font-size: 20px;
		margin-bottom: 16px;
	}

	.lead {
		font-size: 16px;
		color: var(--td-ink-secondary);
		margin: 0 0 22px;
	}

	.actions {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	.section {
		padding-top: 40px;
	}

	.module-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.module-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.mod-path {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.mod-desc {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
	}

	.split {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px;
	}

	.box {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 24px;
	}

	.muted {
		font-size: 14px;
		color: var(--td-ink-secondary);
		margin: 0 0 14px;
	}

	.code {
		background: #111418;
		color: #e5e7eb;
		padding: 16px;
		font-size: 13px;
		overflow-x: auto;
		margin: 0;
		line-height: 1.65;
	}

	.list {
		margin: 0;
		padding-left: 18px;
		color: var(--td-ink-secondary);
		font-size: 14px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	@media (max-width: 820px) {
		.module-grid,
		.split {
			grid-template-columns: 1fr;
		}
	}
</style>
