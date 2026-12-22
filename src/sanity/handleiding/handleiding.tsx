// Handleiding in de Studio: een eigen tabblad naast Structuur en Presentation, met uitleg voor de redactie.
// Bron: ~/Code/_standards/snippets/sanity-handleiding (SANITY.md §7). Niet in het project aanpassen:
// `scripts/add-handleiding.sh` overschrijft dit bestand en `algemeen.md`. De site-eigen tekst staat in
// `docs/handleiding.md` van het project.
//
// Gebruik in sanity.config.ts:
//   import algemeen from './src/lib/sanity/handleiding/algemeen.md?raw';
//   import site from './docs/handleiding.md?raw';
//   plugins: [..., handleiding({ inhoud: [site, algemeen] })]
import { Card } from '@sanity/ui';
import { Marked } from 'marked';
import { useEffect, useMemo, type MouseEvent } from 'react';
import { definePlugin } from 'sanity';
import styled from 'styled-components';

/** Vaste teksten van de plugin zelf, per taal. De handleiding zelf komt uit `inhoud`. */
const TEKSTEN = {
  nl: { titel: 'Handleiding', inhoud: 'Inhoud', inhoudVan: (titel: string) => `Inhoud van de ${titel.toLowerCase()}` },
  en: { titel: 'Manual', inhoud: 'Contents', inhoudVan: (titel: string) => `Contents of the ${titel.toLowerCase()}` },
} as const;

type Taal = keyof typeof TEKSTEN;

export interface HandleidingOpties {
  /** Taal van de vaste teksten (tabblad, kop boven de inhoudsopgave). Standaard "nl". */
  taal?: Taal;
  /** Naam van het tabblad. Standaard "Handleiding" (nl) of "Manual" (en). */
  titel?: string;
  /** Markdown, of meerdere stukken die onder elkaar komen (bv. eerst de site-eigen tekst, dan de algemene). */
  inhoud: string | string[];
}

/** Eigen icoon (vraagteken in een cirkel), zodat de plugin werkt met elke versie van @sanity/icons (Sanity 3 t/m 6). */
function HandleidingIcoon() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 25 25" fill="none" aria-hidden="true">
      <circle cx="12.5" cy="12.5" r="8.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M10.5 10.5a2 2 0 1 1 2.9 1.8c-.6.3-.9.8-.9 1.4v.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="12.5" cy="16.75" r=".75" fill="currentColor" />
    </svg>
  );
}

interface Kop {
  id: string;
  tekst: string;
  niveau: number;
}

/** "Beelden & weergave" → "beelden-weergave": voor ankers, ook om vanuit een veldbeschrijving te linken. */
function maakId(tekst: string) {
  return tekst
    .replace(/[*_`]/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function verwerk(markdown: string) {
  const koppen: Kop[] = [];
  const gebruikt = new Map<string, number>();

  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const basis = maakId(text) || 'kop';
        const n = gebruikt.get(basis) ?? 0;
        gebruikt.set(basis, n + 1);
        const id = n ? `${basis}-${n}` : basis;
        if (depth === 2 || depth === 3) koppen.push({ id, tekst: text.replace(/[*_`]/g, ''), niveau: depth });
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      // Externe links in een nieuw tabblad, zodat je de Studio niet kwijtraakt.
      link({ href, title, tokens }) {
        const extern = /^https?:\/\//.test(href);
        const attrs = `${title ? ` title="${title}"` : ''}${extern ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
        return `<a href="${href}"${attrs}>${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });

  return { html: marked.parse(markdown, { async: false }) as string, koppen };
}

/** Binnen de Studio scrollen naar een anker, zonder dat de router van de Studio de URL overneemt. */
function gaNaar(id: string, gedrag: ScrollBehavior = 'smooth') {
  const doel = document.getElementById(id);
  if (!doel) return false;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doel.scrollIntoView({ behavior: reduce ? 'auto' : gedrag, block: 'start' });
  history.replaceState(history.state, '', `#${id}`);
  return true;
}

function volgAnker(event: MouseEvent<HTMLElement>) {
  const link = (event.target as HTMLElement).closest('a');
  const href = link?.getAttribute('href');
  if (!href?.startsWith('#')) return;
  if (gaNaar(decodeURIComponent(href.slice(1)))) event.preventDefault();
}

