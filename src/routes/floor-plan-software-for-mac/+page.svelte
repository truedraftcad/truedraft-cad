<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import DemoVideoEmbed from '#lib/components/DemoVideoEmbed.svelte';

	type OsId = 'macos-arm' | 'macos-intel' | 'chromeos' | 'linux' | 'windows';
	type ProjectCountId = '1' | '3' | '10+';

	interface OsOption {
		id: OsId;
		label: string;
		shortLabel: string;
		note: string;
	}

	const OS_OPTIONS: OsOption[] = [
		{
			id: 'macos-arm',
			label: 'macOS Apple Silicon',
			shortLabel: 'Mac (M1-M4)',
			note: 'M1, M2, M3 & M4 Safari, Chrome, Arc, Firefox'
		},
		{
			id: 'macos-intel',
			label: 'macOS Intel',
			shortLabel: 'Mac (Intel)',
			note: 'Intel MacBook Pro, iMac & Mac mini browsers'
		},
		{
			id: 'chromeos',
			label: 'Chromebook / ChromeOS',
			shortLabel: 'ChromeOS',
			note: 'Zero Linux container or desktop install required'
		},
		{
			id: 'linux',
			label: 'Linux',
			shortLabel: 'Linux',
			note: 'Ubuntu, Fedora, Arch via Chromium or Firefox'
		},
		{
			id: 'windows',
			label: 'Windows',
			shortLabel: 'Windows',
			note: 'Windows 10/11 Edge, Chrome, Firefox'
		}
	];

	const PROJECT_OPTIONS: Array<{ id: ProjectCountId; label: string }> = [
		{ id: '1', label: '1 Project' },
		{ id: '3', label: '3 Projects' },
		{ id: '10+', label: '10+ Projects' }
	];

	const YEAR_OPTIONS = [1, 2, 3] as const;

	interface AppRow {
		name: string;
		featured?: boolean;
		monthlyUsd: number | null;
		oneTimeNote?: string;
		osSupport: Record<OsId, { supported: boolean; badge: string }>;
		cadNote: string;
	}

	const APPS: AppRow[] = [
		{
			name: 'TrueDraft CAD',
			featured: true,
			monthlyUsd: null,
			osSupport: {
				'macos-arm': { supported: true, badge: 'Native Browser WebGL' },
				'macos-intel': { supported: true, badge: 'Native Browser WebGL' },
				chromeos: { supported: true, badge: 'Native Browser WebGL' },
				linux: { supported: true, badge: 'Native Browser WebGL' },
				windows: { supported: true, badge: 'Native Browser WebGL' }
			},
			cadNote: '2D/3D CAD, AIA .DXF import/export, scaled PDF, .OBJ/.STL, AI trace'
		},
		{
			name: 'Autodesk Revit',
			monthlyUsd: 380,
			osSupport: {
				'macos-arm': { supported: false, badge: 'Windows-only (No Mac)' },
				'macos-intel': { supported: false, badge: 'Windows-only (No Mac)' },
				chromeos: { supported: false, badge: 'Windows-only' },
				linux: { supported: false, badge: 'Windows-only' },
				windows: { supported: true, badge: 'Native Desktop' }
			},
			cadNote: 'Enterprise BIM suite; requires Windows or heavy VM on Mac'
		},
		{
			name: 'Microsoft Visio (Plan 2)',
			monthlyUsd: 15,
			osSupport: {
				'macos-arm': { supported: false, badge: 'Windows desktop only' },
				'macos-intel': { supported: false, badge: 'Windows desktop only' },
				chromeos: { supported: false, badge: 'Windows desktop only' },
				linux: { supported: false, badge: 'Windows desktop only' },
				windows: { supported: true, badge: 'Native Desktop' }
			},
			cadNote: '2D diagramming; no live 3D cutaway or architectural .STL/.OBJ'
		},
		{
			name: 'Chief Architect',
			monthlyUsd: 199,
			osSupport: {
				'macos-arm': { supported: true, badge: 'Native Desktop' },
				'macos-intel': { supported: true, badge: 'Native Desktop' },
				chromeos: { supported: false, badge: 'Not supported' },
				linux: { supported: false, badge: 'Not supported' },
				windows: { supported: true, badge: 'Native Desktop' }
			},
			cadNote: 'Heavy desktop install; $199/mo ongoing subscription'
		},
		{
			name: 'AutoCAD LT',
			monthlyUsd: 60,
			osSupport: {
				'macos-arm': { supported: true, badge: 'Native Desktop' },
				'macos-intel': { supported: true, badge: 'Native Desktop' },
				chromeos: { supported: false, badge: 'Not supported' },
				linux: { supported: false, badge: 'Not supported' },
				windows: { supported: true, badge: 'Native Desktop' }
			},
			cadNote: '2D drafting only; no live 3D house cutaway or AI sketch trace'
		},
		{
			name: 'Planner 5D',
			monthlyUsd: 20,
			osSupport: {
				'macos-arm': { supported: true, badge: 'Web & macOS App' },
				'macos-intel': { supported: true, badge: 'Web & macOS App' },
				chromeos: { supported: true, badge: 'Web App' },
				linux: { supported: true, badge: 'Web App' },
				windows: { supported: true, badge: 'Web & Desktop' }
			},
			cadNote: 'Interior visualizer; no AIA-layered AutoCAD .DXF or 3D-print .STL'
		},
		{
			name: 'Sweet Home 3D',
			monthlyUsd: 0,
			oneTimeNote: 'Free / $15 Mac App Store',
			osSupport: {
				'macos-arm': { supported: true, badge: 'Java Desktop Install' },
				'macos-intel': { supported: true, badge: 'Java Desktop Install' },
				chromeos: { supported: false, badge: 'Not native on ChromeOS' },
				linux: { supported: true, badge: 'Java Desktop Install' },
				windows: { supported: true, badge: 'Java Desktop Install' }
			},
			cadNote: 'Legacy Java app; no AIA .DXF export, PDF trace, or Arch D title blocks'
		}
	];

	let selectedOs = $state<OsId>('macos-arm');
	let projectCount = $state<ProjectCountId>('3');
	let years = $state<number>(2);

	let calc = $derived.by(() => {
		const os = OS_OPTIONS.find((o) => o.id === selectedOs) ?? OS_OPTIONS[0];
		const tdCost = projectCount === '1' ? 9 : 29;
		const tdTier =
			projectCount === '1' ? 'Single Project Pack ($9 once)' : 'Pro Lifetime ($29 once)';
		const months = years * 12;

		const rows = APPS.map((app) => {
			const compat = app.osSupport[selectedOs];
			let totalUsd: number;
			let costLabel: string;
			if (app.featured) {
				totalUsd = tdCost;
				costLabel = `$${tdCost} one-time`;
			} else if (app.monthlyUsd === 0) {
				totalUsd = selectedOs.startsWith('macos') ? 15 : 0;
				costLabel = app.oneTimeNote ?? '$0';
			} else {
				totalUsd = (app.monthlyUsd ?? 0) * months;
				costLabel = `$${totalUsd.toLocaleString('en-US')} ($${app.monthlyUsd}/mo)`;
			}
			const savingsUsd = app.featured ? 0 : Math.max(0, totalUsd - tdCost);
			return {
				...app,
				compat,
				totalUsd,
				costLabel,
				savingsUsd
			};
		});

		const autocadSavings = 60 * months - tdCost;
		const chiefSavings = 199 * months - tdCost;
		const plannerSavings = 20 * months - tdCost;
		const unsupportedCount = rows.filter((r) => !r.compat.supported).length;

		return {
			os,
			tdCost,
			tdTier,
			months,
			rows,
			autocadSavings,
			chiefSavings,
			plannerSavings,
			unsupportedCount
		};
	});

	const MAC_SHORTCUTS = [
		{ keys: '⌘Z / ⌘⇧Z', action: 'Undo / Redo drafting steps (Ctrl+Z / Ctrl+Y on Linux & Windows)' },
		{ keys: '⌘S', action: 'Save project to browser storage or synced account (Ctrl+S)' },
		{ keys: '⌘P', action: 'Open Blueprint Sheet & CAD Export modal (PDF, .DXF, .OBJ, .STL)' },
		{ keys: 'W + Type + Return', action: 'Wall tool: type exact length like 14\'6" or 4.5m while drawing' },
		{ keys: 'V / B / D / N', action: 'Select (V), Quick Room Box (B), Door (D), Window (N)' },
		{ keys: 'M / T / H / F', action: 'Dimension (M), Text Note (T), Pan (H), Fit Plan to Screen (F)' },
		{ keys: 'R / ⇧R', action: 'Rotate selected or previewed fixture by 45° (or 15° with Shift)' },
		{ keys: 'Space (Hold / Tap)', action: 'Hold Space + drag to pan; tap Space on a door/window to flip swing' },
		{ keys: 'Pinch / 2-Finger Drag', action: 'Native Mac trackpad pinch-to-zoom and 2-finger pan without swipe-back' },
		{ keys: 'Delete / Esc', action: 'Delete selected wall/fixture or cancel active draw command' }
	];

	const FAQS = [
		{
			q: 'Does TrueDraft CAD run natively on Apple Silicon Macs (M1, M2, M3, M4)?',
			a: 'Yes. TrueDraft CAD runs inside Safari, Chrome, Arc, and Firefox using hardware-accelerated HTML5 2D Canvas and WebGL 3D. There is no macOS .dmg installer, no Rosetta translation, and no Gatekeeper warning, so M1 through M4 MacBooks stay cool and responsive even in Split 2D+3D view.'
		},
		{
			q: 'Does the 3D cutaway and walkthrough work in Safari and Chrome on Mac?',
			a: 'Yes. Both Safari and Chrome on macOS support WebGL for TrueDraft CAD\'s real-time 3D cutaway, multi-story stacking, and first-person walkthrough. Mac trackpad pinch-to-zoom and two-finger pan are tuned in Canvas2D so panning never triggers accidental browser swipe-back.'
		},
		{
			q: 'How are my floor plans saved on Mac, Chromebook, and Linux?',
			a: 'Your active floor plan auto-saves locally in your browser with zero signup required. You can also download a portable .truedraft.json backup file anytime to keep in iCloud Drive, Google Drive, or Git, and reopen it on any Mac, Chromebook, Linux, or Windows machine.'
		},
		{
			q: 'Why use TrueDraft CAD instead of Revit or Microsoft Visio on a Mac?',
			a: 'Autodesk Revit and Microsoft Visio desktop are Windows-only applications that require Parallels or a cloud VM on macOS. TrueDraft CAD opens immediately in your Mac browser, drafts true-to-scale residential and commercial floor plans, imports and exports AutoCAD R12 .DXF, and generates scaled vector Blueprint PDFs.'
		},
		{
			q: 'What does TrueDraft CAD cost and is it open source?',
			a: 'Drafting, live 3D preview, .truedraft.json backups, watermarked proof PDFs, and 2 AI traces per 24 hours are free with zero signup. One-time licenses are $9 (Single Project Pack), $29 (Pro Lifetime, unlimited projects), or $79 (Studio 5 seats), backed by 14-day easy refunds and AGPL-3.0 open-source code.'
		}
	];

	const RELATED_LINKS = [
		{ href: '/floor-plan-software-no-subscription', label: 'No-Subscription CAD Software' },
		{ href: '/chief-architect-alternative', label: 'Chief Architect Alternative' },
		{ href: '/autocad-floor-plan-alternative', label: 'AutoCAD LT Alternative' },
		{ href: '/sweet-home-3d-alternative', label: 'Sweet Home 3D Alternative' },
		{ href: '/pricing', label: 'One-Time Pricing ($9 / $29 / $79)' },
		{ href: '/open-source', label: 'Open Source (AGPL-3.0)' }
	];

	const SCHEMA_JSON = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'SoftwareApplication',
				name: 'TrueDraft CAD - Floor Plan Software for Mac, Chromebook & Linux',
				applicationCategory: 'DesignApplication',
				operatingSystem: 'macOS, ChromeOS, Linux, Windows (Web Browser)',
				url: 'https://www.truedraftcad.com/floor-plan-software-for-mac',
				license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
				description:
					'Fast browser-based 2D & 3D architectural floor plan CAD for Mac (M1-M4 Safari/Chrome), Chromebook, Linux, and Windows. Zero install, AutoCAD .DXF import/export, 3D-print .STL, $9-$29 one-time.',
				offers: [
					{ '@type': 'Offer', name: 'Free Studio', price: '0', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Single Project Pack', price: '9', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Pro Lifetime', price: '29', priceCurrency: 'USD' },
					{ '@type': 'Offer', name: 'Studio & Contractor (5 Seats)', price: '79', priceCurrency: 'USD' }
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
	<title>Floor Plan Software for Mac (Apple Silicon), Chromebook &amp; Linux | TrueDraft CAD</title>
	<meta
		name="description"
		content="Fast browser-based 2D & 3D architectural floor plan CAD for Mac (M1-M4 Safari/Chrome), Chromebook, Linux, and Windows. Zero install, AutoCAD .DXF import/export, 3D-print .STL, $9-$29 one-time."
	/>
	<link rel="canonical" href="https://www.truedraftcad.com/floor-plan-software-for-mac" />
	<meta property="og:title" content="Floor Plan Software for Mac (Apple Silicon), Chromebook &amp; Linux | TrueDraft CAD" />
	<meta
		property="og:description"
		content="Fast browser-based 2D & 3D architectural floor plan CAD for Mac (M1-M4 Safari/Chrome), Chromebook, Linux, and Windows. Zero install, AutoCAD .DXF import/export, 3D-print .STL, $9-$29 one-time."
	/>
	<meta property="og:url" content="https://www.truedraftcad.com/floor-plan-software-for-mac" />
	<meta name="twitter:title" content="Floor Plan Software for Mac (Apple Silicon), Chromebook &amp; Linux | TrueDraft CAD" />
	<meta
		name="twitter:description"
		content="Fast browser-based 2D & 3D architectural floor plan CAD for Mac (M1-M4 Safari/Chrome), Chromebook, Linux, and Windows. Zero install, AutoCAD .DXF import/export, 3D-print .STL, $9-$29 one-time."
	/>
	{@html `<script type="application/ld+json">${SCHEMA_JSON.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<SiteHeader />

<main class="page">
	<div class="td-container">
		<section class="hero">
			<h1>Floor Plan Software for Mac, Chromebook &amp; Linux</h1>
			<p class="lead">
				Draft true-to-scale 2D architectural floor plans and live 3D WebGL cutaways directly in
				Safari, Chrome, or Firefox on Apple Silicon Macs (<span class="mono">M1-M4</span>),
				Chromebooks, Linux, and Windows. Zero installer, zero Parallels VM, native AutoCAD
				<span class="mono">.DXF</span> import/export, and <span class="mono">$9-$29</span> one-time
				licensing.
			</p>
			<div class="hero-actions">
				<a href="/studio?view=split" class="btn btn-primary btn-lg">Launch Mac Browser Studio Free</a>
				<a href="/templates" class="btn btn-lg">Browse 14 Floor Plan Templates</a>
				<a href="/pricing" class="btn btn-lg">One-Time Pricing</a>
			</div>
		</section>

		<!-- INTERACTIVE MAC & CROSS-PLATFORM COST & OS COMPATIBILITY CALCULATOR -->
		<section class="section">
			<h2>Mac &amp; Cross-Platform Floor Plan Software Cost &amp; OS Compatibility Calculator</h2>
			<p class="section-sub">
				Pick your operating system, project volume, and time horizon to check native OS support and
				compare 1-to-3 year total ownership cost against desktop CAD subscriptions.
			</p>

			<div class="calc-grid">
				<div class="calc-panel">
					<div class="field">
						<span class="field-label">Your Operating System</span>
						<div class="os-pills" role="radiogroup" aria-label="Operating system">
							{#each OS_OPTIONS as os}
								<button
									type="button"
									class="os-pill"
									class:active={selectedOs === os.id}
									onclick={() => (selectedOs = os.id)}
								>
									<span class="pill-title">{os.label}</span>
									<span class="pill-note">{os.note}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Projects Planned</span>
						<div class="btn-row" role="radiogroup" aria-label="Projects planned">
							{#each PROJECT_OPTIONS as opt}
								<button
									type="button"
									class="chip-btn mono"
									class:active={projectCount === opt.id}
									onclick={() => (projectCount = opt.id)}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="field mt-field">
						<span class="field-label">Ownership Horizon</span>
						<div class="btn-row" role="radiogroup" aria-label="Ownership horizon in years">
							{#each YEAR_OPTIONS as y}
								<button
									type="button"
									class="chip-btn mono"
									class:active={years === y}
									onclick={() => (years = y)}
								>
									{y} {y === 1 ? 'Year' : 'Years'}
								</button>
							{/each}
						</div>
					</div>
				</div>

				<div class="calc-results">
					<div class="kpi-grid">
						<div class="kpi-card">
							<span class="kpi-label">TrueDraft CAD on {calc.os.shortLabel}</span>
							<span class="kpi-val mono accent">${calc.tdCost} one-time</span>
							<span class="kpi-sub">{calc.tdTier} · Native WebGL</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">{years}-Year Savings vs. AutoCAD LT</span>
							<span class="kpi-val mono fit-ok">${calc.autocadSavings.toLocaleString('en-US')}</span>
							<span class="kpi-sub mono">AutoCAD LT: ${(60 * calc.months).toLocaleString('en-US')}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">{years}-Year Savings vs. Chief Architect</span>
							<span class="kpi-val mono fit-ok">${calc.chiefSavings.toLocaleString('en-US')}</span>
							<span class="kpi-sub mono">Chief Architect: ${(199 * calc.months).toLocaleString('en-US')}</span>
						</div>
						<div class="kpi-card">
							<span class="kpi-label">{years}-Year Savings vs. Planner 5D</span>
							<span class="kpi-val mono fit-ok">${calc.plannerSavings.toLocaleString('en-US')}</span>
							<span class="kpi-sub mono">Planner 5D: ${(20 * calc.months).toLocaleString('en-US')}</span>
						</div>
					</div>

					<div class="status-banner" class:warn={calc.unsupportedCount > 0}>
						{#if calc.unsupportedCount > 0}
							On <strong>{calc.os.label}</strong>, {calc.unsupportedCount} of 6 competing CAD apps
							do not run natively. TrueDraft CAD runs at full WebGL speed right in your browser with
							zero VM or installer.
						{:else}
							All listed apps run on Windows, while TrueDraft CAD eliminates monthly CAD
							subscriptions and works identically if you switch to a Mac, Chromebook, or Linux
							laptop.
						{/if}
					</div>

					<div class="calc-cta-row">
						<a href="/studio?view=split" class="btn btn-primary">Launch Mac Browser Studio Free</a>
						<a href="/templates" class="btn">Browse 14 Floor Plan Templates</a>
					</div>
				</div>
			</div>

			<!-- LIVE COMPATIBILITY & COST TABLE -->
			<div class="table-scroll table-mt">
				<table class="spec-table">
					<thead>
						<tr>
							<th>Floor Plan CAD App</th>
							<th>{calc.os.shortLabel} Support</th>
							<th>{years}-Year Total Cost</th>
							<th>You Save With TrueDraft</th>
							<th>Key Notes</th>
						</tr>
					</thead>
					<tbody>
						{#each calc.rows as row}
							<tr class:row-featured={row.featured}>
								<td class="cell-strong">{row.name}</td>
								<td>
									<span
										class="compat-badge mono"
										class:ok={row.compat.supported}
										class:no={!row.compat.supported}
									>
										{row.compat.badge}
									</span>
								</td>
								<td class="mono">{row.costLabel}</td>
								<td class="mono">
									{#if row.featured}
										<span class="accent">Baseline</span>
									{:else if row.savingsUsd > 0}
										<span class="fit-ok">+${row.savingsUsd.toLocaleString('en-US')}</span>
									{:else}
										<span>$0</span>
									{/if}
								</td>
								<td>{row.cadNote}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- DEMO VIDEO EMBED -->
		<section class="section">
			<DemoVideoEmbed
				variant="barndo-adu"
				heading="Watch: 60x40 Barndominium & Backyard ADU in Split 2D + Live 3D Cutaway"
				subheading="Runs directly in Safari, Chrome, or Firefox on Mac, Chromebook, Linux, and Windows. Edit 2D walls, inspect live 3D cutaways, and export scaled Blueprint PDF, AutoCAD .DXF, and watertight .STL."
			/>
		</section>

		<!-- MAC KEYBOARD SHORTCUTS & TRACKPAD REFERENCE GRID -->
		<section class="section">
			<h2>Mac Keyboard Shortcuts &amp; Trackpad Controls</h2>
			<p class="section-sub">
				Every keyboard shortcut and trackpad gesture below is wired directly in TrueDraft CAD's
				2D drafting canvas (<span class="mono">⌘</span> on macOS, <span class="mono">Ctrl</span> on
				ChromeOS, Linux, and Windows).
			</p>
			<div class="shortcut-grid">
				{#each MAC_SHORTCUTS as sc}
					<div class="shortcut-card">
						<span class="shortcut-keys mono">{sc.keys}</span>
						<span class="shortcut-action">{sc.action}</span>
					</div>
				{/each}
			</div>
		</section>

		<!-- FAQ -->
		<section class="section">
			<h2>Mac, Chromebook &amp; Linux Floor Plan CAD FAQ</h2>
			<div class="faq-grid">
				{#each FAQS as item}
					<div class="faq-card">
						<h3>{item.q}</h3>
						<p>{item.a}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- RELATED TOOLS -->
		<section class="section">
			<h2>Related Comparisons &amp; Open-Source Docs</h2>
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
		max-width: 760px;
		font-size: 15px;
	}

	.calc-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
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

	.os-pills {
		display: flex;
		flex-direction: column;
		gap: 7px;
	}

	.os-pill {
		text-align: left;
		padding: 9px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		background: var(--td-bg);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.os-pill.active {
		border-color: var(--td-accent);
		background: var(--td-accent-soft);
	}

	.pill-title {
		font-size: 13.5px;
		font-weight: 600;
		color: var(--td-ink);
	}

	.pill-note {
		font-size: 12px;
		color: var(--td-ink-secondary);
	}

	.btn-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.chip-btn {
		padding: 8px 12px;
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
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

	.accent {
		color: var(--td-accent);
	}

	.fit-ok {
		color: var(--td-success);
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
		line-height: 1.5;
		margin-bottom: 16px;
	}

	.status-banner.warn {
		background: var(--td-accent-soft);
		border-color: #bfdbfe;
		color: var(--td-ink);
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

	.table-mt {
		margin-top: 20px;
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
		min-width: 700px;
	}

	.spec-table th,
	.spec-table td {
		padding: 11px 14px;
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

	.row-featured td {
		background: var(--td-accent-soft);
	}

	.cell-strong {
		font-weight: 600;
		color: var(--td-ink);
	}

	.compat-badge {
		display: inline-block;
		font-size: 12px;
		font-weight: 600;
		padding: 3px 8px;
		border-radius: var(--radius-sm);
		border: 1px solid transparent;
	}

	.compat-badge.ok {
		background: var(--td-success-soft);
		border-color: #bbf7d0;
		color: var(--td-success);
	}

	.compat-badge.no {
		background: var(--td-warn-soft);
		border-color: #fcd34d;
		color: #92400e;
	}

	.shortcut-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.shortcut-card {
		background: var(--td-surface);
		border: 1px solid var(--td-line);
		border-radius: var(--radius-md);
		padding: 13px 16px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-width: 0;
	}

	.shortcut-keys {
		font-size: 13px;
		font-weight: 700;
		color: var(--td-accent);
	}

	.shortcut-action {
		font-size: 13.5px;
		color: var(--td-ink-secondary);
		line-height: 1.45;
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

	@media (max-width: 860px) {
		.calc-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 640px) {
		.kpi-grid,
		.shortcut-grid,
		.faq-grid {
			grid-template-columns: 1fr;
		}
		.page {
			padding: 32px 0 48px;
		}
	}
</style>
