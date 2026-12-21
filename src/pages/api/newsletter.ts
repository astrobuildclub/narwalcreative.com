import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { subscribe } from '../../lib/newsletter';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MESSAGES = {
  ok: 'Almost there! Check your inbox and confirm your subscription.',
  invalid: 'Please enter a valid email address.',
  error: 'Something went wrong. Please try again later.',
} as const;

const reply = (result: keyof typeof MESSAGES, status: number) =>
  Response.json(
    { success: result === 'ok', message: MESSAGES[result] },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );

export const POST: APIRoute = async ({ request, url }) => {
  // Alleen vanaf de eigen site: andere sites kunnen het formulier niet gebruiken.
  if (request.headers.get('origin') !== url.origin) return reply('error', 403);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) ?? {};
  } catch {
    return reply('error', 400);
  }

  // Honeypot: mensen zien dit veld niet. Doe alsof het gelukt is, zodat een bot niets leert.
  if (body.website) return reply('ok', 200);

  const email = String(body.email ?? '').trim();
  const name = String(body.name ?? '').trim().slice(0, 100);
  if (email.length > 254 || !EMAIL.test(email)) return reply('invalid', 400);

  const apiKey = getSecret('MAILCHIMP_API_KEY');
  const listId = getSecret('MAILCHIMP_LIST_ID');
  if (!apiKey || !listId) {
    console.error('Newsletter: MAILCHIMP_API_KEY of MAILCHIMP_LIST_ID ontbreekt');
    return reply('error', 500);
  }

  const result = await subscribe({ email, name }, { apiKey, listId });
  return reply(result, { ok: 200, invalid: 400, error: 502 }[result]);
};
