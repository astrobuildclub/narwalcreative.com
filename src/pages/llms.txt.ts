import type { APIRoute } from 'astro';
import { stegaClean } from '@sanity/client/stega';
import { loadQuery } from '../sanity/lib/load-query';
import { LLMS_QUERY } from '../sanity/lib/queries';
import { getSiteSettings } from '../lib/sanity';
import { resolveHref } from '../lib/resolveHref';
import { getSiteName, toDescription } from '../lib/seo-helpers';

type Item = {
  _type: string;
  title: string;
  slug: string;
  pageType?: string;
  client?: string;
  description?: string;
};

// Samenvatting en index voor AI-assistenten, zie https://llmstxt.org
export const GET: APIRoute = async ({ site }) => {
  const [settings, { data }] = await Promise.all([
    getSiteSettings(),
    loadQuery<{ pages: Item[]; projects: Item[] }>({ query: LLMS_QUERY }),
  ]);
  const email = stegaClean(settings.organisation?.email);
  const intro = stegaClean(settings.llmsIntro)?.trim() || settings.description;

  const link = (item: Item) => {
    const url = new URL(resolveHref(item) ?? '/', site).href;
    const name = item.client ? `${item.title} (${item.client})` : item.title;
    const description = toDescription(item.description);
    return `- [${name}](${url})${description ? `: ${description}` : ''}`;
  };

  const body = [
    `# ${getSiteName(settings)}`,
    '',
    `> ${intro.replace(/\s+/g, ' ').trim()}`,
    ...(email ? ['', `Contact: ${email}`] : []),
    '',
    '## Pages',
    '',
    ...data.pages.map(link),
    '',
    '## Projects',
    '',
    ...data.projects.map(link),
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
