<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	const geometrySpecs = [
		{
			item: 'Per-Wall Customizable Height',
			spec: "8', 9', 10' or custom per-wall height",
			detail: 'Set ceiling height globally or override individual walls for half-walls, pony walls, and double-height living spaces.'
		},
		{
			item: 'Exact Lintel & Sill Cutouts',
			spec: 'True boolean wall openings',
			detail: 'Doors carve full jamb-to-header voids with solid header lintels above; windows carve true sill-to-header cutouts with glazing frames.'
		},
		{
			item: 'Ear-Clipped Floor Slabs',
			spec: 'Handles concave & L-shaped rooms',
			detail: 'Minimal-cycle room detection triangulates irregular and concave room polygons into clean horizontal floor meshes.'
		},
		{
			item: 'Rotated 3D Architectural Fixtures',
			spec: '76 scale-accurate symbols',
			detail: 'Kitchen cabinets, islands, appliances, plumbing fixtures, beds, seating, and stairs extrude as properly oriented 3D prisms.'
		},
		{
			item: 'Orbit & First-Person Walkthrough',
			spec: 'Real-time WebGL + WASD navigation',
			detail: 'Switch between Split 2D+3D cutaway, orthographic dollhouse orbit, and eye-level WASD walkthrough directly in the browser.'
		},
		{
			item: 'Watertight Wavefront .OBJ Export',
			spec: 'Triangulated groups + outward normals',
			detail: 'Exports clean .OBJ geometry ready to import into Blender, SketchUp, Rhino, Unity, and Unreal Engine.'
		}
	];

	const downstreamTools = [
		{
			tool: 'Blender',
			use: 'Import Wavefront (.obj) with Y-up axis mapping for photorealistic Cycles/Eevee architectural rendering and lighting studies.'
		},
		{
			tool: 'SketchUp',
			use: 'Bring in walls, openings, and floor slabs at true scale to detail roof trusses, cabinetry millwork, and exterior siding.'
		},
		{
			tool: 'Rhino 3D',
			use: 'Load triangulated .OBJ meshes alongside TrueDraft .DXF plans for complex site grading or parametric facade studies.'
		},
		{
			tool: 'Unity & Unreal Engine',
			use: 'Drop watertight wall shells and room slabs directly into real-time VR walkthroughs and client presentation scenes.'
		}
	];

	const relatedLinks = [
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to 3D Model' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Export & Import' },
		{ href: '/adu-floor-plan-maker', label: 'ADU & Garage Conversion Maker' },
		{ href: '/open-source', label: 'Open-Source CAD (AGPL-3.0)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/blueprint-to-3d',
					description:
						'Create a 3D floor plan from a PDF, 2D blueprint, or sketch free in your browser with real-time 3D walkthroughs, Wavefront .OBJ, and watertight 3D-print .STL export.',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: {
					'@type': 'AggregateOffer',
					priceCurrency: 'USD',
					lowPrice: '0',
					highPrice: '79',
					offerCount: '4'
				}
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{
						'@type': 'ListItem',
						position: 1,
						name: 'TrueDraft CAD',
						item: 'https://www.truedraftcad.com/'
					},
					{
						'@type': 'ListItem',
						position: 2,
						name: 'Blueprint to 3D',
						item: 'https://www.truedraftcad.com/blueprint-to-3d'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>3D Floor Plan from PDF &amp; Blueprint Maker Free | TrueDraft CAD</title>
	<meta
		name="description"
		content="Create a 3D floor plan from PDF, blueprint, or 2D sketch free online. Live Three.js walkthrough, AutoCAD .DXF, Blender .OBJ, and 3D-print .STL with zero signup."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/blueprint-to-3d" />
	<meta property="og:title" content="3D Floor Plan from PDF &amp; Blueprint Maker Free | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Create a 3D floor plan from PDF, blueprint, or 2D sketch free online. Live Three.js walkthrough, AutoCAD .DXF, Blender .OBJ, and 3D-print .STL with zero signup."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/blueprint-to-3d" />
	<meta name="twitter:title" content="3D Floor Plan from PDF &amp; Blueprint Maker Free | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Create a 3D floor plan from PDF, blueprint, or 2D sketch free online. Live Three.js walkthrough, AutoCAD .DXF, Blender .OBJ, and 3D-print .STL with zero signup."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
				<h1>Convert PDF Floor Plans &amp; 2D Blueprints Into Live 3D Models (.OBJ &amp; .STL)</h1>
				<p class="lead">
					Upload a PDF floor plan, hand sketch, or 2D blueprint — or draw directly in TrueDraft CAD —
					to generate a real-time 3D cutaway and eye-level walkthrough simultaneously. Export
					watertight Wavefront <span class="mono">.OBJ</span> meshes for Blender, SketchUp, and Rhino,
					plus 3D-printable <span class="mono">.STL</span> scale models and layered AutoCAD
					<span class="mono">.DXF</span>.
				</p>
				<div class="actions">
					<a href="/studio?view=split" class="btn btn-primary">Open Split 2D + 3D Studio</a>
					<a href="/studio?modal=trace" class="btn">Trace PDF / Blueprint to 3D</a>
					<a href="/studio?view=3d" class="btn">Launch 3D Walkthrough</a>
				</div>
					<p class="hero-note">
						Free 3D blueprint maker in WebGL with zero signup. Draw, trace up to 2 PDF or image floor
						plans per day, and walk through in 3D for free before deciding whether to unlock clean
						exports.
					</p>
			</section>

			<section class="section">
				<DemoVideoEmbed
					variant="sketch-dxf-3d"
					heading="Watch: 2D Sketch & PDF Blueprint to Live 3D Cutaway & AutoCAD .DXF (40s)"
					subheading="Watch a 2D floor plan traced into dimension-locked walls, extruded into a live 3D cutaway in Three.js, and exported to layered .DXF and scaled vector PDF."
				/>
			</section>

		<section class="section">
			<h2>3D Geometry and Mesh Specification</h2>
			<p class="section-sub">
				The 3D viewport and Wavefront <span class="mono">.OBJ</span> compiler build directly from
				the same parametric wall and room model as the 2D blueprint engine.
			</p>
			<div class="spec-grid">
				{#each geometrySpecs as item}
					<div class="spec-card">
						<div class="mono spec-tag">{item.spec}</div>
						<h3>{item.item}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Downstream 3D Software Compatibility</h2>
			<p class="section-sub">
				Exported <span class="mono">.OBJ</span> files use clean triangulated faces and organized
				object groups so you can assign materials or continue detailing in desktop 3D software.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>3D Application</th>
							<th>Typical Workflow With TrueDraft .OBJ</th>
						</tr>
					</thead>
					<tbody>
						{#each downstreamTools as row}
							<tr>
								<td class="cell-strong">{row.tool}</td>
								<td>{row.use}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<div class="pricing-strip">
				<div class="pricing-head">
					<div>
						<h2>One-Time Export Pricing. Zero Subscription.</h2>
						<p class="section-sub">
							Draw, inspect in 3D, and trace up to 2 blueprints per day free. Unlock clean
							<span class="mono">.OBJ</span>, <span class="mono">.DXF</span>, and Scaled PDF
							exports once, backed by
							<a href="/refunds" class="inline-link">14-day easy refunds</a> and
							<a
								href="https://github.com/truedraftcad/truedraft-cad"
								target="_blank"
								rel="noopener noreferrer"
								class="inline-link">GNU AGPL-3.0 open-source code</a
							>.
						</p>
					</div>
					<a href="/studio?view=split" class="btn btn-primary">Open Split 2D + 3D Studio</a>
				</div>
				<div class="tier-row">
					<div class="tier-box">
						<div class="tier-top">
							<span class="tier-name">Single Project Pack</span>
							<span class="mono tier-price">$9</span>
						</div>
						<p>
							One-time payment. All clean formats (3D .OBJ, AutoCAD .DXF, Scaled PDF, 4K PNG, SVG,
							CSV) plus 5 AI traces.
						</p>
					</div>
					<div class="tier-box">
						<div class="tier-top">
							<span class="tier-name">Pro Lifetime</span>
							<span class="mono tier-price">$29</span>
						</div>
						<p>
							Unlimited projects, 25 AI traces, custom firm title block, and lifetime access to 2D
							and 3D exports.
						</p>
					</div>
					<div class="tier-box">
						<div class="tier-top">
							<span class="tier-name">Studio Team</span>
							<span class="mono tier-price">$79</span>
						</div>
						<p>5 team seats, 500 AI traces, custom firm title block, and commercial export rights.</p>
					</div>
				</div>
			</div>
		</section>

			<section class="section">
				<div class="partner-card">
					<figure class="partner-card-media">
						<img
							src="/gableplan-craftsman-cutaway.webp"
							alt="Photorealistic 3D cutaway rendered by GablePlan directly from TrueDraft CAD's 2-Bedroom Craftsman Cottage Sheet A1.1 PDF"
							width="760"
							height="570"
							loading="lazy"
						/>
						<figcaption>Rendered by GablePlan from TrueDraft CAD Sheet A1.1 PDF</figcaption>
					</figure>
					<div class="partner-card-copy">
						<h2>Need Photorealistic Furnished Interior Renders After Export?</h2>
						<p>
							TrueDraft CAD gives you an interactive 3D cutaway, eye-level geometric walkthrough,
							and clean AutoCAD .DXF, 3D .OBJ, watertight .STL, and vector PDF outputs. If you also
							want styled, furnished photorealistic 3D cutaways and 24mm interior views from your
							exported 2D blueprint PDF, our partner <strong>GablePlan</strong> renders them in the
							browser with 2 free previews and no signup (enter code <strong>TRUEDRAFT</strong> at
							checkout for 10% off, e.g. $35.10 for a one-time Project Pass).
						</p>
						<div class="partner-card-actions">
							<a
								href="https://www.gableplan.com/blueprint-to-3d?utm_source=partner&utm_campaign=truedraft"
								target="_blank"
								rel="noopener noreferrer"
								class="btn"
							>
								Try GablePlan Renders →
							</a>
							<span class="partner-note">Partner link · Referral partnership</span>
						</div>
					</div>
				</div>
			</section>

			<section class="section">
				<h2>Related CAD Workflows</h2>
			<div class="cross-links">
				{#each relatedLinks as item}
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
		max-width: 820px;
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
		margin-bottom: 12px;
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
		max-width: 720px;
	}

	.spec-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		border-top: 1px solid var(--td-line);
		border-left: 1px solid var(--td-line);
	}

	.spec-card {
		background: var(--td-surface);
		border-right: 1px solid var(--td-line);
		border-bottom: 1px solid var(--td-line);
		padding: 22px 20px;
		min-width: 0;
	}

	.spec-tag {
		font-size: 11.5px;
		font-weight: 600;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.spec-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.table-scroll {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 14px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 12px 16px;
		border-bottom: 1px solid var(--td-line);
		border-right: 1px solid var(--td-line);
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-family: var(--font-display);
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.spec-table td {
		color: var(--td-ink-secondary);
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.pricing-strip {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 28px;
	}

	.pricing-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 20px;
		flex-wrap: wrap;
		margin-bottom: 22px;
	}

	.inline-link {
		color: var(--td-accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.tier-row {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
	}

	.tier-box {
		border: 1px solid var(--td-line);
		background: var(--td-bg);
		padding: 18px;
		min-width: 0;
	}

	.tier-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		margin-bottom: 8px;
	}

	.tier-name {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 15px;
		color: var(--td-ink);
	}

	.tier-price {
		font-size: 18px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.tier-box p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
	}

	.cross-links {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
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

		.partner-card {
			display: grid;
			grid-template-columns: 240px minmax(0, 1fr);
			align-items: center;
			gap: 24px;
			padding: 22px 24px;
			background: var(--td-surface);
			border: 1px solid var(--td-line);
		}

		.partner-card-media {
			margin: 0;
			display: flex;
			flex-direction: column;
			gap: 6px;
		}

		.partner-card-media img {
			width: 100%;
			height: auto;
			border-radius: 2px;
			border: 1px solid var(--td-line);
			background: #ffffff;
			display: block;
		}

		.partner-card-media figcaption {
			font-size: 11px;
			line-height: 1.35;
			color: var(--td-ink-muted);
		}

		.partner-card-copy h2 {
			font-size: 18px;
			margin-bottom: 8px;
		}

		.partner-card-copy p {
			margin: 0 0 14px;
			font-size: 14px;
			line-height: 1.6;
			color: var(--td-ink-secondary);
			max-width: 720px;
		}

		.partner-card-actions {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 12px;
		}

		.partner-note {
			font-size: 11.5px;
			color: var(--td-ink-muted);
		}

		@media (max-width: 960px) {
			.spec-grid,
			.cross-links {
				grid-template-columns: repeat(2, 1fr);
			}

			.partner-card {
				grid-template-columns: 1fr;
			}
		}

	@media (max-width: 760px) {
		.tier-row {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 560px) {
		.page {
			padding: 36px 0 60px;
		}

		.spec-grid,
		.cross-links {
			grid-template-columns: 1fr;
		}

		.pricing-strip {
			padding: 20px;
		}
	}
</style>
