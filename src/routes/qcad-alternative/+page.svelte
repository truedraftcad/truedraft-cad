<script lang="ts">
	import { TRUEDRAFT_VERSION } from '#lib/seo/entity.js';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type ProjectScope = 'room' | 'house_adu' | 'multi_story' | 'stl_model';
	type DeliverableId = 'dxf' | 'walkthrough3d' | 'trace' | 'bom' | 'stl';

	let scope = $state<ProjectScope>('house_adu');
	let selected = $state<Record<DeliverableId, boolean>>({
		dxf: true,
		walkthrough3d: true,
		trace: true,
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
			scopeNote: 'Ideal for kitchen, bath, or studio renovations needing scaled 1/4"=1\' PDF, clean .DXF, and opening-subtracted drywall/tile .CSV takeoff.'
		},
		{
			value: 'house_adu',
			label: '2-Bed House / ADU',
			templateHref: '/studio?template=craftsman-2br',
			templateLabel: 'Open 2-Bed Craftsman Demo ->',
			recommendedTier: 'Single Project Pack',
			recommendedPrice: 9,
			scopeNote: 'Full single-level residence or backyard ADU with automatic room sq-ft badges, Sheet A2.0 door/window schedules, and instant 3D cutaway.'
		},
		{
			value: 'multi_story',
			label: 'Multi-Story Residence',
			templateHref: '/studio?template=two-story-house-1840',
			templateLabel: 'Open 2-Story House Template ->',
			recommendedTier: 'Pro Lifetime',
			recommendedPrice: 29,
			scopeNote: 'Stacked multi-floor levels with Ghost Below stair alignment, multi-sheet PDF packets (A1.1-A1.N + A2.0), and Split-by-Floor .STL plates.'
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
		qcadNative: boolean;
		qcadStatus: string;
		qcadSteps: string;
		truedraftCapability: string;
	}

	const DELIVERABLES: DeliverableSpec[] = [
		{
			id: 'dxf',
			label: '2D DXF Walls & Layers',
			qcadNative: true,
			qcadStatus: 'Manual 2D lines',
			qcadSteps: 'Draw parallel double-line walls manually, break and trim every T/L intersection and doorway by hand, and organize layers manually.',
			truedraftCapability: 'Parametric walls auto-miter and auto-cut door/window openings; free client-side .DXF import collapses double-line walls, closes T/L junctions, bridges doorways, and exports AIA-layered R12 .DXF.'
		},
		{
			id: 'walkthrough3d',
			label: '3D Architectural View',
			qcadNative: false,
			qcadStatus: 'Not supported (2D only)',
			qcadSteps: 'QCAD Community and QCAD Professional ($48) are strictly 2D desktop tools. You must export .DXF to Blender, FreeCAD, or SketchUp and rebuild walls in 3D.',
			truedraftCapability: 'Instant real-time Three.js 3D cutaway and first-person WASD walkthrough updated live on every wall, door, window, and staircase edit.'
		},
		{
			id: 'trace',
			label: 'AI Sketch/PDF-to-CAD',
			qcadNative: false,
			qcadStatus: 'Manual bitmap underlay',
			qcadSteps: 'Import a raster bitmap, manually scale it with reference points, and trace every single wall segment line by line.',
			truedraftCapability: 'Built-in AI sketch, photo, and PDF floor plan tracing converts existing layouts into scaled editable CAD walls (2 free traces every 24 hours, zero signup).'
		},
		{
			id: 'bom',
			label: 'Room Sq-Ft & Drywall BOM',
			qcadNative: false,
			qcadStatus: 'Manual polygon query',
			qcadSteps: 'Click around each room perimeter with the Polygonal Area info tool, subtract doors and windows manually, and build a spreadsheet for drywall, paint, and flooring.',
			truedraftCapability: 'Automatic geometric room detection computes room sq-ft badges and exports opening-subtracted 4x8 drywall sheets, 2-coat paint gallons, baseboard LF, and flooring +10% waste to .CSV.'
		},
		{
			id: 'stl',
			label: 'Watertight 3D-Print .STL',
			qcadNative: false,
			qcadStatus: 'Not supported (2D only)',
			qcadSteps: 'No 3D mesh engine or .STL export exists in QCAD. Converting a 2D plan to a printable house model requires rebuilding watertight solids in a separate 3D app.',
			truedraftCapability: 'One-click watertight binary .STL architectural scale-model export (1:50 to 1:200) with 1.2 mm FDM minimum wall enforcement and Split-by-Floor plates.'
		}
	];

	function toggleDeliverable(id: DeliverableId) {
		const activeCount = Object.values(selected).filter(Boolean).length;
		if (selected[id] && activeCount <= 1) return;
		selected[id] = !selected[id];
	}

	const activeScope = $derived(SCOPE_OPTIONS.find((s) => s.value === scope) ?? SCOPE_OPTIONS[1]);
	const activeDeliverables = $derived(DELIVERABLES.filter((d) => selected[d.id]));
	const qcadNativeCount = $derived(activeDeliverables.filter((d) => d.qcadNative).length);
	const missingInQcadCount = $derived(activeDeliverables.length - qcadNativeCount);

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
			feature: 'License & Pricing',
			truedraft: 'Open-source GNU AGPL-3.0; $0 free browser drafting & .DXF import, or $9 Single Project / $29 Pro Lifetime / $79 Studio (5 seats) one-time with $0 renewals',
			competitor: 'QCAD Community Edition: free GNU GPLv3 (2D only). QCAD Professional: $48.00 one-time single-user desktop download (1 year of updates included; optional yearly renewal at 30% discount; site/server licenses higher)'
		},
		{
			feature: 'Platform & Installation',
			truedraft: 'Runs directly in Chrome, Safari, Firefox, or Edge on Windows, macOS, Linux, and Chromebook with zero installation',
			competitor: 'Requires desktop installer on Windows, macOS, or Linux; no browser-based studio'
		},
		{
			feature: 'DXF Import & Wall Cleanup',
			truedraft: 'Free client-side ASCII .DXF import with automatic double-line wall collapse, T/L junction closure, doorway bridging, layer filtering, and geometric room detection',
			competitor: 'Native desktop .DXF editing (QCAD Pro adds .DWG and expanded DXF version support); imports raw 2D entities without architectural wall/room recognition'
		},
		{
			feature: 'Architectural Wall & Opening Tools',
			truedraft: 'Parametric walls with auto-mitered corners, doors and windows that auto-cut openings, 76 US architectural & MEP symbols, and stepped/spiral stairs',
			competitor: 'General-purpose 2D lines, polylines, arcs, hatches, and part library blocks; walls and openings are drawn and trimmed manually'
		},
		{
			feature: '3D Architectural View & Walkthrough',
			truedraft: 'Instant live Three.js 3D cutaway and first-person WASD walkthrough synced to every 2D edit',
			competitor: 'Strictly 2D desktop CAD in both Community and Professional editions; no 3D architectural view'
		},
		{
			feature: 'AI Sketch & PDF-to-CAD Trace',
			truedraft: 'Built-in AI tracing converts hand sketches, photos, and PDF floor plans into scaled editable walls (2 free traces every 24h)',
			competitor: 'Manual raster bitmap underlay tracing only; no AI floor plan recognition'
		},
		{
			feature: 'Room Sq-Ft & Drywall/Flooring BOM',
			truedraft: 'Automatic geometric room solver detects closed spaces and exports opening-subtracted drywall, paint, baseboard, and flooring .CSV takeoffs',
			competitor: 'Manual area info measurement only; no automatic room area labels or construction material BOM'
		},
		{
			feature: 'Export Formats (.DXF, .PDF, .OBJ, .STL, .SVG)',
			truedraft: 'True-scale vector PDF (A1.0 + A2.0 schedules), AIA-layered AutoCAD R12 .DXF, 3D .OBJ, watertight binary .STL (1:50-1:200), vector .SVG, 4K PNG, and .CSV',
			competitor: '2D .DXF, .PDF, .SVG, and bitmaps (plus .DWG in QCAD Pro); no 3D .OBJ or watertight 3D-print .STL'
		}
	];

	const workflowSteps = [
		{
			step: '01',
			title: 'Export ASCII .DXF From QCAD',
			detail: 'Save your existing 2D floor plan from QCAD Community or QCAD Professional as standard ASCII .DXF (R12 through R2018) at 1:1 drawing units.'
		},
		{
			step: '02',
			title: 'Import Locally in Your Browser (Free)',
			detail: 'Open /studio?modal=dxf and drop your .DXF file. TrueDraft CAD parses it locally in your browser, filters out title-block or furniture layers, collapses parallel double-line walls, closes T/L junctions, and bridges doorway gaps automatically.'
		},
		{
			step: '03',
			title: 'Verify Rooms, Doors & Live 3D Cutaway',
			detail: 'Check the automatic geometric room detection and sq-ft labels, place parametric doors, windows, and stairs that cut openings automatically, and inspect the live Three.js 3D cutaway or WASD walkthrough.'
		},
		{
			step: '04',
			title: 'Export Scaled PDF, AIA .DXF, .CSV BOM & .STL',
			detail: 'Download free watermarked proofs and local .truedraft.json backups anytime, or unlock clean true-scale 1/4"=1\' PDFs with Sheet A2.0 schedules, AIA-layered R12 .DXF, drywall/flooring .CSV takeoffs, 3D .OBJ, and watertight .STL from $9 once.'
		}
	];

	const whenCompetitorItems = [
		{
			title: 'General-Purpose 2D Mechanical & Technical Drafting',
			detail: 'QCAD excels at 2D mechanical parts, electrical schematics, laser-cutter profiles, shop drawings, and precision tolerance geometry where architectural wall assemblies do not apply.'
		},
		{
			title: 'Native Binary .DWG & Expanded DXF Versions',
			detail: 'QCAD Professional ($48 one-time) reads and writes native binary .DWG files and multiple DXF revisions directly on the desktop without converting to ASCII .DXF first.'
		},
		{
			title: 'ECMAScript CAD Scripting & Command-Line Automation',
			detail: 'If your workflow depends on QCAD\'s full ECMAScript (JavaScript) API, headless batch CLI tools (dwg2pdf, dwg2svg), or QCAD/CAM G-code generation, keep QCAD on your desktop.'
		},
		{
			title: 'Offline Desktop-Only 2D Workstations',
			detail: 'Teams operating air-gapped Linux, Windows, or macOS machines strictly for 2D vector drafting without 3D cutaways, AI tracing, or architectural BOMs get a fast native Qt binary with QCAD.'
		}
	];

	const faqs = [
		{
			q: 'How does QCAD pricing compare to TrueDraft CAD in 2026-2027?',
			a: 'Per qcad.org (verified Dec 2026), QCAD Community Edition is free open-source GNU GPLv3 desktop software (2D only), and QCAD Professional from RibbonSoft GmbH is a $48.00 one-time single-user perpetual download license including 1 year of updates (with optional yearly update renewal at a 30% discount; site and server licenses cost more). TrueDraft CAD is open-source GNU AGPL-3.0, free to draft and import .DXF in any browser, and offers one-time hosted export unlocks at $9 (Single Project), $29 (Pro Lifetime), or $79 (Studio 5 Seats) with no recurring fees.'
		},
		{
			q: 'Can I open a QCAD .DXF floor plan in TrueDraft CAD?',
			a: 'Yes. Export your QCAD plan as ASCII .DXF and open it in TrueDraft CAD\'s free client-side .DXF importer (/studio?modal=dxf). The importer runs locally in your browser and performs automatic double-line wall collapse, T/L junction closure, doorway bridging, unit inference, and geometric room detection so your 2D QCAD plan immediately becomes an editable 2D/3D architectural model.'
		},
		{
			q: 'Does QCAD Professional support 3D architectural views or .STL export?',
			a: 'No. Both QCAD Community Edition and QCAD Professional ($48) are strictly 2D desktop CAD applications. They do not include a 3D architectural viewport, 3D walkthrough, or watertight .STL 3D print export. TrueDraft CAD generates a live 3D cutaway from your 2D walls and exports 3D .OBJ and watertight binary .STL scale models (1:50 to 1:200 with 1.2 mm minimum FDM wall thickness).'
		},
		{
			q: 'Can TrueDraft CAD trace a hand sketch or PDF floor plan into CAD?',
			a: 'Yes. QCAD requires manual bitmap underlay tracing line by line. TrueDraft CAD includes built-in AI sketch, photo, and PDF-to-CAD tracing with 2 free traces every 24 hours (no signup required) plus 2-point scale calibration, turning paper sketches or realtor PDFs into editable walls and AIA-layered .DXF files.'
		},
		{
			q: 'Are TrueDraft CAD plans stamped for building permits?',
			a: 'TrueDraft CAD produces conceptual architectural floor plans, true-scale blueprint PDFs, AIA-layered .DXF files, and material estimates for space planning, remodels, and contractor bids. Always verify measurements on site; permit submissions in your jurisdiction may require review and a stamp from a licensed architect or structural engineer.'
		},
		{
			q: 'Does TrueDraft CAD offer a refund if I prefer QCAD?',
			a: 'Yes. Every one-time license ($9 Single Project, $29 Pro Lifetime, $79 Studio) is covered by a 14-day 100% money-back guarantee. Request a refund directly at /refunds or by emailing anders@truedraftcad.com within 14 days.'
		}
	];

	const crossLinks = [
		{ href: '/librecad-alternative', label: 'LibreCAD Architectural Alternative' },
		{ href: '/freecad-alternative', label: 'FreeCAD Floor Plan Alternative' },
		{ href: '/draftsight-alternative', label: 'DraftSight Floor Plan Alternative' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Floor Plan Editor' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan Converter' },
		{ href: '/open-source', label: 'Open Source (AGPL-3.0) Architecture' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebPage',
				name: 'QCAD Alternative for 2D & 3D Architectural Floor Plans | TrueDraft CAD',
				url: 'https://www.truedraftcad.com/qcad-alternative',
				description: 'Compare QCAD Community (free GPLv3) and QCAD Professional ($48 one-time 2D desktop CAD) vs TrueDraft CAD (open-source AGPL-3.0 browser 2D/3D floor plan CAD with .DXF import/export, live 3D, AI trace, BOM, and .STL).'
			},
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD (QCAD Alternative for Architectural Floor Plans)',
				softwareVersion: TRUEDRAFT_VERSION,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux, Chromebook)',
				url: 'https://www.truedraftcad.com/qcad-alternative',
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
						name: 'QCAD Alternative',
						item: 'https://www.truedraftcad.com/qcad-alternative'
					}
				]
			}
		]
	});
