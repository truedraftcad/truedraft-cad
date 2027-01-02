<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import PrintMyPlansCard from '#lib/components/PrintMyPlansCard.svelte';
	import { TRUEDRAFT_SAME_AS } from '#lib/seo/entity.js';

	type UnitMode = 'imperial' | 'metric';
	type ScaleId = 'quarter' | 'three-sixteenth' | 'eighth' | 'metric-50' | 'metric-100';

	interface ScaleOption {
		id: ScaleId;
		label: string;
		ratioDenom: number;
		note: string;
	}

	interface SheetSpec {
		id: 'letter' | 'tabloid' | 'archd';
		name: string;
		paperSize: string;
		printableWIn: number;
		printableHIn: number;
		printableNote: string;
	}

	const SCALES: ScaleOption[] = [
		{ id: 'quarter', label: '1/4" = 1\'', ratioDenom: 48, note: 'Standard US residential (1:48)' },
		{ id: 'three-sixteenth', label: '3/16" = 1\'', ratioDenom: 64, note: 'Mid-size homes on 11x17 (1:64)' },
		{ id: 'eighth', label: '1/8" = 1\'', ratioDenom: 96, note: 'Large footprints & site plans (1:96)' },
		{ id: 'metric-50', label: '1:50', ratioDenom: 50, note: 'Metric residential floor plans' },
		{ id: 'metric-100', label: '1:100', ratioDenom: 100, note: 'Metric overview & multi-unit plans' }
	];

	const SHEETS: SheetSpec[] = [
		{
			id: 'letter',
			name: 'Letter',
			paperSize: '8.5" x 11"',
			printableWIn: 9.5,
			printableHIn: 7.0,
			printableNote: '~7.0" x 9.5" usable inside border & title block'
		},
		{
			id: 'tabloid',
			name: 'Tabloid / Ledger',
			paperSize: '11" x 17"',
			printableWIn: 13.5,
			printableHIn: 9.5,
			printableNote: '~13.5" x 9.5" usable inside border & title block'
		},
		{
			id: 'archd',
			name: 'Arch D Blueprint',
			paperSize: '24" x 36"',
			printableWIn: 31.5,
			printableHIn: 21.5,
			printableNote: '~31.5" x 21.5" usable inside border & title block'
		}
	];

	const FT_TO_M = 0.3048;
	const IN_TO_MM = 25.4;

	let unitMode = $state<UnitMode>('imperial');
	let widthInput = $state<number>(48);
	let depthInput = $state<number>(32);
	let scaleId = $state<ScaleId>('quarter');

	function switchUnits(next: UnitMode): void {
		if (next === unitMode) return;
		if (next === 'metric') {
			widthInput = Number((widthInput * FT_TO_M).toFixed(1));
			depthInput = Number((depthInput * FT_TO_M).toFixed(1));
		} else {
			widthInput = Math.round(widthInput / FT_TO_M);
			depthInput = Math.round(depthInput / FT_TO_M);
		}
		unitMode = next;
	}

	function safePos(n: number, fallback: number): number {
		return Number.isFinite(n) && n > 0 ? n : fallback;
	}

	let selectedScale = $derived(SCALES.find((s) => s.id === scaleId) ?? SCALES[0]);

	function fitsSheet(drawWIn: number, drawDIn: number, sheet: SheetSpec): boolean {
		return (
			(drawWIn <= sheet.printableWIn && drawDIn <= sheet.printableHIn) ||
			(drawDIn <= sheet.printableWIn && drawWIn <= sheet.printableHIn)
		);
	}

	let calc = $derived.by(() => {
		const wVal = safePos(widthInput, unitMode === 'imperial' ? 48 : 14.6);
		const dVal = safePos(depthInput, unitMode === 'imperial' ? 32 : 9.8);
		const widthFt = unitMode === 'imperial' ? wVal : wVal / FT_TO_M;
		const depthFt = unitMode === 'imperial' ? dVal : dVal / FT_TO_M;

		const drawWIn = (widthFt * 12) / selectedScale.ratioDenom;
		const drawDIn = (depthFt * 12) / selectedScale.ratioDenom;
		const drawWMm = drawWIn * IN_TO_MM;
		const drawDMm = drawDIn * IN_TO_MM;

		const sheetResults = SHEETS.map((sheet) => ({
			...sheet,
			fits: fitsSheet(drawWIn, drawDIn, sheet)
		}));

		const smallestFittingSheet = sheetResults.find((s) => s.fits) ?? null;

		let recommendation = '';
		if (smallestFittingSheet) {
			recommendation = `Plots cleanly at ${selectedScale.label} on ${smallestFittingSheet.name} (${smallestFittingSheet.paperSize}).`;
		} else {
			// Find the largest scale that fits on Arch D
			const archD = SHEETS[2];
			let altScale: ScaleOption | null = null;
			for (const sc of SCALES) {
				const tw = (widthFt * 12) / sc.ratioDenom;
				const td = (depthFt * 12) / sc.ratioDenom;
				if (fitsSheet(tw, td, archD)) {
					altScale = sc;
					break;
				}
			}
			recommendation = altScale
				? `Overflows Arch D at ${selectedScale.label}. Switch to ${altScale.label} on Arch D (24" x 36").`
				: `Footprint exceeds standard residential scales on Arch D. Use 1/8" = 1' or 1:100 on Arch D or split into wing sheets.`;
		}

		return {
			drawWIn,
			drawDIn,
			drawWMm,
			drawDMm,
			sheetResults,
			smallestFittingSheet,
			recommendation
		};
	});

	const FEATURE_CARDS = [
		{
			num: '01',
			title: '100% Browser-Local .DXF Import',
			body: 'Drop any ASCII AutoCAD R12 to R2018 .DXF file into TrueDraft CAD. Our pure-TypeScript importer reads $INSUNITS, expands INSERT blocks, filters layers, and collapses double-line walls without uploading your file to a server.'
		},
		{
			num: '02',
			title: 'True-Scale Vector PDF Plotter (pdf.ts)',
			body: 'Unlike raster screenshot tools that blur lines and break print scale, our vector PDF engine plots crisp architectural lineweights at exact 1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, or 1:100 scale onto Letter, Tabloid 11x17, or Arch D 24x36.'
		},
		{
			num: '03',
			title: 'ANSI/ISO Border, Title Block & Dual-Unit Dimensions',
			body: 'Every plotted sheet includes an architectural border, customizable title block (Sheet A1.1, Rev 0, project info), North arrow, and optional dual-unit dimension chains showing imperial and metric values together (ft-in [m]).'
		},
		{
			num: '04',
			title: 'Automatic Sheet A2.0 Room & Takeoff Schedule',
			body: 'Alongside your scaled floor plan sheet, TrueDraft automatically compiles Sheet A2.0 with closed room net square footage, door and window schedules, and drywall, paint, baseboard, and flooring material takeoffs.'
		}
	];

	const FAQS = [
		{
			q: 'How do I convert a .DXF floor plan to a true-scale 1/4"=1\' blueprint PDF?',
			a: 'Open TrueDraft CAD Studio, import your ASCII .DXF file (100% local in your browser), switch to Blueprint Sheet view, pick 1/4"=1\' and Tabloid 11x17 or Arch D 24x36, and export a vector PDF. You can download a free watermarked proof PDF first to verify scale before unlocking.'
		},
		{
			q: 'Will my exported PDF stay strictly to scale when printed on 11x17 or 24x36 paper?',
			a: 'Yes. TrueDraft CAD writes true vector coordinates in exact PDF points (72 pt/in) matching your chosen architectural scale. Print at 100% / Actual Size (not Fit to Page) on a home 11x17 printer or wide-format 24x36 plotter to measure directly with an architect scale ruler.'
		},
		{
			q: 'Can I preview a PDF before paying for a license?',
			a: 'Yes. Importing your .DXF, editing walls, previewing the Blueprint Sheet, and downloading a watermarked proof PDF are free with zero signup. Removing the watermark and unlocking clean Sheet A1.0/A1.1 + A2.0 PDF, AIA .DXF, .OBJ, .STL, and .CSV exports costs $9 once (Single Project) or $29 once (Pro Lifetime).'
		},
		{
			q: 'Does TrueDraft CAD include room areas and door/window schedules in the PDF?',
			a: 'Yes. Multi-sheet blueprint exports automatically append Sheet A2.0 containing the Room Area Schedule, Door & Window Schedule, and computed material takeoff (4x8 drywall sheets, paint gallons, baseboard linear feet, and flooring area).'
		},
		{
			q: 'Are TrueDraft CAD blueprint PDFs stamped for building permits?',
			a: 'No. TrueDraft CAD produces clean conceptual architectural floor plans and scaled blueprint sheets for space planning, remodeling bids, and contractor communication. Permit submittals in your jurisdiction may require review and a stamp from a licensed architect or structural engineer.'
		},
		{
			q: 'Why use TrueDraft CAD instead of a generic online DXF-to-PDF converter?',
			a: 'Generic file converters dump raw unscaled lines onto a blank page with no title block, no paper-size fit check, no dual-unit dimensioning, and no room schedules. TrueDraft CAD gives you a real architectural plotting workflow without paying $515/yr for AutoCAD LT.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/dxf-to-stl-floor-plan', label: 'DXF to 3D Print .STL Converter' },
		{ href: '/dxf-to-svg-floor-plan', label: 'DXF to Layered Vector .SVG' },
		{ href: '/pdf-floor-plan-to-dxf', label: 'PDF Floor Plan to .DXF' },
		{ href: '/free-dxf-floor-plan-editor', label: 'Free Online .DXF Editor' },
		{ href: '/floor-plan-to-dxf', label: 'AutoCAD .DXF Technical Spec' },
		{ href: '/free-blueprint-maker', label: 'Free Online Blueprint Maker' },
		{ href: '/dxf-to-3d-floor-plan', label: 'DXF to 3D Floor Plan' },
		{ href: '/pdf-to-3d-floor-plan', label: 'PDF Floor Plan to 3D Model' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - DXF to Scaled Blueprint PDF Converter',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web Browser (Windows, macOS, Linux)',
				url: 'https://www.truedraftcad.com/dxf-to-pdf-floor-plan',
				softwareVersion: '1.6.0',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				sameAs: TRUEDRAFT_SAME_AS,
				description:
					'Convert AutoCAD ASCII .DXF floor plans to true-scale vector Blueprint PDFs (1/4"=1\', 3/16"=1\', 1/8"=1\', 1:50, 1:100) on Letter, Tabloid 11x17, and Arch D 24x36 with title blocks and Sheet A2.0 schedules.',
				offers: [
					{ '@type': 'Offer', name: 'Free DXF Import & Watermarked Proof PDF', price: '0', priceCurrency: 'USD' },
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
						name: 'DXF to Scaled Blueprint PDF',
						item: 'https://www.truedraftcad.com/dxf-to-pdf-floor-plan'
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
	<title>Convert DXF to Scaled Blueprint PDF (1/4"=1', Tabloid &amp; Arch D 24x36) | TrueDraft CAD</title>
	<meta
		name="description"
		content="Plot AutoCAD .DXF floor plans to true-scale vector Blueprint PDFs (1/4&quot;=1', 1/8&quot;=1', 1:50, 1:100) on Letter, 11x17 Tabloid, and 24x36 Arch D with ANSI title blocks and Sheet A2.0 schedules."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/dxf-to-pdf-floor-plan" />
	<meta
		property="og:title"
		content="Convert DXF to Scaled Blueprint PDF (1/4&quot;=1', Tabloid & Arch D 24x36) | TrueDraft CAD"
	/>
	<meta
		property="og:description"
		content="Import ASCII .DXF locally in your browser and plot true-scale vector Blueprint PDFs on Letter, Tabloid 11x17, and Arch D 24x36 with title blocks and automatic Sheet A2.0 schedules."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/dxf-to-pdf-floor-plan" />
	<meta
		name="twitter:title"
		content="Convert DXF to Scaled Blueprint PDF (1/4&quot;=1', Tabloid & Arch D 24x36) | TrueDraft CAD"
	/>
	<meta
		name="twitter:description"
		content="Plot AutoCAD .DXF floor plans to scaled 1/4&quot;=1' vector Blueprint PDFs on 11x17 and 24x36 Arch D in your browser. Free watermarked proof PDF, $9/$29 one-time unlock."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Convert DXF to Scaled Blueprint PDF</h1>
			<p class="lead">
				Import any ASCII AutoCAD <span class="mono">.DXF</span> floor plan locally in your browser
				and plot crisp, true-to-scale vector blueprint PDFs at
				<span class="mono">1/4"=1'</span>, <span class="mono">3/16"=1'</span>,
				<span class="mono">1/8"=1'</span>, <span class="mono">1:50</span>, or
				<span class="mono">1:100</span> on Letter, Tabloid <span class="mono">11" x 17"</span>, or
				Arch D <span class="mono">24" x 36"</span> sheets, complete with ANSI/ISO borders, title
				blocks, and automatic Sheet <span class="mono">A2.0</span> room schedules.
			</p>
			<div class="hero-actions">
				<a href="/studio?modal=dxf&view=blueprint" class="btn btn-primary btn-lg">
					Import .DXF &amp; Plot Scaled PDF →
				</a>
				<a href="/studio?view=blueprint" class="btn btn-lg">Preview Sample Blueprint Sheet</a>
			</div>
		</section>

		<!-- INTERACTIVE ARCHITECTURAL SCALE & BLUEPRINT SHEET FIT CALCULATOR -->
		<section class="section">
			<h2>Architectural Scale &amp; Blueprint Sheet Fit Calculator</h2>
			<p class="section-sub">
				Enter your floor plan dimensions and architectural plotting scale to calculate exact printed
				drawing size and verify which standard paper sheets fit cleanly inside the ANSI border and
				title block.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Plan Units</span>
						<div class="chip-row" role="radiogroup" aria-label="Plan units">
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
							<span class="field-label">Plan Width ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="4"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={widthInput}
								class="num-input mono"
							/>
						</label>
						<label class="field">
							<span class="field-label">Plan Depth ({unitMode === 'imperial' ? 'ft' : 'm'})</span>
							<input
								type="number"
								min="4"
								max="300"
								step={unitMode === 'imperial' ? '1' : '0.1'}
								bind:value={depthInput}
								class="num-input mono"
							/>
						</label>
					</div>

					<div class="field mt-field">
						<span class="field-label">Architectural Plotting Scale</span>
						<div class="scale-list" role="radiogroup" aria-label="Architectural plotting scale">
							{#each SCALES as sc}
								<button
									type="button"
									class="scale-pill"
									class:active={scaleId === sc.id}
									onclick={() => (scaleId = sc.id)}
								>
									<span class="pill-title mono">{sc.label}</span>
									<span class="pill-note">{sc.note}</span>
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="plotted-banner">
						<div class="plotted-head">
							<span class="plotted-label">Exact Plotted Drawing Size at {selectedScale.label}</span>
							<span class="plotted-ratio mono">1:{selectedScale.ratioDenom}</span>
						</div>
						<div class="plotted-dims mono">
							{calc.drawWIn.toFixed(2)}" x {calc.drawDIn.toFixed(2)}"
							<span class="plotted-mm">({Math.round(calc.drawWMm)} x {Math.round(calc.drawDMm)} mm)</span>
						</div>
						<p class="plotted-rec">{calc.recommendation}</p>
					</div>

					<div class="sheet-cards">
						{#each calc.sheetResults as sh}
							<div class="sheet-fit-card" class:fit-pass={sh.fits} class:fit-fail={!sh.fits}>
								<div class="sheet-fit-top">
									<div>
										<div class="sheet-fit-name">{sh.name}</div>
										<div class="sheet-fit-size mono">{sh.paperSize}</div>
									</div>
									<span class="fit-badge mono">{sh.fits ? 'PASS' : 'OVERFLOW'}</span>
								</div>
								<div class="sheet-fit-note">{sh.printableNote}</div>
							</div>
						{/each}
					</div>

					<div class="result-cta-row">
						<a href="/studio?modal=dxf&view=blueprint" class="btn btn-primary">
							Import .DXF &amp; Plot Scaled PDF →
						</a>
						<a href="/studio?view=blueprint" class="btn">Preview Blueprint Sheet</a>
					</div>
				</div>
			</div>
		</section>

		<!-- TECHNICAL BREAKDOWN -->
		<section class="section">
			<h2>Vector Blueprint Plotting Without a $515/yr AutoCAD LT Subscription</h2>
			<p class="section-sub">
				TrueDraft CAD combines a browser-local ASCII <span class="mono">.DXF</span> importer with a
				pure-TypeScript vector PDF generator (<span class="mono">src/lib/exporters/pdf.ts</span>).
				Inspect a free watermarked proof PDF before unlocking clean deliverables for
				<span class="mono">$9</span> (Single Project) or <span class="mono">$29</span> (Pro
				Lifetime).
			</p>
			<div class="steps-grid">
				{#each FEATURE_CARDS as card}
					<div class="step-card">
						<div class="step-num mono">{card.num}</div>
						<h3>{card.title}</h3>
						<p>{card.body}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- PRINT MY PLANS PARTNER SECTION -->
		<section class="section">
			<PrintMyPlansCard variant="blueprint-maker" />
		</section>

		<!-- COMPARISON TABLE -->
		<section class="section">
			<h2>DXF to Blueprint PDF Tool Comparison</h2>
			<p class="section-sub">
				Compare deterministic architectural vector PDF plotting against desktop CAD subscriptions
				and unscaled online file converters.
			</p>
			<div class="table-wrap">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Tool</th>
							<th>Pricing</th>
							<th>True Architectural Scale</th>
							<th>Title Block &amp; Sheet A2.0</th>
							<th>Privacy &amp; Setup</th>
						</tr>
					</thead>
					<tbody>
						<tr class="highlight-row">
							<td><strong>TrueDraft CAD</strong></td>
							<td class="mono">$0 proof PDF / $9 Single / $29 Pro Lifetime</td>
							<td>Exact 1/4"=1' to 1:100 on Letter, 11x17, Arch D</td>
							<td>Built-in ANSI/ISO border, dual-unit dims &amp; A2.0 takeoff</td>
							<td>100% browser-local, zero install</td>
						</tr>
						<tr>
							<td>AutoCAD LT</td>
							<td class="mono">$515/yr</td>
							<td>Yes (manual Paper Space / CTB setup)</td>
							<td>Manual title block &amp; schedule authoring</td>
							<td>Large desktop install</td>
						</tr>
						<tr>
							<td>QCAD Pro</td>
							<td class="mono">$49 desktop license</td>
							<td>Yes (manual print layout setup)</td>
							<td>No automatic room area or material takeoff schedule</td>
							<td>Desktop install required</td>
						</tr>
						<tr>
							<td>Online Raster DXF Converters</td>
							<td class="mono">Free / ad-supported / monthly</td>
							<td>Usually fit-to-page only (loses true scale)</td>
							<td>None</td>
							<td>Uploads CAD files to third-party servers</td>
						</tr>
					</tbody>
				</table>
			</div>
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
			<h2>Related DXF &amp; Blueprint PDF Workflows</h2>
			<div class="related-row">
				{#each RELATED_LINKS as link}
					<a href={link.href} class="related-chip">{link.label} →</a>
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

	.scale-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.scale-pill {
		text-align: left;
		padding: 9px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-sm);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
	}

	.scale-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13.5px;
		font-weight: 700;
		color: var(--td-ink);
		white-space: nowrap;
	}

	.pill-note {
		font-size: 12px;
		color: var(--td-ink-secondary);
		text-align: right;
	}

	.plotted-banner {
		padding: 15px 16px;
		background: var(--td-bg);
		border: 1px solid var(--td-line);
		border-left: 3px solid var(--td-accent);
		border-radius: var(--radius-md);
		margin-bottom: 14px;
	}

	.plotted-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		margin-bottom: 6px;
	}

	.plotted-label {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--td-ink-secondary);
	}

	.plotted-ratio {
		font-size: 12px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.plotted-dims {
		font-size: 20px;
		font-weight: 700;
		color: var(--td-ink);
		margin-bottom: 6px;
	}

	.plotted-mm {
		font-size: 13.5px;
		font-weight: 500;
		color: var(--td-ink-secondary);
		margin-left: 6px;
	}

	.plotted-rec {
		margin: 0;
		font-size: 13.5px;
		color: var(--td-ink);
		line-height: 1.45;
	}

	.sheet-cards {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		margin-bottom: 16px;
	}

	.sheet-fit-card {
		padding: 12px;
		border-radius: var(--radius-md);
		border: 1px solid var(--td-line);
		background: var(--td-bg);
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.fit-pass {
		border-color: #bbf7d0;
		background: #f0fdf4;
	}

	.fit-fail {
		border-color: #fde68a;
		background: #fffbeb;
	}

	.sheet-fit-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 6px;
	}

	.sheet-fit-name {
		font-size: 13px;
		font-weight: 700;
		color: var(--td-ink);
	}

	.sheet-fit-size {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.fit-badge {
		font-size: 10.5px;
		font-weight: 700;
		padding: 2px 6px;
		border-radius: 3px;
		flex-shrink: 0;
	}

	.fit-pass .fit-badge {
		background: #dcfce7;
		color: #166534;
	}

	.fit-fail .fit-badge {
		background: #fef3c7;
		color: #92400e;
	}

	.sheet-fit-note {
		font-size: 11.5px;
		line-height: 1.4;
		color: var(--td-ink-secondary);
	}

	.result-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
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

	@media (max-width: 860px) {
		.calc-grid,
		.steps-grid,
		.faq-grid,
		.sheet-cards {
			grid-template-columns: 1fr;
		}
	}
</style>
