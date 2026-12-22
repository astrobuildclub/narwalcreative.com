// ./src/pages/api/bunny/videos/index.ts
import type { APIRoute } from 'astro';
import { createUpload, guard, json } from '../../../../lib/bunny';

// Studio → nieuwe video in Bunny + handtekening voor de rechtstreekse upload.
export const POST: APIRoute = async ({ request }) => {
  const { config, error } = await guard(request);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const title =
    typeof body?.title === 'string' ? body.title.trim().slice(0, 200) : '';
  if (!title) return json({ error: 'Title is missing.' }, 400);

  const upload = await createUpload(config, title);
  return upload ? json(upload) : json({ error: 'Bunny did not respond.' }, 502);
};
