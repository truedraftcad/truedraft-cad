<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS, TRUEDRAFT_VERSION } from '#lib/seo/entity.js';

	const modules = [
		{
			path: 'src/lib/cad/geometry.ts',
			role: 'Planar half-edge minimal cycle room detector, T-junction wall splitter, corner mitering solver, magnetic snapping, and construction material takeoff engine.'
		},
			{
				path: 'src/lib/cad/levels.ts',
				role: 'Multi-story building data model supporting up to 6 stories plus Basement, elevation stacking, floor-to-floor slab offsets, and seamless single-floor to multi-story migration.'
			},
			{
				path: 'src/lib/cad/symbols.ts',
			role: '76 scale-accurate architectural & MEP symbols (Kitchen, Bath, Living, Bedroom, Dining/Office, Electrical, Plumbing, Stairs/Mechanical, Garage/Outdoor) with procedural 3D mesh specs.'
		},
		{
			path: 'src/lib/cad/dxfImport.ts',
			role: 'Client-side AutoCAD ASCII DXF (R12–R2018) floor plan importer with $INSUNITS/span unit detection, AIA layer filtering, double-line wall shell centerline collapse, and LINE, LWPOLYLINE, POLYLINE, TEXT, and MTEXT parsing.'
		},
		{
			path: 'src/lib/exporters/pdf.ts',
			role: 'Pure vector jsPDF architectural blueprint compiler supporting exact 1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, and 1:100 physical scales on Letter, Tabloid 11×17, and Arch D 24×36 sheets plus Sheet A2.0 schedules.'
		},
		{
			path: 'src/lib/exporters/dxf.ts',
			role: 'Deterministic AutoCAD DXF R12 (AC1009) ASCII writer emitting AIA-standard CAD layers (A-WALL, A-WALL-INTR, A-DOOR, A-GLAZ, A-ELEC, A-PLMB, A-FURN, A-AREA, A-ANNO-DIMS, A-ANNO-TEXT).'
		},
			{
				path: 'src/lib/exporters/obj.ts',
				role: 'Watertight Wavefront 3D .OBJ triangulator with true door/window wall cutouts (lintels & sills), ear-clipped concave floor slabs, and rotated 3D fixture prisms.'
			},
			{
				path: 'src/lib/exporters/stl.ts',
				role: 'Watertight Little-Endian binary .STL architectural 3D-print exporter with 1:50 to 1:200 scaling, automatic 1.2 mm FDM minimum wall enforcement, 1.6 mm bed-aligned baseplates, and Split-by-Floor multi-story exports.'
			},
		{
			path: 'src/lib/studio/Canvas2D.svelte & Viewport3D.svelte',
			role: 'High-DPI 60fps HTML5 2D drafting engine with direct keyboard length input plus real-time Three.js WebGL 3D cutaway and first-person WASD walkthrough renderer.'
		}
	];

		const workflows = [
			{ href: '/sketch-to-cad', label: 'Sketch, Photo & PDF to CAD' },
			{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Export & Import' },
			{ href: '/two-story-house-plan-maker', label: '2-Story House Plan Maker' },
			{ href: '/adu-floor-plan-maker', label: 'ADU & Garage Conversion Maker' },
				{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D .OBJ' },
				{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
				{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' }
		];

	const comparisonRows = [
		{
			feature: 'Runs in browser (zero install)',
			truedraft: 'Yes (desktop & mobile web)',
			sweethome: 'Desktop Java installer',
			librecad: 'Desktop installer (Win/Mac/Linux)',
			freecad: 'Desktop installer (Win/Mac/Linux)'
		},
		{
			feature: '2D architectural walls, doors & rooms',
			truedraft: 'Built-in parametric wall & half-edge room solver',
			sweethome: 'Built-in walls, rooms & furniture',
			librecad: 'General 2D CAD lines (manual wall offsets)',
			freecad: 'BIM / Arch workbench (steep learning curve)'
		},
		{
			feature: 'Live 3D cutaway & multi-story stack',
			truedraft: 'Up to 6 stories + Basement, live WebGL cutaway',
			sweethome: '3D view + multi-level support',
			librecad: '2D drafting only (no 3D)',
			freecad: 'Full parametric 3D BIM modeling'
		},
		{
			feature: 'True-scale vector Blueprint PDF (1/4"=1\')',
			truedraft: 'Multi-sheet A1.1/A2.0 vector PDF + schedules',
			sweethome: 'Basic PDF print (limited title block/scales)',
			librecad: 'Scaled 2D PDF plotting',
			freecad: 'TechDraw workbench PDF sheets'
		},
		{
			feature: 'AutoCAD .DXF import & AIA-layer export',
			truedraft: 'Client-side DXF import + AIA R12 DXF export',
			sweethome: 'SVG/OBJ/PDF (limited DXF floor plan workflow)',
			librecad: 'Native DXF read/write',
			freecad: 'DXF import/export via Draft workbench'
		},
		{
			feature: 'Watertight 3D-print .STL scale models',
			truedraft: '1:50–1:200 FDM .STL + Split-by-Floor plates',
			sweethome: 'OBJ export (manual manifold repair for FDM)',
			librecad: 'No 3D STL export',
			freecad: 'Mesh workbench .STL export'
		},
		{
			feature: 'Open-source license',
			truedraft: 'GNU AGPL-3.0',
			sweethome: 'GNU GPL-2.0',
			librecad: 'GNU GPL-2.0',
			freecad: 'GNU LGPL-2.1+'
		}
	];

	const faqs = [
		{
			q: 'Can I inspect, fork, and self-host TrueDraft CAD for free?',
			a: 'Yes. The full SvelteKit 5 + TypeScript source code—including the planar room solver, multi-story engine, DXF importer/exporter, jsPDF vector blueprint compiler, and binary STL generator—is published under GNU AGPL-3.0 on GitHub and as a direct source tarball download.'
		},
		{
			q: 'Do I own the floor plans, PDFs, DXF, and STL files I create?',
			a: 'Yes. Your drawings are stored as plain readable .truedraft.json files and export to open standards (vector PDF, AutoCAD R12 .DXF, Wavefront .OBJ, binary .STL, SVG, and CSV). The AGPL-3.0 license governs the CAD software source code, never your architectural drawings or exports.'
		},
		{
			q: 'How is TrueDraft CAD different from Sweet Home 3D or LibreCAD?',
			a: 'Sweet Home 3D requires a desktop Java installation and focuses on interior furniture visualization; LibreCAD is a 2D-only technical drafter with no 3D cutaway, room solver, or material takeoff. TrueDraft CAD runs directly in your browser with zero install while combining 2D precision drafting, live multi-story 3D cutaways, automatic drywall/paint/flooring takeoffs, scaled 1/4"=1\' Blueprint PDFs, AIA-layered AutoCAD .DXF, and FDM-ready .STL scale models.'
		},
		{
			q: 'Why offer $9 / $29 / $79 hosted licenses if the code is open source?',
			a: 'Self-hosting is always free if you want to run the codebase yourself. Hosted one-time licenses remove local setup, include managed AI sketch/PDF tracing and cloud project sync at www.truedraftcad.com, include a 14-day easy refund guarantee, and fund ongoing open-source CAD engineering—without ever charging a monthly subscription.'
		}
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: 'TrueDraft CAD',
		softwareVersion: TRUEDRAFT_VERSION,
		applicationCategory: 'DesignApplication',
		operatingSystem: 'Web Browser',
		url: 'https://www.truedraftcad.com/open-source',
		description:
			'Open-source browser 2D and 3D floor plan CAD software licensed under GNU AGPL-3.0 with vector jsPDF blueprints, AutoCAD DXF R12 export and import, watertight 3D-print .STL export, and Wavefront 3D OBJ export.',
		license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
		codeRepository: 'https://github.com/truedraftcad/truedraft-cad',
		publisher: {
			'@type': 'Organization',
			name: 'TrueDraft CAD',
			url: 'https://www.truedraftcad.com',
			sameAs: TRUEDRAFT_SAME_AS
		},
		offers: {
			'@type': 'AggregateOffer',
			priceCurrency: 'USD',
			lowPrice: '0',
			highPrice: '79',
			offerCount: '4'
		}
	});

	const FAQ_SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faqs.map((item) => ({
			'@type': 'Question',
			name: item.q,
			acceptedAnswer: {
				'@type': 'Answer',
				text: item.a
			}
		}))
	});
</script>

<svelte:head>
	<title>Open-Source Floor Plan &amp; CAD Software (AGPL-3.0) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Open-source browser 2D/3D floor plan CAD licensed under GNU AGPL-3.0. Compare TrueDraft vs Sweet Home 3D & LibreCAD, self-host from GitHub, or download 10 free .DXF/.OBJ/.STL floor plan kits."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/open-source" />
	<meta property="og:title" content="Open-Source Floor Plan &amp; CAD Software (AGPL-3.0) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Open-source browser 2D/3D floor plan CAD licensed under GNU AGPL-3.0. Compare TrueDraft vs Sweet Home 3D & LibreCAD, self-host from GitHub, or download 10 free .DXF/.OBJ/.STL floor plan kits."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/open-source" />
	<meta name="twitter:title" content="Open-Source Floor Plan &amp; CAD Software (AGPL-3.0) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Open-source browser 2D/3D floor plan CAD licensed under GNU AGPL-3.0. Compare TrueDraft vs Sweet Home 3D & LibreCAD, self-host from GitHub, or download 10 free .DXF/.OBJ/.STL floor plan kits."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
	{@html `<script type="application/ld+json">${FAQ_SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader active="open-source" />

<main class="page">
	<div class="td-container">
		<div class="hero">
			<h1>Open-Source CAD. Inspectable Geometry. Zero Lock-In.</h1>
			<p class="lead">
				TrueDraft CAD is built in the open under the <strong>GNU AGPL-3.0</strong> license. Your
				floor plans are stored in readable JSON and export to open standards (PDF, AutoCAD DXF R12,
				3D OBJ, SVG, CSV) instead of being locked inside a proprietary subscription cloud.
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
					TrueDraft CAD runs on SvelteKit 5, TypeScript, Three.js, jsPDF, and Cloudflare Workers/D1.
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
					Purchasing a one-time license ($9 Single Project / $29 Pro Lifetime / $79 Studio Team)
					gives you:
				</p>
				<ul class="list">
					<li>Instant browser access at <strong>www.truedraftcad.com</strong> with zero local setup</li>
					<li>Managed AI Sketch, Photo, and PDF floor plan tracing included</li>
					<li>Cloud project storage across devices with passwordless sign-in</li>
						<li>Commercial deliverable rights and funding for ongoing open-source CAD development</li>
					</ul>
					<div class="box-actions">
						<a href="/#pricing" class="btn btn-primary">Compare One-Time Licenses ($9–$79)</a>
						<a href="/studio?template=two-story-house-1840" class="btn">Try 2-Story Demo Free</a>
					</div>
				</div>
		</section>

		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="See the Open-Source Engine in Action (35 Seconds)"
				subheading="Edit parametric walls in 2D, inspect the live Three.js multi-story 3D cutaway, and export AIA-layered AutoCAD .DXF + watertight 3D-print .STL right in your browser."
			/>
		</section>

		<section class="section">
			<h2>Open-Source Floor Plan CAD Comparison</h2>
			<p class="muted">
				How TrueDraft CAD compares with desktop open-source tools like Sweet Home 3D, LibreCAD, and FreeCAD:
			</p>
			<div class="table-wrap">
				<table class="cmp-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="col-td">TrueDraft CAD</th>
							<th>Sweet Home 3D</th>
							<th>LibreCAD</th>
							<th>FreeCAD</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="feat">{row.feature}</td>
								<td class="col-td">{row.truedraft}</td>
								<td>{row.sweethome}</td>
								<td>{row.librecad}</td>
								<td>{row.freecad}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<div class="box">
				<h2>Free 10-Plan Open-Source Architectural Starter Pack (40 CAD &amp; 3D Files)</h2>
				<p class="muted">
					Inspect real output before opening the studio. Download 10 residential floor plans (2-Story Modern House, 60×40 Barndominium, 2BR Backyard ADU, Garage Conversion ADU, 3BR Ranch, 2BR Craftsman Cottage, 2-Unit Duplex, Detached 2-Car Garage, Finished Basement Suite, and Tiny Studio ADU) with AIA-layered AutoCAD <code>.DXF</code>, 3D <code>.OBJ</code>, watertight 1:100/1:50 <code>.STL</code>, and editable <code>.truedraft.json</code> files.
				</p>
				<div class="box-actions">
					<a
						href="https://github.com/truedraftcad/truedraft-cad/releases"
						target="_blank"
						rel="noopener noreferrer"
						class="btn btn-primary"
					>
						Download 40-File Starter Pack on GitHub Releases
					</a>
					<a href="/templates" class="btn">Browse All 14 Interactive Templates</a>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Open-Source FAQ</h2>
			<div class="faq-grid">
				{#each faqs as item}
					<div class="box">
						<h3 class="faq-q">{item.q}</h3>
						<p class="muted faq-a">{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Drafting Guides &amp; Workflows</h2>
			<div class="workflow-links">
				{#each workflows as item}
					<a href={item.href} class="workflow-link">{item.label} →</a>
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
		min-width: 0;
	}

	.mod-path {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-accent);
		margin-bottom: 8px;
		word-break: break-word;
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
		min-width: 0;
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

		.box-actions {
			display: flex;
			flex-wrap: wrap;
			gap: 10px;
			margin-top: 18px;
		}

		.workflow-links {
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			gap: 12px;
		}

	.workflow-link {
		display: block;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
		transition: border-color 120ms ease, color 120ms ease;
	}

	.workflow-link:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	.table-wrap {
		overflow-x: auto;
		border: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.cmp-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13.5px;
		text-align: left;
	}

	.cmp-table th,
	.cmp-table td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--td-line);
		vertical-align: top;
	}

	.cmp-table thead th {
		font-weight: 600;
		background: var(--td-bg);
		color: var(--td-ink);
		white-space: nowrap;
	}

	.cmp-table tbody tr:last-child td {
		border-bottom: none;
	}

	.cmp-table .feat {
		font-weight: 600;
		color: var(--td-ink);
		min-width: 180px;
	}

	.cmp-table .col-td {
		background: rgba(29, 78, 216, 0.04);
		color: var(--td-ink);
		font-weight: 500;
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.faq-q {
		font-size: 15.5px;
		margin: 0 0 8px;
		color: var(--td-ink);
	}

	.faq-a {
		margin: 0;
		line-height: 1.55;
	}

	@media (max-width: 960px) {
		.workflow-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 820px) {
		.module-grid,
		.split,
		.faq-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 560px) {
		.workflow-links {
			grid-template-columns: 1fr;
		}
	}
</style>