</script>

<svelte:head>
	<title>QCAD Alternative for 2D & 3D Architectural Floor Plans | TrueDraft CAD</title>
	<meta
		name="description"
		content="Compare QCAD Community (free GPLv3) & QCAD Pro ($48 one-time 2D desktop CAD) vs TrueDraft CAD (open-source AGPL-3.0 browser 2D/3D floor plan CAD with .DXF import, live 3D, AI trace, BOM, and .STL)."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/qcad-alternative" />
	<meta property="og:title" content="QCAD Alternative for 2D & 3D Architectural Floor Plans | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Move beyond 2D desktop lines in QCAD. Import QCAD .DXF files free in your browser with automatic double-line wall collapse, live 3D cutaways, AI PDF tracing, room BOMs, and watertight .STL."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://www.truedraftcad.com/qcad-alternative" />
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="QCAD Alternative for 2D & 3D Architectural Floor Plans | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Compare QCAD Community & QCAD Pro ($48) vs open-source AGPL-3.0 TrueDraft CAD: zero-install browser 2D/3D floor plans, .DXF import/export, AI trace, drywall BOM, and .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>QCAD Alternative Built for 2D &amp; 3D Architectural Floor Plans</h1>
			<p class="lead">
				QCAD Community (GNU GPLv3) and QCAD Professional (<span class="mono">$48.00</span> one-time) are
				capable 2D desktop CAD tools, but both stay strictly 2D with no 3D architectural view, no AI
				sketch/PDF trace, no automatic room or drywall BOM takeoff, and no 3D-printable
				<span class="mono">.STL</span> export. TrueDraft CAD is open-source (GNU AGPL-3.0), runs in any
				browser with zero install, imports <span class="mono">.DXF</span> floor plans with automatic
				double-line wall collapse and junction closure, and delivers live 3D cutaways plus true-scale
				exports from <span class="mono">$9</span> once.
			</p>
			<div class="actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import a QCAD .DXF Free -></a>
				<a href="/studio" class="btn">Launch Browser CAD Studio</a>
				<a href="/studio?action=trace" class="btn">Trace Sketch or PDF Free</a>
			</div>
			<p class="hero-note">
				Open-source GNU AGPL-3.0 on
				<a href="/open-source" class="inline-link">Open Source &amp; GitHub</a> · Zero desktop install ·
				Free drafting &amp; 2 AI traces/24h · Clean exports from
				<a href="/pricing" class="inline-link">$9 one-time</a> ·
				<a href="/refunds" class="inline-link">14-day money-back guarantee</a>.
			</p>
		</section>

		<section class="section">
			<h2>Architectural Floor Plan Workflow &amp; Deliverable Planner</h2>
			<p class="section-sub">
				Select your building scope and toggle the deliverables you need. Compare manual 2D desktop
				drafting in QCAD Community or QCAD Professional against built-in architectural automation in
				TrueDraft CAD.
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
						<div class="kpi-label">TrueDraft CAD Built-In</div>
						<div class="mono kpi-val">{activeDeliverables.length} / {activeDeliverables.length} outputs</div>
						<div class="kpi-sub mono">Zero-install browser studio</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">QCAD Community / Pro Native</div>
						<div class="mono kpi-val">{qcadNativeCount} / {activeDeliverables.length} outputs</div>
						<div class="kpi-sub mono">2D desktop linework only</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">External Tools Eliminated</div>
						<div class="mono kpi-val kpi-savings">{missingInQcadCount} {missingInQcadCount === 1 ? 'gap' : 'gaps'}</div>
						<div class="kpi-sub mono">No extra 3D, trace, or BOM app</div>
					</div>
					<div class="kpi-box">
						<div class="kpi-label">Clean Hosted Export Tier</div>
						<div class="mono kpi-val">${recommendedLicense.price} once</div>
						<div class="kpi-sub mono">{recommendedLicense.name} (vs $48 QCAD Pro)</div>
					</div>
				</div>

				<div class="calc-table-wrap">
					<div class="table-scroll">
						<table class="spec-table compare-table">
							<thead>
								<tr>
									<th>Deliverable</th>
									<th>QCAD Status</th>
									<th>QCAD Manual 2D Workflow</th>
									<th class="highlight">TrueDraft CAD Built-In Capability</th>
								</tr>
							</thead>
							<tbody>
								{#each activeDeliverables as item}
									<tr>
										<td class="cell-strong">{item.label}</td>
										<td class="mono">{item.qcadStatus}</td>
										<td>{item.qcadSteps}</td>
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
				<strong>Verified Dec 2026 QCAD Baseline:</strong> Per official RibbonSoft GmbH documentation
				(<span class="mono">qcad.org</span>), QCAD Community Edition is free open-source GNU GPLv3
				desktop 2D CAD (Windows, macOS, Linux). QCAD Professional is a
				<span class="mono">$48.00</span> one-time single-user perpetual download license including
				<span class="mono">1</span> year of software updates (optional yearly update renewal at a
				<span class="mono">30%</span> discount; site and server licenses priced higher), adding DWG
				support, expanded DXF versions, and commercial 2D tools. Neither edition includes a 3D
				architectural viewport, AI sketch/PDF-to-CAD trace, automatic room/drywall BOM takeoff, or
				watertight <span class="mono">.STL</span> 3D print export.
			</div>
		</section>

		<section class="section">
			<h2>Feature-by-Feature Comparison: TrueDraft CAD vs. QCAD</h2>
			<p class="section-sub">
				Both projects share open-source roots and <a href="/floor-plan-to-dxf" class="inline-link">.DXF</a>
				interoperability. QCAD stays focused on general-purpose 2D desktop drafting, while TrueDraft CAD
				is purpose-built for browser-native architectural floor plans,
				<a href="/dxf-to-3d-floor-plan" class="inline-link">DXF-to-3D</a> cutaways, and
				<a href="/floor-plan-to-stl" class="inline-link">3D-printable .STL</a> scale models.
			</p>
			<div class="table-scroll">
				<table class="spec-table compare-table two-col-table">
					<thead>
						<tr>
							<th>Capability</th>
							<th class="highlight">TrueDraft CAD (AGPL-3.0)</th>
							<th>QCAD Community / Pro ($0 / $48)</th>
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
			<h2>Real Workflow Walkthrough: QCAD .DXF to Live 3D, Blueprint PDF &amp; BOM</h2>
			<p class="section-sub">
				You do not have to throw away existing 2D drawings made in QCAD. Round-trip your floor plan into
				TrueDraft CAD in four steps without installing desktop plugins.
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
			<h2>Simple One-Time Pricing (Zero Subscriptions)</h2>
			<p class="section-sub">
				Draft unlimited plans and import QCAD <span class="mono">.DXF</span> files free in your browser.
				Pay once only when you want clean unwatermarked exports, or self-host the AGPL-3.0 codebase. See
				full details on the <a href="/pricing" class="inline-link">Pricing page</a>.
			</p>
			<div class="tier-grid">
				<div class="tier-card">
					<div class="mono tier-price">$0 · Zero Signup</div>
					<h3>Free Browser CAD Studio</h3>
					<ul>
						<li>Unlimited 2D/3D multi-story drafting</li>
						<li>Free client-side <span class="mono">.DXF</span> import with wall collapse</li>
						<li>Automatic T/L junction closure &amp; room detection</li>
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
			<h2>When to Keep QCAD Instead</h2>
			<p class="section-sub">
				TrueDraft CAD is built specifically for architectural floor plans, live 3D cutaways, room
				takeoffs, and 3D-printable scale models. QCAD remains the stronger tool when your work calls for:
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
				subheading="See how TrueDraft CAD upgrades 2D CAD linework into live 3D cutaways, AIA-layered AutoCAD .DXF files, scaled Blueprint PDFs, and watertight 3D-print .STL plates."
			/>
		</section>

		<section class="section">
			<h2>Questions About Switching From QCAD</h2>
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
				contractor communication. Verify all dimensions on site before construction; permit submissions
				may require review and a stamp from a licensed architect or structural engineer. Every paid
				export license includes a <a href="/refunds" class="inline-link">14-day full refund guarantee</a>.
			</div>
			<div class="bottom-actions">
				<a href="/studio?modal=dxf" class="btn btn-primary">Import QCAD .DXF Free -></a>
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
