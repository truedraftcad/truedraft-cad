import { describe, expect, it } from 'vitest';
import {
	applyPromoCents,
	formatUsdCents,
	resolvePromoCode,
	resolvePromoCodeForUtmSource
} from './promo.js';

describe('partner promo codes', () => {
	it('resolves valid codes case-insensitively before expiration', () => {
		const offer = resolvePromoCode(' fushly30 ', new Date('2026-12-05T12:00:00Z'));
		expect(offer).not.toBeNull();
		expect(offer?.code).toBe('FUSHLY30');
		expect(offer?.partner).toBe('Fushly');
		expect(offer?.percentOff).toBe(30);
	});

	it('rejects unknown or expired codes', () => {
		expect(resolvePromoCode('NOTREAL', new Date('2026-12-05T12:00:00Z'))).toBeNull();
		expect(resolvePromoCode('', new Date('2026-12-05T12:00:00Z'))).toBeNull();
		expect(resolvePromoCode(null)).toBeNull();
		expect(resolvePromoCode('FUSHLY30', new Date('2027-06-30T23:59:59Z'))?.code).toBe('FUSHLY30');
		expect(resolvePromoCode('FUSHLY30', new Date('2027-07-01T00:00:01Z'))).toBeNull();
	});

	it('computes exact discounted cents for all one-time tiers', () => {
		const offer = resolvePromoCode('FUSHLY30', new Date('2026-12-05T12:00:00Z'));
		expect(applyPromoCents(900, offer)).toBe(630);
		expect(applyPromoCents(2900, offer)).toBe(2030);
		expect(applyPromoCents(7900, offer)).toBe(5530);
		expect(applyPromoCents(2900, null)).toBe(2900);
	});

			it('resolves GABLE20 partner offer with 20% off all one-time tiers', () => {
				const offer = resolvePromoCode(' gable20 ', new Date('2026-12-11T12:00:00Z'));
				expect(offer).not.toBeNull();
				expect(offer?.code).toBe('GABLE20');
				expect(offer?.partner).toBe('GablePlan');
				expect(offer?.percentOff).toBe(20);
				expect(applyPromoCents(900, offer)).toBe(720);
				expect(applyPromoCents(2900, offer)).toBe(2320);
				expect(applyPromoCents(7900, offer)).toBe(6320);
				expect(formatUsdCents(720)).toBe('$7.20');
				expect(formatUsdCents(2320)).toBe('$23.20');
				expect(resolvePromoCode('GABLE20', new Date('2027-06-30T23:59:59Z'))?.code).toBe('GABLE20');
				expect(resolvePromoCode('GABLE20', new Date('2027-07-01T00:00:01Z'))).toBeNull();
			});

			it('resolves PARCEL20 partner offer and utm_source auto-mapping', () => {
				const offer = resolvePromoCode(' parcel20 ', new Date('2026-12-16T12:00:00Z'));
				expect(offer).not.toBeNull();
				expect(offer?.code).toBe('PARCEL20');
				expect(offer?.partner).toBe('ParcelDraft');
				expect(offer?.percentOff).toBe(20);
				expect(applyPromoCents(900, offer)).toBe(720);
				expect(applyPromoCents(2900, offer)).toBe(2320);
				expect(applyPromoCents(7900, offer)).toBe(6320);
				expect(resolvePromoCode('PARCEL20', new Date('2027-06-30T23:59:59Z'))?.code).toBe('PARCEL20');
				expect(resolvePromoCode('PARCEL20', new Date('2027-07-01T00:00:01Z'))).toBeNull();

				expect(
					resolvePromoCodeForUtmSource('parceldraft', new Date('2026-12-16T12:00:00Z'))?.code
				).toBe('PARCEL20');
				expect(
					resolvePromoCodeForUtmSource('barndodraft', new Date('2026-12-17T12:00:00Z'))?.code
				).toBe('PARCEL20');
					expect(
						resolvePromoCodeForUtmSource('GablePlan', new Date('2026-12-16T12:00:00Z'))?.code
					).toBe('GABLE20');
						expect(
							resolvePromoCodeForUtmSource('printmyplans', new Date('2026-12-29T12:00:00Z'))?.code
						).toBe('PRINT20');
						expect(resolvePromoCode(' print20 ', new Date('2026-12-29T12:00:00Z'))?.partner).toBe(
							'Print My Plans'
						);
						expect(
							resolvePromoCodeForUtmSource('printlooper', new Date('2026-12-31T22:00:00Z'))?.code
						).toBe('PRINTLOOPER20');
						const printlooperOffer = resolvePromoCode(
							' printlooper20 ',
							new Date('2026-12-31T22:00:00Z')
						);
						expect(printlooperOffer?.code).toBe('PRINTLOOPER20');
						expect(printlooperOffer?.partner).toBe('Printlooper');
						expect(printlooperOffer?.percentOff).toBe(20);
						expect(applyPromoCents(900, printlooperOffer)).toBe(720);
						expect(applyPromoCents(2900, printlooperOffer)).toBe(2320);
						expect(applyPromoCents(7900, printlooperOffer)).toBe(6320);
						expect(
							resolvePromoCode('PRINTLOOPER20', new Date('2027-06-30T23:59:59Z'))?.code
						).toBe('PRINTLOOPER20');
						expect(
							resolvePromoCode('PRINTLOOPER20', new Date('2027-07-01T00:00:01Z'))
						).toBeNull();
						expect(resolvePromoCodeForUtmSource('google', new Date('2026-12-16T12:00:00Z'))).toBeNull();
			});

		it('formats whole dollar and fractional cent USD amounts cleanly', () => {
		expect(formatUsdCents(900)).toBe('$9');
		expect(formatUsdCents(2900)).toBe('$29');
		expect(formatUsdCents(630)).toBe('$6.30');
		expect(formatUsdCents(2030)).toBe('$20.30');
		expect(formatUsdCents(5530)).toBe('$55.30');
	});
});
