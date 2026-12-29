<script lang="ts">
		import SiteHeader from '#lib/components/SiteHeader.svelte';
		import SiteFooter from '#lib/components/SiteFooter.svelte';
		import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';
		import PrintMyPlansCard from '#lib/components/PrintMyPlansCard.svelte';

	type SheetId = 'letter' | 'tabloid' | 'archd';

	interface SheetSpec {
		id: SheetId;
		label: string;
		sheetWIn: number;
		sheetHIn: number;
		drawableWIn: number;
		drawableHIn: number;
		note: string;
	}

	const SHEETS: SheetSpec[] = [
		{
			id: 'letter',
			label: 'Letter (8.5" x 11")',
			sheetWIn: 11,
			sheetHIn: 8.5,
			drawableWIn: 9.2,
			drawableHIn: 6.4,
			note: 'Home laser/inkjet proof prints & room remodels'
		},
		{
			id: 'tabloid',
			label: 'Tabloid (11" x 17")',
			sheetWIn: 17,
			sheetHIn: 11,
			drawableWIn: 14.4,
			drawableHIn: 8.6,
			note: 'Contractor bid packets, ADUs & residential plans'
		},
		{
			id: 'archd',
			label: 'Arch D (24" x 36")',
			sheetWIn: 36,
			sheetHIn: 24,
			drawableWIn: 31.5,
			drawableHIn: 20.5,
			note: 'Full-size plot-shop architectural blueprint sheets'
		}
	];

	const SCALES = [
		{ id: '1/4"=1\'', inchesPerFoot: 0.25, label: '1/4" = 1\'-0" (1:48)', note: 'Standard residential floor plan scale' },
		{ id: '3/16"=1\'', inchesPerFoot: 0.1875, label: '3/16" = 1\'-0" (1:64)', note: 'Mid-size homes & multi-room layouts' },
		{ id: '1/8"=1\'', inchesPerFoot: 0.125, label: '1/8" = 1\'-0" (1:96)', note: 'Large footprints, barndominiums & commercial' }
	] as const;

	let buildingWidthFt = $state<number>(40);
	let buildingDepthFt = $state<number>(28);
	let sheetId = $state<SheetId>('tabloid');

	let calc = $derived.by(() => {
		const wFt = Math.max(8, Math.min(200, Number.isFinite(buildingWidthFt) ? buildingWidthFt : 40));
		const dFt = Math.max(8, Math.min(200, Number.isFinite(buildingDepthFt) ? buildingDepthFt : 28));
		const sheet = SHEETS.find((s) => s.id === sheetId) ?? SHEETS[1];

		// Landscape orientation: align longer building axis with longer sheet axis
		const planLong = Math.max(wFt, dFt);
		const planShort = Math.min(wFt, dFt);

		let chosen: (typeof SCALES)[number] = SCALES[2];
		let fitsSingleSheet = false;

		for (const sc of SCALES) {
			const pw = planLong * sc.inchesPerFoot;
			const ph = planShort * sc.inchesPerFoot;
			if (pw <= sheet.drawableWIn && ph <= sheet.drawableHIn) {
				chosen = sc;
				fitsSingleSheet = true;
				break;
			}
		}

		const printWIn = planLong * chosen.inchesPerFoot;
		const printHIn = planShort * chosen.inchesPerFoot;
		const fillPct = Math.min(
			100,
			Math.round(Math.max(printWIn / sheet.drawableWIn, printHIn / sheet.drawableHIn) * 100)
		);

		const statusText = fitsSingleSheet
			? `Fits cleanly on one ${sheet.label} sheet at ${chosen.id}`
			: `Exceeds single ${sheet.label} sheet at 1/8"=1'. Switch to Arch D (24" x 36") for single-sheet plotting.`;

		return {
			wFt,
			dFt,
			areaSqFt: Math.round(wFt * dFt),
			sheet,
			chosen,
			printWIn: printWIn.toFixed(2),
			printHIn: printHIn.toFixed(2),
			fitsSingleSheet,
			fillPct,
			statusText
		};
	});

	const TIER_COMPARE = [
		{
			item: 'Online 2D CAD Drafting & Dimensioning',
			free: 'Unlimited (No signup)',
			single: 'Included',
			pro: 'Included'
		},
		{
			item: 'Scaled Vector Blueprint PDF (Sheet A1.0)',
			free: 'Watermarked Proof PDF',
			single: 'Clean, Unwatermarked PDF',
			pro: 'Clean Multi-Story Packet (A1.1-A1.N)'
		},
		{
			item: 'Sheet A2.0 Door, Window & Room Schedules',
			free: 'Watermarked Preview',
			single: 'Clean Sheet A2.0',
			pro: 'Combined Multi-Floor Schedules'
		},
		{
			item: 'Paper Sizes & Architectural Scales',
			free: 'Letter, Tabloid 11x17, Arch D 24x36',
			single: 'All sizes · 1/4", 3/16", 1/8", 1:50, 1:100',
			pro: 'All sizes · 1/4", 3/16", 1/8", 1:50, 1:100'
		},
		{
			item: 'AutoCAD .DXF, 3D .OBJ, 3D-Print .STL & CSV',
			free: 'Live Studio Preview',
			single: 'All formats for 1 project',
			pro: 'Unlimited projects forever'
		},
		{
			item: 'Custom Title Block & Commercial Use',
			free: 'Standard Title Block',
			single: 'Personal Project',
			pro: 'Custom Title Block + Commercial Rights'
		},
		{
			item: 'Price',
			free: '$0',
			single: '$9 one-time',
			pro: '$29 one-time'
		}
	];

	const FAQS = [
		{
			q: 'Is TrueDraft CAD really a free online blueprint maker?',
			a: 'Yes. You can open the full 2D/3D architectural CAD Studio with zero signup, draw walls to exact feet-and-inches or millimeter lengths, place 76 architectural and MEP symbols, inspect live 3D cutaways, and download watermarked proof blueprint PDFs for free. Pay once ($9 Single Project Pack or $29 Pro Lifetime) only when you need clean, unwatermarked blueprints and CAD exports.'
		},
		{
			q: 'Are the exported PDF blueprints drawn to exact architectural scale?',
			a: 'Yes. TrueDraft CAD compiles true vector PDF sheets (not blurry screenshots) at 1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, and 1:100 on Letter (8.5x11), Tabloid (11x17), and Arch D (24x36) paper. When printed at 100% / Actual Size, an architect scale ruler measures accurately on the page.'
		},
		{
			q: 'What is included on Sheet A1.0 and Sheet A2.0?',
			a: 'Sheet A1.0 renders your scaled floor plan with mitered exterior and interior walls, door swings, window glazing, room labels with net square footage, exterior dimension chains, north arrow, and architectural title block. Sheet A2.0 compiles your room area table, door schedule, window schedule, and material takeoff summary.'
		},
		{
			q: 'Can I also export my blueprint to AutoCAD .DXF or 3D print .STL?',
			a: 'Yes. The exact same floor plan exports to AIA-layered AutoCAD R12 .DXF (A-WALL, A-DOOR, A-GLAZ, A-ELEC, A-PLMB, A-AREA, A-ANNO-DIMS), Wavefront 3D .OBJ, watertight binary .STL for 3D printing, 4K PNG, SVG, and .CSV material takeoffs.'
		},
		{
			q: 'Can I submit TrueDraft CAD blueprints directly for a building permit?',
			a: 'TrueDraft CAD produces scaled conceptual architectural drawings ideal for space planning, contractor bids, HOA reviews, and design collaboration. Always verify measurements on site; local building departments may require review and a stamp from a licensed architect or structural engineer.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/studio', label: 'Launch Free CAD Studio' },
		{ href: '/3d-house-plan-maker', label: '3D House Plan Maker' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' },
		{ href: '/templates', label: '14 Blueprint Templates' },
		{ href: '/sketch-to-cad', label: 'Sketch & Photo to CAD' },
		{ href: '/floor-plan-to-dxf', label: 'Floor Plan to AutoCAD .DXF' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - Online Blueprint Maker',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser',
				url: 'https://www.truedraftcad.com/free-blueprint-maker',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				description:
					'Free online architectural blueprint maker in your browser. Draft scaled 2D floor plans in ft-in or metric, calculate exact sheet scales (Letter, 11x17, Arch D 24x36), and export vector PDF blueprints, AutoCAD .DXF, and 3D .STL with no subscription.',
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
	<title>Free Online 3D Blueprint Builder &amp; Maker (Scaled PDF, DXF &amp; STL) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Free browser blueprint builder and 3D blueprint maker with zero signup. Draft 2D/3D floor plans, calculate architectural sheet scale (Letter, 11x17, Arch D 24x36), and export scaled PDF, AutoCAD .DXF &amp; 3D .STL."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/free-blueprint-maker" />
	<meta property="og:title" content="Free Online 3D Blueprint Builder &amp; Maker (Scaled PDF, DXF &amp; STL) | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Free browser blueprint builder and 3D blueprint maker with zero signup. Draft 2D/3D floor plans, calculate architectural sheet scale (Letter, 11x17, Arch D 24x36), and export scaled PDF, AutoCAD .DXF &amp; 3D .STL."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/free-blueprint-maker" />
	<meta name="twitter:title" content="Free Online 3D Blueprint Builder &amp; Maker (Scaled PDF, DXF &amp; STL) | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Free browser blueprint builder and 3D blueprint maker with zero signup. Draft 2D/3D floor plans, calculate architectural sheet scale (Letter, 11x17, Arch D 24x36), and export scaled PDF, AutoCAD .DXF &amp; 3D .STL."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Free Online Blueprint Maker With True Architectural Scale</h1>
			<p class="lead">
				Draft precision 2D floor plans in your browser with zero signup, verify your sheet scale on
				Letter, Tabloid <span class="mono">11x17</span>, or Arch D <span class="mono">24x36</span>,
				and export crisp vector Blueprint PDFs (Sheets <span class="mono">A1.0</span> +
				<span class="mono">A2.0</span>), AIA-layered AutoCAD <span class="mono">.DXF</span>, and 3D
				models with one-time pricing.
			</p>
			<div class="hero-actions">
				<a href="/studio" class="btn btn-primary btn-lg">Launch Free Blueprint Studio</a>
				<a href="/templates" class="btn btn-lg">Start From 14 Templates</a>
				<a href="/pricing" class="btn btn-lg">See One-Time Pricing</a>
			</div>
		</section>

		<!-- INTERACTIVE BLUEPRINT SHEET & ARCHITECTURAL SCALE CALCULATOR -->
		<section class="section">
			<h2>Blueprint Sheet &amp; Architectural Scale Calculator</h2>
			<p class="section-sub">
				Enter your building footprint and target paper size to find the largest standard US
				architectural scale (<span class="mono">1/4"=1'</span>, <span class="mono">3/16"=1'</span>,
				or <span class="mono">1/8"=1'</span>) that fits cleanly inside the title-block border.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field-row">
						<div class="field">
							<label for="bp-width" class="field-label">Building Width (ft)</label>
							<input
								id="bp-width"
								type="number"
								min="8"
								max="200"
								step="1"
								bind:value={buildingWidthFt}
								class="num-input mono"
							/>
						</div>
						<div class="field">
							<label for="bp-depth" class="field-label">Building Depth (ft)</label>
							<input
								id="bp-depth"
								type="number"
								min="8"
								max="200"
								step="1"
								bind:value={buildingDepthFt}
								class="num-input mono"
							/>
						</div>
					</div>

					<div class="field">
						<span class="field-label">Blueprint Paper Size</span>
						<div class="sheet-pills" role="radiogroup" aria-label="Blueprint paper size">
							{#each SHEETS as s}
								<button
									type="button"
									class="sheet-pill"
									class:active={sheetId === s.id}
									onclick={() => (sheetId = s.id)}
								>
									<span class="pill-title mono">{s.label}</span>
									<span class="pill-note">{s.note}</span>
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">Recommended Scale</span>
							<span class="kpi-val mono accent">{calc.chosen.id}</span>
							<span class="kpi-sub">{calc.chosen.note}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Rendered Print Size</span>
							<span class="kpi-val mono">{calc.printWIn}" x {calc.printHIn}"</span>
							<span class="kpi-sub">
								Inside {calc.sheet.drawableWIn}" x {calc.sheet.drawableHIn}" print zone
							</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Building Footprint</span>
							<span class="kpi-val mono">{calc.areaSqFt.toLocaleString('en-US')} sq ft</span>
							<span class="kpi-sub mono">{calc.wFt}' x {calc.dFt}' overall</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">Single-Sheet Fit</span>
							<span
								class="kpi-val mono"
								class:fit-ok={calc.fitsSingleSheet}
								class:fit-warn={!calc.fitsSingleSheet}
							>
								{calc.fitsSingleSheet ? `Fits (${calc.fillPct}% fill)` : 'Use Arch D 24x36'}
							</span>
							<span class="kpi-sub">{calc.sheet.label}</span>
						</div>
					</div>

					<div class="status-banner" class:warn={!calc.fitsSingleSheet}>
						{calc.statusText}
					</div>

					<div class="calc-cta-row">
						<a href="/studio" class="btn btn-primary">
							Launch Studio With {calc.sheet.label} Blueprint
						</a>
						<a href="/studio?modal=trace" class="btn">Trace Hand Sketch Into Blueprint</a>
					</div>
				</div>
			</div>
		</section>

		<!-- DEMO VIDEO EMBED -->
		<section class="section">
			<DemoVideoEmbed
				variant="barndo-adu"
				heading="Watch: Draft a 60x40 Barndominium or ADU & Export Scaled Blueprint Sheets"
				subheading="See TrueDraft CAD draft 2D plans with live square-footage takeoff, switch to 3D cutaway, and export scaled Blueprint PDF (Sheet A1.0 + A2.0), AutoCAD .DXF, and watertight .STL."
			/>
		</section>

		<!-- FREE PROOF VS CLEAN BLUEPRINT TABLE -->
		<section class="section">
			<h2>Free Proof PDF vs. Clean One-Time Blueprint Licenses</h2>
			<p class="section-sub">
				Draft your entire floor plan free first. Only pay once when you want unwatermarked client or
				contractor sheets.
			</p>
			<div class="table-scroll">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Blueprint Capability</th>
							<th>Free Studio ($0)</th>
							<th>Single Pack ($9 once)</th>
							<th class="col-featured">Pro Lifetime ($29 once)</th>
						</tr>
					</thead>
					<tbody>
						{#each TIER_COMPARE as row}
							<tr>
								<td class="cell-strong">{row.item}</td>
								<td>{row.free}</td>
								<td>{row.single}</td>
								<td class="col-featured">{row.pro}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="table-actions">
				<a href="/pricing" class="btn btn-primary">Compare All 4 Plans &amp; Buy Once</a>
				<a href="/refunds" class="btn">14-Day Refund Guarantee</a>
			</div>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Online Blueprint Maker FAQ</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
			</section>

				<!-- LARGE-FORMAT BLUEPRINT PRINTING PARTNER -->
				<PrintMyPlansCard variant="blueprint-maker" />

				<!-- COMPLEMENTARY PARTNER WORKFLOW -->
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
						<h2>Need Photorealistic Furnished 3D Renders From Your Exported PDF?</h2>
						<p>
							TrueDraft CAD focuses on exact 2D CAD drafting, layered AutoCAD .DXF, true-to-scale
							vector blueprint PDFs, interactive 3D geometry cutaways, and watertight .STL scale
							models. Once your scaled 2D blueprint PDF is exported, our partner
							<strong>GablePlan</strong> turns any 2D floor plan PDF into photorealistic furnished
							3D cutaways and 24mm eye-level interior views across five finish palettes in the
							browser — starting with 2 free previews, no signup required (enter code
							<strong>TRUEDRAFT</strong> at checkout for 10% off, e.g. $35.10 for a one-time Project Pass).
						</p>
						<div class="partner-card-actions">
							<a
								href="https://www.gableplan.com/blueprint-to-3d?utm_source=partner&utm_campaign=truedraft"
								target="_blank"
								rel="noopener noreferrer"
								class="btn"
							>
								Open GablePlan 2D-to-3D →
							</a>
							<span class="partner-note">Partner link · Referral partnership</span>
						</div>
					</div>
				</div>
				</section>


				<!-- RELATED LINKS -->
		<section class="section">
			<h2>Related Drafting Workflows</h2>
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
		max-width: 800px;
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

	.field-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 16px;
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

	.num-input {
		height: 38px;
		padding: 0 12px;
		border: 1px solid var(--td-line-strong);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		color: var(--td-ink);
		font-size: 15px;
		width: 100%;
	}

	.sheet-pills {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.sheet-pill {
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

	.sheet-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 12.5px;
		color: var(--td-ink-secondary);
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 14px;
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

	.kpi-val.fit-ok {
		color: var(--td-success);
	}

	.kpi-val.fit-warn {
		color: var(--td-warn);
	}

	.kpi-sub {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.status-banner {
		padding: 10px 12px;
		background: var(--td-success-soft);
		border: 1px solid #bbf7d0;
		color: var(--td-success);
		border-radius: var(--radius-md);
		font-size: 13.5px;
		margin-bottom: 16px;
	}

	.status-banner.warn {
		background: var(--td-warn-soft);
		border-color: #fcd34d;
		color: #92400e;
	}

	.calc-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		min-width: 0;
	}

	.calc-cta-row .btn {
		white-space: normal;
		text-align: center;
		max-width: 100%;
		height: auto;
		min-height: 40px;
	}

	.table-scroll {
		width: 100%;
		overflow-x: auto;
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
	}

	.spec-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		min-width: 600px;
	}

	.spec-table th,
	.spec-table td {
		padding: 12px 14px;
		text-align: left;
		border-bottom: 1px solid var(--td-line);
	}

	.spec-table thead th {
		background: var(--td-bg);
		font-weight: 600;
		font-size: 13px;
	}

	.spec-table tbody tr:last-child td {
		border-bottom: none;
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.col-featured {
		background: var(--td-accent-soft);
	}

	.table-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 16px;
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

		.partner-card {
			display: grid;
			grid-template-columns: 240px minmax(0, 1fr);
			align-items: center;
			gap: 24px;
			padding: 22px 24px;
			background: var(--td-surface);
			border: 1px solid var(--td-line);
			border-radius: var(--radius-md);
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
			border-radius: var(--radius-sm);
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

		@media (max-width: 860px) {
			.calc-grid {
				grid-template-columns: 1fr;
			}

			.partner-card {
				grid-template-columns: 1fr;
			}
		}

	@media (max-width: 640px) {
		.kpi-grid,
		.faq-grid,
		.field-row {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
