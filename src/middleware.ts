// ./src/middleware.ts
import { defineMiddleware } from 'astro:middleware';
import {
  PREVIEW_COOKIE,
  isValidPreviewCookie,
  runWithVisualEditing,
} from './sanity/lib/visual-editing';
import { isIndexableHost } from './lib/indexing';
import { CSP } from './lib/csp';

// Headers uit netlify.toml gelden alleen voor statische bestanden, niet voor
// SSR-antwoorden. Daarom hier. Bewust geen X-Frame-Options: de Presentation tool
// laadt de site in een iframe, ook vanaf *.sanity.studio.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export const onRequest = defineMiddleware(async (context, next) => {
  // De ondertekende cookie is de beveiliging: alleen /api/preview zet hem, met
  // een geldig secret uit de Studio. Sec-Fetch-Dest beperkt het tot de iframe
  // van de Presentation tool, zodat dezelfde browser in een gewone tab de live
  // site ziet.
  const hasPreviewCookie = isValidPreviewCookie(
    context.cookies.get(PREVIEW_COOKIE)?.value,
  );
  const inIframe = context.request.headers.get('sec-fetch-dest') === 'iframe';
  const visualEditing = hasPreviewCookie && inIframe;
  context.locals.visualEditing = visualEditing;

  // *.netlify.app niet indexeren; SiteMeta zet dezelfde keuze in de meta-tag.
  const indexable = isIndexableHost(context.url.hostname);
  context.locals.indexable = indexable;

  // Zo kan loadQuery() de status lezen zonder dat elke page of component
  // hem moet doorgeven.
  const response = await runWithVisualEditing(visualEditing, next);

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }

  // Alleen op pagina's van de site; de Studio heeft veel meer bronnen nodig.
  const isHtml = response.headers.get('content-type')?.includes('text/html');
  const isStudio = /^\/admin(\/|$)/.test(context.url.pathname);
  if (isHtml && !isStudio) {
    response.headers.set('Content-Security-Policy-Report-Only', CSP);
  }

  // Bewust geen Disallow in robots.txt: een geblokkeerde crawler ziet de noindex
  // niet en kan de URL dan alsnog tonen.
  if (!indexable) {
    response.headers.set('X-Robots-Tag', 'noindex');
  }

  // Met preview-cookie nooit cachen (ook geen prefetch die later als
  // navigatie wordt hergebruikt): de inhoud verschilt per iframe/tab.
  if (hasPreviewCookie) {
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Vary', 'Cookie, Sec-Fetch-Dest');
  }

  return response;
});
