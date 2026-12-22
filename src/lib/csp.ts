// Google Ads (conversies en remarketing), alleen gebruikt na toestemming
const googleAds = [
  'https://www.googleadservices.com',
  'https://*.doubleclick.net',
  'https://www.google.com',
  'https://www.google.nl',
];

/**
 * Content-Security-Policy, voorlopig alleen Report-Only (src/middleware.ts): de browser
 * blokkeert niets, maar meldt in de console wat een echte policy zou tegenhouden.
 *
 * - 'unsafe-inline' is nodig voor de is:inline-scripts en de inline styles van Astro, GSAP
 *   en iframemanager. Strenger kan pas met nonces of hashes.
 * - media-src met Vimeo: "Direct URL"-video's (carrousel, kaarten, videoblok) laden mp4's van
 *   player.vimeo.com, dat doorstuurt naar vimeocdn.com. Staan die in Sanity, dan kan dit weg.
 * - *.b-cdn.net: video's van Bunny Stream. hls.js haalt de stukjes op via fetch (connect-src)
 *   en speelt ze af via een blob-URL (media-src), met een worker uit een blob (worker-src).
 * - Google Analytics staat er altijd in, ook als het in Site Settings uit staat. Kiest de klant
 *   Umami of Plausible, voeg die hosts dan hier toe.
 * - frame-ancestors: de Presentation tool laadt de site in een iframe, ook vanaf
 *   *.sanity.studio en het Sanity-dashboard.
 */
const directives: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    'https://www.googletagmanager.com',
    ...googleAds,
  ],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': [
    "'self'",
    'data:',
    'https://cdn.sanity.io',
    'https://*.b-cdn.net',
    'https://*.google-analytics.com',
    'https://*.googletagmanager.com',
    ...googleAds,
  ],
  'media-src': [
    "'self'",
    'blob:',
    'https://*.b-cdn.net',
    'https://cdn.sanity.io',
    'https://player.vimeo.com',
    'https://*.vimeocdn.com',
  ],
  'font-src': ["'self'", 'data:'],
  'connect-src': [
    "'self'",
    'https://*.b-cdn.net',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
    ...googleAds,
  ],
  'worker-src': ["'self'", 'blob:'],
  'frame-src': [
    'https://td.doubleclick.net',
    'https://www.googletagmanager.com',
    'https://www.youtube-nocookie.com',
    'https://player.vimeo.com',
  ],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': [
    "'self'",
    'https://*.sanity.studio',
    'https://www.sanity.io',
  ],
};

export const CSP = Object.entries(directives)
  .map(([name, values]) => `${name} ${values.join(' ')}`)
  .join('; ');
