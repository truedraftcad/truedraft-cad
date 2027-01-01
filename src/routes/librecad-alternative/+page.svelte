<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type ProjectScope = 'room' | 'house_adu' | 'multi_story' | 'stl_model';
	type DeliverableId = 'dxf' | 'walkthrough3d' | 'pdf' | 'bom' | 'stl';

	let scope = $state<ProjectScope>('house_adu');
	let selected = $state<Record<DeliverableId, boolean>>({
		dxf: true,
		walkthrough3d: true,
		pdf: true,
		bom: true,
		stl: false
	});

	const SCOPE_OPTIONS: Array<{
		value: ProjectScope;
		label: string;
		templateHref: string;
		templateLabel: string;
		recommendedTier: string;
		recommendedPrice: number;
		scopeNote: string;
	}> = [
		{
			value: 'room',
			label: 'Single Room Remodel',
			templateHref: '/studio?template=kitchen-remodel',
			templateLabel: 'Open Kitchen Remodel Template ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Ideal for kitchen, bath, or studio remodels needing clean scaled PDF, .DXF, and drywall/tile .CSV takeoff.'
		},
		{
			value: 'house_adu',
			label: '2-Bed House / ADU',
			templateHref: '/studio?template=craftsman-2br',
			templateLabel: 'Open 2-Bed Craftsman Demo ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Full single-level residence or backyard ADU with automatic room sq-ft badges, schedules, and 1/4"=1\' blueprint sheets.'
		},
		{
			value: 'multi_story',
			label: 'Multi-Story Residence',
			templateHref: '/studio?template=two-story-house-1840',
			templateLabel: 'Open 2-Story House Template ->',
			recommendedTier: 'Pro Lifetime',
			recommendedPrice: 29,
			scopeNote: 'Aligned multi-level floors with Ghost Below stair alignment, stacked 3D cutaway, multi-sheet PDF packets, and Split-by-Floor .STL.'
		},
		{
			value: 'stl_model',
			label: '3D-Printed Scale Model',
			templateHref: '/studio?template=barndominium-3br',
			templateLabel: 'Open Barndominium 3D Demo ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Watertight binary .STL plates (1:50 to 1:200) with 1.2 mm FDM minimum wall enforcement and build-plate fit verification.'
		}
	];

	interface DeliverableSpec {
		id: DeliverableId;
		label: string;
		librecadNative: boolean;
		librecadStatus: string;
		librecadSteps: string;
		truedraftCapability: string;
	}

	const DELIVERABLES: DeliverableSpec[] = [
		{
			id: 'dxf',
			label: '2D DXF',
			librecadNative: true,
			librecadStatus: 'Manual 2D lines',
			librecadSteps: 'Draw parallel double-line walls, manually trim every corner and door opening, create AIA layers by hand, and save .DXF.',
			truedraftCapability: 'Parametric walls auto-miter and auto-cut door/window openings; exports clean AutoCAD R12 .DXF with 10 standard AIA layers (plus free .DXF import).'
		},
		{
			id: 'walkthrough3d',
			label: '3D Walkthrough',
			librecadNative: false,
			librecadStatus: 'Not supported (2D only)',
			librecadSteps: 'Export 2D .DXF, import into Blender, FreeCAD, or SketchUp, manually trace closed profiles, extrude walls, and cut openings.',
			truedraftCapability: 'Instant real-time Three.js 3D cutaway and first-person WASD walkthrough updated live on every wall, door, window, and stair edit.'
		},
		{
			id: 'pdf',
			label: 'Scaled Blueprint PDF',
			librecadNative: true,
			librecadStatus: 'Manual print layout',
			librecadSteps: 'Draw a title block border manually, configure paper scale in Print Preview, and compile separate door/window schedules in a spreadsheet.',
			truedraftCapability: 'One-click true-scale 1/4"=1\' (or 3/16", 1/8", 1:50, 1:100) vector PDF on Letter, 11x17, or Arch D 24x36 with ANSI title block and auto Sheet A2.0 schedules.'
		},
		{
			id: 'bom',
			label: 'Drywall/Flooring BOM',
			librecadNative: false,
			librecadStatus: 'Not supported',
			librecadSteps: 'Measure each room polygon with Info tools, manually subtract door/window openings, and build a custom Excel formula for drywall, paint, and flooring.',
			truedraftCapability: 'Automatic planar half-edge room sq-ft solver computes opening-subtracted 4x8 drywall sheets, 2-coat paint gallons, baseboard LF, and flooring +10% waste to .CSV.'
		},
		{
			id: 'stl',
			label: 'Binary STL',
			librecadNative: false,
			librecadStatus: 'Not supported (2D only)',
			librecadSteps: 'Rebuild walls as 3D solids in a separate mesh tool, thicken thin interior partitions for FDM nozzles, repair non-manifold normals, and export .STL.',
			truedraftCapability: 'Direct watertight binary .STL architectural scale-model exporter (1:50 to 1:200) with 1.2 mm minimum FDM wall enforcement and Split-by-Floor plates.'
		}
	];

	function toggleDeliverable(id: DeliverableId) {
		const activeCount = Object.values(selected).filter(Boolean).length;
		if (selected[id] && activeCount <= 1) return;
		selected[id] = !selected[id];
	}

	const activeScope = $derived(SCOPE_OPTIONS.find((s) => s.value === scope) ?? SCOPE_OPTIONS[1]);
	const activeDeliverables = $derived(DELIVERABLES.filter((d) => selected[d.id]));
	const librecadNativeCount = $derived(activeDeliverables.filter((d) => d.librecadNative).length);
	const missingInLibrecadCount = $derived(activeDeliverables.length - librecadNativeCount);

	const recommendedLicense = $derived.by(() => {
		if (scope === 'multi_story') {
			return {
				name: 'Pro Lifetime',
				price: 29,
				note: 'Unlocks unlimited multi-story projects, multi-sheet PDF packets (A1.1-A1.N + A2.0), stacked .OBJ, Split-by-Floor .STL, and combined multi-floor .CSV takeoffs.'
			};
		}
		return {
			name: 'Single Project Pack',
			price: 9,
			note: 'Unlocks clean unwatermarked PDF, AIA-layered AutoCAD .DXF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV takeoff for 1 project (or $29 Pro Lifetime for unlimited projects).'
		};
	});

	interface ComparisonRow {
		feature: string;
		truedraft: string;
		competitor: string;
	}

	const comparisonRows: ComparisonRow[] = [
		{
			feature: 'Open-Source License & Cost',
			truedraft: 'Open-source GNU AGPL-3.0; $0 free browser drafting & .DXF import, or $9/$29/$79 one-time for hosted clean exports (zero subscription)',
			competitor: 'Free open-source GNU GPLv2 desktop application ($0 forever)'
		},
		{
			feature: 'Browser vs. Desktop Install',
			truedraft: 'Runs natively in Chrome, Safari, Firefox, or Edge on Windows, macOS, Linux, and Chromebook with zero installation',
			competitor: 'Desktop Qt5 installer required for Windows, macOS, or Linux (2.2.x series); no browser version'
		},
		{
			feature: 'Architectural Wall & Opening Primitives',
			truedraft: 'Parametric walls with auto-mitered corners, doors and windows that auto-cut openings, 76 US architectural & MEP symbols, and stepped/spiral stairs',
			competitor: 'Generic 2D lines, polylines, arcs, circles, and blocks; walls and door openings are drafted and trimmed manually'
		},
		{
			feature: 'Real-Time 3D Cutaway & Walkthrough',
			truedraft: 'Live Three.js 3D cutaway and first-person WASD walkthrough with multi-story stacking and procedural floor finishes',
			competitor: 'Strictly 2D only; no 3D viewport, extrusion, or architectural cutaway'
		},
		{
			feature: 'AI Sketch, Photo & PDF Floor Plan Trace',
			truedraft: 'Built-in AI tracing converts hand sketches, photos, and PDF floor plans into scaled editable walls (2 free every 24h)',
			competitor: 'Manual raster image underlay tracing only; no AI wall or floor plan recognition'
		},
		{
			feature: 'Automatic Room Sq-Ft & BOM (.CSV)',
			truedraft: 'Planar half-edge room solver detects closed rooms automatically and exports opening-subtracted drywall, paint, baseboard, and flooring .CSV takeoffs',
			competitor: 'Manual polyline area queries only; no automatic room detection or construction material takeoff'
		},
		{
			feature: 'AutoCAD .DXF Import & AIA Layers',
			truedraft: 'Free client-side ASCII .DXF import (up to 1,200 walls) plus clean R12 .DXF export on 10 standard AIA layers',
			competitor: 'Native desktop .DXF reading and writing with full manual layer and block control'
		},
		{
			feature: '3D-Printable .STL & 3D .OBJ Export',
			truedraft: 'Watertight binary .STL (1:50-1:200 with 1.2 mm FDM wall check and Split-by-Floor plates) plus right-handed Y-up 3D .OBJ',
			competitor: 'No 3D .OBJ or 3D-printable .STL export'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Offline Desktop Mechanical & CNC 2D Drafting',
			detail: 'LibreCAD excels at 2D mechanical brackets, laser-cutter profiles, shop jigs, and CNC toolpath geometry where architectural wall assemblies do not apply.'
		},
		{
			title: 'Custom Precision Spline & Arc Geometry',
			detail: 'If your drawing relies heavily on tangent circles, ellipses, splines, custom hatch patterns, and classic command-line 2D geometry commands, LibreCAD gives direct low-level control.'
		},
		{
			title: 'Pure GPLv2 Desktop-Only Workflows',
			detail: 'Organizations that standardize exclusively on air-gapped Linux or Windows desktop workstations with zero browser dependency prefer LibreCAD as a lightweight native Qt5 binary.'
		},
		{
			title: 'Zero-Cost General .DXF Editing',
			detail: 'When you only need to inspect or tweak raw 2D .DXF linework on your desktop without 3D cutaways, scaled architectural blueprint packets, or construction BOMs, LibreCAD is free and proven.'
		}
	];

	const faqs = [
		{
			q: 'Is TrueDraft CAD also open-source like LibreCAD?',
			a: 'Yes. LibreCAD is licensed under GNU GPLv2, and TrueDraft CAD is open-source under GNU AGPL-3.0 on GitHub. You can inspect the geometry engine, planar room solver, AIA .DXF writer, and watertight .STL exporter directly, use the hosted browser studio free to draft and import .DXF files, or unlock clean hosted exports for a flat one-time fee ($9, $29, or $79).'
		},
		{
			q: 'Can I open a .DXF floor plan I started in LibreCAD inside TrueDraft CAD?',
			a: 'Yes. TrueDraft CAD includes a free client-side ASCII .DXF importer (R12 through R2018, up to 1,200 walls) that runs locally in your browser. It automatically infers units, filters layers, collapses parallel double-line walls, and extrudes your LibreCAD 2D plan into a live 3D cutaway and watertight .STL model.'
		},
		{
			q: 'Why is TrueDraft CAD faster than LibreCAD for house and ADU floor plans?',
			a: 'In LibreCAD, drawing a floor plan means placing individual parallel lines for every wall, trimming intersections, and manually breaking lines to insert doors or windows. TrueDraft CAD uses parametric architectural walls that miter corners automatically, cut openings when you drop a door or window, detect room square footage live, and build the 3D view simultaneously.'
		},
		{
			q: 'Can LibreCAD export 3D models or 3D-printable .STL files of a floor plan?',
			a: 'No. Per librecad.org (verified Dec 31, 2026), LibreCAD 2.2.x is strictly a 2D CAD application with no 3D viewport and no .OBJ or .STL mesh export. TrueDraft CAD generates real-time 3D cutaways and exports 3D .OBJ meshes and watertight binary .STL scale models (1:50 to 1:200 with 1.2 mm FDM minimum wall enforcement) directly from your 2D floor plan.'
		},
		{
			q: 'Can I trace a scanned PDF or hand-drawn sketch instead of drawing from scratch?',
			a: 'Yes. LibreCAD has no AI floor plan recognition, whereas TrueDraft CAD includes 2 free AI sketch/photo/PDF traces every 24 hours (zero signup) plus 2-point scale calibration so you can convert a realtor PDF or paper sketch into editable walls and export clean .DXF.'
		},
		{
			q: 'What if I pay for a one-time export license and decide to stay with LibreCAD?',
			a: 'Every Single Project ($9), Pro Lifetime ($29), and Studio ($79) one-time license includes a 14-day 100% money-back guarantee. Visit /refunds or email anders@truedraftcad.com within 14 days for a full refund.'
		}
	];

	const crossLinks = [
		{ href: '/qcad-alternative', label: 'QCAD Floor Plan Alternative' },
		{ href: '/freecad-alternative', label: 'FreeCAD Floor Plan Alternative' },
		{ href: '/draftsight-alternative', label: 'DraftSight Floor Plan Alternative' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Floor Plan Alternative' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Floor Plan Editor' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D-Print .STL' },
		{ href: '/open-source', label: 'Open Source (AGPL-3.0) Architecture' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (LibreCAD Alternative for Architectural Floor Plans)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/librecad-alternative',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				offers: [
					{
						'@type': 'Offer',
						name: 'Free Browser CAD Studio',
						price: '0.00',
						priceCurrency: 'USD'
					},
					{
						'@type': 'Offer',
						name: 'Single Project Pack (One-Time)',
						price: '9.00',
						priceCurrency: 'USD'
					},
					{
						'@type': 'Offer',
						name: 'Pro Lifetime License (One-Time)',
						price: '29.00',
						priceCurrency: 'USD'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((f) => ({
					'@type': 'Question',
					name: f.q,
					acceptedAnswer: { '@type': 'Answer', text: f.a }
				}))
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.truedraftcad.com/' },
					{
						'@type': 'ListItem',
						position: 2,
						name: 'No-Subscription CAD',
						item: 'https://www.truedraftcad.com/floor-plan-software-no-subscription'
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'LibreCAD Alternative',
						item: 'https://www.truedraftcad.com/librecad-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>LibreCAD Alternative for Architectural Floor Plans & 3D | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare LibreCAD (free GPLv2 desktop 2D CAD) vs TrueDraft CAD (open-source AGPL-3.0 browser 2D/3D floor plan CAD with .DXF import/export, live 3D, AI trace, BOM, and .STL)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/librecad-alternative" />
	<meta property="og:title" content="LibreCAD Alternative for Architectural Floor Plans & 3D | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Need parametric walls, live 3D cutaways, AI PDF tracing, material takeoffs, and 3D-print .STL beyond LibreCAD 2D lines? Compare open-source AGPL-3.0 TrueDraft CAD."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/librecad-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="LibreCAD Alternative for Architectural Floor Plans & 3D | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare LibreCAD 2.2.x (2D desktop GPLv2) vs TrueDraft CAD (open-source browser 2D/3D floor plan CAD with .DXF, scaled PDF, BOM, and watertight .STL)."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>LibreCAD Alternative Built for Architectural Floor Plans &amp; Live 3D</h1>
			<p class="lead">
				LibreCAD is a reliable open-source (GPLv2) desktop tool for general 2D linework, but it is
				strictly 2D with no parametric walls, no 3D cutaway, no AI PDF tracing, and no material
				takeoffs. TrueDraft CAD is also open-source (GNU AGPL-3.0), runs directly in your browser with
				free native <span class="mono">.DXF</span> import, and adds architectural walls, doors,
				windows, stairs, live 3D walkthroughs, opening-subtracted <span class="mono">.CSV</span>
				takeoffs, and watertight binary <span class="mono">.STL</span> scale models.
			</p>
			<div class="actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import a LibreCAD .DXF Free -></a>
				<a href="/studio?template=craftsman-2br" class="btn">Open 2D/3D Floor Plan Demo</a>
				<a href="/studio?action=trace" class="btn">Trace Sketch or PDF Free</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a
					href="https://github.com/truedraftcad/truedraft-cad"
					class="inline-link"
					rel="noopener noreferrer"
					target="_blank">GitHub</a
				> · Zero desktop install · Draft free forever, clean exports from $9 once ·
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>Architectural Floor Plan Workflow &amp; Deliverable Planner</h2>
			<p class="section-sub">
				Pick your building scope and toggle the deliverables you need. Compare manual 2D steps in
				LibreCAD against built-in architectural automation in TrueDraft CAD.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Project Scope</span>
						<div class="seg-row" role="group" aria-label="Project scope">
							{#each SCOPE_OPTIONS as opt}
								<button type="button" class="seg-btn" class:active={scope === opt.value} onclick={() => (scope = opt.value)}>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="ctrl-group">
						<span class="ctrl-label">Needed Deliverables (Toggle)</span>
						<div class="toggle-row" role="group" aria-label="Needed deliverables">
							{#each DELIVERABLES as item}
								<button
									type="button"
									class="toggle-btn"
									class:active={selected[item.id]}
									aria-pressed={selected[item.id]}
									onclick={() => toggleDeliverable(item.id)}
								>
									{selected[item.id] ? '[x]' : '[ ]'} {item.label}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="kpi-grid">
					<div class="kpi-box kpi-highlight">
						<div class="kpi-label">TrueDraft CAD Built-In</div>
						<div class="mono kpi-val">{activeDeliverables.length} / {activeDeliverables.length} outputs</div>
						<div class="kpi-sub mono">Free browser drafting &amp; preview</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">LibreCAD 2.2.x Native</div>
						<div class="mono kpi-val">{librecadNativeCount} / {activeDeliverables.length} outputs</div>
						<div class="kpi-sub mono">2D desktop linework only</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">External Tools Eliminated</div>
						<div class="mono kpi-val kpi-savings">{missingInLibrecadCount} {missingInLibrecadCount === 1 ? 'gap' : 'gaps'}</div>
						<div class="kpi-sub mono">No separate 3D/STL/BOM app needed</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Clean Hosted Export Tier</div>
						<div class="mono kpi-val">${recommendedLicense.price} once</div>
						<div class="kpi-sub mono">{recommendedLicense.name} (or self-host AGPL)</div>
					</div>
				</div>

				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Deliverable</th>
									<th>LibreCAD Status</th>
									<th>LibreCAD Manual Workflow</th>
									<th class="highlight">TrueDraft CAD Built-In Capability</th>
								</tr>
							</thead>
							<tbody>
								{#each activeDeliverables as item}
									<tr>
										<td class="cell-strong">{item.label}</td>
										<td class="mono">{item.librecadStatus}</td>
										<td>{item.librecadSteps}</td>
										<td class="highlight cell-ink">{item.truedraftCapability}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div class="calc-footer-row">
						<p class="tier-rec-note">
							<strong>Selected scope ({activeScope.label}):</strong> {activeScope.scopeNote} {recommendedLicense.note}
						</p>
						<a href={activeScope.templateHref} class="btn btn-primary btn-sm">{activeScope.templateLabel}</a>
					</div>
				</div>
			</div>

			<div class="benchmark-notice">
				<strong>Verified Dec 31, 2026 LibreCAD Baseline:</strong> Per official project documentation
				(<span class="mono">librecad.org</span>), LibreCAD is free open-source (GPLv2) desktop 2D CAD
				(2.2.x series, Qt5, Windows/macOS/Linux) built for general 2D drafting and DXF editing. It is
				strictly 2D with no 3D viewport, no parametric architectural wall/opening objects, no AI
				sketch/PDF tracing, no automatic room area or BOM CSV generator, and no 3D .OBJ/.STL export.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. LibreCAD</h2>
			<p class="section-sub">
				Both tools embrace open-source licensing and standard <a href="/floor-plan-to-dxf" class="inline-link">.DXF</a>
				interoperability. LibreCAD stays focused on general 2D desktop geometry, while TrueDraft CAD
				specializes in end-to-end architectural floor plans, live
				<a href="/dxf-to-3d-floor-plan" class="inline-link">DXF-to-3D</a> cutaways, and
				<a href="/floor-plan-to-stl" class="inline-link">3D-printable .STL</a> models.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>LibreCAD 2.2.x (GPLv2)</th>
						</tr>
					</thead>
					<tbody>
						{#each comparisonRows as row}
							<tr>
								<td class="cell-strong">{row.feature}</td>
								<td class="highlight cell-ink">{row.truedraft}</td>
								<td>{row.competitor}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="section">
			<h2>What You Get Free Before Paying Anything</h2>
			<p class="section-sub">
				Draft in the browser or import an existing LibreCAD <span class="mono">.DXF</span> at zero
				cost, inspect your live 3D cutaway in <a href="/blueprint-to-3d" class="inline-link">2D-to-3D mode</a>,
				and unlock clean hosted exports once (or self-host the AGPL-3.0 repository).
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Native client-side AutoCAD <span class="mono">.DXF</span> import</li>
						<li>Custom 1/16" imperial and metric dimensions</li>
						<li>14 architectural starter templates</li>
						<li>2 free AI sketch/PDF traces per 24 hours</li>
						<li>Live room sq-ft &amp; drywall/flooring takeoff</li>
						<li>Local <span class="mono">.truedraft.json</span> project backup</li>
					</ul>
				</div>
				<div class="tier-card">
					<div class="mono tier-price">$9 · One-Time</div>
					<h3>Single Project Pack</h3>
					<ul>
						<li>All clean formats for 1 complete project</li>
						<li>True-scale <span class="mono">1/4"=1'</span> vector PDF (A1.0 + A2.0)</li>
						<li>AIA-layered AutoCAD R12 <span class="mono">.DXF</span></li>
						<li>Full-scene 3D <span class="mono">.OBJ</span> &amp; watertight <span class="mono">.STL</span></li>
						<li>4K PNG, SVG, and <span class="mono">.CSV</span> material takeoff</li>
						<li>+5 AI sketch/PDF traces included</li>
					</ul>
				</div>
				<div class="tier-card tier-featured">
					<div class="mono tier-price">$29 · One-Time</div>
					<h3>Pro Lifetime</h3>
					<ul>
						<li>Unlimited single- and multi-story projects</li>
						<li>Multi-story PDF packets (A1.1-A1.N + A2.0)</li>
						<li>Stacked <span class="mono">.OBJ</span> &amp; Split-by-Floor <span class="mono">.STL</span></li>
						<li>Combined multi-floor <span class="mono">.CSV</span> takeoff</li>
						<li>25 AI sketch/PDF traces &amp; cloud save</li>
						<li>Studio &amp; Contractor 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm branding)</li>
					</ul>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>When to Choose LibreCAD Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built for architectural floor plans, live 3D cutaways, material takeoffs,
				and 3D-printable house models. LibreCAD remains the better choice if your project specifically
				calls for:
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

		<section class="section">
			<DemoVideoEmbed
				variant="sketch-dxf-3d"
				heading="Watch: Turn 2D Floor Plans & .DXF Files Into Live 3D, Scaled PDF & .STL (40s)"
				subheading="See how TrueDraft CAD moves beyond manual 2D linework to generate live 3D cutaways, AIA-layered AutoCAD .DXF files, scaled Blueprint PDFs, and watertight 3D-print .STL plates."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From LibreCAD</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="bottom-actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import LibreCAD .DXF Free -></a>
				<a href="/open-source" class="btn">Read AGPL-3.0 Source Docs</a>
			</div>
		</section>

		<section class="section">
			<h2>Related Comparisons &amp; CAD Workflows</h2>
			<div class="cross-links">
				{#each crossLinks as item}
					<a href={item.href} class="cross-link">{item.label} -></a>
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

	/* PLANNER */
	.calc-shell {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 24px;
	}

	.calc-controls {
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding-bottom: 22px;
		border-bottom: 1px solid var(--td-line);
	}

	.ctrl-group {
		display: flex;
		flex-direction: column;
		gap: 7px;
	}

	.ctrl-label {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.seg-row {
		display: inline-flex;
		flex-wrap: wrap;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		overflow: hidden;
		background: var(--td-bg);
		width: fit-content;
		max-width: 100%;
	}

	.seg-btn {
		appearance: none;
		border: none;
		border-right: 1px solid var(--td-line);
		background: transparent;
		color: var(--td-ink-secondary);
		padding: 8px 13px;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition: background 120ms ease, color 120ms ease;
	}

	.seg-btn:last-child {
		border-right: none;
	}

	.seg-btn:hover {
		background: var(--td-surface);
		color: var(--td-ink);
	}

	.seg-btn.active {
		background: var(--td-accent);
		color: #ffffff;
		font-weight: 600;
	}

	.toggle-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.toggle-btn {
		appearance: none;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink-secondary);
		padding: 8px 12px;
		font-family: var(--font-mono);
		font-size: 12.5px;
		font-weight: 500;
		cursor: pointer;
		transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
	}

	.toggle-btn:hover {
		background: var(--td-surface);
		color: var(--td-ink);
	}

	.toggle-btn.active {
		background: var(--td-accent-soft);
		border-color: var(--td-accent);
		color: var(--td-accent);
		font-weight: 600;
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 12px;
		padding: 20px 0;
		border-bottom: 1px solid var(--td-line);
	}

	.kpi-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		padding: 14px 16px;
		min-width: 0;
	}

	.kpi-box.kpi-highlight {
		background: var(--td-accent-soft);
		border-color: var(--td-accent-border);
	}

	.kpi-label {
		font-size: 12px;
		color: var(--td-ink-secondary);
		margin-bottom: 6px;
		font-weight: 500;
	}

	.kpi-val {
		font-size: 22px;
		font-weight: 700;
		color: var(--td-ink);
		line-height: 1.2;
		margin-bottom: 4px;
	}

	.kpi-val.kpi-savings {
		color: var(--td-success);
	}

	.kpi-sub {
		font-size: 11.5px;
		color: var(--td-accent);
	}

	.calc-table-wrap {
		padding-top: 20px;
	}

	.calc-footer-row {
		margin-top: 16px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		flex-wrap: wrap;
	}

	.tier-rec-note {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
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

	.two-col-table th:first-child,
	.two-col-table td:first-child {
		min-width: 185px;
		width: 24%;
	}

	.two-col-table th:not(:first-child),
	.two-col-table td:not(:first-child) {
		min-width: 240px;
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

	/* TIER GRID */
	.tier-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.tier-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.tier-card.tier-featured {
		border-color: var(--td-accent-border);
		background: var(--td-accent-soft);
	}

	.tier-price {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.tier-card ul {
		margin: 10px 0 0;
		padding-left: 18px;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.65;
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
		.kpi-grid,
		.tier-grid,
		.cross-links {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 640px) {
		.honest-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 560px) {
		.page {
			padding: 36px 0 60px;
		}
		.calc-shell {
			padding: 16px;
		}
		.kpi-grid,
		.tier-grid,
		.cross-links {
			grid-template-columns: 1fr;
		}
		.ctrl-group {
			width: 100%;
		}
		.seg-row {
			width: 100%;
		}
		.seg-btn {
			flex: 1 1 auto;
			text-align: center;
		}
	}
</style>
