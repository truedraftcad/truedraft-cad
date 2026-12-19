<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type StoryMode = '1-story' | '2-story' | 'walkout-basement';
	type GarageMode = 'none' | '1-car' | '2-car';

	let storyMode = $state<StoryMode>('2-story');
	let bedrooms = $state<number>(3);
	let bathrooms = $state<number>(2.5);
	let garage = $state<GarageMode>('2-car');

	const STORY_OPTIONS: Array<{ id: StoryMode; label: string; note: string }> = [
		{ id: '1-story', label: '1-Story Ranch', note: 'Single-level footprint, zero interior stairs' },
		{ id: '2-story', label: '2-Story House', note: 'Stacked levels with aligned stairwell & upper bedrooms' },
		{ id: 'walkout-basement', label: 'House + Walkout Basement', note: 'Main floor plus finished lower daylight level' }
	];

	const GARAGE_OPTIONS: Array<{ id: GarageMode; label: string; addSqFt: number }> = [
		{ id: 'none', label: 'No Garage', addSqFt: 0 },
		{ id: '1-car', label: '1-Car (12\' x 22\')', addSqFt: 264 },
		{ id: '2-car', label: '2-Car (22\' x 22\')', addSqFt: 484 }
	];

	let calc = $derived.by(() => {
		// Living core + bedrooms + bathrooms
		const coreLivingSqFt = 720;
		const bedSqFt = bedrooms * 185;
		const bathSqFt = Math.round(bathrooms * 68);
		const stairAllowance = storyMode === '1-story' ? 0 : 120;
		const totalLivingSqFt = Math.round((coreLivingSqFt + bedSqFt + bathSqFt + stairAllowance) / 10) * 10;

		const garageSpec = GARAGE_OPTIONS.find((g) => g.id === garage) ?? GARAGE_OPTIONS[0];
		const totalGrossSqFt = totalLivingSqFt + garageSpec.addSqFt;

		const groundLivingSqFt =
			storyMode === '1-story'
				? totalLivingSqFt
				: storyMode === '2-story'
					? Math.round(totalLivingSqFt * 0.52)
					: Math.round(totalLivingSqFt * 0.56);

		const footprintSqFt = groundLivingSqFt + garageSpec.addSqFt;

		// Standard residential aspect ratio ~1.35:1
		const footprintW = Math.max(24, Math.round(Math.sqrt(footprintSqFt * 1.35)));
		const footprintD = Math.max(20, Math.round(footprintSqFt / footprintW));

		// Perimeter + interior partitions across all levels
		const perimLf = 2 * (footprintW + footprintD);
		const levelMultiplier = storyMode === '1-story' ? 1 : 1.85;
		const interiorLf = Math.round((bedrooms * 34 + bathrooms * 22 + 55) * (storyMode === '1-story' ? 1 : 1.15));
		const linearWallLf = Math.round(perimLf * levelMultiplier + interiorLf);

		let templateId = 'two-story-house-1840';
		let templateName = '2-Story Modern House (1,904 sq ft)';
		if (storyMode === '1-story') {
			if (bedrooms <= 2) {
				templateId = 'craftsman-2br';
				templateName = '2-Bedroom Craftsman Cottage (1,180 sq ft)';
			} else {
				templateId = 'ranch-3br';
				templateName = '3-Bedroom Single-Story Ranch';
			}
		} else if (storyMode === 'walkout-basement') {
			templateId = 'finished-basement-suite';
			templateName = 'Finished Basement Suite + Lower Level';
		}

		const storyLabel =
			storyMode === '1-story'
				? '1 Story'
				: storyMode === '2-story'
					? '2 Stories (Stacked)'
					: 'Main Floor + Walkout Basement';

		return {
			totalLivingSqFt,
			totalGrossSqFt,
			garageSqFt: garageSpec.addSqFt,
			footprintW,
			footprintD,
			linearWallLf,
			templateId,
			templateName,
			storyLabel
		};
	});

	const CAPABILITIES_3D = [
		{
			tag: 'Real-Time Extrusion',
			title: '2D-to-3D Split Viewport',
			detail:
				'Draft walls, doors, windows, and kitchen or bath fixtures in 2D while watching the 3D WebGL cutaway and eye-level WASD walkthrough update immediately in the same browser tab.'
		},
		{
			tag: 'Up to 6 Levels + Basement',
			title: 'Multi-Story Alignment & Stacking',
			detail:
				'Add second stories, walkout basements, and lofts with Ghost Below alignment guides so stairwells, bearing walls, and plumbing chases line up across floors.'
		},
		{
			tag: 'Watertight .OBJ & .STL',
			title: '3D Modeling & FDM 3D Printing',
			detail:
				'Export triangulated Wavefront .OBJ meshes for Blender, SketchUp, and Rhino, or watertight binary .STL files (1:50 to 1:200) with 1.2 mm minimum walls and Split-by-Floor removable story plates.'
		}
	];

	const FAQS = [
		{
			q: 'Can I design my own 3D house floor plan online for free?',
			a: 'Yes. Open TrueDraft CAD Studio with zero signup, draw your rooms or start from one of 14 house templates, switch to Split 2D+3D or full 3D Walkthrough view, and adjust wall heights, doors, windows, and furniture free in your browser.'
		},
		{
			q: 'How does multi-story 3D house design work in TrueDraft CAD?',
			a: 'Use the Floor Level manager to add a Ground Floor, Second Floor, Basement, or Loft (up to 6 levels plus Basement). Ghost Below overlays show lower-floor walls while drafting upper stories, and the 3D viewport stacks every level at its true floor-to-floor elevation.'
		},
		{
			q: 'Can I 3D print my house floor plan?',
			a: 'Yes. TrueDraft CAD exports watertight binary .STL files scaled from 1:50 to 1:200 with automatic 1.2 mm minimum wall thickness enforcement for FDM printers, plus Split-by-Floor plates so multi-story house models can be lifted apart room by room.'
		},
		{
			q: 'What other files can I export from my 3D house plan?',
			a: 'From the same project you can export true-to-scale vector Blueprint PDF sheets (A1.0 + A2.0 schedules), AIA-layered AutoCAD R12 .DXF, 3D Wavefront .OBJ, 4K PNG, SVG, and .CSV drywall, paint, baseboard, and flooring material takeoffs.'
		},
		{
			q: 'Do I need a monthly subscription to keep my house plans?',
			a: 'No. You can save readable .truedraft.json backups locally for free. Clean unwatermarked exports are unlocked with a one-time payment ($9 Single Project Pack, $29 Pro Lifetime for unlimited projects forever, or $79 Studio for 5 seats) backed by a 14-day refund guarantee.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/studio?view=split', label: 'Open Split 2D + 3D Studio' },
		{ href: '/blueprint-to-3d', label: '2D Blueprint to 3D (.OBJ)' },
		{ href: '/floor-plan-to-stl', label: 'Floor Plan to 3D Print .STL' },
		{ href: '/two-story-house-plan-maker', label: '2-Story House Plan Maker' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - 3D House Plan Maker',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/3d-house-plan-maker',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				description:
					'Design your own 1-story, 2-story, or walkout-basement 3D house floor plans in the browser with real-time 2D-to-3D extrusion, multi-story stacking, scaled Blueprint PDFs, AutoCAD .DXF, and watertight .OBJ/.STL 3D print exports.',
				offers: [
					{ '@type': 'Offer', name: 'Free Studio', price: '0', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Single Project Pack', price: '9', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Pro Lifetime', price: '29', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Studio (5 Seats)', price: '79', priceCurrency: 'USD' }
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
	<title>Free 3D House Plan &amp; Blueprint Maker Online (2D/3D CAD) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Design 1-story, 2-story, and walkout-basement 3D house plans in your browser with zero signup. Real-time 2D-to-3D cutaway, multi-story stacking, scaled PDF blueprints, and watertight .OBJ/.STL exports."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/3d-house-plan-maker" />
	<meta property="og:title" content="Free 3D House Plan &amp; Blueprint Maker Online (2D/3D CAD) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Design 1-story, 2-story, and walkout-basement 3D house plans in your browser with zero signup. Real-time 2D-to-3D cutaway, multi-story stacking, scaled PDF blueprints, and watertight .OBJ/.STL exports."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/3d-house-plan-maker" />
	<meta name="twitter:title" content="Free 3D House Plan &amp; Blueprint Maker Online (2D/3D CAD) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Design 1-story, 2-story, and walkout-basement 3D house plans in your browser with zero signup. Real-time 2D-to-3D cutaway, multi-story stacking, scaled PDF blueprints, and watertight .OBJ/.STL exports."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>3D House Plan Maker: Design Your Own House Floor Plans Online</h1>
			<p class="lead">
				Draft 1-story ranches, 2-story residences, and walkout-basement homes in precise 2D CAD
				while inspecting live 3D cutaways and eye-level walkthroughs. Export scaled Blueprint PDFs,
				AutoCAD <span class="mono">.DXF</span>, 3D <span class="mono">.OBJ</span>, and Split-by-Floor
				3D-print <span class="mono">.STL</span> models with zero monthly subscription.
			</p>
			<div class="hero-actions">
				<a href="/studio?view=split" class="btn btn-primary btn-lg">Open Split 2D + 3D Studio</a>
				<a href="/studio?view=3d" class="btn btn-lg">Launch 3D Walkthrough</a>
				<a href="/templates" class="btn btn-lg">Browse House Templates</a>
			</div>
		</section>

		<!-- INTERACTIVE 3D HOUSE PLAN & STORY CONFIGURATOR -->
		<section class="section">
			<h2>3D House Plan &amp; Story Configurator</h2>
			<p class="section-sub">
				Configure your stories, bedroom and bathroom count, and garage size to estimate target
				square footage, footprint dimensions, and wall framing linear feet, then launch the closest
				starter template directly in Split 2D + 3D view.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">House Configuration</span>
						<div class="option-stack" role="radiogroup" aria-label="House story configuration">
							{#each STORY_OPTIONS as opt}
								<button
									type="button"
									class="opt-btn"
									class:active={storyMode === opt.id}
									onclick={() => (storyMode = opt.id)}
								>
									<span class="opt-title">{opt.label}</span>
									<span class="opt-note">{opt.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="control-row">
						<div class="field">
							<span class="field-label">Bedrooms</span>
							<div class="pill-row">
								{#each [2, 3, 4, 5] as b}
									<button
										type="button"
										class="pill-btn mono"
										class:active={bedrooms === b}
										onclick={() => (bedrooms = b)}
									>
										{b} BR
									</button>
								{/each}
							</div>
						</div>

						<div class="field">
							<span class="field-label">Bathrooms</span>
							<div class="pill-row">
								{#each [1.5, 2, 2.5, 3, 3.5] as ba}
									<button
										type="button"
										class="pill-btn mono"
										class:active={bathrooms === ba}
										onclick={() => (bathrooms = ba)}
									>
										{ba}
									</button>
								{/each}
							</div>
						</div>
					</div>

					<div class="field">
						<span class="field-label">Attached Garage</span>
						<div class="pill-row">
							{#each GARAGE_OPTIONS as g}
								<button
									type="button"
									class="pill-btn"
									class:active={garage === g.id}
									onclick={() => (garage = g.id)}
								>
									{g.label}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Target Living Area</span>
							<span class="kpi-val mono accent">
								{calc.totalLivingSqFt.toLocaleString('en-US')} sq ft
							</span>
							<span class="kpi-sub">{calc.storyLabel}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Estimated Footprint</span>
							<span class="kpi-val mono">{calc.footprintW}' x {calc.footprintD}'</span>
							<span class="kpi-sub">
								{calc.garageSqFt > 0
									? `Includes ${calc.garageSqFt} sq ft garage`
									: 'Living footprint (no garage)'}
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Linear Wall Estimate</span>
							<span class="kpi-val mono">{calc.linearWallLf} lin ft</span>
							<span class="kpi-sub">Exterior perimeter + interior partitions</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Gross Under-Roof Area</span>
							<span class="kpi-val mono">
								{calc.totalGrossSqFt.toLocaleString('en-US')} sq ft
							</span>
							<span class="kpi-sub">{bedrooms} Beds · {bathrooms} Baths</span>
						</div>
					</div>

					<div class="match-box">
						<div class="match-label">Best Matching Starter Template</div>
						<div class="match-title">{calc.templateName}</div>
						<div class="match-actions">
							<a
								href="/studio?template={calc.templateId}&view=split"
								class="btn btn-primary"
							>
								Open in 2D + 3D Studio
							</a>
							<a href="/studio?template={calc.templateId}&view=3d" class="btn">
								Inspect in 3D Walkthrough
							</a>
						</div>
					</div>
				</div>
			</div>
		</section>

		<!-- 3D EXTRUSION, STACKING & EXPORT CAPABILITIES -->
		<section class="section">
			<h2>Real-Time 2D-to-3D Extrusion, Stacking &amp; 3D Print Export</h2>
			<p class="section-sub">
				Every wall, door cutout, window sill, floor slab, and fixture is generated from the same
				parametric CAD geometry so your 2D blueprints and 3D models never drift out of sync.
			</p>
			<div class="cap-grid">
				{#each CAPABILITIES_3D as cap}
					<div class="cap-card">
						<div class="mono cap-tag">{cap.tag}</div>
						<h3>{cap.title}</h3>
						<p>{cap.detail}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- DEMO VIDEO EMBED -->
		<section class="section">
			<DemoVideoEmbed
				variant="barndo-adu"
				heading="Watch: 60x40 Barndominium & Backyard ADU House Plan in Live 3D Cutaway"
				subheading="See real 2D architectural floor plans orbit in live 3D cutaway and export to watertight 3D-printable .STL scale models, 3D .OBJ meshes, and AIA-layered AutoCAD .DXF in 38 seconds."
			/>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>3D House Plan Maker FAQ</h2>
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
			<h2>Related 3D &amp; House Drafting Tools</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} &rarr;</a>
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
		max-width: 740px;
		font-size: 15px;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr);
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
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.field-label {
		font-size: 13px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.option-stack {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.opt-btn {
		text-align: left;
		padding: 10px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.opt-btn.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.opt-title {
		font-size: 14px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.opt-note {
		font-size: 12.5px;
		color: var(--td-ink-secondary);
	}

	.control-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14px;
	}

	.pill-row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.pill-btn {
		padding: 7px 11px;
		font-size: 13px;
		font-weight: 600;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		color: var(--td-ink);
		cursor: pointer;
	}

	.pill-btn.active {
		background: var(--td-accent);
		border-color: var(--td-accent);
		color: #ffffff;
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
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
		color: var(--td-ink-muted);
	}

	.kpi-val {
		font-size: 18px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.kpi-val.accent {
		color: var(--td-accent);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.match-box {
		background: var(--td-accent-soft);
		border: 1px solid var(--td-accent-border);
		border-radius: var(--radius-md);
		padding: 16px;
	}

	.match-label {
		font-size: 12px;
		color: var(--td-accent);
		font-weight: 600;
		margin-bottom: 4px;
	}

	.match-title {
		font-family: var(--font-display);
		font-size: 17px;
		font-weight: 700;
		color: var(--td-ink);
		margin-bottom: 12px;
	}

	.match-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.cap-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}

	.cap-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 20px;
		min-width: 0;
	}

	.cap-tag {
		font-size: 11.5px;
		color: var(--td-accent);
		margin-bottom: 8px;
	}

	.cap-card h3 {
		font-size: 16.5px;
		margin-bottom: 8px;
	}

	.cap-card p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.faq-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		margin-top: 16px;
	}

	.faq-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 18px 20px;
		min-width: 0;
	}

	.faq-card h3 {
		font-size: 16px;
		margin-bottom: 8px;
	}

	.faq-card p {
		margin: 0;
		font-size: 14px;
		color: var(--td-ink-secondary);
		line-height: 1.55;
	}

	.related-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 14px;
	}

	.related-chip {
		padding: 8px 14px;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink);
	}

	.related-chip:hover {
		border-color: var(--td-accent);
		color: var(--td-accent);
	}

	@media (max-width: 920px) {
		.calc-grid,
		.cap-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 640px) {
		.control-row,
		.kpi-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
