import type { SanityAnalytics } from '../sanity/types';
import { cleanString } from './stega-clean';

/** GA4 meet-ID. Ook gebruikt door de validatie in de Studio. */
export const GA_ID = /^G-[A-Z0-9]{4,}$/;
/** Google Ads-ID, optioneel naast Google Analytics. */
export const ADS_ID = /^AW-\d{6,}$/;

export type Analytics = {
  /** Alleen bij Google Analytics: zet de cookiebanner aan. */
  googleId?: string;
  /** Alleen samen met googleId: eigen categorie Advertising in de banner. */
  googleAdsId?: string;
  /** Cookieloze dienst: script direct in de <head>, geen toestemming nodig. */
  cookieless?: { name: string; src: string; attrs: Record<string, string> };
};

/**
 * Statistiek volgens Site Settings → Analytics (_standards/CONSENT.md §2).
 * Leeg bij "None", of zolang het ID ontbreekt of niet klopt.
 */
export function getAnalytics(settings?: SanityAnalytics | null): Analytics {
  const service = cleanString(settings?.dienst);

  if (service === 'google') {
    const googleId = cleanString(settings?.googleId)?.trim();
    if (!googleId || !GA_ID.test(googleId)) return {};
    const googleAdsId = cleanString(settings?.googleAdsId)?.trim();
    return googleAdsId && ADS_ID.test(googleAdsId)
      ? { googleId, googleAdsId }
      : { googleId };
  }
  if (service === 'umami') {
    const id = cleanString(settings?.umamiId)?.trim();
    if (!id) return {};
    return {
      cookieless: {
        name: 'Umami',
        src:
          cleanString(settings?.umamiScript) ||
          'https://cloud.umami.is/script.js',
        attrs: { 'data-website-id': id },
      },
    };
  }
  if (service === 'plausible') {
    const domain = cleanString(settings?.plausibleDomein)?.trim();
    if (!domain) return {};
    return {
      cookieless: {
        name: 'Plausible',
        src:
          cleanString(settings?.plausibleScript) ||
          'https://plausible.io/js/script.js',
        attrs: { 'data-domain': domain },
      },
    };
  }
  return {};
}
