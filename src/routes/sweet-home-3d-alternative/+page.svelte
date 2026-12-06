<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	interface FitItem {
		id: string;
		label: string;
		truedraft: boolean;
		sh3dDesktop: boolean;
		sh3dOnline: boolean;
	}

	const FIT_ITEMS: FitItem[] = [
		{
			id: 'browser',
			label: 'Zero-install browser CAD (desktop Chrome/Firefox/Safari)',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: true
		},
		{
			id: 'dxf',
			label: 'AutoCAD R12 .DXF import & AIA-layered .DXF export',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: false
		},
		{
			id: 'pdf-schedules',
			label: 'True-scale 1/4"=1\' PDF blueprints + Door/Window Schedules (A2.0)',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: false
		},
		{
			id: 'stl-fdm',
			label: 'Watertight 3D-print .STL with 1.2 mm FDM wall enforcement',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: false
		},
		{
			id: 'ai-trace',
			label: 'AI sketch / photo to editable CAD walls (2 free per 24h)',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: false
		},
		{
			id: 'csv-takeoff',
			label: 'Live drywall, paint & flooring material takeoff (.CSV)',
			truedraft: true,
			sh3dDesktop: false,
			sh3dOnline: false
		},
		{
			id: 'offline-java',
			label: '100% offline Java desktop install + huge community furniture catalog',
			truedraft: false,
			sh3dDesktop: true,
			sh3dOnline: false
		},
		{
			id: 'offline-renders',
			label: 'Zero cost for offline photorealistic interior renders',
			truedraft: false,
			sh3dDesktop: true,
			sh3dOnline: false
		}
	];

	let selectedIds = $state<string[]>([
		'browser',
		'dxf',
		'pdf-schedules',
		'stl-fdm'
	]);

	function toggleItem(id: string) {
		if (selectedIds.includes(id)) {
			selectedIds = selectedIds.filter((item) => item !== id);
		} else {
			selectedIds = [...selectedIds, id];
		}
	}

	function selectAll() {
		selectedIds = FIT_ITEMS.map((item) => item.id);
	}

	function clearAll() {
		selectedIds = [];
	}

	const selectedItems = $derived(FIT_ITEMS.filter((item) => selectedIds.includes(item.id)));
	const selectedCount = $derived(selectedItems.length);

	const tdMatches = $derived(selectedItems.filter((item) => item.truedraft).length);
	const desktopMatches = $derived(selectedItems.filter((item) => item.sh3dDesktop).length);
	const onlineMatches = $derived(selectedItems.filter((item) => item.sh3dOnline).length);

	const verdict = $derived.by(() => {
		if (selectedCount === 0) {
			return {
				headline: 'Select at least one workflow requirement above to compare.',
				detail:
					'Toggle the capabilities your current project actually needs to see how TrueDraft CAD, Sweet Home 3D Desktop, and Sweet Home 3D Online stack up.',
				ctaHref: '/studio',
				ctaLabel: 'Open TrueDraft CAD Studio Free →'
			};
		}
		if (desktopMatches > tdMatches) {
			return {
				headline: 'Recommendation: Sweet Home 3D Desktop (GPL Java) fits your selections best.',
				detail:
					'Your priorities focus on offline desktop installation, a large community furniture library, and free offline photorealistic interior renders. Sweet Home 3D Desktop handles those directly at zero cost.',
				ctaHref: '/open-source',
				ctaLabel: 'Compare Open-Source Architecture →'
			};
		}
		if (tdMatches === desktopMatches && tdMatches > 0) {
			return {
				headline: 'Recommendation: Use both open-source tools together.',
				detail:
					'Draft exact walls, AIA-layered .DXF files, scaled PDF packets, and watertight .STL models in TrueDraft CAD in your browser, or use Sweet Home 3D Desktop when you need offline furniture staging and interior lighting renders.',
				ctaHref: '/studio',
				ctaLabel: 'Try TrueDraft CAD Free in Browser →'
			};
		}
		return {
			headline: 'Recommendation: TrueDraft CAD (AGPL-3.0 Web) matches your workflow best.',
			detail: `TrueDraft CAD covers ${tdMatches} of your ${selectedCount} selected requirements without a Java install, including browser drafting, AutoCAD .DXF, true-scale PDF schedules, watertight .STL, AI sketch trace, or CSV takeoffs.`,
			ctaHref: '/studio',
			ctaLabel: 'Launch TrueDraft CAD Studio Free →'
		};
	});

	interface ComparisonRow {
		capability: string;
		truedraft: string;
		sh3dOnline: string;
		sh3dDesktop: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			capability: 'License & Pricing (Dec 2026)',
			truedraft:
				'Open-source GNU AGPL-3.0 on GitHub. Free browser drafting with zero signup; one-time $9 Single Project, $29 Pro Lifetime, or $79 Studio (5 seats) for clean exports.',
			sh3dOnline:
				'Free web edition (limited feature subset compared to desktop; requires account login to save online).',
			sh3dDesktop:
				'Free open-source Java software (GPL) on Windows, macOS, and Linux. Paid app-store editions on Windows, macOS, iOS, and Android bundle additional furniture models and textures.'
		},
		{
			capability: 'Runtime & Installation',
			truedraft:
				'Runs natively in desktop Chrome, Firefox, and Safari with zero installation or Java runtime.',
			sh3dOnline:
				'Runs in a web browser with no local install, but omits major export and rendering features.',
			sh3dDesktop:
				'Local desktop installer (Java-based) on Windows, macOS, and Linux; works 100% offline.'
		},
		{
			capability: 'AutoCAD .DXF Import & Export',
			truedraft:
				'Yes: free AutoCAD R12 .DXF import plus 1:1 model-space AIA-layered .DXF export (A-WALL, A-DOOR, A-GLAZ, A-ANNO-DIMS).',
			sh3dOnline: 'No .DXF export supported.',
			sh3dDesktop:
				'Focuses on visual SVG/PDF plan output and 3D OBJ export; no native AIA-layered architectural CAD .DXF workflow.'
		},
		{
			capability: '3D .OBJ & Watertight FDM .STL Export',
			truedraft:
				'Yes: stacked 3D .OBJ export plus watertight FDM 3D-print .STL with 1.2 mm minimum wall enforcement (Split-by-Floor .STL on Pro).',
			sh3dOnline: 'No .OBJ or .STL scene export supported.',
			sh3dDesktop:
				'Exports 3D scenes to .OBJ (requires external conversion and mesh repair for watertight FDM 3D printing).'
		},
		{
			capability: 'True-Scale 1/4"=1\' PDF + A2.0 Schedules',
			truedraft:
				'Yes: deterministic 1/4"=1\' and metric vector PDF packets (A1.0 floor plan + A2.0 door/window schedules; multi-story A1.1–A1.N on Pro).',
			sh3dOnline: 'Basic visual plan output without architectural A2.0 door/window schedules.',
			sh3dDesktop:
				'Prints scaled 2D plans and 3D views; does not generate standard architectural A1.0 + A2.0 door/window schedule packets.'
		},
		{
			capability: 'AI Sketch / Photo Trace',
			truedraft:
				'Yes: 2 free AI sketch/photo traces per 24 hours with zero signup (+5 on Single Project, 25 on Pro, 500 on Studio).',
			sh3dOnline: 'Manual background image tracing only.',
			sh3dDesktop: 'Manual background image tracing only.'
		},
		{
			capability: 'Material Takeoff (.CSV)',
			truedraft:
				'Yes: live drywall sheet, paint gallon, flooring area, and perimeter calculations with downloadable .CSV schedules.',
			sh3dOnline: 'No drywall, paint, or flooring CSV material takeoff.',
			sh3dDesktop: 'Room area labels included; no built-in drywall/paint/flooring CSV takeoff.'
		},
		{
			capability: 'Furniture Library & Interior Rendering',
			truedraft:
				'Architectural fixtures and schematic 3D cutaway / WASD walkthrough focused on accurate geometry rather than interior staging.',
			sh3dOnline:
				'No custom 3D model imports and no photo/video rendering.',
			sh3dDesktop:
				'Extensive community 3D furniture catalog, custom 3D model imports, and offline photorealistic sun/lighting photo and video rendering.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Completely offline desktop install with zero export cost',
			detail:
				'If you want a 100% offline GPL Java application on Windows, macOS, or Linux where all local exports cost $0 forever.'
		},
		{
			title: 'Photorealistic interior sun and lighting renders',
			detail:
				'If you need raytraced interior still images, custom time-of-day sunlight simulations, or fly-through videos of furnished rooms.'
		},
		{
			title: 'Extensive community 3D furniture library and custom imports',
			detail:
				'If your project relies on importing third-party OBJ/DAE/3DS furniture packs and decorating interiors in detail.'
		},
		{
			title: 'Paid app-store bundles on desktop or mobile',
			detail:
				'If you prefer buying the pre-bundled furniture and texture editions directly through the Windows, macOS, iOS, or Android app stores.'
		}
	];

	const faqs = [
		{
			q: 'Why can I not export DXF, STL, or OBJ from Sweet Home 3D Online?',
			a: 'Sweet Home 3D Online is a lightweight web subset of the desktop Java app. It does not support .DXF, .STL, or .OBJ scene export, custom 3D model imports, or photo/video rendering. TrueDraft CAD runs its full 2D CAD engine, WebGL 3D cutaway, and deterministic PDF, .DXF, .OBJ, and watertight .STL exporters directly inside your browser.'
		},
		{
			q: 'Is TrueDraft CAD also open source like Sweet Home 3D?',
			a: 'Yes. Sweet Home 3D Desktop is licensed under the GPL, and TrueDraft CAD is licensed under GNU AGPL-3.0 on GitHub (https://github.com/truedraftcad/truedraft-cad). You can inspect the geometry engine and exporters, save plain local .truedraft.json backups anytime, and avoid proprietary vendor lock-in.'
		},
		{
			q: 'What is included free in TrueDraft CAD without signing up?',
			a: 'Every free first visit with zero signup includes unlimited 2D/3D multi-story drafting, 14 starter templates, 2 free AI sketch/photo traces per 24 hours, AutoCAD .DXF import, live 3D cutaway and WASD walkthrough, live material takeoff, watermarked proof PDF preview, and local .truedraft.json backup. Paid one-time licenses ($9 Single Project, $29 Pro Lifetime, $79 Studio 5-Seat) unlock clean unwatermarked exports and include 14-day easy refunds.'
		},
		{
			q: 'Can I 3D print my floor plan directly from TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD exports watertight .STL meshes with 1.2 mm minimum wall thickness enforcement for FDM 3D printers, plus Split-by-Floor .STL export on Pro Lifetime so multi-story models can be printed as removable stacked levels.'
		}
	];

	const crossLinks = [
		{ href: '/open-source', label: 'AGPL-3.0 Open Source Code' },
		{ href: '/studio', label: 'Launch CAD Studio Free' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Import & Export' },
		{ href: '/floor-plan-to-stl', label: 'Watertight 3D-Print .STL' },
		{ href: '/blueprint-to-3d', label: 'Blueprint to 3D Model' },
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Guide' },
		{ href: '/roomsketcher-alternative', label: 'RoomSketcher Alternative' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/floorplanner-alternative', label: 'Floorplanner Alternative' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD: Open-Source Browser Alternative to Sweet Home 3D',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/sweet-home-3d-alternative',
				description:
					'Open-source GNU AGPL-3.0 browser 2D/3D floor plan CAD alternative to Sweet Home 3D Online and Desktop with AutoCAD .DXF import/export, true-scale 1/4"=1\' PDF schedules, watertight FDM .STL, AI sketch trace, and CSV takeoffs.',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: [
					{
						'@type': 'Offer',
						name: 'Single Project Pack',
						price: '9',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					},
					{
						'@type': 'Offer',
						name: 'Pro Lifetime',
						price: '29',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					},
					{
						'@type': 'Offer',
						name: 'Studio & Contractor (5 Seats)',
						price: '79',
						priceCurrency: 'USD',
						availability: 'https://schema.org/InStock'
					}
				]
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
						name: 'Sweet Home 3D Alternative',
						item: 'https://www.truedraftcad.com/sweet-home-3d-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>Sweet Home 3D Online &amp; Browser Alternative (Open Source + DXF/STL) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare TrueDraft CAD (GNU AGPL-3.0 browser CAD with AutoCAD .DXF, watertight .STL, true-scale PDF, AI trace) vs Sweet Home 3D Online and Sweet Home 3D Desktop (GPL Java)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/sweet-home-3d-alternative" />
	<meta
		property="og:title"
		content="Sweet Home 3D Online & Browser Alternative (Open Source + DXF/STL) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Sweet Home 3D Online lacks .DXF, .STL, and .OBJ export. Compare TrueDraft CAD (open-source browser CAD) vs Sweet Home 3D Online and Desktop with our interactive fit checker."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/sweet-home-3d-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<!-- HERO -->
		<section class="hero">
			<h1>Open-Source Browser Alternative to Sweet Home 3D With DXF &amp; STL Export</h1>
			<p class="lead">
				Sweet Home 3D Desktop is a respected open-source Java tool, while Sweet Home 3D Online
				leaves out <span class="mono">.DXF</span>, <span class="mono">.STL</span>, and
				<span class="mono">.OBJ</span> export. TrueDraft CAD gives you an open-source
				<span class="mono">GNU AGPL-3.0</span> browser studio with zero install, zero signup to
				draft, and one-time production unlocks (<span class="mono">$9</span> /
				<span class="mono">$29</span> / <span class="mono">$79</span>) for AIA-layered AutoCAD
				<span class="mono">.DXF</span>, true-scale <span class="mono">1/4"=1'</span> PDF packets,
				watertight FDM <span class="mono">.STL</span>, and <span class="mono">.CSV</span> takeoffs.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch CAD Studio Free →</a>
				<a href="/open-source" class="btn">Inspect AGPL-3.0 Source on GitHub</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · 2 free AI sketch traces every 24h · Backed by
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<!-- INTERACTIVE WORKFLOW & EXPORT FORMAT FIT CHECKER -->
		<section class="section">
			<h2>Workflow &amp; Export Format Fit Checker</h2>
			<p class="section-sub">
				Toggle the exact capabilities you need right now to see an honest side-by-side match count
				across TrueDraft CAD, Sweet Home 3D Desktop, and Sweet Home 3D Online.
			</p>

			<div class="checker-shell">
				<div class="checker-head">
					<span class="ctrl-label">Select Your Project Requirements ({selectedCount} selected)</span>
					<div class="checker-quick">
						<button type="button" class="quick-btn" onclick={selectAll}>Select all</button>
						<button type="button" class="quick-btn" onclick={clearAll}>Clear</button>
					</div>
				</div>

				<div class="check-grid" role="group" aria-label="Workflow capabilities checklist">
					{#each FIT_ITEMS as item}
						{@const active = selectedIds.includes(item.id)}
						<button
							type="button"
							class="check-card"
							class:checked={active}
							aria-pressed={active}
							onclick={() => toggleItem(item.id)}
						>
							<span class="check-box" aria-hidden="true">{active ? '✓' : ''}</span>
							<span class="check-label">{item.label}</span>
						</button>
					{/each}
				</div>

				<!-- LIVE MATCH SCOREBOARD -->
				<div class="score-grid">
					<div class="score-box score-highlight">
						<div class="score-label">TrueDraft CAD (AGPL-3.0 Web)</div>
						<div class="mono score-val">
							{tdMatches} / {selectedCount}
						</div>
						<div class="score-sub mono">Zero install · DXF / PDF / STL / CSV</div>
					</div>
					<div class="score-box">
						<div class="score-label">Sweet Home 3D Desktop (GPL Java)</div>
						<div class="mono score-val">
							{desktopMatches} / {selectedCount}
						</div>
						<div class="score-sub mono">Offline Java app · Furniture &amp; renders</div>
					</div>
					<div class="score-box">
						<div class="score-label">Sweet Home 3D Online (Web)</div>
						<div class="mono score-val">
							{onlineMatches} / {selectedCount}
						</div>
						<div class="score-sub mono">No DXF, STL, OBJ, or photo rendering</div>
					</div>
				</div>

				<!-- VERDICT PANEL -->
				<div class="verdict-panel">
					<div class="verdict-copy">
						<h3>{verdict.headline}</h3>
						<p>{verdict.detail}</p>
					</div>
					<a href={verdict.ctaHref} class="btn btn-primary btn-sm">{verdict.ctaLabel}</a>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 2026 Sweet Home 3D Facts:</strong> Sweet Home 3D Desktop is free,
				open-source Java software (GPL), while paid app-store editions on Windows, macOS, iOS, and
				Android bundle additional furniture models and textures. The free Sweet Home 3D Online web
				version is limited compared to desktop: it does not support <span class="mono">.DXF</span>,
				<span class="mono">.STL</span>, or <span class="mono">.OBJ</span> scene export, custom 3D
				model imports, or photo/video rendering.
			</div>
		</section>

		<!-- DETAILED 3-WAY COMPARISON TABLE -->
		<section class="section">
			<h2>Side-by-Side Comparison: TrueDraft CAD vs. Sweet Home 3D Online &amp; Desktop</h2>
			<div class="table-scroll">
				<table class="spec-table compare-table three-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0 Web)</th>
							<th>Sweet Home 3D Online</th>
							<th>Sweet Home 3D Desktop (GPL Java)</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.capability}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.sh3dOnline}</td>
								<td>{row.sh3dDesktop}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- HONEST SECTION -->
		<section class="section">
			<h2>When to Choose Sweet Home 3D Instead</h2>
			<p class="section-sub">
				Both projects share open-source roots, and Sweet Home 3D Desktop remains an outstanding
				tool when your requirements center on:
			</p>
			<div class="honest-grid">
				{#each whenCompetitorItems as item}
					<div class="honest-card">
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: Modern Open-Source Browser 2D/3D Floor Plan CAD with AutoCAD .DXF & 3D-Print .STL (35s)"
				subheading="See AGPL-3.0 browser-native 2D/3D floor plan drafting with zero Java install, live 3D cutaway inspection, AIA-layered AutoCAD R12 .DXF, and watertight FDM 3D-printable .STL export."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Questions About TrueDraft CAD vs. Sweet Home 3D</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio" class="btn btn-primary">Open CAD Studio Free →</a>
				<a href="/floor-plan-to-stl" class="btn">Inspect Watertight 3D-Print .STL</a>
			</div>
		</section>

		<!-- CROSS LINKS -->
		<section class="section">
			<h2>Related Open-Source Workflows &amp; Alternatives</h2>
			<div class="cross-links">
				{#each crossLinks as item}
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
		max-width: 860px;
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
		margin-bottom: 10px;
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
		max-width: 780px;
		line-height: 1.6;
	}

	/* FIT CHECKER */
	.checker-shell {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 24px;
	}

	.checker-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.ctrl-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.checker-quick {
		display: inline-flex;
		gap: 8px;
	}

	.quick-btn {
		appearance: none;
		border: 1px solid var(--td-line-strong);
		background: var(--td-bg);
		color: var(--td-ink-secondary);
		font-size: 12px;
		font-weight: 600;
		padding: 5px 10px;
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.quick-btn:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	.check-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
		padding-bottom: 20px;
		border-bottom: 1px solid var(--td-line);
	}

	.check-card {
		appearance: none;
		display: flex;
		align-items: flex-start;
		gap: 11px;
		text-align: left;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 12px 14px;
		cursor: pointer;
		color: var(--td-ink-secondary);
		font-size: 13.5px;
		line-height: 1.45;
		transition: border-color 120ms ease, background 120ms ease, color 120ms ease;
	}

	.check-card:hover {
		border-color: var(--td-accent);
		color: var(--td-ink);
	}

	.check-card.checked {
		background: var(--td-accent-soft);
		border-color: var(--td-accent-border);
		color: var(--td-ink);
		font-weight: 500;
	}

	.check-box {
		flex: 0 0 18px;
		width: 18px;
		height: 18px;
		margin-top: 1px;
		border: 1px solid var(--td-line-strong);
		background: var(--td-surface);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 12px;
		font-weight: 700;
		color: #ffffff;
	}

	.check-card.checked .check-box {
		background: var(--td-accent);
		border-color: var(--td-accent);
	}

	.score-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
		padding: 20px 0;
		border-bottom: 1px solid var(--td-line);
	}

	.score-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		padding: 14px 16px;
		min-width: 0;
	}

	.score-box.score-highlight {
		background: var(--td-accent-soft);
		border-color: var(--td-accent-border);
	}

	.score-label {
		font-size: 12px;
		font-weight: 600;
		color: var(--td-ink-secondary);
		margin-bottom: 6px;
	}

	.score-val {
		font-size: 24px;
		font-weight: 700;
		color: var(--td-ink);
		line-height: 1.2;
		margin-bottom: 4px;
	}

	.score-sub {
		font-size: 11.5px;
		color: var(--td-accent);
	}

	.verdict-panel {
		padding-top: 20px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 18px;
		flex-wrap: wrap;
	}

	.verdict-copy {
		flex: 1 1 360px;
	}

	.verdict-copy h3 {
		margin: 0 0 6px;
		font-size: 16px;
		color: var(--td-ink);
	}

	.verdict-copy p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.benchmark-notice {
		margin-top: 14px;
		padding: 14px 16px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	/* TABLES */
	.table-scroll {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		font-size: 13.5px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 11px 14px;
		border-bottom: 1px solid var(--td-line);
		border-right: 1px solid var(--td-line);
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.spec-table td {
		color: var(--td-ink-secondary);
		line-height: 1.5;
	}

	.three-col-table th,
	.three-col-table td {
		min-width: 185px;
	}

	.compare-table .highlight {
		background: var(--td-accent-soft);
		color: var(--td-ink);
	}

	.cell-ink {
		color: var(--td-ink);
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	/* HONEST SECTION */
	.honest-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.honest-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.honest-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	/* Q&A */
	.qa-list {
		display: grid;
		grid-template-columns: 1fr;
		border: 1px solid var(--td-line);
		background: var(--td-surface);
	}

	.qa-item {
		padding: 20px 22px;
		border-bottom: 1px solid var(--td-line);
	}

	.qa-item:last-child {
		border-bottom: none;
	}

	.qa-item p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
		max-width: 820px;
	}

	.inline-link {
		color: var(--td-accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.bottom-actions {
		margin-top: 20px;
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	/* CROSS LINKS */
	.cross-links {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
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

	@media (max-width: 960px) {
		.score-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 720px) {
		.check-grid,
		.honest-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 560px) {
		.page {
			padding: 36px 0 60px;
		}
		.checker-shell {
			padding: 16px;
		}
		.score-grid,
		.cross-links {
			grid-template-columns: 1fr;
		}
	}
</style>
