import type { APIRoute } from 'astro';
import { getSiteSettings } from '../lib/sanity';
import { buildRobotsTxt } from '../lib/robots';

// *.netlify.app sluiten we hier niet uit: dat loopt via X-Robots-Tag, zie
// src/lib/indexing.ts.
export const GET: APIRoute = async ({ site }) => {
  const { allowAiTraining } = await getSiteSettings();
  const body = buildRobotsTxt(
    allowAiTraining,
    new URL('/sitemap.xml', site).href,
  );

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
