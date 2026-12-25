# AGENTS.md: narwalcreative.com

Instructies voor AI-agents (Claude Code, Cursor, Codex) en ontwikkelaars die aan dit project werken.
Lees eerst `README.md` voor context en `CHANGELOG.md` voor recente wijzigingen.

## Project
- Klant: Narwal Creative · Bedrijf: MIERAS
- De repo is public: geen persoonsgegevens, SLA, prijzen of klantafspraken in code of docs (zie `~/Code/_standards/GITHUB.md#public-repos`).
- Stack: Astro 7, Tailwind 3 (via `postcss.config.mjs`), Sanity 6 (Studio op `/admin`), Netlify SSR, Node 22 (zie `.nvmrc`)

## Werkwijze
- Werk nooit direct op `main`. Branch vanaf `staging` → PR naar `staging` → deploy preview → merge. Naar `main` alleen gebundelde releases en hotfixes, volgens `~/Code/_standards/DEPLOY.md` (elke productiedeploy kost Netlify-credits).
- Afwijken (gestapelde PR's, PR naar `main`): melden in de chat en bovenaan de PR, met de merge-volgorde.
- Branchnamen: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- Commit nooit `.env`-bestanden of tokens. Nieuwe variabelen: naam toevoegen aan `.env.example` en de README-tabel.
- Variabelen met `PUBLIC_` komen in de browser terecht: nooit voor tokens.

## Documentatie bijhouden (verplicht)
- Elke wijziging die je commit: voeg een regel toe onder `## [Unreleased]` in `CHANGELOG.md`.
- Bij een release (`staging → main`): zet `[Unreleased]` om naar een datumkop.
- Verandert setup, env, stack of deploy? Werk `README.md` bij.

## Conventies
- Moderne CSS: custom properties, OKLCH-kleuren, logical properties, container queries waar zinvol.
- Toegankelijkheid: WCAG 2.2 AA. Semantische HTML, focus-states, `prefers-reduced-motion` respecteren (ook bij GSAP).
- AVG: geen tracking of third-party embeds zonder consent.
- Animaties (GSAP): leg in een comment kort de logica uit (timeline, trigger, cleanup).
- Sanity: content altijd via `loadQuery()`. Site-instellingen, SEO-velden en Visual Editing volgens `~/Code/_standards/SANITY.md`.
- SEO en AI readiness (meta, JSON-LD, sitemap, robots, `llms.txt`) volgens `~/Code/_standards/SEO.md`.

## Projectspecifiek
- Visual Editing volgens `~/Code/_standards/SANITY.md`; content altijd via `loadQuery()` (`src/sanity/lib/load-query.ts`). Sanity-bestanden staan in `src/sanity/lib/`, niet in `src/lib/sanity/`.
- Geen andere manier toevoegen om drafts aan te zetten (query-parameter, header, env-vlag).
- Stega: gebruik de helpers in `src/lib/stega-clean.ts` (`cleanString`, `cleanSize`, …) voor Sanity-strings in logica, classes en URL's.
- Studio op `/admin`, niet `/studio`: de Studio-route gaat vóór `[...uri]` en zou een pagina met slug `studio` blokkeren.
- De preview-cookie is ondertekend met `SANITY_API_READ_TOKEN` (`src/sanity/lib/visual-editing.ts`); nooit terug naar een vaste waarde als `true`.
- `<VisualEditing>` komt uit `src/sanity/components/VisualEditing.tsx`, niet uit `@sanity/astro`: die heeft geen history-adapter, waardoor de Presentation tool na navigatie de verkeerde URL en het verkeerde document toont.
- Transities: laag 3b (Interlude `3f1a9ce`: `curtain-narwal`), volgens `~/Code/_standards/TRANSITIONS.md` §7. `src/lib/interlude/` en `src/components/Interlude.astro` niet aanpassen (`add-interlude.sh` overschrijft ze); instellingen in `src/interlude.config.ts`. Reveals boven de vouw via `whenPageReady()`. Geen eigen timers, `window.__…`-globals, `transition:name` of tweede transitiesysteem toevoegen.
- `<Interlude />` laadt niet in de Presentation tool en de `ClientRouter` staat daar uit via `data-astro-reload` (script in `DefaultLayout.astro`): de router haalt pagina's op via `fetch` en dan valt Visual Editing weg.
- Indexeren hangt af van de host (`src/lib/indexing.ts`): `*.netlify.app` krijgt `noindex`. Niet vervangen door `Disallow` in `robots.txt`.
- Nieuw documenttype met een eigen URL: toevoegen aan `resolveHref()`, `SITEMAP_QUERY` en `LLMS_QUERY`. Noindex staat in `seo.robots.noIndex` (eigen type, `src/sanity/schemaTypes/objects/seoFields.ts`), niet in `seo.noindex`.
- Alles onder `/api/` is een Astro-route (`src/pages/api/`). Geen `/api/*`-rewrite in `netlify.toml` zetten: dan breekt `/api/preview`.
- Nieuwsbrief: `src/components/Newsletter.astro` → `src/pages/api/newsletter.ts` → `src/lib/newsletter.ts` (Mailchimp). Altijd dubbele opt-in (`status: pending`), nooit direct `subscribed`; de melding verraadt niet of een adres al bekend is; geen e-mailadressen loggen.
- Security headers voor pagina's staan in `src/middleware.ts`, niet in `netlify.toml` (die gelden niet voor SSR-antwoorden). Geen `X-Frame-Options`: dan laadt de Presentation tool de site niet meer.
- Consent volgens `~/Code/_standards/CONSENT.md` (`src/lib/consent.ts`): toestemming op de video zelf; een banner alleen bij Google Analytics (Site Settings → Analytics, enige plek voor het ID). Eigen `page_view`-events niet toevoegen: GA4 telt paginawissels zelf. Bij betekeniswijziging van een categorie: `revision` ophogen. Verder thumbnails via `/api/video-thumbnail`. Geen classes op `div[data-service]` zetten: iframemanager verwijdert ze bij elke page swap.
- Nieuwe externe bron (script, iframe, media)? Ook toevoegen aan `src/lib/csp.ts` (nu Report-Only).
- Site Settings is een singleton (`src/sanity/lib/singletons.ts`). Naam, adres, contact en socials staan daar één keer (*General* en *Organisation*) en voeden footer, JSON-LD en `llms.txt`: niet hardcoden en geen tweede veld toevoegen. De layout haalt de instellingen één keer op en geeft ze door als prop.
- Video-uploads: Bunny Stream via een eigen veld (`src/sanity/components/BunnyVideoInput.tsx` → `/api/bunny/videos` → TUS rechtstreeks naar Bunny). Het bestand nooit via onze server sturen en de API-key nooit naar de Studio. Elke `/api/bunny`-route begint met `guard()`. Sanity bewaart alleen het ID; URL's komen uit `getBunnyUrls()` (uitzondering: kaartvideo's, `thumbnail.video`, zijn een gewone mp4-URL).
- `video[data-hls]` (`src/lib/hls-video.ts`) gebruikt `data-autoplay`, niet `autoplay`: het script in `DefaultLayout.astro` herlaadt autoplay-video's en breekt dan hls.js. Geen nieuwe video's in Sanity (`videoFile` is legacy).
- Stille loops zonder bediening: `data-loop-video` (`src/lib/loop-videos.ts`), geen `autoplay`: anders draaien ze buiten beeld door en hapert het scrollen in Safari.
- Lenis: `smoothWheel` staat uit in WebKit (`src/lib/lenis.ts`); niet weer aanzetten zonder test in Safari.
- Handleiding voor de redactie: `docs/handleiding.md` (Engels, tabblad *Manual* in de Studio). Wijzig je het model of de Studio, werk hem dan in dezelfde PR bij. Openbaar leesbaar: geen geheimen. `src/sanity/handleiding/` niet aanpassen (`add-handleiding.sh` overschrijft het).
- Tickets: tabblad *Tickets* in de Studio, volgens `~/Code/_standards/TICKETS.md`. Alleen zichtbaar als `PUBLIC_TICKETS_API` is ingevuld. Tickets hebben bewust een punt in de ID (`ticket.<uuid>`) en staan niet in het schema. `src/sanity/tickets/` niet aanpassen (`add-tickets.sh studio . src/sanity/tickets` overschrijft het).
- Footerkolommen: Site Settings → Footer → *Columns* (`src/sanity/schemaTypes/objects/footerColumns.ts`, weergave in `SiteFooter.astro`) bepaalt alleen titel en volgorde; de gegevens blijven in *Organisation*. Nieuw kolomtype: ook in `SanityFooterColumn` en `hasContent()`.
- Gedempte tekst: `--text-soft`, `--text-muted` of (in de footer) `--footer-muted`, geen `opacity`. `opacity` alleen voor animaties, uitgeschakelde of gedimde filteropties en tekst over beeld.
- Expertises (Branding, Campaigns, Experiences) staan vast in `src/lib/expertise.ts`: opties in Sanity, filter op Work en tags op Home en Work. Services alleen op de Services-pagina en de casepagina.
