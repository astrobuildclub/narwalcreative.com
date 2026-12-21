// Thumbnail van een YouTube- of Vimeo-video via onze eigen server (AVG, _standards/CONSENT.md §3).
// De browser van de bezoeker praat zo vóór toestemming niet met YouTube of Vimeo.
// Een eigen thumbnail in de Studio (Video Block → Thumbnail Image) gaat voor.
import type { APIRoute } from 'astro';

// Strikte ID-check: dit endpoint is geen open proxy.
const ID = { youtube: /^[\w-]{11}$/, vimeo: /^\d{1,12}$/ } as const;
type Service = keyof typeof ID;

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(5000) });

async function youtube(id: string): Promise<Response | undefined> {
  // maxresdefault bestaat niet voor elke video; hqdefault wel.
  for (const name of ['maxresdefault', 'hqdefault']) {
    const res = await get(`https://i.ytimg.com/vi/${id}/${name}.jpg`);
    if (res.ok) return res;
  }
  return undefined;
}

async function vimeo(id: string): Promise<Response | undefined> {
  const page = encodeURIComponent(`https://vimeo.com/${id}`);
  const meta = await get(
    `https://vimeo.com/api/oembed.json?url=${page}&width=1280`,
  );
  if (!meta.ok) return undefined;
  const { thumbnail_url } = (await meta.json()) as { thumbnail_url?: string };
  if (!thumbnail_url) return undefined;
  // Alleen beelden van Vimeo's eigen CDN doorgeven.
  const { protocol, hostname } = new URL(thumbnail_url);
  if (protocol !== 'https:' || !hostname.endsWith('.vimeocdn.com')) {
    return undefined;
  }
  const res = await get(thumbnail_url);
  return res.ok ? res : undefined;
}

export const GET: APIRoute = async ({ params }) => {
  const service = params.service ?? '';
  const id = params.id ?? '';
  if (!Object.hasOwn(ID, service) || !ID[service as Service].test(id)) {
    return new Response('Unknown video', { status: 404 });
  }

  const source = await (service === 'youtube' ? youtube(id) : vimeo(id)).catch(
    () => undefined,
  );
  const type = source?.headers.get('content-type') ?? '';
  if (!source || !type.startsWith('image/')) {
    return new Response('No thumbnail', { status: 404 });
  }

  return new Response(source.body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'public, max-age=86400',
      'Netlify-CDN-Cache-Control':
        'public, durable, s-maxage=604800, stale-while-revalidate=2592000',
    },
  });
};
