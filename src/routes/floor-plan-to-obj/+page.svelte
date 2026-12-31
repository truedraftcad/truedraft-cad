<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type UnitMode = 'imperial' | 'metric';
	type TargetAppId = 'blender' | 'sketchup' | 'rhino' | 'unity' | 'unreal' | 'c4d';

	interface TargetAppSpec {
		id: TargetAppId;
		name: string;
		unitLabel: string;
		unitScaleFromM: number;
		axisSetting: string;
		scaleSetting: string;
		importNote: string;
	}

	const TARGET_APPS: TargetAppSpec[] = [
		{
			id: 'blender',
			name: 'Blender 4.x',
			unitLabel: 'm',
			unitScaleFromM: 1,
			axisSetting: 'Forward: -Z  |  Up: Y',
			scaleSetting: 'Scale: 1.00 (Meters)',
			importNote:
				'Use File > Import > Wavefront (.obj) with Split by Object checked so Exterior_Walls, Interior_Walls, Doors, Windows, and Floor_Slabs land as separate selectable meshes.'
		},
		{
			id: 'sketchup',
			name: 'SketchUp',
			unitLabel: 'm',
			unitScaleFromM: 1,
			axisSetting: 'Native Y-up auto-mapped to Z-up',
			scaleSetting: 'Units: Meters (1.0)',
			importNote:
				'Set Import Units to Meters in SketchUp Options. Named .OBJ objects import cleanly as groups so you can paint exterior siding, drywall, and glass separately.'
		},
		{
			id: 'rhino',
			name: 'Rhino 3D',
			unitLabel: 'm',
			unitScaleFromM: 1,
			axisSetting: 'Map OBJ Y to Rhino Z: Checked',
			scaleSetting: 'Model Units: Meters',
			importNote:
				'In Rhino OBJ Import Options, enable "Import OBJ objects" and "Map OBJ Y to Rhino Z" so the floor plan sits flat on the World XY construction plane.'
		},
		{
			id: 'unity',
			name: 'Unity',
			unitLabel: 'm',
			unitScaleFromM: 1,
			axisSetting: 'Native Y-up (1 unit = 1 m)',
			scaleSetting: 'Scale Factor: 1.0',
			importNote:
				'Drop the .OBJ directly into your Assets folder. Unity uses 1 unit = 1 meter Y-up natively, so doors, stairs, and eye-level cameras match real architectural proportions.'
		},
		{
			id: 'unreal',
			name: 'Unreal Engine',
			unitLabel: 'cm',
			unitScaleFromM: 100,
			axisSetting: 'Convert Scene: Checked (Y-up to Z-up)',
			scaleSetting: 'Import Uniform Scale: 100.0',
			importNote:
				'Unreal uses centimeters (100 uu = 1 m). Set Import Uniform Scale to 100 and uncheck Combine Meshes if you want per-element material slots.'
		},
		{
			id: 'c4d',
			name: 'Cinema 4D',
			unitLabel: 'cm',
			unitScaleFromM: 100,
			axisSetting: 'Native Y-up (Flip Z optional)',
			scaleSetting: 'Scale: 100 cm (1 Meter)',
			importNote:
				'Set the OBJ Import Scale to 1 Meter (100 cm) and Split by Object so walls, floor slabs, glazing, and fixtures remain organized in the Object Manager.'
		}
	];

	const CEILING_FT_OPTIONS = [8, 9, 10, 12] as const;
	const CEILING_M_OPTIONS = [2.44, 2.74, 3.05, 3.66] as const;
	const STORY_OPTIONS = [1, 2, 3] as const;
	const FT_TO_M = 0.3048;
	const SLAB_THICKNESS_M = 0.254;

	let unitMode = $state<UnitMode>('imperial');
	let appId = $state<TargetAppId>('blender');
	let widthInput = $state<number>(42);
	let depthInput = $state<number>(28);
	let ceilingInput = $state<number>(9);
	let stories = $state<number>(1);

	function switchUnits(next: UnitMode): void {
		if (next === unitMode) return;
		if (next === 'metric') {
			widthInput = Number((widthInput * FT_TO_M).toFixed(1));
			depthInput = Number((depthInput * FT_TO_M).toFixed(1));
			ceilingInput = Number((ceilingInput * FT_TO_M).toFixed(2));
		} else {
			widthInput = Math.round(widthInput / FT_TO_M);
			depthInput = Math.round(depthInput / FT_TO_M);
			ceilingInput = Math.round(ceilingInput / FT_TO_M);
		}
		unitMode = next;
	}

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let selectedApp = $derived(TARGET_APPS.find((a) => a.id === appId) ?? TARGET_APPS[0]);

	let calc = $derived.by(() => {
		const wVal = safePos(widthInput, unitMode === 'imperial' ? 42 : 12.8);
		const dVal = safePos(depthInput, unitMode === 'imperial' ? 28 : 8.5);
		const hVal = safePos(ceilingInput, unitMode === 'imperial' ? 9 : 2.74);
		const floorCount = Math.max(1, Math.min(3, Math.round(safePos(stories, 1))));

		const widthM = unitMode === 'imperial' ? wVal * FT_TO_M : wVal;
		const depthM = unitMode === 'imperial' ? dVal * FT_TO_M : dVal;
		const ceilingM = unitMode === 'imperial' ? hVal * FT_TO_M : hVal;
		const totalHeightM = ceilingM * floorCount + SLAB_THICKNESS_M * Math.max(0, floorCount - 1);

		const appScale = selectedApp.unitScaleFromM;
		const appW = widthM * appScale;
		const appD = depthM * appScale;
		const appH = totalHeightM * appScale;

		const isMultiStory = floorCount > 1;
		const emittedObjects: string[] = [];
		if (!isMultiStory) {
			emittedObjects.push(
				'Exterior_Walls',
				'Interior_Walls',
				'Floor_Slabs',
				'Doors',
				'Windows',
				'Fixtures'
			);
		} else {
			for (let lvl = 1; lvl <= floorCount; lvl++) {
				emittedObjects.push(
					`Level_${lvl}_Exterior_Walls`,
					`Level_${lvl}_Interior_Walls`,
					`Level_${lvl}_Floor_Slabs`,
					`Level_${lvl}_Doors`,
					`Level_${lvl}_Windows`,
					`Level_${lvl}_Fixtures`
				);
			}
		}

		const licenseTier = isMultiStory
			? 'Pro Lifetime ($29 once)'
			: 'Single Project Pack ($9 once)';
		const licenseDetail = isMultiStory
			? 'Multi-story stacked .OBJ with inter-floor slabs & per-level groups'
			: 'Single-floor .OBJ + PDF, .DXF, .STL, 4K PNG, .SVG & CSV takeoff';

		return {
			widthM,
			depthM,
			totalHeightM,
			appW,
			appD,
			appH,
			floorCount,
			isMultiStory,
			emittedObjects,
			licenseTier,
			licenseDetail
		};
	});

	const WORKFLOW_STEPS = [
		{
			num: '01',
			title: 'Draft, Load a Template, Import .DXF, or Trace a Plan',
			body: 'Start from any of 14 architectural templates, import an existing AutoCAD ASCII .DXF locally in your browser, or trace a floor plan image/PDF with 2 free AI traces per 24 hours.'
		},
		{
			num: '02',
			title: 'Verify Cutouts, Staircases & Multi-Story Alignment in 3D',
			body: 'Switch to Split 2D+3D or Full 3D in Studio to inspect real door and window wall cutouts, headers and sills, ear-clipped room slabs, and stepped L-turn, U-turn, or 12-tread spiral stairs.'
		},
		{
			num: '03',
			title: 'Compile Right-Handed Y-Up Wavefront .OBJ (1.0 Unit = 1.0 m)',
			body: 'Our deterministic pure-TypeScript exporter (obj.ts) writes watertight triangulated geometry with clean outward normals and separate named objects for Exterior_Walls, Interior_Walls, Floor_Slabs, Doors, Windows, and Fixtures.'
		},
		{
			num: '04',
			title: 'Drop Straight Into Blender, SketchUp, Rhino, Unity, or Unreal',
			body: 'Import at true architectural scale with zero boolean cleanup. Assign PBR materials per object group in Blender or Cinema 4D, or walk the stacked multi-story building in Unity and Unreal Engine.'
		}
	];

	const FAQS = [
		{
			q: 'What coordinate system and scale does TrueDraft .OBJ export use?',
			a: 'TrueDraft CAD exports right-handed Y-up Wavefront .OBJ meshes at exact real-world metric scale: 1.0 unit = 1.0 meter in (x, y_up, z_plan). That matches Blender, Unity, and Three.js natively and scales cleanly to centimeters (x100) for Unreal Engine and Cinema 4D.'
		},
		{
			q: 'Are door and window openings actually cut out of the 3D walls?',
			a: 'Yes. Walls are segmented cleanly around every door and window with proper solid headers above openings and sills below windows. Door leaves are angled 35 degrees open (44 mm slab) and windows include 20 mm glazing panes on their own named objects.'
		},
		{
			q: 'Are elements separated into named objects for material assignment?',
			a: 'Yes. Single-floor exports emit six named objects: Exterior_Walls, Interior_Walls, Floor_Slabs, Doors, Windows, and Fixtures. Multi-story Pro exports emit six per-floor objects under level groups (Level_1_Exterior_Walls, Level_1_Interior_Walls, Level_1_Floor_Slabs, Level_2_Exterior_Walls, etc.) so you can hide stories or assign materials per floor.'
		},
		{
			q: 'Does the .OBJ export include stepped staircases?',
			a: 'Yes. L-turn stairs, U-turn switchback stairs, and 12-tread spiral staircases are compiled as true stepped 3D geometry inside the Fixtures object rather than flat placeholder boxes.'
		},
		{
			q: 'How much does it cost to export a floor plan to 3D .OBJ?',
			a: 'Drafting, importing .DXF, tracing up to 2 images per 24h, and inspecting the live 3D cutaway and walkthrough are 100% free with zero signup. Clean .OBJ exports unlock with a one-time payment: $9 Single Project Pack (1 floor + PDF, .DXF, .STL, PNG, .SVG, CSV) or $29 Pro Lifetime (unlimited projects + multi-story stacked .OBJ), with a 14-day refund guarantee.'
		},
		{
			q: 'Should I export .OBJ or .STL from TrueDraft CAD?',
			a: 'Choose .OBJ for 3D rendering, visualization, lighting, game engines, and architectural modeling in Blender, SketchUp, Rhino, Unity, Unreal, or Cinema 4D. Choose .STL when you want a scaled architectural model (1:50 to 1:200 with 1.6 mm baseplate and 1.2 mm minimum FDM walls) ready for a 3D printer slicer.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan' },
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to 3D' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D' },
		{ href: '/image-to-dxf-floor-plan', label: 'Image to AutoCAD .DXF' },
		{ href: '/floor-plan-to-svg', label: 'Floor Plan to Vector .SVG' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - Floor Plan to 3D .OBJ Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/floor-plan-to-obj',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert 2D floor plans, sketches, and AutoCAD .DXF drawings into scaled right-handed Y-up 3D Wavefront .OBJ meshes (1.0 unit = 1.0 meter) with named object groups for Blender, SketchUp, Rhino, Unity, and Unreal Engine.',
				offers: [
					{ '@type': 'Offer', name: 'Free 2D/3D Studio & Preview', price: '0', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Single Project Pack', price: '9', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Pro Lifetime', price: '29', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Studio & Contractor (5 Seats)', price: '79', priceCurrency: 'USD' }
				]
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.truedraftcad.com/' },
					{
						'@type': 'ListItem',
						position: 2,
						name: 'Floor Plan to 3D .OBJ Converter',
						item: 'https://www.truedraftcad.com/floor-plan-to-obj'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: FAQS.map((item) => ({
					'@type': 'Question',
					name: item.q,
					acceptedAnswer: {
						'@type': 'Answer',
						text: item.a
					}
				}))
			}
		]
	});
