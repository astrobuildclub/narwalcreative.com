# Changelog

Alle noemenswaardige wijzigingen aan dit project. Nieuwste bovenaan.
Format gebaseerd op [Keep a Changelog](https://keepachangelog.com/nl/1.1.0/).

Categorieën: **Toegevoegd**, **Gewijzigd**, **Opgelost**, **Verwijderd**, **Beveiliging**, **Onderhoud**.

Eerdere wijzigingen (vóór oktober 2026) staan alleen in de git-geschiedenis.

## [Unreleased]

### Toegevoegd
- Studio: tabblad *Tickets* om een bug, wens of vraag te melden en de status en reacties te volgen (`_standards/TICKETS.md`). Alleen zichtbaar als `PUBLIC_TICKETS_API` is ingevuld
- Handleiding: uitleg *Reporting something* in het algemene deel

### Opgelost
- Homepage-carrousel: een klik met een kleine muisbeweging opent nu meteen de case; Swiper zag dat als slepen en blokkeerde de link
- Homepage-carrousel: na een klik tijdens een slidewissel bleef de nieuwe slide soms seconden lang onklikbaar

## [2026-12-23]

### Toegevoegd
- Footer: vermelding `website by mieras.xyz`
- Gallery Block: naast afbeeldingen nu ook video's (Bunny Stream), als stille loop in het formaat van de galerij
- `scripts/case-media-to-bunny.mjs`: zet losse mp4-links en zware GIF's op zes casepagina's om naar Bunny Stream, met back-up en `revert`; zonder `--write` verandert er niets
- Studio: tabblad *Media* (`sanity-plugin-media` 7) om afbeeldingen en bestanden te bekijken, zoeken, taggen en wissen; ook als keuze bij afbeeldingsvelden. Wissen is definitief, zie de handleiding. Bunny-video's staan er niet in
- `scripts/migrate-videos-to-bunny.mjs cleanup`: wist Sanity-video's die exact gelijk in Bunny staan en nergens meer worden gebruikt; zonder `--write` verandert er niets

### Gewijzigd
- Studio: SEO-velden zijn eigen velden in plaats van `sanity-plugin-seofields` (`src/sanity/schemaTypes/objects/seoFields.ts`): titel, beschrijving, deelafbeelding en verbergen voor zoekmachines. Veldnamen en data blijven gelijk; ingevulde keywords, canonical en teksten voor Open Graph en X blijven werken, zijn alleen zichtbaar als ze gevuld zijn en kunnen worden leeggemaakt. Het SEO-voorbeeld vervalt.
- Site Settings: uitleg bij *Site Description* en *Default SEO* over welke tekst en afbeelding gelden als een pagina zelf niets heeft
- Projects en casepagina delen vanaf 1024px één grid (12 kolommen, `--grid-gutter`): de filters, Description, Industry, Services en Credits beginnen op de derde kolom van de projectkaarten, Info gelijk met Title. De kaarten op Projects gebruiken dezelfde tussenruimte. Credits staat daar onder Services in plaats van in een eigen kolom
- Address Block: tekst in dezelfde stijl als de omschrijvingen in het Text Grid Block, met minder witruimte en links van minstens 24px hoog

### Opgelost
- Haperend scrollen in Safari: het scrollwiel is daar van de browser zelf in plaats van Lenis (`src/lib/lenis.ts`). In andere browsers blijft de smooth scroll
- Stille loops in de carrousel, projectkaarten, Next Project en Video Blocks zonder bediening spelen alleen in beeld (`src/lib/loop-videos.ts`); voorheen draaiden ze op de homepage alle tien tegelijk door. In de carrousel speelt alleen de actieve slide
- Projectkaarten laden afbeeldingen op de breedte van de kaart in plaats van het scherm, en de poster niet meer dubbel en vooraf
- Video Block met een directe link: links met `&amp;` in plaats van `&` (gekopieerd uit een embedcode) laden nu ook, o.a. op Make it tiny. Make it matter.

### Onderhoud
- Project verhuisd van All This naar MIERAS: repo-link, bedrijf en contact in de handleiding aangepast
- Netlify-build draait nu `npm ci && npm run build`, zodat er geen oude packages uit de cache meekomen
- `package-lock.json`: ontbrekende regel toegevoegd, `npm ci` faalde met de npm-versie van Netlify (npm 10)
- De vijf bestaande typefouten opgelost (`Hero`, `ProjectFooter`, `ProjectList`): `npx astro check` is nu schoon, dus een nieuwe fout valt meteen op
- Sanity 4.22 → 6.28, met `@sanity/client` 8, `@sanity/ui` 4, `@sanity/icons` 5 (import per icoon), `@sanity/astro` 4, `@sanity/visual-editing` 6, `sanity-plugin-link-field` 3 en `@sanity/orderable-document-list` 3. `npm audit` van 40 naar 34 meldingen (high van 9 naar 3). Merkbaar in de Studio: rechte aanhalingstekens worden tijdens het typen gekruld en zoekresultaten kunnen anders sorteren.
- Linkvelden: de keuze staat vast op intern, extern, e-mail en telefoon, zoals het was. Versie 3 van de plugin kent meer types, maar de site toont die niet.
- Sanity blijft voorlopig op 6: versie 7 is van december 2026 en levert nog geen extra beveiligingswinst op. De plugins ondersteunen 7 al.
- Ongebruikte packages verwijderd: `@sanity/codegen` en `@sanity/vision`.

## [2026-12-22]

### Toegevoegd
- Video Block: *Upload* gaat naar Bunny Stream in plaats van Sanity, ook door te slepen. Bezoekers krijgen de kwaliteit die past bij scherm en verbinding (HLS, `src/lib/hls-video.ts`); video's starten direct in de kwaliteit die bij de speler past, laden pas vlak voor ze in beeld komen en pauzeren daarbuiten. De oude upload heet *Upload (legacy)* en is alleen-lezen; bestaande video's blijven werken. Nieuwe variabelen: `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_CDN_HOSTNAME`, `BUNNY_STREAM_API_KEY`
- Video Block: *Choose existing* kiest een video die al in Bunny staat
- `scripts/migrate-videos-to-bunny.mjs`: zet oude Sanity-video's om naar Bunny Stream (kopiëren, omzetten, terugzetten); zonder `--write` verandert er niets
- Paginatype *Terms & Conditions*: voorwaarden als leesbare tekst met automatische nummering en de pdf als download. De footer linkt naar deze pagina zodra die er is, anders naar de pdf. Text Block kent nu ook H2
- Address Block: adres, routelink, e-mail en telefoon uit Site Settings → Organisation, met een foto (4:3) ernaast
- Footer: logokolom (Site Settings → Footer → Logos), in de tekstkleur van de footer
- Expertise per project (Branding, Campaigns, Experiences): filter op Work en klikbare tags op Home en Work, in plaats van services. Services staan alleen nog op de Services-pagina en onder de case
- Footer: kolommen zelf toevoegen, verwijderen, hernoemen en verslepen (Site Settings → Footer → Columns), met een vrije kolom voor tekst en links. Vervangt het veld *Newsletter title*
- Studio: tabblad *Manual* met de handleiding voor de redactie (`docs/handleiding.md` en `docs/handleiding-general.md`), volgens `_standards/SANITY.md` §7
- Site Settings → Analytics: optioneel Google Ads-ID (`AW-…`) naast Google Analytics. De cookiebanner krijgt dan een aparte keuze *Advertising* en vraagt iedereen opnieuw. Via Consent Mode krijgt Google de keuze door; zonder toestemming voor advertenties staan die signalen op `denied`.
- SEO-basis volgens `_standards/SEO.md`: `/robots.txt`, `/sitemap.xml`, `/llms.txt` en JSON-LD (Organization, WebSite en CreativeWork per project). Voorbeeldgegevens uit de footer (adres, e-mail, telefoon) blijven uit JSON-LD en `llms.txt`.
- Site Settings → AI: `allowAiTraining` (uit = trainingscrawlers geblokkeerd in `/robots.txt`, AI-zoekmachines blijven toegestaan; leeg telt als aan) en `llmsIntro` (tekst bovenaan `/llms.txt`, terugval: sitebeschrijving).
- `*.netlify.app` wordt niet meer geïndexeerd: `X-Robots-Tag: noindex` en een meta-tag op basis van de host (`src/lib/indexing.ts`). Op narwalcreative.com staat indexeren vanzelf aan.
- `public/apple-touch-icon.png`.
- Site Settings → Analytics: keuze tussen geen, Umami, Plausible en Google Analytics (`src/lib/analytics.ts`). Google Analytics zet de cookiebanner aan en laadt pas na "Accept"; intrekken wist de `_ga`-cookies. Zonder geldig `G-`-ID, in dev en in de Presentation tool gebeurt er niets. Oude cookiekeuzes gelden niet voor Google.
- `/api/video-thumbnail/[service]/[id]`: thumbnails van YouTube en Vimeo via onze eigen server.

### Gewijzigd
- Inhoud, navigatie en footer zijn maximaal 1728px breed (`--page-max` in `default.css`); schermvullend beeld en achtergronden lopen door
- Tags: meer ruimte ertussen en onder de projecttitel, gevulde tag met meer contrast (16% in plaats van 5%) en donkerder tekst
- Footer: nieuwsbrief op een eigen rij onder de kolommen, invulvelden met één lijn van 1 px in elke staat, kop met gelijke ruimte boven en onder
- Donker thema: achtergrond `#1b1b1b` in plaats van `#0c0c0c`, ook in de cookiemelding en de carousel
- Home: introtitel groter, in de volle tekstkleur en de enige H1. Slides met een link zijn helemaal klikbaar, met een streep onder de titel bij hover en focus
- Footer: kolomtekst minimaal 16 px, onderste regel en privacyregel minimaal 14 px
- Footerkolommen: grotere tekst (`--fs--1`), zelfde stijl als de omschrijvingen in de blokken
- Gedempte tekst gebruikt dekkende grijstinten (`--text-soft`, `--text-muted`, `--footer-muted`) in plaats van `opacity`; labels die te licht waren voor WCAG AA zijn donkerder
- Paginatransities met Interlude (`curtain-narwal`): een vlak schuift over de pagina, menu en footer drijven mee, terug speelt andersom. Vervangt de crossfade en de voortgangsbalk (`PageProgress`, `page-transitions.ts`)
- Astro 5 → 7 (Vite 8, `@astrojs/netlify` 8, `@astrojs/react` 7, `@sanity/astro` 3.6). Tailwind 3 loopt via `postcss.config.mjs`, omdat `@astrojs/tailwind` Astro 6 en hoger niet ondersteunt. `SANITY_API_READ_TOKEN` wordt met `getSecret()` gelezen, zodat de waarde niet in de serverbuild komt
- Footer volledig uit Site Settings: naam, adres, contact, KvK, btw en socials staan nog op één plek (*Organisation*) en voeden ook JSON-LD en `/llms.txt`. Kop en nieuwsbrieftitel zijn bewerkbaar en lege onderdelen vallen weg. Dubbele velden `url` en `openGraphSiteName` verwijderd.
- Studio: Site Settings is een singleton en opent direct. Volgorde: Projects en Pages, de overige types, dan Site Settings, gescheiden door lijnen. Projects heeft een mapicoon.
- Nieuwsbrief met dubbele opt-in: Mailchimp stuurt eerst een bevestigingsmail. De Netlify function is vervangen door de Astro-route `src/pages/api/newsletter.ts`, die ook in `astro dev` werkt. Formulier toegankelijker (zichtbare focus, voorgelezen meldingen) en met uitleg over het gebruik van gegevens.
- Cookies en video's volgens `_standards/CONSENT.md` (`src/lib/consent.ts`): toestemming op de video zelf in plaats van via een banner ("Load video" / "Always allow"), intrekken via "Cookie Preferences" in de footer. De categorie Advertising is weg. Teksten alleen in het Engels.
- Embed Block toont alleen nog YouTube en Vimeo, na toestemming. Geplakte code wordt nooit meer rechtstreeks geplaatst.
- cookieconsent en iframemanager komen gebundeld uit npm in plaats van uit `public/` en cdn.jsdelivr.net.
- Vimeo-embeds: `dnt=1` en `muted=1` (was `mute=1`, dat kent Vimeo niet). YouTube-embeds herhalen nu ook echt (`playlist`).
- Deploy-workflow volgens `_standards/DEPLOY.md`: features via PR naar `staging` (branch deploy op `staging--narwalcreative.netlify.app`), gebundelde releases naar `main`. Branch protection op `staging`.
- `netlify.toml`: geen build bij commits met alleen documentatie. Met twee vergelijkingen, zodat een merge naar `staging` of `main` niet ten onrechte wordt overgeslagen.
- GitHub: `staging` is de standaardbranch, `main` is ook beschermd en branches worden na een merge automatisch verwijderd.
- `AGENTS.md`: regel over de public repo, afwijken van de flow melden; SLA-regel verwijderd.
- Paginatransities volgens `_standards/TRANSITIONS.md`: één CSS-crossfade, voortgangsbalk `PageProgress` + `src/lib/page-transitions.ts` (met fixes voor de swap van `<html>`-attributen, een late eerste `page-load` en dubbelklikken). Reveals boven de vouw starten op `page:transition-end` in plaats van de reveal-gate.
- SEO-fallbacks werken per veld: SEO-velden → inhoud van het document → Site Settings. Titels krijgen `| Narwal Creative`, projecten gebruiken hun eigen intro en beeld. De deelafbeelding is altijd een JPG van 1200×630.
- Eerste-load-preloader vervangen door `Intro.astro` volgens §5: 1× per sessie, ±1,2 s, puur CSS, niet bij reduced motion of in de Presentation tool, wacht niet op afbeeldingen.
- Thema bij navigatie via `ThemeScript.astro` (`astro:after-swap`) in plaats van de `before-swap`-hack.
- Lenis wordt één keer aangemaakt en rond navigaties gestopt/gestart in plaats van steeds opnieuw opgebouwd.
- Reveal-scripts uit `DefaultLayout.astro` samengevoegd in `src/lib/reveal-on-view.ts`.

### Opgelost
- Projectpagina's: industrie en services onderaan vallen op mobiel en tablet niet meer buiten beeld
- Projectkaarten met video: geen gekleurd lijntje van de poster meer langs de rand
- Footerkop verschijnt zodra hij vrijkomt in plaats van pas in de laatste 10% van de scroll; op Projects bleef het vlak daardoor leeg
- Footer: de themaknop viel op desktop over "Terms & Conditions", en zonder PDF stond daar een dode link.
- Nieuwsbrief: inschrijven werkte niet meer na navigeren binnen de site, omdat het script maar één keer koppelde.
- Thumbnails van YouTube en Vimeo werden vóór toestemming rechtstreeks bij die diensten opgehaald.
- "Cookie Preferences" deed niets meer na openen en daarna navigeren, en een open banner verdwijnt nu niet meer bij een paginawissel.
- Pagina's zonder SEO-velden (o.a. About, Services, Projects) hadden allemaal de titel "Narwal Creative".
- Canonical en `og:url` bevatten een dubbele slash (`netlify.app//about/`); `/home` heeft nu `/` als canonical.
- 404-pagina: Engels, in de layout, met `noindex` en zonder dubbele `<main>`. Onbekende URL's gebruiken dezelfde `src/pages/404.astro`.
- Restanten van het starterthema: fallback-URL `accessible-astro.dev`, author "AstroBuildClub™" en de beschrijving "Our amazing studio from Rotterdam".

### Verwijderd
- `public/js/preloader.js`, `public/css/preloader.css`, `src/components/Preloader.astro`, `docs/preloader-blueprint.md`.
- Blur/grayscale-filter tijdens navigatie (`nav-transition-active`) en de Safari-UA-sniff (`is-safari`).
- Reveal-gate (`window.__navRevealGateOpen`, `window.__deferReveal`, safety-timer) en het event `preloader:nav-complete`.

### Beveiliging
- Nieuwsbrief: alleen verzoeken vanaf de eigen site, een honeypot tegen bots, en geen melding meer of een adres al op de lijst staat.
- Content-Security-Policy in Report-Only op alle pagina's behalve `/admin` (`src/lib/csp.ts`). Blokkeert nog niets.
- Security headers op alle pagina's (`src/middleware.ts`): `X-Content-Type-Options`, `Referrer-Policy` en `Permissions-Policy`.

### Opgelost
- Homepage-carrousel: de themaknop viel op mobiel, tablet en laptop over de knop "volgende". Tekst en knoppen staan daar nu boven.

### Onderhoud
- Updateronde december 2026: patches en minors bijgewerkt, o.a. Astro 5.18.2, Sanity 4.22.1, `@astrojs/netlify` 6.6.5, React 19.3.1 en Vite 7.3.8. `npm audit` van 119 naar 55 meldingen; de rest vraagt een major.
- Swiper 11 → 12.2.0: dicht de kritieke melding GHSA-hmx5-qpq5-p643 (prototype pollution). `npm audit` van 41 naar 40 meldingen, geen kritieke meer.
- `@typescript-eslint/eslint-plugin` en `@typescript-eslint/parser` 5 → 8, samen omdat de plugin de parser van dezelfde major eist.
- Dependabot slaat versie-updates over voor `sass` 2, `prettier-plugin-tailwindcss` en `sanity-plugin-seofields`; security-updates blijven komen.
- Lockfile: `@typescript-eslint/types@8.77.0` ontbrak, waardoor `npm ci` met npm 10 (Node 22) faalde. Gebruik npm 10 voor installs: npm 11 haalt die regel weer weg.
- Ongebruikte packages verwijderd: `@astrojs/node`, `@astrojs/partytown`, `@astrojs/mdx`, `graphql`, `graphql-tag`, `dotenv`, `accessible-astro-components`, `astro-compress`, `astro-icon`, `@iconify-json/ion`, `@iconify-json/mdi`, `svgo` en `concurrently`.
- Bewust vastgezet:
  - `@sanity/astro` op 3.3.0: vanaf 3.3.1 hoort daar `@sanity/visual-editing` 5.x bij, een major die samen met onze eigen `VisualEditing`-component getest moet worden.
  - `sanity-plugin-seofields` op 1.0.8: 1.12 voegt AI-koppelingen, een pro-package en nieuwe Studio-velden toe, en nieuwere versies weigeren vier waarden uit onze `hiddenFields`.
  - `sass` op 1.x: versie 2 valt buiten de peer-range van Vite 8 (`^1.70.0`).
  - `prettier-plugin-tailwindcss` op 0.6: met 0.8 crasht `npm run format` op elk bestand, omdat `fluid-tailwind` niet laadt.
  - `@astrojs/check` op 0.9.10 en `@astrojs/language-server` op 2.16 (via `overrides`): versie 2.17 werkt niet naast `sharp`, dat een oudere `@emnapi/runtime` in de lockfile houdt.
- `.github/dependabot.yml`: wekelijkse updates naar `staging`, gegroepeerd (Astro, Sanity, minor/patch). `.github` stond in `.gitignore` (overblijfsel uit 2024) en is daaruit gehaald.
- Verwijderd: lege testbestanden (`debug-pages.js`, `test-sanity.js`) en het verouderde `SECURITY_REPORT.md` (januari 2025).

## [2026-10-07] (PR #39)

### Opgelost
- Presentation tool na navigatie: de adresbalk bleef op `/api/preview` staan, het documentpaneel toonde de vorige pagina en de Edit-toggle reageerde niet meer. Eigen `VisualEditing`-component (`src/sanity/components/VisualEditing.tsx`) met een history-adapter: elke pagina meldt zijn URL aan de Studio, en navigatie vanuit de Studio werkt.

### Onderhoud
- `@sanity/visual-editing` 2.15.4 als directe dependency (dezelfde versie die `@sanity/astro` gebruikt).

## [2026-10-06] (PR #38)

### Beveiliging
- De preview-cookie is nu ondertekend (HMAC met `SANITY_API_READ_TOKEN`) en verloopt na 12 uur. Voorheen kon iedereen met een zelfgezette cookie `sanity-preview=true` en de header `Sec-Fetch-Dest: iframe` drafts opvragen.
- Responses aan requests met een geldige preview-cookie krijgen `Cache-Control: private, no-store` en `Vary: Cookie, Sec-Fetch-Dest`.

### Opgelost
- Navigeren in de Presentation tool brak de preview (*"narwalcreative.netlify.apphttps's server IP address could not be found"*). De page transitions (`ClientRouter`) halen pagina's op via `fetch`, zonder `Sec-Fetch-Dest: iframe`, waardoor Visual Editing wegviel. In de preview wordt elke klik nu een volledige page load; voor bezoekers blijven de transitions gelijk.

## [2026-10-06] (PR #37)

### Beveiliging
- Drafts zijn niet langer voor iedereen zichtbaar via `?preview=true`. Visual Editing gaat nu alleen aan via draft mode: `/api/preview` valideert het preview-secret van de Studio (`@sanity/preview-url-secret`) en zet een httpOnly-cookie.

### Gewijzigd
- Visual Editing staat per request aan (`src/middleware.ts`) in plaats van via `PUBLIC_SANITY_VISUAL_EDITING_ENABLED`, en alleen binnen de iframe van de Presentation tool (`Sec-Fetch-Dest: iframe`).
- Presentation tool gebruikt `previewMode` (`/api/preview`, `/api/preview/disable`); `?preview=true` weggehaald uit de document-locaties in `resolve.ts`.
- Perspective `previewDrafts` vervangen door `drafts`.
- `astro.config.mjs`: `output: 'server'`.
- Studio verplaatst van `/studio` naar `/admin` (standaard; voorkomt botsing met een pagina met slug `studio`).
- In de gedeployde Studio op `*.sanity.studio` wijst de Presentation tool naar de site in plaats van naar sanity.studio.
- Netlify-rewrite beperkt van `/api/*` naar `/api/newsletter`, zodat `/api/preview` een Astro-route blijft.
- SEO-data wordt met `stegaClean()` schoongemaakt, zodat in de preview geen stega-tekens in `<head>` belanden.

### Opgelost
- `site` in `astro.config.mjs` wees naar `narwal.netlify.app` (bestaat niet); nu `narwalcreative.netlify.app`. Canonical- en `og:url` kloppen weer.

### Verwijderd
- Env-variabele `PUBLIC_SANITY_VISUAL_EDITING_ENABLED` en de URL-parameter `?preview=true`.
- `searchParams`-parameter van `loadQuery()`, `getNodeData()`, `getHomeData()`, `getPageData()` en `getProjectData()`.

### Onderhoud
- `CHANGELOG.md`, `AGENTS.md` en `CLAUDE.md` toegevoegd.
- `@sanity/preview-url-secret` toegevoegd; `@sanity/client` in de lockfile mee bijgewerkt naar 7.27.
