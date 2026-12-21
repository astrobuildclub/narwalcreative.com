import type { APIRoute } from 'astro';
import { loadQuery } from '../sanity/lib/load-query';
import { SITEMAP_QUERY } from '../sanity/lib/queries';
import { resolveHref } from '../lib/resolveHref';

type Entry = {
  _type: string;
  slug: string;
  pageType?: string;
  _updatedAt: string;
};

// SSR: @astrojs/sitemap ziet alleen statische routes, dus een eigen endpoint.
export const GET: APIRoute = async ({ site }) => {
  const { data } = await loadQuery<Entry[]>({ query: SITEMAP_QUERY });

  const urls = data.flatMap((doc) => {
    const path = resolveHref(doc);
    if (!path) return [];
    return `  <url><loc>${new URL(path, site).href}</loc><lastmod>${doc._updatedAt}</lastmod></url>`;
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
