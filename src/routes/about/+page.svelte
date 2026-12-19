<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	const ARCHITECTURE_PILLARS = [
		{
			title: '2D & Multi-Story 3D Drafting Engine',
			spec: 'HTML5 Canvas + Three.js WebGL',
			detail:
				'Draw walls in imperial (ft-in) or metric (m/mm) units with direct keyboard length input, snap guides, and up to 6 aligned stories plus Basement. Every 2D edit extrudes live into a 3D cutaway and eye-level walkthrough.'
		},
		{
			title: 'Pure-TypeScript AutoCAD .DXF Parser & Exporter',
			spec: 'ASCII DXF R12-R2018 · AIA Layers',
			detail:
				'Imports ASCII .DXF files up to 1,200 walls with live layer filtering, $INSUNITS unit detection, and double-line wall shell collapse directly in your browser. Exports deterministic R12 .DXF organized into AIA layers (A-WALL, A-DOOR, A-GLAZ, A-ELEC, A-PLMB, A-AREA, A-ANNO-DIMS).'
		},
		{
			title: 'Watertight Binary .STL & 3D .OBJ Exporters',
			spec: '1:50 to 1:200 · 1.2 mm FDM Walls',
			detail:
				'Generates watertight binary .STL files for desktop 3D printing with minimum wall thickness enforcement, bed-aligned baseplates, and Split-by-Floor removable story plates, alongside triangulated Wavefront .OBJ meshes for Blender, SketchUp, and Rhino.'
		},
		{
			title: 'True-to-Scale Vector Blueprint PDF Sheets',
			spec: '1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, 1:100',
			detail:
				'Compiles crisp vector PDF sheets on Letter (8.5x11), Tabloid (11x17), and Arch D (24x36) paper with architectural title blocks, exterior dimension chains, north arrows, and Sheet A2.0 door and window schedules.'
		},
		{
			title: 'Real-Time Room & Framing Material Takeoff',
			spec: 'Planar Half-Edge Cycle Solver',
			detail:
				'Automatically detects enclosed room polygons and calculates net square footage, drywall 4x8 sheet counts, interior paint gallons, baseboard linear feet, and flooring order quantities across single or multiple floors.'
		},
		{
			title: 'Local-First Browser Storage & Open JSON',
			spec: 'Zero Cloud Lock-In · AGPL-3.0',
			detail:
				'Drafting, .DXF parsing, and geometry computation run locally on your device. Save readable .truedraft.json project files anytime, or optionally use cloud sync with a Pro or Studio license.'
		}
	];

	const QUICK_LINKS = [
		{ href: '/studio', label: 'Open Free CAD Studio', desc: 'Start drafting in 2D/3D with zero signup.' },
		{ href: '/pricing', label: 'One-Time Pricing', desc: 'Free Studio, $9 Single, $29 Pro Lifetime, $79 Studio.' },
		{ href: '/open-source', label: 'Open Source (AGPL-3.0)', desc: 'Inspect the source code and self-host.' },
		{ href: '/templates', label: '14 Starter Templates', desc: 'Houses, ADUs, kitchens, garages, and offices.' },
		{ href: '/refunds', label: '14-Day Refund Guarantee', desc: 'Direct self-service refund requests.' },
		{ href: '/legal', label: 'Legal, Terms & Privacy', desc: 'Terms of service and privacy policy.' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Organization',
		name: 'TrueDraft CAD',
		url: 'https://www.truedraftcad.com',
		email: 'anders@truedraftcad.com',
		telephone: '+1-256-377-6675',
		sameAs: TRUEDRAFT_SAME_AS
	});
</script>

