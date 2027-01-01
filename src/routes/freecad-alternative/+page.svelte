<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type ProjectScope = 'room' | 'house_adu' | 'multi_story' | 'stl_model';
	type DeliverableId = 'trace' | 'walls3d' | 'dxf' | 'pdf' | 'bom' | 'stl';

	let scope = $state<ProjectScope>('house_adu');
	let selected = $state<Record<DeliverableId, boolean>>({
		trace: true,
		walls3d: true,
		dxf: true,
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
			label: 'Kitchen / Bath Remodel',
			templateHref: '/studio?template=kitchen-remodel',
			templateLabel: 'Open Kitchen Remodel Template ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Draft dimensioned remodel layouts in minutes with instant 3D cutaway, scaled PDF, AutoCAD .DXF, and drywall/flooring .CSV takeoff.'
		},
		{
			value: 'house_adu',
			label: 'House / Backyard ADU',
			templateHref: '/studio?template=craftsman-2br',
			templateLabel: 'Open 2-Bed Craftsman Demo ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Complete single-level residence or ADU with auto-mitered walls, room sq-ft badges, Sheet A2.0 door/window schedules, and 1/4"=1\' blueprint sheets.'
		},
		{
			value: 'multi_story',
			label: '2-Story Residence',
			templateHref: '/studio?template=two-story-house-1840',
			templateLabel: 'Open 2-Story House Template ->',
			recommendedTier: 'Pro Lifetime',
			recommendedPrice: 29,
			scopeNote: 'Multi-floor alignment with Ghost Below stair references, stacked 3D cutaway, multi-sheet PDF packets, and Split-by-Floor .STL scale plates.'
		},
		{
			value: 'stl_model',
			label: '3D-Printed House Model',
			templateHref: '/studio?template=barndominium-3br',
			templateLabel: 'Open Barndominium 3D Demo ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Direct watertight binary .STL plates (1:50 to 1:200) with 1.2 mm minimum FDM wall enforcement and build-plate fit check.'
		}
	];

	interface DeliverableSpec {
		id: DeliverableId;
		label: string;
		freecadWorkbenches: string;
		freecadSteps: string;
		truedraftCapability: string;
	}

	const DELIVERABLES: DeliverableSpec[] = [
		{
			id: 'trace',
			label: 'AI Sketch / PDF Trace',
			freecadWorkbenches: 'Not built-in (manual Image plane)',
			freecadSteps: 'Import an image plane in the desktop app, calibrate scale manually, and trace draft wires across Draft/Sketcher workbenches before extruding walls.',
			truedraftCapability: 'Built-in AI sketch, photo, and PDF floor plan tracer converts paper sketches or realtor PDFs into scaled editable CAD walls (2 free traces every 24h).'
		},
		{
			id: 'walls3d',
			label: '2D Plan + Live 3D Cutaway',
			freecadWorkbenches: 'BIM + Draft + Working Planes',
			freecadSteps: 'Configure grid snapping and working planes in the unified Arch/BIM workbench, build wall baselines, place window/door hosts, and manage tree visibility.',
			truedraftCapability: 'Single-canvas browser studio: draw parametric walls that auto-miter, drop doors/windows that auto-cut openings, and inspect live Three.js 3D cutaway & WASD walkthrough simultaneously.'
		},
		{
			id: 'dxf',
			label: 'AutoCAD .DXF Import/Export',
			freecadWorkbenches: 'Draft + DXF Preferences',
			freecadSteps: 'Configure legacy/C++ DXF importer/exporter preferences, clean imported 2D linework manually into Draft wires, and convert to BIM walls step by step.',
			truedraftCapability: 'Free client-side ASCII .DXF import with automatic double-line wall collapse, T/L junction closure, doorway bridging, and clean AIA-layered R12 .DXF export.'
		},
		{
			id: 'pdf',
			label: 'Scaled Blueprint PDF',
			freecadWorkbenches: 'TechDraw + Shape2DView',
			freecadSteps: 'Create a Section Plane, generate Shape2DView projections, insert TechDraw pages, place dimension annotations manually, and configure SVG title-block templates.',
			truedraftCapability: 'One-click true-scale 1/4"=1\' (or 3/16", 1/8", 1:50, 1:100) vector PDF on Letter, 11x17, or Arch D 24x36 with ANSI title block and auto Sheet A2.0 door/window schedules.'
		},
		{
			id: 'bom',
			label: 'Room Sq-Ft & Drywall BOM',
			freecadWorkbenches: 'BIM Schedule + Spreadsheet',
			freecadSteps: 'Create Space objects per room, configure BIM Schedule queries, and build custom Spreadsheet formulas for drywall sheets, paint gallons, and flooring waste.',
			truedraftCapability: 'Automatic planar half-edge room detection calculates opening-subtracted 4x8 drywall sheets, 2-coat paint gallons, baseboard LF, and flooring +10% waste to .CSV.'
		},
		{
			id: 'stl',
			label: 'Watertight 3D-Print .STL',
			freecadWorkbenches: 'BIM + Mesh Design + Scale',
			freecadSteps: 'Fuse wall/floor solids, scale to 1:100 manually, verify thin interior walls do not vanish for 0.4 mm FDM nozzles, tessellate in Mesh workbench, and check manifold errors.',
			truedraftCapability: 'Purpose-built architectural .STL exporter (1:50 to 1:200) enforces 1.2 mm minimum FDM wall thickness automatically and splits multi-story plans into printable floor plates.'
		}
	];

	function toggleDeliverable(id: DeliverableId) {
		const activeCount = Object.values(selected).filter(Boolean).length;
		if (selected[id] && activeCount <= 1) return;
		selected[id] = !selected[id];
	}

	const activeScope = $derived(SCOPE_OPTIONS.find((s) => s.value === scope) ?? SCOPE_OPTIONS[1]);
	const activeDeliverables = $derived(DELIVERABLES.filter((d) => selected[d.id]));

	const recommendedLicense = $derived.by(() => {
		if (scope === 'multi_story') {
			return {
				name: 'Pro Lifetime',
				price: 29,
				note: 'Unlocks unlimited multi-story projects, multi-sheet PDF packets (A1.1-A1.N + A2.0), stacked .OBJ, Split-by-Floor .STL, and combined multi-floor .CSV takeoffs for $29 once.'
			};
		}
		return {
			name: 'Single Project Pack',
			price: 9,
			note: 'Unlocks clean unwatermarked PDF, AIA-layered AutoCAD .DXF, 3D .OBJ, watertight .STL, SVG, 4K PNG, and .CSV takeoff for 1 project ($9 once, or $29 Pro Lifetime for unlimited projects).'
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
			competitor: 'Free open-source LGPLv2.1+ desktop CAD/BIM ($0 forever, community-funded)'
		},
		{
			feature: 'Installation & Hardware Footprint',
			truedraft: 'Zero-install web app running in Chrome, Safari, Firefox, or Edge on Windows, macOS, Linux, and Chromebook in seconds',
			competitor: 'Full desktop installer for Windows, macOS, or Linux (FreeCAD 26.3, released Dec 3, 2026); no browser studio'
		},
		{
			feature: 'Learning Curve for Floor Plans',
			truedraft: 'Minutes to first dimensioned 2D/3D floor plan with purpose-built architectural walls, doors, windows, stairs, and 76 US symbols',
			competitor: 'Steep multi-workbench learning curve across Draft, Sketcher, unified Arch + BIM, TechDraw, and Mesh workbenches'
		},
		{
			feature: 'AI Sketch, Photo & PDF Floor Plan Trace',
			truedraft: 'Built-in AI tracing converts hand sketches, photos, and PDF floor plans into scaled editable walls (2 free traces every 24h)',
			competitor: 'No AI floor plan trace; requires manual bitmap image calibration and tracing'
		},
		{
			feature: 'Parametric 3D Mechanical & NativeIFC BIM',
			truedraft: 'Focused on conceptual 2D/3D architectural floor plans, cutaways, .DXF, .OBJ, and .STL (not a mechanical STEP or IFC BIM suite)',
			competitor: 'Unmatched open-source parametric 3D mechanical CAD (PartDesign, Assembly, STEP/IGES) plus unified Arch + BIM workbench with NativeIFC support'
		},
		{
			feature: 'AutoCAD .DXF & Scaled Blueprint Sheets',
			truedraft: 'Free client-side .DXF import with double-line wall collapse + one-click 1/4"=1\' vector PDF (Sheet A1.0 + A2.0 door/window schedules) and AIA-layered R12 .DXF',
			competitor: 'Supports .DXF import/export and TechDraw 2D sheets, requiring manual section planes, Shape2DView setup, and template configuration'
		},
		{
			feature: 'Automatic Room Sq-Ft & Drywall BOM (.CSV)',
			truedraft: 'Automatic geometric room detection computes opening-subtracted drywall sheets, paint gallons, baseboard LF, and flooring +10% waste to .CSV',
			competitor: 'Requires manual Space objects, BIM Schedule setup, and custom Spreadsheet formulas'
		},
		{
			feature: '3D-Printable .STL Architectural Scale Models',
			truedraft: 'One-click watertight binary .STL (1:50 to 1:200) with 1.2 mm FDM minimum wall enforcement and Split-by-Floor plates',
			competitor: 'General mesh tessellation via Mesh workbench; manual scaling, wall thickening, and manifold cleanup required for thin architectural walls'
		}
	];

	const workflowSteps = [
		{
			step: '01',
			title: 'Start From AI Trace, Template, or .DXF',
			detail: 'Open /studio in any browser with zero install. Upload a hand sketch or PDF for AI wall tracing (/studio?action=trace), import an existing .DXF (/studio?modal=dxf), or load one of 14 residential/ADU starter templates.'
		},
		{
			step: '02',
			title: 'Draft Walls, Openings & Multi-Story Levels',
			detail: 'Draw imperial (1/16") or metric walls that auto-miter at every corner. Drop doors, windows, stairs, and 76 architectural/MEP symbols that cut openings cleanly without switching workbenches.'
		},
		{
			step: '03',
			title: 'Review Live 3D Cutaway & Automatic BOM',
			detail: 'Inspect the real-time Three.js 3D cutaway or walk through rooms in first-person WASD mode while the room solver updates live sq-ft badges and opening-subtracted drywall/flooring material counts.'
		},
		{
			step: '04',
			title: 'Export Clean PDF, .DXF, .OBJ, .STL & .CSV',
			detail: 'Download free local .truedraft.json backups anytime, or unlock clean true-scale Blueprint PDFs, AIA-layered AutoCAD .DXF (ready for FreeCAD or AutoCAD), 3D .OBJ, watertight .STL, and .CSV takeoffs from $9 once.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'Parametric 3D Mechanical Engineering & STEP/IGES Solids',
			detail: 'FreeCAD 26.3 is built for constraint-driven mechanical parts, sheet metal, assemblies, finite element analysis (FEM), and industrial STEP/IGES solid exchange where a floor plan studio does not apply.'
		},
		{
			title: 'NativeIFC BIM Models & openBIM Coordination',
			detail: 'If your architectural project requires NativeIFC schema authoring, IFC property sets, custom structural beam framing, or full BIM tree hierarchy, FreeCAD\'s unified Arch + BIM workbench is the right open-source engine.'
		},
		{
			title: 'Custom Roof Framing, Terrains & Freeform 3D Geometry',
			detail: 'Projects requiring complex custom gable/hip roof trusses, site topography meshes, or arbitrary 3D boolean operations belong in a full 3D solid modeler like FreeCAD.'
		},
		{
			title: 'Offline LGPLv2.1+ Desktop & Python Scripting',
			detail: 'Engineers who run offline desktop workstations with custom Python macros, parametric spreadsheets, or CNC CAM toolpaths will want FreeCAD installed locally.'
		}
	];

	const faqs = [
		{
			q: 'How does FreeCAD 26.3 compare to TrueDraft CAD for house and remodel floor plans?',
			a: 'Per freecad.org (verified Dec 2026), FreeCAD 26.3 (released December 3, 2026, following 1.0 in Nov 2024 and 1.1 in Mar 2026) is free open-source LGPLv2.1+ desktop CAD/BIM with a unified Arch + BIM workbench and NativeIFC support. It is extraordinarily powerful for mechanical solids and full BIM, but requires a desktop install and a steep multi-workbench workflow. TrueDraft CAD (open-source GNU AGPL-3.0) runs directly in your browser so remodelers, homeowners, builders, and makers can produce dimensioned 2D/3D floor plans, AI sketch traces, drywall BOMs, and watertight .STL models in minutes.'
		},
		{
			q: 'Can I use TrueDraft CAD and FreeCAD together on the same project?',
			a: 'Yes. Many makers and builders draft or AI-trace a conceptual floor plan rapidly in TrueDraft CAD, then export AIA-layered AutoCAD R12 .DXF or 3D .OBJ meshes to bring into FreeCAD for custom structural detailing, cabinetry, or mechanical enclosures. You can also import 2D ASCII .DXF plans from FreeCAD into TrueDraft CAD for instant 3D cutaways and room BOMs.'
		},
		{
			q: 'Does FreeCAD have AI photo or PDF floor plan tracing?',
			a: 'No. FreeCAD requires importing a raster image plane, manually scaling it, and tracing walls by hand across Draft or BIM tools. TrueDraft CAD includes built-in AI sketch, photo, and PDF-to-CAD tracing (2 free traces every 24 hours, zero signup) plus 2-point scale calibration.'
		},
		{
			q: 'Why is TrueDraft CAD easier for 3D-printed house scale models (.STL)?',
			a: 'In FreeCAD, exporting a house floor plan for FDM 3D printing requires manually fusing solids, scaling down to 1:100, thickening thin interior partitions so a 0.4 mm nozzle can slice them, and verifying manifold normals in the Mesh workbench. TrueDraft CAD includes a dedicated architectural .STL exporter (1:50 to 1:200) with automatic 1.2 mm minimum FDM wall enforcement and Split-by-Floor plates.'
		},
		{
			q: 'Are TrueDraft CAD drawings ready for building permits?',
			a: 'TrueDraft CAD produces conceptual architectural floor plans, true-scale vector PDFs, AutoCAD .DXF files, and material estimates for planning, remodels, and contractor bids. Always verify measurements on site; building permit submissions may require review and a stamp from a licensed architect or structural engineer.'
		},
		{
			q: 'Is there a subscription or refund policy for TrueDraft CAD?',
			a: 'There are zero subscriptions. Browser drafting and .DXF import are free forever, and clean hosted export packs are one-time payments ($9 Single Project, $29 Pro Lifetime, $79 Studio 5 Seats). Every paid license includes a 14-day 100% money-back guarantee via /refunds or anders@truedraftcad.com.'
		}
	];

	const crossLinks = [
		{ href: '/qcad-alternative', label: 'QCAD Floor Plan Alternative' },
		{ href: '/librecad-alternative', label: 'LibreCAD Architectural Alternative' },
		{ href: '/revit-floor-plan-alternative', label: 'Revit Floor Plan Alternative' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to Live 3D' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D-Print .STL' },
		{ href: '/open-source', label: 'Open Source (AGPL-3.0) Architecture' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebPage',
				name: 'FreeCAD Alternative for Fast Browser Floor Plans & 3D | TrueDraft CAD',
				url: 'https://www.truedraftcad.com/freecad-alternative',
				description: 'Compare FreeCAD 26.3 (LGPLv2.1+ desktop CAD/BIM with unified Arch+BIM and NativeIFC) vs TrueDraft CAD (open-source AGPL-3.0 browser floor plan studio with AI sketch trace, .DXF, live 3D, BOM, and watertight .STL).'
			},
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (FreeCAD Alternative for Architectural Floor Plans)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/freecad-alternative',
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
					},
					{
						'@type': 'Offer',
						name: 'Studio & Contractor 5-Seat License (One-Time)',
						price: '79.00',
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
						name: 'FreeCAD Alternative',
						item: 'https://www.truedraftcad.com/freecad-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>FreeCAD Alternative for Fast Browser Floor Plans & 3D | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare FreeCAD 26.3 (open-source desktop CAD/BIM) vs TrueDraft CAD (open-source AGPL-3.0 browser floor plan studio): instant walls/doors/windows, AI sketch trace, .DXF, live 3D, BOM, and watertight .STL."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/freecad-alternative" />
	<meta property="og:title" content="FreeCAD Alternative for Fast Browser Floor Plans & 3D | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Love open-source CAD but want a faster floor plan workflow than FreeCAD's multi-workbench desktop setup? Draft 2D/3D plans in your browser with AI trace, .DXF, drywall BOM, and .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/freecad-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="FreeCAD Alternative for Fast Browser Floor Plans & 3D | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare FreeCAD 26.3 (LGPLv2.1+ desktop BIM/CAD) vs TrueDraft CAD (AGPL-3.0 browser floor plan studio with AI trace, .DXF, live 3D cutaway, BOM, and watertight .STL)."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>FreeCAD Alternative for Fast Browser Floor Plans &amp; 3D Cutaways</h1>
			<p class="lead">
				FreeCAD <span class="mono">26.3</span> (LGPLv2.1+) is unmatched for full parametric 3D mechanical
				engineering, STEP/IGES solids, and NativeIFC BIM models, but it requires a heavy desktop install
				and a steep multi-workbench learning curve with no browser studio or AI sketch-to-CAD trace.
				TrueDraft CAD is an open-source (GNU AGPL-3.0) browser floor plan studio built for remodelers,
				homeowners, builders, and makers who want instant walls, doors, windows, AI sketch/PDF tracing,
				<span class="mono">.DXF</span> import/export, live 3D walkthroughs, drywall BOM takeoffs, and
				watertight <span class="mono">.STL</span> scale models in minutes.
			</p>
			<div class="actions">
				<a href="/studio" class="btn btn-primary">Launch Browser CAD Studio Free -></a>
				<a href="/studio?action=trace" class="btn">Trace Sketch or PDF Free</a>
				<a href="/studio?modal=dxf" class="btn">Import a .DXF Floor Plan</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a href="/open-source" class="inline-link">Open Source &amp; GitHub</a> · Zero desktop install ·
				$0 to draw &amp; try · Clean export packs
				<a href="/pricing" class="inline-link">$9 / $29 / $79 once</a> ·
				<a href="/refunds" class="inline-link">14-day easy refunds</a>.
			</p>
		</section>

		<section class="section">
			<h2>Floor Plan Workflow &amp; Deliverable Comparison Planner</h2>
			<p class="section-sub">
				Select your residential or maker scope and toggle the outputs you need. Compare FreeCAD 26.3's
				multi-workbench desktop steps against TrueDraft CAD's single-canvas browser workflow.
			</p>

			<div class="calc-shell">
				<div class="calc-controls">
					<div class="ctrl-group">
						<span class="ctrl-label">Project Scope</span>
						<div class="seg-row" role="group" aria-label="Project scope">
							{#each SCOPE_OPTIONS as opt}
								<button
									type="button"
									class="seg-btn"
									class:active={scope === opt.value}
									onclick={() => (scope = opt.value)}
								>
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
						<div class="kpi-label">TrueDraft CAD Workflow</div>
						<div class="mono kpi-val">1 browser studio</div>
						<div class="kpi-sub mono">Zero install, instant 2D + 3D</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">FreeCAD 26.3 Setup</div>
						<div class="mono kpi-val">Desktop + 3-5 WBs</div>
						<div class="kpi-sub mono">BIM, Draft, TechDraw, Mesh</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">AI Sketch / PDF Trace</div>
						<div class="mono kpi-val kpi-savings">2 free / 24h</div>
						<div class="kpi-sub mono">Not built into FreeCAD</div>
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
									<th>FreeCAD 26.3 Workbenches</th>
									<th>FreeCAD Multi-Workbench Steps</th>
									<th class="highlight">TrueDraft CAD Browser Workflow</th>
								</tr>
							</thead>
							<tbody>
								{#each activeDeliverables as item}
									<tr>
										<td class="cell-strong">{item.label}</td>
										<td class="mono">{item.freecadWorkbenches}</td>
										<td>{item.freecadSteps}</td>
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
				<strong>Verified Dec 2026 FreeCAD Baseline:</strong> Per official project documentation
				(<span class="mono">freecad.org</span>), FreeCAD <span class="mono">26.3</span> (released
				December 3, 2026, following <span class="mono">1.0</span> in November 2024 and
				<span class="mono">1.1</span> in March 2026) is free open-source LGPLv2.1+ desktop CAD/BIM
				for Windows, macOS, and Linux featuring a unified Arch + BIM workbench and NativeIFC support.
				It has no browser-native studio and no built-in AI photo/sketch-to-CAD wall recognition.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. FreeCAD 26.3</h2>
			<p class="section-sub">
				Both projects are open-source and respect open file formats. FreeCAD is a full general-purpose
				desktop mechanical &amp; BIM platform; TrueDraft CAD is a streamlined browser studio tailored
				specifically to architectural floor plans,
				<a href="/dxf-to-3d-floor-plan" class="inline-link">DXF-to-3D</a> cutaways, and
				<a href="/floor-plan-to-stl" class="inline-link">3D-printable .STL</a> scale models.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>FreeCAD 26.3 (LGPLv2.1+)</th>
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
			<h2>Real Workflow Walkthrough: From Concept to Blueprint PDF, .DXF &amp; .STL in Minutes</h2>
			<p class="section-sub">
				Go from a rough remodel sketch or existing .DXF to dimensioned drawings, live 3D cutaways,
				and fabrication files without configuring desktop workbenches or templates.
			</p>
			<div class="step-grid">
				{#each workflowSteps as item}
					<div class="step-card">
						<div class="mono step-num">STEP {item.step}</div>
						<h3>{item.title}</h3>
						<p>{item.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section">
			<h2>Open-Source &amp; One-Time Export Pricing</h2>
			<p class="section-sub">
				Draft unlimited floor plans free in your browser with zero signup. Pay once only for clean
				hosted exports, or self-host the open-source AGPL-3.0 repository. See full details on the
				<a href="/pricing" class="inline-link">Pricing page</a>.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Free client-side AutoCAD <span class="mono">.DXF</span> import</li>
						<li>2 free AI sketch/PDF traces per 24 hours</li>
						<li>Live room sq-ft &amp; drywall/flooring takeoff</li>
						<li>14 residential, ADU &amp; remodel templates</li>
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
						<li>Vector <span class="mono">.SVG</span>, 4K PNG, and <span class="mono">.CSV</span> BOM</li>
						<li>14-day 100% money-back guarantee</li>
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
						<li>Studio 5-seat tier: <span class="mono">$79</span> once (500 AI traces, firm title block)</li>
					</ul>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>When to Keep FreeCAD 26.3 Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is purpose-built for fast architectural floor plans, remodel layouts, client 3D
				previews, and 3D-printable scale models. Keep FreeCAD 26.3 on your desktop when your project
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
				variant="stl-dxf"
				heading="Watch: Floor Plan to Watertight 3D-Print .STL & AutoCAD .DXF (35s)"
				subheading="See how TrueDraft CAD edits a multi-story floor plan in 2D and live 3D cutaway, then exports watertight Split-by-Floor .STL plates and AIA-layered AutoCAD R12 .DXF in seconds."
			/>
		</section>

		<section class="section">
			<h2>Questions About FreeCAD vs. TrueDraft CAD</h2>
			<div class="qa-list">
				{#each faqs as item}
					<div class="qa-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			<div class="disclaimer-box">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates conceptual architectural
				floor plans, true-scale drawings, and material estimates for space planning, remodeling, and
				contractor communication. Verify all measurements on site before construction; building permit
				submissions may require review and a stamp from a licensed architect or structural engineer.
				Every paid export pack includes a
				<a href="/refunds" class="inline-link">14-day full money-back guarantee</a>.
			</div>
			<div class="bottom-actions">
				<a href="/studio" class="btn btn-primary">Launch Browser CAD Studio Free -></a>
				<a href="/pricing" class="btn">View One-Time Pricing</a>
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

	.benchmark-notice,
	.disclaimer-box {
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

	/* WORKFLOW STEPS */
	.step-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.step-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		padding: 20px;
	}

	.step-num {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.step-card p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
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
		.honest-grid,
		.step-grid {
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
