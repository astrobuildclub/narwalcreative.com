// ./src/pages/api/bunny/videos/[id].ts
import type { APIRoute } from 'astro';
import { getVideo, guard, isBunnyVideoId, json } from '../../../../lib/bunny';

// Studio → hoe ver is Bunny met de verwerking?
export const GET: APIRoute = async ({ request, params }) => {
  if (!isBunnyVideoId(params.id)) return json({ error: 'Unknown video.' }, 404);
  const { config, error } = await guard(request);
  if (error) return error;

  const video = await getVideo(config, params.id);
  return video ? json(video) : json({ error: 'Bunny did not respond.' }, 502);
};
