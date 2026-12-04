<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import TemplatePreviewSvg from '#lib/components/TemplatePreviewSvg.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
	import { STARTER_TEMPLATES } from '#lib/cad/templates.js';

	type LayoutMode = 'studio' | '1br';

	interface GaragePreset {
		id: string;
		label: string;
		widthFt: number;
		depthFt: number;
		note: string;
	}

	const PRESETS: GaragePreset[] = [
		{
			id: '20x20',
			label: "20' x 20' (400 sq ft)",
			widthFt: 20,
			depthFt: 20,
			note: 'Compact standard 2-car garage'
		},
		{
			id: '20x22',
			label: "20' x 22' (440 sq ft)",
			widthFt: 20,
			depthFt: 22,
			note: 'Most common US suburban 2-car garage'
		},
		{
			id: '22x24',
			label: "22' x 24' (528 sq ft)",
			widthFt: 22,
			depthFt: 24,
			note: 'Oversized 2-car garage, comfortable 1-bedroom fit'
		},
		{
			id: '24x24',
			label: "24' x 24' (576 sq ft)",
			widthFt: 24,
			depthFt: 24,
			note: 'Wide 2-car garage with room for full bedroom & laundry'
		}
	];

	const garageTemplate = STARTER_TEMPLATES.find((t) => t.id === 'garage-conversion-adu');
	const garagePlan = garageTemplate ? garageTemplate.build() : STARTER_TEMPLATES[0].build();

	let selectedPresetId = $state<string>('20x22');
	let layoutMode = $state<LayoutMode>('studio');
	let ceilingHeightFt = $state<number>(8);

	let activePreset = $derived(
		PRESETS.find((p) => p.id === selectedPresetId) ?? PRESETS[1]
	);

	let calc = $derived.by(() => {
		const w = activePreset.widthFt;
		const d = activePreset.depthFt;
		const ceiling = Math.max(7, Math.min(12, Number.isFinite(ceilingHeightFt) ? ceilingHeightFt : 8));
		const grossSqFt = w * d;

		// 6" (0.5 ft) exterior wall assembly all around
		const clearW = Math.max(8, w - 1);
		const clearD = Math.max(8, d - 1);
		const interiorFootprintSqFt = clearW * clearD;

		// Interior partition linear feet (4.5" / 0.375 ft stud walls)
		const bathPartitionLf = 15; // ~5' x 8' bath enclosure + closet
		const bedroomPartitionLf = layoutMode === '1br' ? Math.round(clearW * 0.65 + 10) : 0;
		const interiorPartitionLf = bathPartitionLf + bedroomPartitionLf;
		const partitionFootprintSqFt = Math.round(interiorPartitionLf * 0.375);
		const netSqFt = Math.max(120, Math.round(interiorFootprintSqFt - partitionFootprintSqFt));

		// Room allocations
		const bathSqFt = grossSqFt >= 520 ? 50 : 42;
		const utilityClosetSqFt = grossSqFt >= 500 ? 28 : 20;
		const kitchenSqFt = grossSqFt >= 500 ? 78 : 65;

		const rooms =
			layoutMode === '1br'
				? (() => {
						const bedroomSqFt = Math.max(95, Math.round(netSqFt * 0.28));
						const livingSqFt = Math.max(110, netSqFt - bathSqFt - utilityClosetSqFt - kitchenSqFt - bedroomSqFt);
						return [
							{ name: 'Living & Dining Area', sqFt: livingSqFt, note: 'Front infill entry + main daylight glazing' },
							{ name: 'Private Bedroom', sqFt: bedroomSqFt, note: 'Fits queen bed + IRC R310 egress window' },
							{ name: 'Galley / L-Kitchen', sqFt: kitchenSqFt, note: 'Shares wet wall with bathroom plumbing' },
							{ name: 'Full 3-Piece Bath', sqFt: bathSqFt, note: '30" x 60" shower/tub, vanity, toilet' },
							{ name: 'Closet & Laundry / Mechanical', sqFt: utilityClosetSqFt, note: 'Stacked W/D + tankless water heater' }
						];
					})()
				: (() => {
						const mainStudioSqFt = Math.max(180, netSqFt - bathSqFt - utilityClosetSqFt - kitchenSqFt);
						return [
							{ name: 'Open Living & Sleeping Studio', sqFt: mainStudioSqFt, note: 'Combined lounge, queen sleeping zone & desk' },
							{ name: 'Galley Kitchen & Dining Bar', sqFt: kitchenSqFt, note: '24" base cabinets along shared wet wall' },
							{ name: 'Full 3-Piece Bath', sqFt: bathSqFt, note: '30" x 60" shower/tub, 24" vanity, toilet' },
							{ name: 'Storage & Mechanical Closet', sqFt: utilityClosetSqFt, note: 'Wardrobe, stacked laundry & subpanel' }
						];
					})();

		// Exterior wall framing linear feet (perimeter) + 16 ft standard 2-car garage door infill
		const exteriorPerimeterLf = 2 * (w + d);
		const garageDoorInfillLf = 16;

		// Drywall surface area: exterior walls (1 side) + interior partitions (2 sides) + ceiling
		const wallAreaSqFt = exteriorPerimeterLf * ceiling + interiorPartitionLf * 2 * ceiling;
		const ceilingAreaSqFt = netSqFt;
		const totalDrywallSqFt = wallAreaSqFt + ceilingAreaSqFt;
		const drywallSheets = Math.ceil((totalDrywallSqFt * 1.1) / 32); // 4x8 sheet = 32 sq ft + 10% waste

		// Flooring sq ft (+10% waste)
		const flooringOrderSqFt = Math.ceil(netSqFt * 1.1);

		const tight1BrWarning = layoutMode === '1br' && grossSqFt <= 400;

		return {
			w,
			d,
			ceiling,
			grossSqFt,
			netSqFt,
			exteriorPerimeterLf,
			garageDoorInfillLf,
			interiorPartitionLf,
			drywallSheets,
			flooringOrderSqFt,
			rooms,
			tight1BrWarning
		};
	});

	const conversionChecklist = [
		{
			category: 'Egress Window (IRC R310)',
			spec: 'Min 5.7 sq ft clear opening (5.0 sq ft at grade), 24" H x 20" W, max 44" sill height',
			detail: 'Required in sleeping rooms and studio sleeping areas. Plan window placement early so framing headers align with existing studs.'
		},
		{
			category: 'Shared Wet-Wall Plumbing',
			spec: 'Back-to-back kitchen sink, bath vanity, shower & stacked laundry',
			detail: 'Consolidating supply and drain lines into a single 2x6 plumbing wall minimizes concrete slab saw-cutting and trenching costs.'
		},
		{
			category: 'Garage Door Infill & Header',
			spec: '16 ft opening framed with 2x6 studs, treated sill plate & vapor barrier',
			detail: 'Replace the overhead sectional door with an insulated framing wall, 36" exterior entry door, and daylight windows or patio slider.'
		},
		{
			category: 'Slab Moisture & Thermal Envelope',
			spec: 'Vapor retarder, sleepers or rigid foam, R-13 to R-21 walls, R-30+ ceiling',
			detail: 'Unconditioned garage slabs often slope 1" to 2" toward the driveway. Account for self-leveling underlayment or a framed subfloor when checking ceiling height.'
		},
		{
			category: 'Fire Separation (Attached Garages)',
			spec: '5/8" Type X gypsum board on shared house wall (verify local IRC R302)',
			detail: 'Attached conversions typically require continuous fire-rated drywall separation and independent HVAC ventilation.'
		}
	];

	const faqs = [
		{
			q: 'Can you convert a 20x20 two-car garage into a 1-bedroom ADU?',
			a: 'A 20x20 garage yields 400 gross sq ft (roughly 350 to 360 net interior sq ft). An open studio layout feels noticeably more spacious at 400 sq ft, while a separate 1-bedroom partition works best starting at 20x22 (440 sq ft) or 22x24 (528 sq ft). Use TrueDraft CAD to test both wall layouts to the exact inch before framing.'
		},
		{
			q: 'What does the TrueDraft garage conversion template include?',
			a: 'The 2-Car Garage Conversion ADU template opens at a standard 20\' x 22\' footprint with 6-inch insulated exterior walls, a framed front entry infill wall, galley kitchen, dining nook, desk zone, sleeping area, and a full 3-piece bathroom. Every wall, door, window, and fixture is editable.'
		},
		{
			q: 'Can I export scaled PDF plans and AutoCAD .DXF files for my contractor or architect?',
			a: 'Yes. You can draft, resize walls, inspect 3D walkthroughs, and download a watermarked proof PDF (A1.1 + A2.0) free with zero signup. Unlock clean watermark-free 1/4" = 1\'-0" vector PDF sheets, AIA-layered AutoCAD .DXF, 3D .OBJ, watertight .STL, and .CSV material takeoffs for $9 one-time (Single Project Pack) or $29 one-time (Pro Lifetime).'
		},
		{
			q: 'Are TrueDraft garage conversion floor plans permit-ready?',
			a: 'TrueDraft CAD produces accurate, true-to-scale conceptual floor plans, door and window schedules, and AutoCAD .DXF files for homeowner planning, contractor bidding, and handoff to design professionals. Verify all measurements on site; local building permit submissions may require structural calculations, Title 24 / energy compliance, and a stamp from a licensed architect or engineer.'
		}
	];

	const relatedLinks = [
		{ href: '/adu-floor-plan-maker', label: 'ADU Floor Plan Maker' },
		{ href: '/garage-floor-plan-maker', label: 'Detached Garage & Workshop Maker' },
		{ href: '/home-addition-floor-plan-maker', label: 'Home Addition Floor Plan Maker' },
		{ href: '/material-takeoff-calculator', label: 'Material Takeoff Calculator' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/garage-conversion-adu-floor-plan',
				description:
					'Design 2-car garage conversion ADU floor plans (20x20, 20x22, 22x24, 24x24) in your browser with an interactive studio vs 1-bedroom layout and takeoff estimator, live 3D walkthrough, scaled PDF blueprints, and AutoCAD .DXF export.',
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
						name: 'Garage Conversion ADU Floor Plan',
						item: 'https://www.truedraftcad.com/garage-conversion-adu-floor-plan'
					}
				]
			},
			{
				'@type': 'FAQPage',
				mainEntity: faqs.map((item) => ({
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
	<title>2-Car Garage Conversion ADU Floor Plan Maker &amp; Layout Estimator | TrueDraft CAD</title>
	<meta
		name="description"
		content="Plan a 20x20, 20x22, 22x24, or 24x24 2-car garage conversion ADU floor plan in your browser. Compare studio vs 1-bedroom layouts, estimate drywall and flooring takeoffs, and export scaled PDF plans and AutoCAD .DXF."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/garage-conversion-adu-floor-plan" />
	<meta
		property="og:title"
		content="2-Car Garage Conversion ADU Floor Plan Maker &amp; Layout Estimator | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Interactive 2-car garage ADU layout and takeoff estimator with editable 20x22 browser CAD template, 3D walkthrough, scaled PDF blueprints, and AutoCAD .DXF export."
	/>
	<meta property="og:type" content="website" />
	<meta
		property="og:url"
		content="https://www.truedraftcad.com/garage-conversion-adu-floor-plan"
	/>
	<meta property="og:site_name" content="TrueDraft CAD" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta
		name="twitter:title"
		content="2-Car Garage Conversion ADU Floor Plan Maker | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Compare 20x20 to 24x24 garage ADU studio and 1-bedroom layouts, compute drywall and flooring takeoffs, and launch the editable template with zero signup."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>2-Car Garage Conversion ADU Floor Plan Maker</h1>
			<p class="lead">
				Convert a <span class="mono">20' x 20'</span>, <span class="mono">20' x 22'</span>, or
				<span class="mono">24' x 24'</span> garage into a livable studio or 1-bedroom ADU with exact
				fractional-inch CAD drafting in your browser. Check room clearances in 3D, calculate drywall
				and flooring takeoffs, and export true-to-scale <span class="mono">1/4" = 1'-0"</span> PDF
				blueprints and AutoCAD <span class="mono">.DXF</span> files.
			</p>
			<div class="actions">
				<a href="/studio?template=garage-conversion-adu" class="btn btn-primary">
					Open 2-Car Garage Conversion Template
				</a>
				<a href="/studio?modal=trace" class="btn">Trace Existing Garage Sketch</a>
				<a href="/studio?blank=1" class="btn">Start Blank Plan</a>
			</div>
			<p class="hero-note">
				Free first-visit studio with zero signup: edit all 14 templates, run 2 free AI traces per
				24h, import .DXF, and download watermarked proof PDFs (<span class="mono">A1.1 + A2.0</span>).
			</p>
		</section>

		<section class="section">
			<div class="preview-header">
				<div>
					<h2>Live 2-Car Garage Conversion ADU Blueprint Template</h2>
					<p class="section-sub">
						Rendered directly from TrueDraft CAD's closed-loop parametric geometry engine
						(<span class="mono">20' x 22'</span> footprint, ~440 sq ft). Click to open and resize
						every wall, window, door, and fixture to match your garage slab.
					</p>
				</div>
				<a href="/studio?template=garage-conversion-adu" class="btn btn-primary">
					Edit This Plan in Studio
				</a>
			</div>
			<div class="preview-frame">
				<TemplatePreviewSvg plan={garagePlan} width={860} height={460} />
			</div>
		</section>

		<section class="section">
			<h2>Garage Conversion ADU Layout &amp; Takeoff Estimator</h2>
			<p class="section-sub">
				Pick a standard 2-car garage footprint and toggle between Studio and 1-Bedroom layouts to
				estimate net interior square footage, room allocation, 4x8 drywall sheets, flooring, and
				framing linear feet.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field-group">
						<span class="field-label">Garage Footprint Preset</span>
						<div class="preset-grid" role="radiogroup" aria-label="Garage footprint preset">
							{#each PRESETS as preset}
								<button
									type="button"
									role="radio"
									aria-checked={selectedPresetId === preset.id}
									class="preset-btn"
									class:active={selectedPresetId === preset.id}
									onclick={() => (selectedPresetId = preset.id)}
								>
									<span class="mono preset-title">{preset.label}</span>
									<span class="preset-note">{preset.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field-group">
						<span class="field-label">Interior Layout Configuration</span>
						<div class="seg-group" role="radiogroup" aria-label="Layout configuration">
							<button
								type="button"
								role="radio"
								aria-checked={layoutMode === 'studio'}
								class="seg-btn"
								class:active={layoutMode === 'studio'}
								onclick={() => (layoutMode = 'studio')}
							>
								Open Studio ADU
							</button>
							<button
								type="button"
								role="radio"
								aria-checked={layoutMode === '1br'}
								class="seg-btn"
								class:active={layoutMode === '1br'}
								onclick={() => (layoutMode = '1br')}
							>
								1-Bedroom ADU
							</button>
						</div>
					</div>

					<div class="field-group">
						<label class="field-label" for="garage-ceiling">
							Finished Ceiling Height: <span class="mono">{calc.ceiling}'-0"</span>
						</label>
						<input
							id="garage-ceiling"
							type="range"
							min="7.5"
							max="10"
							step="0.5"
							bind:value={ceilingHeightFt}
							class="range-input"
						/>
						<div class="range-marks mono">
							<span>7'-6"</span>
							<span>8'-0" (std)</span>
							<span>9'-0"</span>
							<span>10'-0"</span>
						</div>
					</div>

					{#if calc.tight1BrWarning}
						<div class="warn-box">
							<strong>Compact 1-Bedroom Note:</strong> At 400 gross sq ft (<span class="mono"
								>20' x 20'</span
							>), a walled bedroom leaves a tight living/kitchen core. Consider an open studio with
							a pocket divider or check if your slab measures <span class="mono">20' x 22'</span>+.
						</div>
					{/if}
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Gross Footprint</span>
							<span class="kpi-val mono">{calc.grossSqFt} sq ft</span>
							<span class="kpi-sub mono">{calc.w}' x {calc.d}' exterior</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Net Interior Area</span>
							<span class="kpi-val mono accent">{calc.netSqFt} sq ft</span>
							<span class="kpi-sub">After 6" ext. &amp; 4.5" int. walls</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Drywall (4x8 Sheets)</span>
							<span class="kpi-val mono">{calc.drywallSheets} sheets</span>
							<span class="kpi-sub">Walls + ceiling + 10% waste</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Flooring Order</span>
							<span class="kpi-val mono">{calc.flooringOrderSqFt} sq ft</span>
							<span class="kpi-sub">Net area + 10% cut waste</span>
						</div>
					</div>

					<div class="framing-bar">
						<div>
							<span class="framing-label">Exterior Perimeter</span>
							<span class="mono framing-val">{calc.exteriorPerimeterLf} lin ft</span>
						</div>
						<div>
							<span class="framing-label">Garage Door Infill</span>
							<span class="mono framing-val">{calc.garageDoorInfillLf} lin ft (2x6)</span>
						</div>
						<div>
							<span class="framing-label">Interior Partitions</span>
							<span class="mono framing-val">{calc.interiorPartitionLf} lin ft (2x4)</span>
						</div>
					</div>

					<div class="alloc-card">
						<div class="alloc-head">Estimated Room Allocation</div>
						<table class="alloc-table">
							<tbody>
								{#each calc.rooms as room}
									<tr>
										<td class="cell-strong">{room.name}</td>
										<td class="mono cell-accent">{room.sqFt} sq ft</td>
										<td class="alloc-note">{room.note}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div class="result-cta">
						<a href="/studio?template=garage-conversion-adu" class="btn btn-primary">
							Open 2-Car Garage Conversion Template
						</a>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Conceptual US Garage Conversion Checklist</h2>
			<p class="section-sub">
				Key framing, plumbing, egress, and building-envelope details to verify while drafting your
				garage ADU floor plan.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Conversion Checkpoint</th>
							<th>Typical US Reference</th>
							<th>Drafting &amp; Field Notes</th>
						</tr>
					</thead>
					<tbody>
						{#each conversionChecklist as row}
							<tr>
								<td class="cell-strong">{row.category}</td>
								<td class="mono cell-accent">{row.spec}</td>
								<td>{row.detail}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="code-notice">
				<strong>Conceptual Drafting Notice:</strong> TrueDraft CAD generates scaled conceptual floor
				plans, CAD files, and material estimates for space planning and contractor communication.
				Verify all site measurements in the field. Local IRC and municipal ADU permit submissions
				(including setbacks, utility separation, energy compliance, and structural headers) may
				require review and a stamp from a licensed architect or engineer.
			</div>
		</section>

			<section class="section">
				<DemoVideoEmbed
					variant="barndo-adu"
					heading="Watch: ADU & Barndominium Floor Plans Edited in 2D and Live 3D Cutaway (38s)"
					subheading="See TrueDraft CAD draft an ADU floor plan in the browser, verify clearances in 3D cutaway, and export scaled Blueprint PDFs, AutoCAD .DXF, and watertight 1:50 / 1:100 3D-printable .STL models."
				/>
			</section>

			<section class="section">
				<div class="pricing-strip">
				<div class="pricing-head">
					<div>
						<h2>One-Time Pricing, Zero Subscriptions</h2>
						<p class="section-sub">
							Draft, test layouts, import <span class="mono">.DXF</span>, and download a watermarked
							proof PDF free with zero signup. Pay once only when you need clean exports.
						</p>
					</div>
					<a href="/refunds" class="refund-link">14-day easy refunds</a>
				</div>
				<div class="tier-grid">
					<div class="tier-card">
						<div class="tier-top">
							<span class="tier-name">Single Project Pack</span>
							<span class="mono tier-price">$9 once</span>
						</div>
						<p class="tier-desc">
							Clean scaled PDF (<span class="mono">A1.0 + A2.0</span>), AutoCAD
							<span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span> &amp;
							<span class="mono">.STL</span> (1:50-1:200), 4K PNG, SVG, CSV takeoff, and 5 AI
							traces for 1 project.
						</p>
					</div>
					<div class="tier-card featured">
						<div class="tier-top">
							<span class="tier-name">Pro Lifetime</span>
							<span class="mono tier-price">$29 once</span>
						</div>
						<p class="tier-desc">
							Unlimited projects forever, Multi-Story PDF packets, Stacked &amp; Split-by-Floor 3D
							<span class="mono">.STL</span> &amp; <span class="mono">.OBJ</span>, Combined CSV, 25
							AI traces, Custom Title Block, and commercial use.
						</p>
					</div>
					<div class="tier-card">
						<div class="tier-top">
							<span class="tier-name">Studio &amp; Contractor</span>
							<span class="mono tier-price">$79 once</span>
						</div>
						<p class="tier-desc">
							5 team seats, 500 AI traces, Custom Firm Branding on blueprint title blocks, and
							commercial client deliverables.
						</p>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<h2>Frequently Asked Questions</h2>
			<div class="faq-list">
				{#each faqs as item}
					<div class="faq-item">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="section related-section">
			<h2>Related Floor Plan Tools</h2>
			<div class="related-links">
				{#each relatedLinks as link}
					<a href={link.href} class="related-pill">{link.label}</a>
				{/each}
			</div>
		</section>
	</div>
</main>

<SiteFooter />

<style>
	.page {
		padding: 40px 0 72px;
	}

	.hero {
		padding: 20px 0 36px;
		border-bottom: 1px solid var(--td-line);
	}

	.hero h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.12;
		margin-bottom: 14px;
		max-width: 820px;
	}

	.lead {
		font-size: 16.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		margin: 0 0 24px;
		line-height: 1.62;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 14px;
	}

	.hero-note {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-muted);
	}

	.section {
		padding: 40px 0;
		border-bottom: 1px solid var(--td-line);
	}

	.section:last-child {
		border-bottom: none;
	}

	.section h2 {
		font-size: clamp(21px, 2.6vw, 28px);
		margin-bottom: 8px;
	}

	.section-sub {
		margin: 0 0 22px;
		font-size: 14.5px;
		color: var(--td-ink-secondary);
		max-width: 780px;
		line-height: 1.6;
	}

	.preview-header {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}

	.preview-header .section-sub {
		margin-bottom: 0;
	}

	.preview-frame {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 12px;
		overflow: hidden;
	}

	.preview-frame :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(290px, 1fr) minmax(340px, 1.35fr);
		gap: 20px;
		align-items: start;
	}

	.calc-panel,
	.calc-results {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 20px;
		min-width: 0;
	}

	.calc-panel {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.preset-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	.preset-btn {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 3px;
		padding: 10px 12px;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		text-align: left;
		cursor: pointer;
		transition: border-color 120ms ease, background 120ms ease;
	}

	.preset-btn:hover {
		border-color: var(--td-ink);
	}

	.preset-btn.active {
		background: var(--td-accent-soft);
		border-color: var(--td-accent);
	}

	.preset-title {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.preset-note {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
		line-height: 1.35;
	}

	.seg-group {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	.seg-btn {
		padding: 9px 12px;
		font-size: 13.5px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		color: var(--td-ink);
		cursor: pointer;
	}

	.seg-btn.active {
		background: var(--td-accent);
		border-color: var(--td-accent);
		color: #ffffff;
	}

	.range-input {
		width: 100%;
		accent-color: var(--td-accent);
	}

	.range-marks {
		display: flex;
		justify-content: space-between;
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.warn-box {
		padding: 12px 14px;
		background: var(--td-warn-soft);
		border: 1px solid #fcd34d;
		border-radius: var(--radius-sm);
		font-size: 13px;
		color: var(--td-ink);
		line-height: 1.5;
	}

	.calc-results {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
	}

	.kpi-card {
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.kpi-label {
		font-size: 12px;
		color: var(--td-ink-secondary);
		font-weight: 500;
	}

	.kpi-val {
		font-size: 20px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-val.accent {
		color: var(--td-accent);
	}

	.kpi-sub {
		font-size: 11.5px;
		color: var(--td-ink-muted);
	}

	.framing-bar {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		padding: 12px 14px;
		background: var(--td-surface-muted);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
	}

	.framing-bar > div {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.framing-label {
		font-size: 11.5px;
		color: var(--td-ink-secondary);
	}

	.framing-val {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.alloc-card {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		overflow-x: auto;
	}

	.alloc-head {
		padding: 9px 14px;
		background: var(--td-bg);
		border-bottom: 1px solid var(--td-line);
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.alloc-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}

	.alloc-table td {
		padding: 9px 14px;
		border-bottom: 1px solid var(--td-line);
		vertical-align: top;
	}

	.alloc-table tr:last-child td {
		border-bottom: none;
	}

	.alloc-note {
		color: var(--td-ink-secondary);
		font-size: 12.5px;
	}

	.result-cta {
		display: flex;
		justify-content: flex-end;
	}

	.table-scroll {
		overflow-x: auto;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-surface);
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
		vertical-align: top;
	}

	.spec-table th {
		background: var(--td-bg);
		font-weight: 600;
		font-size: 12.5px;
		color: var(--td-ink);
	}

	.spec-table tr:last-child td {
		border-bottom: none;
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.cell-accent {
		color: var(--td-accent);
		font-size: 12.5px;
	}

	.code-notice {
		margin-top: 16px;
		padding: 14px 16px;
		background: var(--td-warn-soft);
		border: 1px solid #fcd34d;
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		color: var(--td-ink);
		line-height: 1.55;
	}

	.pricing-strip {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 24px;
	}

	.pricing-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 18px;
	}

	.pricing-head .section-sub {
		margin-bottom: 0;
	}

	.refund-link {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.tier-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
	}

	.tier-card {
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 16px;
		background: var(--td-bg);
	}

	.tier-card.featured {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.tier-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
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
		font-size: 14px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.tier-desc {
		margin: 0;
		font-size: 13px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.faq-list {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.faq-item {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		padding: 18px;
	}

	.faq-item h3 {
		font-size: 15.5px;
		margin-bottom: 8px;
		line-height: 1.35;
	}

	.faq-item p {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.6;
	}

	.related-links {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.related-pill {
		padding: 8px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-sm);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
		transition: border-color 120ms ease, color 120ms ease;
	}

	.related-pill:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 900px) {
		.calc-grid,
		.tier-grid,
		.faq-list {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.preset-grid,
		.kpi-grid,
		.framing-bar {
			grid-template-columns: 1fr;
		}
	}
</style>
