# Narwal Creative - Astro + Sanity CMS

Modern, toegankelijke website gebouwd met [Astro](https://astro.build) en [Sanity CMS](https://www.sanity.io). Dit project combineert server-side rendering op Netlify met een flexibel headless CMS voor optimale performance en content management.

## ✨ Features

### 🎨 Content Management

- **Sanity CMS** integratie voor headless content management
- **11 verschillende content blocks**: Text, Image, Video, Columns, Services, Team, Testimonials, Clients, Color blocks, Embed en Text Grid
- **Dynamische pagina types**: Homepage, Work Overview, Project Detail, en reguliere pagina's
- **Portable Text** rendering voor rijke content formatting
- **Sanity Studio** voor content editors

### 🎬 Media & Embedding

- **YouTube/Vimeo-embeds na toestemming**: de vraag staat op de video zelf (`src/lib/consent.ts`)
- **Statistiek**: dienst en ID in Site Settings → Analytics. Alleen Google Analytics toont een cookiebanner; met een Google Ads-ID erbij krijgt die een aparte keuze voor advertenties
- **MP4 upload** ondersteuning voor directe video hosting
- **Custom poster images** voor alle video types
- **Responsive image handling** met Sanity CDN optimalisatie

### 🎯 Design & Layout

- **Breakout Grid System** met 5 niveau's (full, page, feature, popout, content)
- **Dark Mode** met localStorage persistentie
- **View Transitions** voor smooth page navigatie
- **Responsive typography** met Utopia type scale
- **SCSS modules** voor gestructureerde styling

### 🚀 Performance

- Server-side rendering met Astro (`output: 'server'`) op Netlify
- Optimized image delivery via Sanity CDN
- Code splitting en lazy loading
- Netlify deployment ready

## ♿ (Accessibility) Features

- Astro 7
- Tailwind CSS support
- Prettier integration with `prettier-plugin-astro` and `prettier-plugin-tailwind`
- ESLint integration with strict accessibility settings for `eslint-plugin-jsx-a11y`
- Excellent Lighthouse/PageSpeed scores
- Accessible landmarks such as `header`, `main`, `footer`, `section` and `nav`
- Outline focus indicator which works on dark and light backgrounds
- Several `aria` attributes which provide a better experience for screen reader users
- `[...page].astro` and `[post].astro` demonstrate the use of dynamic routes and provide a basic blog with breadcrumbs and pagination
- `404.astro` provides a custom 404 error page which you can adjust to your needs
- `Header.astro` component included in the `DefaultLayout.astro` layout
- `Footer.astro` component included in the `DefaultLayout.astro` layout
- `SkipLinks.astro` component to skip to either the main menu or the main content
- `Navigation.astro` component with keyboard accessible (dropdown) navigation (arrow keys, escape key)
- `ResponsiveToggle.astro` component with an accessible responsive toggle button for the mobile navigation
- `DarkMode.astro` component toggle with accessible button and a user system preferred color scheme setting
- `SiteMeta.astro` SEO component for setting custom meta data on different pages
- `.sr-only` utility class for screen reader only text content (hides text visually)
- `prefers-reduced-motion` disables animations for users that have this preference turned on
- Ships with many components such as Accordions, Breadcrumbs, Modals, Pagination [and many more](https://accessible-astro.dev/accessible-components)
- A collection of utility classes such as breakpoints, button classes, font settings, resets and outlines in `src/assets/scss/base`
- View Transitions (⚠️ see [astro-docs](https://docs.astro.build/en/guides/view-transitions/#accessibility) for accessibility considerations)

## 🚀 Getting started

### 1. Clone de repository

```bash
git clone https://github.com/mieras/narwalcreative.com.git
cd narwalcreative.com
```

### 2. Installeer dependencies

```bash
npm install
```

### 3. Sanity CMS Setup

1. **Maak een Sanity project aan** op [sanity.io](https://www.sanity.io)
2. **Kopieer `.env.example` naar `.env`** en vul de waarden in:
   ```bash
   cp .env.example .env
   ```
3. **Vul je Sanity credentials in** in `.env`:
   - `PUBLIC_SANITY_PROJECT_ID`: Je Sanity Project ID (vind je in [Sanity Manage](https://www.sanity.io/manage))
   - `PUBLIC_SANITY_DATASET`: Meestal `"production"` of `"development"`
   - `PUBLIC_SANITY_API_VERSION`: API versie (standaard: `"2025-01-28"`)
   - `PUBLIC_TICKETS_API`: adres van de tickets-function; leeg = geen tabblad *Tickets* in de Studio (`~/Code/_standards/TICKETS.md` §4)
   - `SANITY_API_READ_TOKEN`: server-only read token (rol Viewer), alleen nodig voor Visual Editing. Zonder token werkt de site gewoon, alleen de preview niet.
   - `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_CDN_HOSTNAME`, `BUNNY_STREAM_API_KEY`: server-only, voor video-uploads (Bunny → Stream → library → API). Ook `SANITY_API_READ_TOKEN` is daarvoor nodig.

4. **Vul je Mailchimp credentials in** in `.env`:
   - `MAILCHIMP_API_KEY`: Je Mailchimp API key (vind je in Account → Extras → API keys)
   - `MAILCHIMP_LIST_ID`: Je Mailchimp Audience/List ID (vind je in Audience → Settings → Audience name and defaults → Audience ID)

   Nieuwe inschrijvingen krijgen eerst een bevestigingsmail (dubbele opt-in) en staan tot de klik als *Pending* in Mailchimp. De tekst van die mail pas je in Mailchimp aan bij de *opt-in confirmation email*. Let op: ook lokaal schrijf je in op de echte lijst.


**Tip – Afbeeldingen:** Upload afbeeldingen bij voorkeur in hoge resolutie (bijv. 1920px breed of groter voor full-width). De site optimaliseert ze automatisch via Astro Image (responsive srcset, AVIF).

### 6. Start de development server

```bash
npm run dev
```

De website draait nu op `http://localhost:4321`

### 7. Sanity Studio

De Studio is ingebouwd in de site en draait op `/admin` (lokaal `http://localhost:4321/admin`, online `https://narwalcreative.netlify.app/admin`).

## 📦 Beschikbare commando's

| Command           | Action                                      |
| :---------------- | :------------------------------------------ |
| `npm install`     | Installeert dependencies                    |
| `npm run dev`     | Start lokale dev server op `localhost:4321` |
| `npm run build`   | Bouwt productie site naar `./dist/`         |
| `npm run preview` | Preview je build lokaal, voor deployen      |
| `npm run format`  | Format alle bestanden met Prettier          |

### Oude Sanity-video's omzetten naar Bunny

`scripts/migrate-videos-to-bunny.mjs`. Zonder `--write` verandert er niets.

1. `node scripts/migrate-videos-to-bunny.mjs copy --write`: Bunny haalt de video's op bij Sanity. Volg de verwerking met `status`.
2. Zet de code met Bunny-ondersteuning live; `convert` weigert als de live site Bunny nog niet kent.
3. `convert` toont wat er wijzigt, `convert --write` voert het uit en maakt eerst een back-up in `.bunny-migration/` (niet in git: bevat concepten). Vraagt een Sanity-token met rol Editor als `SANITY_API_TOKEN`; trek die daarna weer in.
4. Terug: `revert <back-upbestand> --write`. De bestanden in Sanity blijven staan. Kan niet meer na stap 5.
5. `cleanup` toont welke bestanden uit Sanity weg kunnen: alleen video's waarvan het origineel in Bunny exact gelijk is en die nergens meer worden gebruikt. `cleanup --write` wist ze **definitief**; vraagt dezelfde token.

## 📐 Content Blocks

Het project bevat 11 verschillende content blocks die je in Sanity Studio kunt gebruiken:

| Block                | Beschrijving                                         |
| -------------------- | ---------------------------------------------------- |
| **TextBlock**        | Rijke tekst content met Portable Text                |
| **ImageBlock**       | Afbeeldingen met optionele captions en sizing        |
| **VideoBlock**       | YouTube/Vimeo embeds (na toestemming) of MP4 uploads |
| **ColumnsBlock**     | 2-4 kolommen met geneste content blocks              |
| **ServicesBlock**    | Service overzicht met optionele beschrijvingen       |
| **TeamBlock**        | Team member presentatie                              |
| **TestimonialBlock** | Klant testimonials met foto's                        |
| **ClientsBlock**     | Client logos overzicht                               |
| **ColorBlock**       | Volledige breedte kleur blokken                      |
| **EmbedBlock**       | YouTube/Vimeo via embedcode of URL (na toestemming)  |
| **TextGridBlock**    | Grid layout voor tekst content                       |

Alle blocks ondersteunen verschillende size opties (content, popout, feature, page, full) voor flexibele layout controle.

## 🎨 Layout System

Het project gebruikt een **Breakout Grid System** met 5 niveau's:

- **full**: Volledige viewport breedte
- **page**: Max breedte met consistente padding
- **feature**: Breed content gebied
- **popout**: Medium content gebied
- **content**: Standaard leesbare breedte

Blocks kunnen deze sizes gebruiken voor responsieve, flexibele layouts.

## 🔄 Navigatie & Page Transitions

Elke interne link loopt via **Astro's `ClientRouter`** (`src/components/SiteMeta.astro`) met daarop [Interlude](https://github.com/codrops/interlude) (MIT, commit `3f1a9ce`): een vlak schuift over de pagina, daaronder wisselt de inhoud, en het vlak schuift weer weg. Bij terug loopt alles andersom. Volgens `~/Code/_standards/TRANSITIONS.md` §7.

**Belangrijkste onderdelen:**

| Onderdeel | Bestand | Rol |
| --- | --- | --- |
| Router | `src/components/SiteMeta.astro` | `<ClientRouter fallback="swap" />`, site-wide via `DefaultLayout.astro` |
| Prefetch | `astro.config.mjs` | `viewport`-strategie: links prefetchen zodra ze in beeld scrollen, zodat swaps meestal instant aanvoelen |
| Transitie | `src/transitions/curtain-narwal.ts` | Duur, easing en beweging. Menu, inhoud en footer drijven mee. Kleur: `--interlude-color` in `DefaultLayout.astro` |
| Engine + laag | `src/lib/interlude/`, `src/components/Interlude.astro` | Niet aanpassen: `_standards/scripts/add-interlude.sh` overschrijft ze. Instellingen in `src/interlude.config.ts` |
| Intro (eerste load) | `src/components/Intro.astro` | 1× per sessie, ±1,2 s, puur CSS. Zonder JS, bij reduced motion en in de Presentation tool geen intro. Vuurt `intro:leave` als de overlay begint te faden |
| Thema | `src/components/ThemeScript.astro` + `src/components/DarkMode.astro` | Zet `data-theme` vóór de eerste paint en opnieuw op `astro:after-swap` |
| Smooth scroll | `src/lib/lenis.ts` | Eén Lenis-instantie; `stop()` op `interlude:leave`, `start()` op `interlude:idle` |
| Content reveal | `src/lib/reveal-on-view.ts` + `global.css` (`.fade-on-view`, `.stagger-on-view-item`, `.reveal-on-view`) | IntersectionObserver-gedreven fade/slide-in. Wat bij binnenkomst al in beeld is, onthult via `whenPageReady()` (`src/lib/gsap-inview.ts`): na `interlude:enter` of `intro:leave` |
| Project thumbs | `src/components/ProjectCard.astro` (`data-reveal-children`) | Gebruikt hetzelfde reveal-systeem als hierboven |

**Volgorde bij een klik:** `interlude:leave` (Lenis stopt, vlak schuift dicht, pagina wordt opgehaald) → `interlude:covered` → DOM-swap → `interlude:enter` (vlak schuift weg, content boven de vouw onthult) → `interlude:idle` (Lenis start).

**Toegankelijkheid:** bij `prefers-reduced-motion: reduce` wisselt de pagina direct, zonder vlak. Tijdens de transitie is de pagina `inert`; daarna gaat de focus naar `<main>`. De route-announcer van `ClientRouter` blijft werken.

## ✏️ Visual Editing (live preview)

Volgens de standaard in `~/Code/_standards/SANITY.md`. In de Studio (`/admin`) toont de **Presentation tool** de site met drafts en klikbare overlays; bezoekers zien altijd de gepubliceerde content.

1. De Presentation tool roept `/api/preview` aan met een tijdelijk secret. Dat endpoint valideert het secret met `SANITY_API_READ_TOKEN` en zet de cookie `sanity-preview`.
2. `src/middleware.ts` zet Visual Editing alleen aan als die cookie er is én de request uit een iframe komt (`Sec-Fetch-Dest: iframe`). In een gewone tab zie je dus de live site.
3. `loadQuery()` (`src/sanity/lib/load-query.ts`) haalt dan drafts op (perspective `drafts`) met token en stega; `DefaultLayout.astro` laadt `<VisualEditing>`.

De cookie is ondertekend met `SANITY_API_READ_TOKEN` en verloopt na 12 uur. In de preview staan de page transitions uit: elke klik is een volledige page load, anders valt Visual Editing weg.

Er is geen `?preview=true` of env-vlag meer om drafts aan te zetten. Haal content altijd op via `loadQuery()`, en gebruik `stegaClean()` (`src/lib/stega-clean.ts`) voor Sanity-strings in logica, classes, URL's of de `<head>`.

Lokaal testen (`npm run dev`):

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4321/api/preview   # 401 zonder secret
curl -s -H "Cookie: sanity-preview=true" -H "Sec-Fetch-Dest: iframe" http://localhost:4321/ | grep -c astro-island   # 0: nagemaakte cookie werkt niet
```

## 🔎 SEO en AI readiness

Volgens de standaard in `~/Code/_standards/SEO.md`.

| Onderdeel | Bestand |
| --- | --- |
| Titel, beschrijving, canonical, Open Graph, JSON-LD | `src/components/SiteMeta.astro` + `src/lib/seo-helpers.ts` |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt` | `src/pages/*.ts`, queries in `src/sanity/lib/queries.ts` |
| 404 | `src/pages/404.astro`; `[...uri].astro` stuurt onbekende URL's hierheen met `Astro.rewrite` |
| Niet indexeren op netlify.app | `src/lib/indexing.ts` + `src/middleware.ts` |

**Fallbacks per veld:** SEO-velden van het document → inhoud van het document (titel, intro, hero-beeld) → Site Settings.

**AI:** in Site Settings → AI staan `llmsIntro` (tekst bovenaan `/llms.txt`) en `allowAiTraining`. Alleen als die uit staat, blokkeert `/robots.txt` de trainingscrawlers uit `src/lib/robots.ts`; AI-zoekmachines blijven altijd toegestaan. Controleer die lijst eens per halfjaar.

**netlify.app blijft uit de index.** Op elke host die eindigt op `.netlify.app` stuurt de middleware `X-Robots-Tag: noindex` mee en zet `SiteMeta` dezelfde waarde in de meta-tag. De check kijkt naar de host van het verzoek, dus op narwalcreative.com staat indexeren vanzelf aan. `robots.txt` blokkeert netlify.app bewust niet: een geblokkeerde crawler ziet de `noindex` niet.

**Bij livegang op narwalcreative.com:**

1. `site` in `astro.config.mjs` omzetten naar `https://narwalcreative.com` (canonical, sitemap, `llms.txt` en JSON-LD volgen vanzelf). Afwijking van de standaard: tot die tijd staat `site` op netlify.app, omdat op het domein nog de oude site draait.
2. `SITE_URL` in `sanity.config.ts` omzetten en de Studio opnieuw deployen.
3. Echte adres- en contactgegevens invullen in Site Settings → Organisation.
4. Vimeo-mp4's ("Direct URL", carrousel, projectkaarten) laden vóór toestemming en zetten de cookie `__cf_bm`. Voorlopig bewust zo gelaten (december 2026); noem Vimeo in de privacyverklaring.
5. Privacyverklaring plaatsen vóór Google Analytics aan gaat (inhoud: `_standards/CONSENT.md` §5).
6. Redirects voor de oude URL's `/contact/` en `/2026/`.
7. Controleren: `curl -sI https://narwalcreative.com/ | grep -i x-robots-tag` geeft niets terug.
8. Sitemap indienen in Google Search Console en Bing Webmaster Tools.

## 🛠️ Tech Stack

- **Framework**: [Astro](https://astro.build) 7.5
- **CMS**: [Sanity](https://www.sanity.io) 6.28
- **Styling**: SCSS + Tailwind CSS
- **Type Safety**: TypeScript
- **Image Optimization**: @sanity/image-url
- **Video Embeds**: @orestbida/iframemanager + vanilla-cookieconsent
- **Navigatie**: Astro `ClientRouter` (View Transitions API) — zie [Navigatie & Page Transitions](#-navigatie--page-transitions)
- **Animaties**: `motion` (filter-interacties) + CSS/IntersectionObserver reveal-systeem (scroll- en page-reveals)
- **Deployment**: Netlify

## 🔐 Security

**BELANGRIJK**:

- ⚠️ Commit **NOOIT** je `.env` bestanden
- 📝 `.env.example` is een template - kopieer en vul in met je eigen credentials
- 🔄 Rotate tokens regelmatig, vooral na repository migraties
- 🔒 Alle gevoelige data is uit git history verwijderd

## 📁 Project Structuur

```
narwal-astro-sanity/
├── src/
│   ├── components/
│   │   ├── blocks/          # Content block components
│   │   ├── templates/        # Page templates
│   │   └── ...               # Overige components
│   ├── layouts/              # Astro layouts
│   ├── pages/                # Route pages
│   ├── sanity/               # Sanity configuratie
│   └── assets/               # Styles en assets
├── studio/                   # Sanity Studio
│   ├── schemas/              # Sanity schemas
│   └── sanity.config.ts
└── public/                   # Static assets
```

## 🚢 Deployment

### Branches

| Branch | Deploy | URL |
|---|---|---|
| `main` | Productie | https://narwalcreative.netlify.app |
| `staging` | Branch deploy (goedgekeurde features, nog niet live) | https://staging--narwalcreative.netlify.app |
| PR's | Deploy preview | link in de PR |

Features gaan via een PR naar `staging`. Naar `main` alleen gebundelde releases (PR `staging → main`) en hotfixes. Commits met alleen documentatie (`*.md`, `.github/`) starten geen build. Zie `~/Code/_standards/DEPLOY.md`.

### Netlify

Het project is geconfigureerd voor Netlify deployment:

1. **Environment Variables** instellen in Netlify dashboard:
   - `PUBLIC_SANITY_PROJECT_ID`
   - `PUBLIC_SANITY_DATASET`
   - `PUBLIC_SANITY_API_VERSION`
   - `PUBLIC_TICKETS_API` (alleen Production en Branch deploys)
   - `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_CDN_HOSTNAME`, `BUNNY_STREAM_API_KEY` (de laatste als Secret; zelfde contexts als hieronder)
   - `SANITY_API_READ_TOKEN` (Secret; contexts Production, Deploy previews én Branch deploys, anders faalt de preview)
   - `MAILCHIMP_API_KEY` (markeer als "Secret" voor beveiliging)
   - `MAILCHIMP_LIST_ID`

2. **Build settings**:
   - Build command: `npm run build`
   - Publish directory: `dist`

### Andere platforms

Het project draait als SSR-site met `@astrojs/netlify`. Een andere host (Vercel, Cloudflare) vraagt een andere Astro-adapter.

## 📚 Resources

- [Astro Documentation](https://docs.astro.build)
- [Sanity Documentation](https://www.sanity.io/docs)
- [Sanity Studio Guide](https://www.sanity.io/docs/structure-builder-introduction)
