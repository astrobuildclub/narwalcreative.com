// Tickets in de Studio: de klant meldt een bug, wens of vraag en ziet status en reacties terug.
// Bron: ~/Code/_standards/snippets/sanity-tickets (TICKETS.md). Niet in het project aanpassen:
// `scripts/add-tickets.sh studio` overschrijft dit bestand.
//
// Een ticket is een document met een punt in de ID (`ticket.<uuid>`). Dat is hier bewust, en de enige
// uitzondering op "nooit een punt in een document-ID" (SANITY.md): de dataset is openbaar, en alleen documenten
// met een punt zijn zonder inlog onzichtbaar. Een ticket bevat een naam en mailadres. Niet "repareren" dus.
// `ticket` staat ook bewust niet in het schema: zo verschijnt het nergens anders in de Studio.
//
// Een Sanity-webhook stuurt het ticket naar Notion (snippets/tickets/tickets.mts). Hier staan geen geheimen:
// status en reacties haalt de Studio op met de willekeurige sleutel die in het ticket zelf staat.
//
// Gebruik in sanity.config.ts:
//   import { tickets } from './src/lib/sanity/tickets/tickets';
//   plugins: [..., tickets({ site: 'voorbeeld.nl', mail: 'hallo@bureau.nl', api: import.meta.env.PUBLIC_TICKETS_API })]
// Zonder `api` is er geen tabblad: zo zet je het per omgeving aan.
import { Badge, Button, Card, Flex, Select, Spinner, Tab, TabList, TabPanel, Text, TextArea, TextInput } from '@sanity/ui';
import { useCallback, useEffect, useId, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { definePlugin, useClient, useCurrentUser } from 'sanity';

const MAX_SCREENSHOT = 5 * 1024 * 1024;
const BEELDTYPES = 'image/png,image/jpeg,image/gif,image/webp,image/avif,image/heic';
/** Zo lang mag een ticket onderweg zijn voordat we zeggen dat het misschien niet is aangekomen. */
const ONDERWEG = 3 * 60 * 1000;

const SOORTEN = ['Bug', 'Nieuwe feature', 'Vraag'] as const;
type Soort = (typeof SOORTEN)[number];

/** Vaste teksten van de plugin, per taal. */
const TEKSTEN = {
  nl: {
    titel: 'Tickets',
    intro: 'Werkt er iets niet, wil je iets nieuws of heb je een vraag? Meld het hier. Status en reacties zie je hier terug.',
    nieuw: 'Nieuw ticket',
    terug: 'Terug naar tickets',
    vernieuw: 'Vernieuwen',
    leeg: 'Nog geen tickets.',
    open: 'Open',
    afgerond: 'Afgerond',
    leegOpen: 'Geen open tickets.',
    leegAfgerond: 'Nog geen afgeronde tickets.',
    laadfout: 'De tickets konden niet worden geladen. Vernieuw de pagina.',
    statusfout: 'De status is nu niet op te halen. Je tickets zijn wel bewaard.',
    soort: 'Wat wil je melden?',
    soorten: {
      Bug: 'Bug: er werkt iets niet',
      'Nieuwe feature': 'Nieuwe feature: ik wil iets nieuws of anders',
      Vraag: 'Vraag',
    },
    onderwerp: 'Titel',
    omschrijving: 'Omschrijving',
    omschrijvingHulp: 'Bij een bug: wat deed je, en wat gebeurde er?',
    pagina: 'Op welke pagina? (optioneel)',
    verwacht: 'Wat had je verwacht? (optioneel)',
    screenshot: 'Screenshot (optioneel)',
    screenshotHulp: 'Maximaal 5 MB. Zet er geen wachtwoorden of privégegevens op: wie de link heeft, kan het beeld bekijken.',
    teGroot: 'De screenshot is groter dan 5 MB. Kies een kleiner bestand.',
    geenBeeld: 'Kies een afbeelding, bijvoorbeeld PNG of JPG.',
    mee: (naam: string, omgeving: string) => `We sturen je naam en mailadres mee (${naam}), en je browser en schermformaat (${omgeving}).`,
    zichtbaar: 'Iedereen die in deze Studio kan inloggen, ziet de tickets.',
    verstuur: 'Verstuur',
    verstuurfout: 'Versturen is niet gelukt. Probeer het opnieuw, of mail ons.',
    verstuurd: 'Verstuurd. Bedankt voor je melding.',
    mailen: 'Liever mailen?',
    onderweg: 'Onderweg',
    onbevestigd: 'Niet bevestigd',
    onbevestigdUitleg: 'We weten niet zeker of dit ticket is aangekomen. Mail het voor de zekerheid.',
    reacties: 'Reacties',
    geenReacties: 'Nog geen reactie.',
    status: { Nieuw: 'Nieuw', Bezig: 'Bezig', 'Wacht op klant': 'Wacht op jou', Klaar: 'Klaar', Afgewezen: 'Afgewezen' },
    mail: { soort: 'Soort', pagina: 'Pagina', omschrijving: 'Omschrijving', verwacht: 'Verwacht' },
    datum: 'nl-NL',
  },
  en: {
    titel: 'Tickets',
    intro: 'Is something broken, do you want something new or do you have a question? Report it here. Status and replies appear here too.',
    nieuw: 'New ticket',
    terug: 'Back to tickets',
    vernieuw: 'Refresh',
    leeg: 'No tickets yet.',
    open: 'Open',
    afgerond: 'Closed',
    leegOpen: 'No open tickets.',
    leegAfgerond: 'No closed tickets yet.',
    laadfout: 'The tickets could not be loaded. Refresh the page.',
    statusfout: 'The status is not available right now. Your tickets are saved.',
    soort: 'What do you want to report?',
    soorten: {
      Bug: 'Bug: something is broken',
      'Nieuwe feature': 'New feature: I want something new or different',
      Vraag: 'Question',
    },
    onderwerp: 'Title',
    omschrijving: 'Description',
    omschrijvingHulp: 'For a bug: what did you do, and what happened?',
    pagina: 'On which page? (optional)',
    verwacht: 'What did you expect? (optional)',
    screenshot: 'Screenshot (optional)',
    screenshotHulp: 'Up to 5 MB. Leave out passwords and private data: anyone with the link can view the image.',
    teGroot: 'The screenshot is larger than 5 MB. Choose a smaller file.',
    geenBeeld: 'Choose an image, for example PNG or JPG.',
    mee: (naam: string, omgeving: string) => `We include your name and email address (${naam}), and your browser and screen size (${omgeving}).`,
    zichtbaar: 'Everyone who can log in to this Studio can see the tickets.',
    verstuur: 'Send',
    verstuurfout: 'Sending failed. Try again, or email us.',
    verstuurd: 'Sent. Thanks for reporting.',
    mailen: 'Prefer email?',
    onderweg: 'On its way',
    onbevestigd: 'Not confirmed',
    onbevestigdUitleg: 'We are not sure this ticket arrived. Please email it to be safe.',
    reacties: 'Replies',
    geenReacties: 'No reply yet.',
    status: { Nieuw: 'New', Bezig: 'In progress', 'Wacht op klant': 'Waiting for you', Klaar: 'Done', Afgewezen: 'Declined' },
    mail: { soort: 'Type', pagina: 'Page', omschrijving: 'Description', verwacht: 'Expected' },
    datum: 'en-GB',
  },
} as const;

type Taal = keyof typeof TEKSTEN;
type Teksten = (typeof TEKSTEN)[Taal];

export interface TicketsOpties {
  /** Adres van de function voor deze site, bv. "https://bureau.nl/api/tickets/mijn-site". Leeg = geen tabblad. */
  api?: string;
  /** Mailadres voor wie liever mailt, en voor als het versturen mislukt. */
  mail: string;
  /** Domein, voor het onderwerp van de mail. */
  site: string;
  /** Taal van de vaste teksten. Standaard "nl". */
  taal?: Taal;
  /** Naam van het tabblad. Het adres blijft /admin/tickets. */
  titel?: string;
}
type Instellingen = TicketsOpties & { api: string };

interface Velden {
  soort: Soort;
  titel: string;
  omschrijving: string;
  pagina: string;
  verwacht: string;
}
interface Ticket extends Partial<Velden> {
  _id: string;
  sleutel: string;
  ingediend: string;
}
interface Stand {
  nummer: string;
  status: string;
  reacties?: { tekst: string; datum: string }[];
}

const LEEG: Velden = { soort: 'Bug', titel: '', omschrijving: '', pagina: '', verwacht: '' };
const TONEN = { Bezig: 'primary', 'Wacht op klant': 'caution', Klaar: 'positive', Afgewezen: 'critical' } as const;

/** Deze statussen staan onder "Afgerond". Al het andere, ook onbekend, blijft bij "Open" in beeld. */
const AFGEROND = ['Klaar', 'Afgewezen'];

function TicketIcoon() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 25 25" fill="none" aria-hidden="true">
      <path d="M4.5 7.5h16v3a2 2 0 0 0 0 4v3h-16v-3a2 2 0 0 0 0-4zM14.5 7.5v10" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function willekeurigeSleutel(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Volgorde telt: Edge noemt zich ook Chrome, en Android ook Linux.
const BROWSERS = [
  ['Edge', /Edg\/(\d+)/],
  ['Firefox', /Firefox\/(\d+)/],
  ['Chrome', /Chrome\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari/],
] as const;
const SYSTEMEN = [
  ['iOS', /iPhone|iPad/],
  ['Android', /Android/],
  ['macOS', /Mac OS X/],
  ['Windows', /Windows/],
  ['Linux', /Linux/],
] as const;

/** Browser, systeem en schermformaat, zo kort mogelijk (geen volledige user agent). */
function omgeving(): string {
  const ua = navigator.userAgent;
  const browser = BROWSERS.map(([naam, patroon]) => [naam, patroon.exec(ua)?.[1]]).find(([, versie]) => versie);
  const systeem = SYSTEMEN.find(([, patroon]) => patroon.test(ua))?.[0];
  return [browser?.join(' '), systeem, `${window.innerWidth} × ${window.innerHeight}`].filter(Boolean).join(', ');
}

function mailLink({ mail, site }: Instellingen, t: Teksten, velden: Partial<Velden> = {}): string {
  const onderwerp = `[${site}] ${velden.titel || 'Ticket'}`;
  const tekst = [
    `${t.mail.soort}: ${velden.soort ? t.soorten[velden.soort] : SOORTEN.map((soort) => t.soorten[soort].split(':')[0]).join(' / ')}`,
    `${t.mail.pagina}: ${velden.pagina ?? ''}`,
    `${t.mail.omschrijving}:\r\n${velden.omschrijving ?? ''}`,
    `${t.mail.verwacht}:\r\n${velden.verwacht ?? ''}`,
  ].join('\r\n\r\n');
  return `mailto:${mail}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(tekst)}`;
}

async function haalStand(api: string, tickets: Ticket[], reacties = false): Promise<Record<string, Stand>> {
  const res = await fetch(`${api.replace(/\/$/, '')}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tickets: tickets.map(({ _id, sleutel }) => ({ id: _id, sleutel })), reacties }),
  });
  if (!res.ok) throw new Error(`Status ${res.status}`);
  return (await res.json()).tickets ?? {};
}

function Veld({ id, label, hulp, children }: { id: string; label: string; hulp?: string; children: ReactNode }) {
  return (
    <Flex direction="column" gap={3}>
      <Text as="label" htmlFor={id} size={1} weight="medium">
        {label}
      </Text>
      {children}
      {hulp && (
        <Text id={`${id}-hulp`} size={1} muted>
          {hulp}
        </Text>
      )}
    </Flex>
  );
}

function Formulier({ opties, t, klaar }: { opties: Instellingen; t: Teksten; klaar: () => void }) {
  const client = useClient({ apiVersion: '2025-01-01' });
  const gebruiker = useCurrentUser();
  const id = useId();
  const [velden, setVelden] = useState<Velden>(LEEG);
  const [bestand, setBestand] = useState<File | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const apparaat = useMemo(omgeving, []);
  const zet = (veld: keyof Velden) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value } = event.currentTarget;
    setVelden((oud) => ({ ...oud, [veld]: value }));
  };

  const kiesBestand = (event: ChangeEvent<HTMLInputElement>) => {
    const gekozen = event.currentTarget.files?.[0] ?? null;
    const probleem = !gekozen
      ? ''
      : !BEELDTYPES.split(',').includes(gekozen.type)
        ? t.geenBeeld
        : gekozen.size > MAX_SCREENSHOT
          ? t.teGroot
          : '';
    if (probleem) event.currentTarget.value = '';
    setBestand(probleem ? null : gekozen);
    setFout(probleem);
  };

  const verstuur = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (bezig) return;
    setBezig(true);
    setFout('');
    try {
      const beeld = bestand && (await client.assets.upload('image', bestand, { filename: 'ticket-screenshot' }));
      await client.create({
        _id: `ticket.${crypto.randomUUID()}`,
        _type: 'ticket',
        sleutel: willekeurigeSleutel(),
        ingediend: new Date().toISOString(),
        soort: velden.soort,
        titel: velden.titel.trim(),
        omschrijving: velden.omschrijving.trim(),
        ...(velden.pagina.trim() && { pagina: velden.pagina.trim() }),
        ...(velden.soort === 'Bug' && velden.verwacht.trim() && { verwacht: velden.verwacht.trim() }),
        ...(beeld && { screenshot: { _type: 'image', asset: { _type: 'reference', _ref: beeld._id } } }),
        omgeving: apparaat,
        afzender: { naam: gebruiker?.name ?? '', email: gebruiker?.email ?? '' },
      });
      klaar();
    } catch {
      setFout(t.verstuurfout);
      setBezig(false);
    }
  };

  return (
    <form onSubmit={verstuur}>
      <Flex direction="column" gap={5}>
        <Veld id={`${id}-soort`} label={t.soort}>
          <Select id={`${id}-soort`} value={velden.soort} onChange={zet('soort')}>
            {SOORTEN.map((soort) => (
              <option key={soort} value={soort}>
                {t.soorten[soort]}
              </option>
            ))}
          </Select>
        </Veld>
        <Veld id={`${id}-titel`} label={t.onderwerp}>
          <TextInput id={`${id}-titel`} value={velden.titel} onChange={zet('titel')} required maxLength={150} />
        </Veld>
        <Veld id={`${id}-omschrijving`} label={t.omschrijving} hulp={t.omschrijvingHulp}>
          <TextArea
            id={`${id}-omschrijving`}
            aria-describedby={`${id}-omschrijving-hulp`}
            value={velden.omschrijving}
            onChange={zet('omschrijving')}
            required
            rows={6}
            maxLength={10000}
          />
        </Veld>
        {velden.soort === 'Bug' && (
          <Veld id={`${id}-verwacht`} label={t.verwacht}>
            <TextArea id={`${id}-verwacht`} value={velden.verwacht} onChange={zet('verwacht')} rows={2} maxLength={3000} />
          </Veld>
        )}
        <Veld id={`${id}-pagina`} label={t.pagina}>
          <TextInput
            id={`${id}-pagina`}
            value={velden.pagina}
            onChange={zet('pagina')}
            placeholder={`https://${opties.site}/…`}
            maxLength={500}
          />
        </Veld>
        <Veld id={`${id}-screenshot`} label={t.screenshot} hulp={t.screenshotHulp}>
          <Text as="div" size={1}>
            <input
              id={`${id}-screenshot`}
              aria-describedby={`${id}-screenshot-hulp`}
              type="file"
              accept={BEELDTYPES}
              onChange={kiesBestand}
              style={{ font: 'inherit', color: 'inherit', maxWidth: '100%' }}
            />
          </Text>
        </Veld>
        <Flex direction="column" gap={3}>
          <Text size={1} muted>
            {t.mee(gebruiker?.email || gebruiker?.name || '–', apparaat)}
          </Text>
          <Text size={1} muted>
            {t.zichtbaar}
          </Text>
        </Flex>
        <div role="alert">
          {fout && (
            <Card padding={3} radius={2} tone="critical" border>
              <Text size={1}>{fout}</Text>
            </Card>
          )}
        </div>
        <Flex align="center" gap={4} wrap="wrap">
          <Button type="submit" tone="primary" text={t.verstuur} disabled={bezig} loading={bezig} />
          <Text size={1} muted>
            {t.mailen} <a href={mailLink(opties, t, velden)}>{opties.mail}</a>
          </Text>
        </Flex>
      </Flex>
    </form>
  );
}

function Melding({ opties, t, ticket, stand, onbekend }: { opties: Instellingen; t: Teksten; ticket: Ticket; stand?: Stand; onbekend: boolean }) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Stand | null>(null);
  const [fout, setFout] = useState(false);
  const id = useId();
  const kwijt = onbekend && Date.now() - Date.parse(ticket.ingediend) > ONDERWEG;

  // Bij openen, en opnieuw als de lijst is vernieuwd (dan is `stand` een nieuw object)
  useEffect(() => {
    if (!open || !stand) return;
    let actief = true;
    setFout(false);
    haalStand(opties.api, [ticket], true)
      .then((data) => actief && setDetail(data[ticket._id] ?? null))
      .catch(() => actief && setFout(true));
    return () => {
      actief = false;
    };
  }, [open, stand, opties.api, ticket]);

  const status = stand?.status ?? '';
  const label = stand ? (t.status[status as keyof Teksten['status']] ?? status) : onbekend ? (kwijt ? t.onbevestigd : t.onderweg) : '';
  const datum = (waarde: string) => new Date(waarde).toLocaleDateString(t.datum, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Card as="li" border radius={2}>
      <Card
        as="button"
        type="button"
        padding={4}
        radius={2}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        style={{ width: '100%', textAlign: 'start', cursor: 'pointer' }}
      >
        <Flex align="center" justify="space-between" gap={4}>
          <Flex direction="column" gap={3} style={{ minWidth: 0 }}>
            <Text weight="medium">{ticket.titel}</Text>
            <Text size={1} muted>
              {[stand?.nummer, ticket.soort && t.soorten[ticket.soort]?.split(':')[0], datum(ticket.ingediend)].filter(Boolean).join(' · ')}
            </Text>
          </Flex>
          {label && (
            <Badge tone={kwijt ? 'caution' : (TONEN[status as keyof typeof TONEN] ?? 'default')} style={{ flex: 'none' }}>
              {label}
            </Badge>
          )}
        </Flex>
      </Card>
      <div id={id} hidden={!open}>
        <Card borderTop padding={4}>
          <Flex direction="column" gap={4}>
            <Text size={1} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {ticket.omschrijving}
            </Text>
            {kwijt && (
              <Card padding={3} radius={2} tone="caution" border>
                <Text size={1}>
                  {t.onbevestigdUitleg} <a href={mailLink(opties, t, ticket)}>{opties.mail}</a>
                </Text>
              </Card>
            )}
            {stand && (
              <Flex direction="column" gap={3} aria-live="polite">
                <Text size={1} weight="medium">
                  {t.reacties}
                </Text>
                {fout ? (
                  <Text size={1}>{t.statusfout}</Text>
                ) : !detail ? (
                  <Spinner muted />
                ) : detail.reacties?.length ? (
                  detail.reacties.map((reactie) => (
                    <Card key={reactie.datum + reactie.tekst} padding={3} radius={2} tone="transparent">
                      <Flex direction="column" gap={3}>
                        <Text size={1} muted>
                          {datum(reactie.datum)}
                        </Text>
                        <Text size={1} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                          {reactie.tekst}
                        </Text>
                      </Flex>
                    </Card>
                  ))
                ) : (
                  <Text size={1} muted>
                    {t.geenReacties}
                  </Text>
                )}
              </Flex>
            )}
          </Flex>
        </Card>
      </div>
    </Card>
  );
}

function Tickets({ opties }: { opties: Instellingen }) {
  const t = TEKSTEN[opties.taal ?? 'nl'];
  const { api } = opties;
  const client = useClient({ apiVersion: '2025-01-01' });
  const [lijst, setLijst] = useState<Ticket[] | null>(null);
  const [standen, setStanden] = useState<Record<string, Stand> | null>(null);
  const [fout, setFout] = useState('');
  const [nieuw, setNieuw] = useState(false);
  const [verstuurd, setVerstuurd] = useState(false);
  const [tab, setTab] = useState<'open' | 'afgerond'>('open');
  const id = useId();

  const laad = useCallback(async () => {
    let gevonden: Ticket[];
    try {
      // "raw": anders kan Sanity documenten met een punt in de ID weglaten
      gevonden = await client.fetch<Ticket[]>(
        '*[_type == "ticket"] | order(ingediend desc)[0...50]{ _id, sleutel, ingediend, soort, titel, omschrijving, pagina, verwacht }',
        {},
        { perspective: 'raw' },
      );
      setLijst(gevonden);
    } catch {
      setLijst((oud) => oud ?? []);
      setFout(t.laadfout);
      return;
    }
    try {
      setStanden(gevonden.length ? await haalStand(api, gevonden) : {});
      setFout('');
    } catch {
      setFout(t.statusfout);
    }
  }, [client, api, t]);

  useEffect(() => {
    laad();
    const zichtbaar = () => document.visibilityState === 'visible' && laad();
    document.addEventListener('visibilitychange', zichtbaar);
    return () => document.removeEventListener('visibilitychange', zichtbaar);
  }, [laad]);

  // Net verstuurd: het ticket is een paar tellen onderweg. De laatste keer is na ONDERWEG, voor "Niet bevestigd".
  useEffect(() => {
    if (!verstuurd) return;
    const timers = [5000, 15000, 40000, ONDERWEG + 5000].map((ms) => setTimeout(laad, ms));
    return () => timers.forEach(clearTimeout);
  }, [verstuurd, laad]);

  const isAfgerond = (ticket: Ticket) => AFGEROND.includes(standen?.[ticket._id]?.status ?? '');
  const tabs = {
    open: { label: t.open, leeg: t.leegOpen, tickets: (lijst ?? []).filter((ticket) => !isAfgerond(ticket)) },
    afgerond: { label: t.afgerond, leeg: t.leegAfgerond, tickets: (lijst ?? []).filter(isAfgerond) },
  };

  return (
    <Card height="fill" overflow="auto">
      <Flex direction="column" gap={5} padding={[4, 5]} style={{ maxWidth: '44rem', marginInline: 'auto' }}>
        <Flex align="center" justify="space-between" gap={3} wrap="wrap">
          <Text as="h1" size={3} weight="semibold">
            {nieuw ? t.nieuw : t.titel}
          </Text>
          <Flex gap={2}>
            {nieuw ? (
              <Button mode="ghost" text={t.terug} onClick={() => setNieuw(false)} />
            ) : (
              <>
                <Button mode="bleed" text={t.vernieuw} onClick={laad} />
                <Button
                  tone="primary"
                  text={t.nieuw}
                  onClick={() => {
                    setVerstuurd(false);
                    setNieuw(true);
                  }}
                />
              </>
            )}
          </Flex>
        </Flex>
        {nieuw ? (
          <Formulier
            opties={opties}
            t={t}
            klaar={() => {
              setNieuw(false);
              setVerstuurd(true);
              setTab('open');
              laad();
            }}
          />
        ) : (
          <>
            <Text size={1} muted>
              {t.intro}
            </Text>
            <div role="status">
              {verstuurd && (
                <Card padding={3} radius={2} tone="positive" border>
                  <Text size={1}>{t.verstuurd}</Text>
                </Card>
              )}
            </div>
            {fout && (
              <Card padding={3} radius={2} tone="caution" border>
                <Text size={1}>{fout}</Text>
              </Card>
            )}
            {!lijst ? (
              <Spinner muted />
            ) : lijst.length ? (
              <>
                <TabList gap={2} aria-label={t.titel}>
                  {(['open', 'afgerond'] as const).map((naam) => (
                    <Tab
                      key={naam}
                      id={`${id}-${naam}`}
                      aria-controls={`${id}-lijst`}
                      label={`${tabs[naam].label} (${tabs[naam].tickets.length})`}
                      selected={tab === naam}
                      onClick={() => setTab(naam)}
                    />
                  ))}
                </TabList>
                <TabPanel id={`${id}-lijst`} aria-labelledby={`${id}-${tab}`}>
                  {tabs[tab].tickets.length ? (
                    <Flex as="ul" direction="column" gap={3} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                      {tabs[tab].tickets.map((ticket) => (
                        <Melding
                          key={ticket._id}
                          opties={opties}
                          t={t}
                          ticket={ticket}
                          stand={standen?.[ticket._id]}
                          onbekend={!!standen && !standen[ticket._id]}
                        />
                      ))}
                    </Flex>
                  ) : (
                    <Text size={1} muted>
                      {tabs[tab].leeg}
                    </Text>
                  )}
                </TabPanel>
              </>
            ) : (
              !fout && (
                <Text size={1} muted>
                  {t.leeg}
                </Text>
              )
            )}
            <Text size={1} muted>
              {t.mailen} <a href={mailLink(opties, t)}>{opties.mail}</a>
            </Text>
          </>
        )}
      </Flex>
    </Card>
  );
}

/** Tabblad Tickets in de Studio. Zonder `api` komt er geen tabblad. */
export const tickets = definePlugin<TicketsOpties>((opties) => {
  const { api, taal = 'nl' } = opties;
  if (!api) return { name: 'tickets' };
  const Tool = () => <Tickets opties={{ ...opties, api }} />;
  return {
    name: 'tickets',
    tools: [{ name: 'tickets', title: opties.titel ?? TEKSTEN[taal].titel, icon: TicketIcoon, component: Tool }],
  };
});