function Handleiding({ inhoud, titel, taal }: { inhoud: string; titel: string; taal: Taal }) {
  const { html, koppen } = useMemo(() => verwerk(inhoud), [inhoud]);

  // Direct naar een kopje als de URL er een noemt (bv. /admin/handleiding#beelden).
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) gaNaar(id, 'auto');
  }, []);

  return (
    <Card height="fill" overflow="auto">
      <Opmaak>
        {koppen.length > 1 && (
          <nav aria-label={TEKSTEN[taal].inhoudVan(titel)} onClick={volgAnker}>
            <p>{TEKSTEN[taal].inhoud}</p>
            <ul role="list">
              {koppen.map((k) => (
                <li key={k.id} data-niveau={k.niveau}>
                  <a href={`#${k.id}`}>{k.tekst}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <article onClick={volgAnker} dangerouslySetInnerHTML={{ __html: html }} />
      </Opmaak>
    </Card>
  );
}

// Kleuren uit het Studio-thema (licht en donker), lettertype van de Studio.
const Opmaak = styled.div`
  --tekst: var(--card-fg-color);
  --stil: var(--card-muted-fg-color);
  --lijn: var(--card-border-color);
  --vlak: var(--card-code-bg-color, var(--card-bg2-color));
  --link: var(--card-link-fg-color, var(--card-accent-fg-color));

  display: grid;
  grid-template-columns: minmax(0, 42rem);
  justify-content: center;
  gap: 3rem;
  padding: clamp(1.25rem, 4vw, 3rem);
  color: var(--tekst);
  font-size: 0.9375rem;
  line-height: 1.6;

  @media (min-width: 64rem) {
    grid-template-columns: 14rem minmax(0, 42rem);
  }

  nav {
    display: none;
    position: sticky;
    top: 0;
    align-self: start;
    max-height: 100dvh;
    overflow: auto;
    font-size: 0.8125rem;

    @media (min-width: 64rem) {
      display: block;
    }

    p {
      margin: 0 0 0.75rem;
      color: var(--stil);
      font-weight: 600;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li[data-niveau='3'] {
      padding-inline-start: 0.875rem;
    }

    a {
      display: block;
      padding-block: 0.25rem;
      color: var(--stil);
      text-decoration: none;

      &:hover,
      &:focus-visible {
        color: var(--tekst);
      }
    }
  }

  article {
    min-width: 0;

    > :first-child {
      margin-top: 0;
    }
  }

  h1 {
    margin: 0 0 1rem;
    font-size: 1.75rem;
    line-height: 1.2;
  }

  h2 {
    margin: 2.75rem 0 0.75rem;
    padding-top: 1.75rem;
    border-top: 1px solid var(--lijn);
    font-size: 1.25rem;
    line-height: 1.3;
  }

  h3 {
    margin: 1.75rem 0 0.5rem;
    font-size: 1rem;
  }

  h2,
  h3 {
    scroll-margin-top: 1.5rem;
  }

  p,
  ul,
  ol,
  table {
    margin: 0 0 1rem;
  }

  ul,
  ol {
    padding-inline-start: 1.25rem;
  }

  li + li {
    margin-top: 0.25rem;
  }

  a {
    color: var(--link);
    text-underline-offset: 0.15em;
  }

  a:focus-visible {
    outline: 2px solid var(--link);
    outline-offset: 2px;
    border-radius: 2px;
  }

  hr {
    display: none; /* De koppen hebben al een lijn. */
  }

  code {
    padding: 0.1em 0.35em;
    border-radius: 4px;
    background: var(--vlak);
    font-size: 0.875em;
  }

  table {
    display: block;
    overflow-x: auto;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  th,
  td {
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--lijn);
    text-align: start;
    vertical-align: top;
  }

  th {
    color: var(--stil);
    font-weight: 600;
  }

  blockquote {
    margin: 0 0 1rem;
    padding: 0.75rem 1rem;
    border-inline-start: 3px solid var(--link);
    border-radius: 0 4px 4px 0;
    background: var(--vlak);

    > :last-child {
      margin-bottom: 0;
    }
  }

`;

/** Tabblad Handleiding in de Studio. */
export const handleiding = definePlugin<HandleidingOpties>((opties) => {
  const taal = opties.taal ?? 'nl';
  const titel = opties.titel ?? TEKSTEN[taal].titel;
  const inhoud = [opties.inhoud].flat().join('\n\n');
  const Tool = () => <Handleiding inhoud={inhoud} titel={titel} taal={taal} />;

  return {
    name: 'handleiding',
    tools: [{ name: 'handleiding', title: titel, icon: HandleidingIcoon, component: Tool }],
  };
});