<svelte:head>
	<title>About TrueDraft CAD | Open-Source Browser Floor Plan CAD</title>
	<meta
		name="description"
		content="Learn why TrueDraft CAD was built, how its browser-native 2D/3D CAD, AutoCAD .DXF, scaled PDF, and watertight .STL engine works, and how to contact support."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/about" />
	<meta property="og:title" content="About TrueDraft CAD | Open-Source Browser Floor Plan CAD" />
	<meta
		property="og:description"
		content="Learn why TrueDraft CAD was built, how its browser-native 2D/3D CAD, AutoCAD .DXF, scaled PDF, and watertight .STL engine works, and how to contact support."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/about" />
	<meta name="twitter:title" content="About TrueDraft CAD | Open-Source Browser Floor Plan CAD" />
	<meta
		name="twitter:description"
		content="Learn why TrueDraft CAD was built, how its browser-native 2D/3D CAD, AutoCAD .DXF, scaled PDF, and watertight .STL engine works, and how to contact support."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader active="about" />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>About TrueDraft CAD</h1>
			<p class="lead">
				TrueDraft CAD is an open-source (AGPL-3.0) browser-native architectural floor plan CAD
				studio built for homeowners, remodelers, builders, and designers who need accurate scaled
				drawings without recurring software subscriptions or proprietary file lock-in.
			</p>
			<div class="hero-actions">
				<a href="/studio" class="btn btn-primary">Launch Free CAD Studio</a>
				<a href="/pricing" class="btn">View One-Time Pricing</a>
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					target="_blank"
					rel="noopener noreferrer"
					class="btn"
				>
					View Source on GitHub
				</a>
			</div>
		</section>

		<section class="section">
			<h2>Why TrueDraft CAD Exists</h2>
			<div class="prose-grid">
				<div class="prose-card">
					<h3>Honest One-Time Licensing</h3>
					<p>
						Most floor plan and drafting tools charge $20 to $200 every month, then lock your
						drawings behind a paywall the day you cancel. TrueDraft CAD lets you draft, import
						AutoCAD <span class="mono">.DXF</span> files, inspect 3D cutaways, and run material
						takeoffs free in the browser. When you need clean unwatermarked exports, you pay once
						($9 Single Project Pack, $29 Pro Lifetime, or $79 Studio for 5 seats) with a 14-day
						refund guarantee.
					</p>
				</div>
				<div class="prose-card">
					<h3>Open Standards &amp; Inspectable Code</h3>
					<p>
						Your drawings belong to you. Every project saves to plain readable JSON and exports to
						open industry formats: scaled vector PDF blueprints, AIA-layered AutoCAD R12
						<span class="mono">.DXF</span>, Wavefront 3D <span class="mono">.OBJ</span>, watertight
						binary <span class="mono">.STL</span>, SVG, 4K PNG, and <span class="mono">.CSV</span>
						takeoffs. The entire CAD engine is published under the GNU AGPL-3.0 license on GitHub.
					</p>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Technical Architecture</h2>
			<p class="section-sub">
				Built with pure TypeScript geometry modules so precision drafting, DXF parsing, and
				exporters run deterministically in the browser with zero desktop installation.
			</p>
			<div class="pillar-grid">
				{#each ARCHITECTURE_PILLARS as item}
					<div class="pillar-card">
						<div class="mono pillar-spec">{item.spec}</div>
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<div class="disclaimer-box">
				<h2>Conceptual Drafting Scope &amp; Disclaimer</h2>
				<p>
					TrueDraft CAD generates scaled architectural floor plans, CAD files, 3D models, and
					material estimates for conceptual space planning, renovation layout, client walkthroughs,
					and contractor communication. It is <strong>not</strong> a substitute for a licensed
					architect, structural engineer, or stamped permit drawing set. Always verify all
					dimensions on site before cutting materials or starting construction, and confirm local
					building code and permit stamp requirements with your municipal building department.
				</p>
			</div>
		</section>

		<section class="section">
			<h2>Direct Contact &amp; Source</h2>
			<div class="contact-card">
				<div class="contact-grid">
					<div>
						<div class="contact-label">Email Support</div>
						<div class="contact-val">
							<a href="mailto:anders@truedraftcad.com" class="inline-link">
								anders@truedraftcad.com
							</a>
						</div>
					</div>
					<div>
						<div class="contact-label">Phone</div>
						<div class="contact-val">
							<a href="tel:+12563776675" class="inline-link mono">+1 (256) 377-6675</a>
						</div>
					</div>
					<div>
						<div class="contact-label">Source Repository</div>
						<div class="contact-val">
							<a
								href="https://github.com/truedraftcad/truedraft-cad"
								target="_blank"
								rel="noopener noreferrer"
								class="inline-link mono"
							>
								github.com/truedraftcad/truedraft-cad
							</a>
						</div>
					</div>
					<div>
						<div class="contact-label">License</div>
						<div class="contact-val">GNU AGPL-3.0 Open Source</div>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Explore TrueDraft CAD</h2>
			<div class="links-grid">
				{#each QUICK_LINKS as item}
					<a href={item.href} class="link-card">
						<div class="link-title">{item.label} &rarr;</div>
						<div class="link-desc">{item.desc}</div>
					</a>
				{/each}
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
		margin-bottom: 36px;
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
		gap: 10px;
	}

	.section {
		margin-top: 44px;
	}

	.section h2 {
		font-size: clamp(21px, 2.5vw, 27px);
		margin-bottom: 10px;
	}

	.section-sub {
		color: var(--td-ink-secondary);
		margin: 0 0 20px;
		max-width: 720px;
		font-size: 15px;
	}

	.prose-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.prose-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 22px 20px;
		min-width: 0;
	}

	.prose-card h3 {
		font-size: 17px;
		margin-bottom: 8px;
	}

	.prose-card p {
		margin: 0;
		font-size: 14.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	.pillar-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}

	.pillar-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 20px;
		min-width: 0;
	}

	.pillar-spec {
		font-size: 11.5px;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.pillar-card h3 {
		font-size: 16px;
		margin-bottom: 8px;
	}

	.pillar-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.disclaimer-box {
		background: var(--td-warn-soft);
		border: 1px solid #fcd34d;
		border-radius: var(--radius-md);
		padding: 22px 24px;
	}

	.disclaimer-box h2 {
		font-size: 19px;
		margin-bottom: 8px;
		color: #78350f;
	}

	.disclaimer-box p {
		margin: 0;
		font-size: 14.5px;
		line-height: 1.6;
		color: #78350f;
	}

	.contact-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 22px 24px;
	}

	.contact-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px 24px;
	}

	.contact-label {
		font-size: 12px;
		color: var(--td-ink-muted);
		margin-bottom: 3px;
	}

	.contact-val {
		font-size: 14.5px;
		font-weight: 500;
		color: var(--td-ink);
		word-break: break-word;
	}

	.inline-link {
		color: var(--td-accent);
		text-decoration: underline;
	}

	.links-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px;
	}

	.link-card {
		display: block;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 16px 18px;
		transition: border-color 120ms ease;
		min-width: 0;
	}

	.link-card:hover {
		border-color: var(--td-accent);
	}

	.link-title {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 15px;
		color: var(--td-ink);
		margin-bottom: 4px;
	}

	.link-desc {
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.45;
	}

	@media (max-width: 960px) {
		.pillar-grid,
		.links-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 680px) {
		.prose-grid,
		.pillar-grid,
		.contact-grid,
		.links-grid {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
