<script lang="ts">
	import '../app.css';
	import { afterNavigate } from '$app/navigation';
	import { captureAttribution, trackEvent } from '#lib/analytics.js';
	import { capturePromoFromUrl } from '#lib/promo.js';

	let { children } = $props();

	let lastTrackedPath = '';

	function shouldTrackMarketingPath(pathname: string): boolean {
		if (!pathname || pathname === '/') return false;
		if (
			pathname.startsWith('/studio') ||
			pathname.startsWith('/account') ||
			pathname.startsWith('/checkout') ||
			pathname.startsWith('/api')
		) {
			return false;
		}
		return true;
	}

	afterNavigate(({ to }) => {
		captureAttribution();
		capturePromoFromUrl(to?.url.search);
		const pathname = to?.url.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '');
		if (shouldTrackMarketingPath(pathname) && pathname !== lastTrackedPath) {
			lastTrackedPath = pathname;
			trackEvent('landing_view');
		}
	});
</script>

{@render children()}

