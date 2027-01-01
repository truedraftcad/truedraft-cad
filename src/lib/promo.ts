export interface PromoOffer {
	code: string;
	partner: string;
	percentOff: number;
	expiresAt: string;
	headline: string;
}

const PROMO_STORAGE_KEY = 'td_partner_promo_v1';

	const PROMO_CATALOG: Record<string, PromoOffer> = {
		FUSHLY30: {
			code: 'FUSHLY30',
			partner: 'Fushly',
			percentOff: 30,
			expiresAt: '2027-06-30T23:59:59Z',
			headline: 'Fushly Member Offer — 30% off any one-time license'
		},
		GABLE20: {
			code: 'GABLE20',
			partner: 'GablePlan',
			percentOff: 20,
			expiresAt: '2027-06-30T23:59:59Z',
			headline: 'GablePlan Partner Offer — 20% off any one-time license'
		},
			PARCEL20: {
				code: 'PARCEL20',
				partner: 'ParcelDraft',
				percentOff: 20,
				expiresAt: '2027-06-30T23:59:59Z',
				headline: 'ParcelDraft & BarndoDraft Partner Offer — 20% off any one-time license'
			},
				PRINT20: {
					code: 'PRINT20',
					partner: 'Print My Plans',
					percentOff: 20,
					expiresAt: '2027-06-30T23:59:59Z',
					headline: 'Print My Plans Partner Offer: 20% off any one-time license'
				},
				PRINTLOOPER20: {
					code: 'PRINTLOOPER20',
					partner: 'Printlooper',
					percentOff: 20,
					expiresAt: '2027-06-30T23:59:59Z',
					headline: 'Printlooper Partner Offer: 20% off any one-time license'
				}
			};

			const UTM_SOURCE_PROMO_MAP: Record<string, string> = {
				fushly: 'FUSHLY30',
				gableplan: 'GABLE20',
				parceldraft: 'PARCEL20',
				barndodraft: 'PARCEL20',
				printmyplans: 'PRINT20',
				printlooper: 'PRINTLOOPER20'
			};

export function resolvePromoCodeForUtmSource(
	raw: unknown,
	now: Date = new Date()
): PromoOffer | null {
	if (typeof raw !== 'string') return null;
	const mapped = UTM_SOURCE_PROMO_MAP[raw.trim().toLowerCase()];
	if (!mapped) return null;
	return resolvePromoCode(mapped, now);
}

export function resolvePromoCode(raw: unknown, now: Date = new Date()): PromoOffer | null {
	if (typeof raw !== 'string') return null;
	const normalized = raw.trim().toUpperCase();
	if (!normalized) return null;
	const offer = PROMO_CATALOG[normalized];
	if (!offer) return null;
	const expiryMs = Date.parse(offer.expiresAt);
	if (Number.isFinite(expiryMs) && now.getTime() > expiryMs) return null;
	return offer;
}

export function applyPromoCents(baseCents: number, promo: PromoOffer | null): number {
	if (!promo || promo.percentOff <= 0 || promo.percentOff >= 100) return baseCents;
	return Math.max(50, Math.round((baseCents * (100 - promo.percentOff)) / 100));
}

export function formatUsdCents(cents: number): string {
	const dollars = cents / 100;
	const hasCents = cents % 100 !== 0;
	return `$${dollars.toFixed(hasCents ? 2 : 0)}`;
}

export function readStoredPromoOffer(): PromoOffer | null {
	if (typeof window === 'undefined') return null;
	try {
		return resolvePromoCode(window.sessionStorage.getItem(PROMO_STORAGE_KEY));
	} catch {
		return null;
	}
}

export function savePromoCode(raw: string): PromoOffer | null {
	const offer = resolvePromoCode(raw);
	if (!offer) return null;
	if (typeof window !== 'undefined') {
		try {
			window.sessionStorage.setItem(PROMO_STORAGE_KEY, offer.code);
		} catch {
			// Ignore storage quota / private-mode restrictions
		}
	}
	return offer;
}

export function clearStoredPromoCode(): void {
	if (typeof window === 'undefined') return;
	try {
		window.sessionStorage.removeItem(PROMO_STORAGE_KEY);
	} catch {
		// Ignore storage restrictions
	}
}

export function capturePromoFromUrl(search?: string): PromoOffer | null {
	if (typeof window === 'undefined') return null;
	const params = new URLSearchParams(search ?? window.location.search);
	const raw = params.get('code') ?? params.get('promo');
	if (raw) {
		const saved = savePromoCode(raw);
		if (saved) return saved;
	}
	const utmOffer =
		resolvePromoCodeForUtmSource(params.get('utm_source')) ??
		resolvePromoCodeForUtmSource(params.get('utm_campaign'));
	if (utmOffer) {
		const saved = savePromoCode(utmOffer.code);
		if (saved) return saved;
	}
	return readStoredPromoOffer();
}