</script>

<svelte:head>
	<title>Floor Plan to 3D OBJ Converter Online (Blender, SketchUp &amp; Rhino) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Convert 2D floor plans, sketches, and .DXF files into scaled Y-up 3D Wavefront .OBJ meshes (1 unit = 1 meter) with named object groups for Blender, SketchUp, Rhino, Unity, and Unreal."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/floor-plan-to-obj" />
	<meta
		property="og:title"
		content="Floor Plan to 3D OBJ Converter Online (Blender, SketchUp & Rhino) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Export right-handed Y-up 3D Wavefront .OBJ floor plan meshes with cut door/window openings, stepped stairs, and named groups for Blender, SketchUp, Rhino, Unity, and Unreal."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/floor-plan-to-obj" />
	<meta
		name="twitter:title"
		content="Floor Plan to 3D OBJ Converter Online (Blender, SketchUp & Rhino) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Convert 2D floor plans and .DXF drawings into clean 3D Wavefront .OBJ meshes with named groups and real metric scale. Zero subscription."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Floor Plan to 3D .OBJ Converter Online</h1>
			<p class="lead">
				Turn any 2D floor plan, traced sketch, or AutoCAD <span class="mono">.DXF</span> into a
				clean, right-handed Y-up Wavefront <span class="mono">.OBJ</span> mesh at exact architectural
				scale (<span class="mono">1.0 unit = 1.0 meter</span>). TrueDraft CAD compiles real cut door
				and window openings with headers and sills, ear-clipped room slabs, stepped L-turn/U-turn/spiral
				stairs, and named geometry objects ready for Blender, SketchUp, Rhino, Unity, Unreal Engine,
				and Cinema 4D.
			</p>
			<div class="hero-actions">
				<a href="/studio?template=craftsman-2br" class="btn btn-primary btn-lg">
					Open 3D Plan in Studio -&gt;
				</a>
				<a href="/studio?action=trace" class="btn btn-lg">Trace Plan to 3D .OBJ</a>
			</div>
		</section>

		<!-- INTERACTIVE 3D .OBJ COORDINATE, SCALE & TARGET APP IMPORT PLANNER -->
		<section class="section">
			<h2>3D .OBJ Coordinate, Scale &amp; Target App Import Planner</h2>
			<p class="section-sub">
				Choose your destination 3D software, footprint dimensions, ceiling height, and story count to
				inspect the exact exported bounding box, axis and unit import settings, named
				<span class="mono">.OBJ</span> object hierarchy emitted by
				<span class="mono">obj.ts</span>, and best one-time license tier.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Target 3D Application</span>
						<div class="option-grid" role="radiogroup" aria-label="Target 3D application">
							{#each TARGET_APPS as app}
								<button
									type="button"
									class="option-pill"
									class:active={appId === app.id}
									onclick={() => (appId = app.id)}
								>
									<span class="pill-title">{app.name}</span>
									<span class="pill-note mono">{app.scaleSetting}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Input Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Input units">
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'imperial'}
								onclick={() => switchUnits('imperial')}
							>
								Imperial (ft)
							</button>
							<button
								type="button"
								class="chip-btn mono"
								class:active={unitMode === 'metric'}
								onclick={() => switchUnits('metric')}
							>
								Metric (m)
							</button>
						</div>
					</div>

					<div class="dim-row mt-field">
						<label class="field">
							<span class="field-label">Building Width ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="6"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={widthInput}
								class="num-input mono"
							/>
						</label>
						<label class="field">
							<span class="field-label">Building Depth ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="6"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={depthInput}
								class="num-input mono"
							/>
						</label>
					</div>

					<div class="field mt-field">
						<span class="field-label">Ceiling Height</span>
						<div class="chip-row" role="radiogroup" aria-label="Ceiling height">
							{#if unitMode === 'imperial'}
								{#each CEILING_FT_OPTIONS as h}
									<button
										type="button"
										class="chip-btn mono"
										class:active={Math.round(ceilingInput) === h}
										onclick={() => (ceilingInput = h)}
									>
										{h}'
									</button>
								{/each}
							{:else}
								{#each CEILING_M_OPTIONS as h}
									<button
										type="button"
										class="chip-btn mono"
										class:active={Math.abs(ceilingInput - h) < 0.05}
										onclick={() => (ceilingInput = h)}
									>
										{h.toFixed(2)} m
									</button>
								{/each}
							{/if}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Stories</span>
						<div class="chip-row" role="radiogroup" aria-label="Stories">
							{#each STORY_OPTIONS as s}
								<button
									type="button"
									class="chip-btn mono"
									class:active={stories === s}
									onclick={() => (stories = s)}
								>
									{s} {s === 1 ? 'Story' : 'Stories'}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="verdict-banner verdict-ok">
						<div class="verdict-head">
							<span class="verdict-badge mono">{selectedApp.name.toUpperCase()} IMPORT SPEC</span>
							<span class="verdict-meta mono">{selectedApp.axisSetting}</span>
						</div>
						<p class="verdict-text">{selectedApp.importNote}</p>
					</div>

					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Exported .OBJ Bounds (Meters)</span>
							<span class="kpi-val mono">
								{calc.widthM.toFixed(2)} x {calc.depthM.toFixed(2)} x {calc.totalHeightM.toFixed(2)} m
							</span>
							<span class="kpi-sub mono">Y-up right-handed: (x, y_up, z_plan)</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Bounds in {selectedApp.name} Units</span>
							<span class="kpi-val mono">
								{selectedApp.unitScaleFromM === 1
									? `${calc.appW.toFixed(2)} x ${calc.appD.toFixed(2)} x ${calc.appH.toFixed(2)} ${selectedApp.unitLabel}`
									: `${Math.round(calc.appW)} x ${Math.round(calc.appD)} x ${Math.round(calc.appH)} ${selectedApp.unitLabel}`}
							</span>
							<span class="kpi-sub mono">{selectedApp.scaleSetting}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Named .OBJ Objects / Groups</span>
							<span class="kpi-val mono">{calc.emittedObjects.length} Named Nodes</span>
							<span class="kpi-sub">
								{calc.isMultiStory
									? `${calc.floorCount} stacked stories + 0.254 m (10") slabs`
									: 'Single level (Exterior, Interior, Slabs, Doors, Windows, Fixtures)'}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Recommended License Fit</span>
							<span class="kpi-val mono">{calc.licenseTier}</span>
							<span class="kpi-sub">{calc.licenseDetail}</span>
						</div>
					</div>

					<div class="layer-box">
						<div class="layer-box-title mono">EMITTED WAVEFRONT .OBJ NODES (obj.ts)</div>
						<div class="layer-chips">
							{#each calc.emittedObjects as objName}
								<span class="layer-chip mono">{objName}</span>
							{/each}
						</div>
					</div>

					<div class="result-cta-row">
						<a href="/studio?template=craftsman-2br" class="btn btn-primary">
							Open 3D Plan in Studio -&gt;
						</a>
						<a href="/studio?action=trace" class="btn">Trace Plan to 3D .OBJ</a>
					</div>
				</div>
			</div>
		</section>

		<!-- FORMAT COMPARISON TABLE (.OBJ vs .STL vs .DXF) -->
		<section class="section">
			<h2>Choosing Between 3D .OBJ, 3D-Print .STL, and AutoCAD .DXF</h2>
			<p class="section-sub">
				TrueDraft CAD compiles all three engineering formats from the same parametric floor plan.
				Pick the format that matches your downstream tool.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Format</th>
							<th>Scale &amp; Units</th>
							<th>Object / Layer Structure</th>
							<th>Best Downstream Use</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>Wavefront 3D .OBJ</strong></td>
							<td class="mono">1.0 unit = 1.0 meter (1:1 real-world Y-up)</td>
							<td>Named objects (<span class="mono">Exterior_Walls</span>, <span class="mono">Doors</span>, <span class="mono">Windows</span>, <span class="mono">Level_N_*</span>)</td>
							<td>Blender, SketchUp, Rhino, Unity, Unreal Engine, Cinema 4D rendering &amp; visualization</td>
						</tr>
						<tr>
							<td><strong>Binary 3D-Print .STL</strong></td>
							<td class="mono">1:50, 1:100, 1:150, 1:200 (millimeters)</td>
							<td>Single watertight manifold solid (or Split-by-Floor plates) + 1.6 mm baseplate</td>
							<td>Bambu Studio, PrusaSlicer, OrcaSlicer, Cura FDM/resin architectural scale models</td>
						</tr>
						<tr>
							<td><strong>AutoCAD R12 .DXF</strong></td>
							<td class="mono">1:1 true CAD units (inches or mm)</td>
							<td>11 named AIA 2D layers (<span class="mono">A-WALL</span>, <span class="mono">A-DOOR</span>, <span class="mono">A-GLAZ</span>, <span class="mono">A-ANNO-DIMS</span>)</td>
							<td>AutoCAD, AutoCAD LT, LibreCAD, QCAD, BricsCAD, Revit 2D drafting &amp; permitting handoff</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- STEP-BY-STEP WORKFLOW -->
		<section class="section">
			<h2>How Floor-Plan-to-.OBJ Compilation Works</h2>
			<p class="section-sub">
				No manual face closing, no flipped normals, and no fragile boolean wall cutters. Every wall
				span, header, sill, and stair riser is triangulated deterministically in your browser.
			</p>
			<div class="steps-grid">
				{#each WORKFLOW_STEPS as step}
					<div class="step-card">
						<div class="step-num mono">{step.num}</div>
						<h3>{step.title}</h3>
						<p>{step.body}</p>
					</div>
				{/each}
			</div>

			<div class="note-card">
				<h3>When to Use .STL or .DXF Instead</h3>
				<p>
					<strong>3D printing a physical architectural model?</strong> Export watertight binary
					<span class="mono">.STL</span> instead (see our
					<a href="/floor-plan-to-stl">Floor Plan to 3D Print .STL guide</a>), which automatically
					scales down to 1:50-1:200, adds a 1.6 mm solid baseplate, and clamps thin walls to 1.2 mm
					minimum FDM thickness.
					<strong>Handing off to a structural engineer or permit drafter?</strong> Export our
					11-layer AIA <a href="/floor-plan-to-dxf">AutoCAD .DXF</a> alongside scaled Blueprint PDF
					sheets. Note that TrueDraft CAD models are for conceptual planning and visualization: always
					verify dimensions on site, and consult a licensed architect or engineer when permit stamps
					are required.
				</p>
			</div>
		</section>

		<!-- PRICING & TRANSPARENCY -->
		<section class="section">
			<h2>One-Time Pricing (Zero Subscriptions)</h2>
			<p class="section-sub">
				Preview every floor plan in live Three.js 3D cutaway and walkthrough for free with zero
				signup. Pay once only when you need clean exports. Open source under
				<a href="/open-source">GNU AGPL-3.0</a> with a
				<a href="/refunds">14-day refund guarantee</a>.
			</p>
			<div class="pricing-strip">
				<div class="price-tile">
					<div class="price-name">Free Studio</div>
					<div class="price-val mono">$0</div>
					<p>Zero signup, live 3D cutaway &amp; walkthrough, 14 templates, 2 AI traces/24h, .DXF import, Proof PDF, and .truedraft.json backup.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Single Project Pack</div>
					<div class="price-val mono">$9 once</div>
					<p>Clean 3D .OBJ, watertight .STL, Blueprint PDF, AutoCAD .DXF, 4K PNG, vector .SVG, CSV takeoff, and 5 AI traces.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Pro Lifetime</div>
					<div class="price-val mono">$29 once</div>
					<p>Unlimited projects forever, multi-story stacked .OBJ, Split-by-Floor .STL, 25 AI traces, cloud save, and commercial rights.</p>
				</div>
				<div class="price-tile">
					<div class="price-name">Studio &amp; Contractor</div>
					<div class="price-val mono">$79 once</div>
					<p>5 team seats, 100+ AI traces (up to 500 fair use), custom firm title-block branding, and client 3D/CAD deliverables.</p>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO -->
		<section class="section">
			<DemoVideoEmbed
				variant="stl-dxf"
				heading="Watch: 2D Floor Plan to Live 3D Cutaway, .OBJ, .STL & .DXF"
				subheading="See a multi-story floor plan edited in TrueDraft CAD, inspected in Three.js 3D cutaway, and exported to 3D meshes and AIA-layered AutoCAD .DXF with zero subscription."
			/>
		</section>

		<!-- FAQS -->
		<section class="section">
			<h2>Frequently Asked Questions</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- RELATED LINKS -->
		<section class="section">
			<h2>Related 3D &amp; CAD Conversion Workflows</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} -&gt;</a>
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
		max-width: 820px;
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
		margin-top: 48px;
	}

	.section h2 {
		font-size: clamp(22px, 2.6vw, 28px);
		margin-bottom: 8px;
	}

	.section-sub {
		color: var(--td-ink-secondary);
		margin: 0 0 20px;
		max-width: 780px;
		font-size: 15px;
		line-height: 1.55;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
		gap: 20px;
		align-items: start;
	}

	.calc-panel,
	.calc-results {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 20px;
		min-width: 0;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.mt-field {
		margin-top: 16px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.dim-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.num-input {
		width: 100%;
		padding: 9px 11px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		font-size: 14px;
		font-weight: 600;
	}

	.num-input:focus {
		outline: none;
		border-color: var(--td-accent);
		background: var(--td-surface);
	}

	.option-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.option-pill {
		text-align: left;
		padding: 9px 11px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.option-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
	}

	.chip-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.chip-btn {
		padding: 7px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.chip-btn.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
		color: var(--td-accent);
	}

	.verdict-banner {
		padding: 14px 16px;
		border-radius: var(--radius-md);
		border: 1px solid var(--td-line);
		margin-bottom: 16px;
	}

	.verdict-ok {
		background: #f0fdf4;
		border-color: #bbf7d0;
	}

	.verdict-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 6px;
	}

	.verdict-badge {
		font-size: 11.5px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 3px;
		background: #dcfce7;
		color: #166534;
	}

	.verdict-meta {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.verdict-text {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.5;
		color: var(--td-ink);
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 16px;
	}

	.kpi-card {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.kpi-label {
		font-size: 12px;
		font-weight: 600;
		color: var(--td-ink-secondary);
	}

	.kpi-val {
		font-size: 15.5px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.layer-box {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 12px 14px;
		margin-bottom: 16px;
	}

	.layer-box-title {
		font-size: 11px;
		font-weight: 700;
		color: var(--td-ink-secondary);
		margin-bottom: 8px;
	}

	.layer-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.layer-chip {
		font-size: 11.5px;
		font-weight: 600;
		padding: 3px 8px;
		border: 1px solid var(--td-line);
		border-radius: 3px;
		background: var(--td-surface);
		color: var(--td-ink);
	}

	.result-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.table-wrap {
		overflow-x: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13.5px;
	}

	.spec-table th,
	.spec-table td {
		text-align: left;
		padding: 12px 14px;
		border-bottom: 1px solid var(--td-line);
	}

	.spec-table th {
		background: var(--td-bg);
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.spec-table tr:last-child td {
		border-bottom: none;
	}

	.highlight-row td {
		background: #f8fafc;
	}

	.steps-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.step-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
	}

	.step-num {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 6px;
	}

	.step-card h3 {
		font-size: 16px;
		margin: 0 0 8px;
	}

	.step-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.note-card {
		margin-top: 18px;
		padding: 18px 20px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
	}

	.note-card h3 {
		font-size: 16px;
		margin: 0 0 8px;
	}

	.note-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
		color: var(--td-ink-secondary);
	}

	.note-card a {
		color: var(--td-accent);
		text-decoration: underline;
	}

	.pricing-strip {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}

	.price-tile {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 16px 18px;
	}

	.price-name {
		font-size: 14px;
		font-weight: 600;
		color: var(--td-ink);
		margin-bottom: 4px;
	}

	.price-val {
		font-size: 20px;
		font-weight: 700;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.price-tile p {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--td-ink-secondary);
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.faq-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
	}

	.faq-card h3 {
		font-size: 15.5px;
		margin: 0 0 8px;
		line-height: 1.35;
	}

	.faq-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.55;
		color: var(--td-ink-secondary);
	}

	.related-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.related-chip {
		padding: 9px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
		text-decoration: none;
	}

	.related-chip:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 960px) {
		.pricing-strip {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 860px) {
		.calc-grid,
		.steps-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 540px) {
		.kpi-grid,
		.option-grid,
		.pricing-strip {
			grid-template-columns: 1fr;
		}
	}
</style>
