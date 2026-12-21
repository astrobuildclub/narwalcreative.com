/*
  Inschrijven op de Mailchimp-lijst, alleen server-side (zie src/pages/api/newsletter.ts).

  Dubbele opt-in: nieuwe adressen krijgen de status `pending`. Mailchimp stuurt dan
  een bevestigingsmail en zet het adres pas na een klik op `subscribed`. Dat werkt
  ook als dubbele opt-in in de lijst zelf uit staat.
*/
import { createHash } from 'node:crypto';

export type SubscribeResult = 'ok' | 'invalid' | 'error';

interface Credentials {
  apiKey: string;
  listId: string;
}

const TIMEOUT_MS = 8000;

export async function subscribe(
  { email, name }: { email: string; name?: string },
  { apiKey, listId }: Credentials,
): Promise<SubscribeResult> {
  const datacenter = apiKey.split('-').pop();
  const members = `https://${datacenter}.api.mailchimp.com/3.0/lists/${listId}/members`;

  const call = async (method: string, url: string, body?: unknown) => {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`apikey:${apiKey}`).toString('base64')}`,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { ok: response.ok, status: response.status, data: await response.json() };
  };

  // Alleen status en titel loggen: `detail` kan het e-mailadres bevatten (AVG).
  const fail = (step: string, res: { status: number; data: any }) => {
    console.error(`Newsletter: ${step} mislukt`, res.status, res.data?.title);
    return 'error' as const;
  };

  try {
    const added = await call('POST', members, {
      email_address: email,
      status: 'pending',
      ...(name && { merge_fields: { FNAME: name } }),
    });
    if (added.ok) return 'ok';
    if (added.data?.title === 'Invalid Resource') return 'invalid';
    if (added.data?.title !== 'Member Exists') return fail('toevoegen', added);

    // Al bekend. Wie zich eerder heeft uitgeschreven krijgt opnieuw een
    // bevestigingsmail; de rest laten we ongemoeid. De bezoeker ziet altijd
    // dezelfde melding, zodat niemand kan nagaan wie er op de lijst staat.
    const hash = createHash('md5').update(email.toLowerCase()).digest('hex');
    const member = await call('GET', `${members}/${hash}?fields=status`);
    if (!member.ok) return fail('opzoeken', member);
    if (['unsubscribed', 'archived'].includes(member.data.status)) {
      const updated = await call('PATCH', `${members}/${hash}`, { status: 'pending' });
      if (!updated.ok) return fail('opnieuw uitnodigen', updated);
    }
    return 'ok';
  } catch (error) {
    console.error('Newsletter: Mailchimp niet bereikbaar', (error as Error).name);
    return 'error';
  }
}
