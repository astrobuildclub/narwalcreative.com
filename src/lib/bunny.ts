// ./src/lib/bunny.ts
// Bunny Stream, alleen server-side. De API-key van de library mag nooit naar de
// browser: de Studio krijgt per video een tijdelijke handtekening en uploadt
// daarmee rechtstreeks naar Bunny (TUS). Zo gaat het bestand niet door een
// Netlify function, die maar een paar MB per request aankan.
import { createHash } from 'node:crypto';
import { getSecret } from 'astro:env/server';
import { sanityClient } from 'sanity:client';
import { schemaType as SECRET_TYPE } from '@sanity/preview-url-secret/constants';
import { BUNNY_SECRET_HEADER, BUNNY_SECRET_SOURCE } from './bunny-shared';

const API = 'https://video.bunnycdn.com';
const UPLOAD_TTL = 60 * 60 * 6; // 6 uur, in seconden: ruim voor grote bestanden
const VIDEO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const isBunnyVideoId = (id: unknown): id is string =>
  typeof id === 'string' && VIDEO_ID.test(id);

function getConfig() {
  const libraryId = getSecret('BUNNY_STREAM_LIBRARY_ID');
  const apiKey = getSecret('BUNNY_STREAM_API_KEY');
  if (!libraryId || !apiKey) return null;
  return { libraryId, apiKey };
}

/** URL's voor de speler, of null zolang Bunny niet is ingesteld. */
export function getBunnyUrls(videoId: unknown) {
  // Alleen de hostnaam, ook als iemand de volledige URL invult.
  const host = getSecret('BUNNY_STREAM_CDN_HOSTNAME')
    ?.trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
  if (!host || !isBunnyVideoId(videoId)) return null;
  const base = `https://${host}/${videoId}`;
  return {
    hls: `${base}/playlist.m3u8`,
    poster: `${base}/thumbnail.jpg`,
    mp4: (height: number) => `${base}/play_${height}p.mp4`,
  };
}

/** Hoogste mp4 (MP4 fallback gaat tot 1080p), bv. "240p,720p" → 720. */
export function bestMp4Height(resolutions?: string | null) {
  const heights = (resolutions ?? '')
    .split(',')
    .map((r) => parseInt(r, 10))
    .filter((h) => h > 0 && h <= 1080);
  return heights.length ? Math.max(...heights) : undefined;
}

/**
 * Mag deze request uploaden? De Studio maakt met de ingelogde gebruiker een
 * tijdelijk secret-document aan (zelfde techniek als /api/preview). Eigen `source`,
 * zodat een preview-secret of gedeelde previewlink hier niet geldig is.
 */
export async function isStudioRequest(request: Request) {
  const token = getSecret('SANITY_API_READ_TOKEN');
  const secret = request.headers.get(BUNNY_SECRET_HEADER);
  if (!token || !secret) return false;
  const id = await sanityClient
    .withConfig({
      token,
      useCdn: false,
      perspective: 'raw',
      stega: false,
    })
    .fetch<string | null>(
      `*[_type == $type && source == $source && secret == $secret
        && dateTime(_updatedAt) > dateTime(now()) - 3600][0]._id`,
      { type: SECRET_TYPE, source: BUNNY_SECRET_SOURCE, secret },
    );
  return Boolean(id);
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'private, no-store',
    },
  });

/** Gedeelde controle voor de routes: eerst toegang, dan pas de configuratie. */
export async function guard(request: Request) {
  if (!getSecret('SANITY_API_READ_TOKEN')) {
    return { error: json({ error: 'SANITY_API_READ_TOKEN is missing.' }, 503) };
  }
  if (!(await isStudioRequest(request))) {
    return { error: json({ error: 'Not allowed. Reload the Studio.' }, 401) };
  }
  const config = getConfig();
  if (!config) {
    return { error: json({ error: 'Bunny is not configured yet.' }, 503) };
  }
  return { config };
}

type Config = NonNullable<ReturnType<typeof getConfig>>;

async function bunnyFetch(config: Config, path: string, init?: RequestInit) {
  const response = await fetch(`${API}/library/${config.libraryId}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      AccessKey: config.apiKey,
    },
  });
  if (!response.ok) {
    console.error(`Bunny ${init?.method ?? 'GET'} ${response.status}`);
    return null;
  }
  return response.json();
}

/** Maakt een lege video aan en ondertekent de upload voor precies die video. */
export async function createUpload(config: Config, title: string) {
  const video = await bunnyFetch(config, '/videos', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
  if (!isBunnyVideoId(video?.guid)) return null;
  const expires = Math.floor(Date.now() / 1000) + UPLOAD_TTL;
  const signature = createHash('sha256')
    .update(`${config.libraryId}${config.apiKey}${expires}${video.guid}`)
    .digest('hex');
  return {
    videoId: video.guid as string,
    libraryId: config.libraryId,
    expires,
    signature,
  };
}

/** Bunny-status: 4 = klaar, 5 en 6 = mislukt, de rest is nog bezig. */
export async function getVideo(config: Config, videoId: string) {
  const video = await bunnyFetch(config, `/videos/${videoId}`);
  if (!video) return null;
  const status =
    video.status === 4
      ? 'ready'
      : video.status === 5 || video.status === 6
        ? 'error'
        : 'processing';
  const urls = getBunnyUrls(videoId);
  const mp4Height = video.hasMP4Fallback
    ? bestMp4Height(video.availableResolutions)
    : undefined;
  return {
    status,
    progress: video.encodeProgress as number | undefined,
    width: video.width as number,
    height: video.height as number,
    duration: video.length as number,
    mp4Height,
    thumbnailUrl: urls?.poster,
    mp4Url: mp4Height ? urls?.mp4(mp4Height) : undefined,
  };
}
