# Changelog

Alle noemenswaardige wijzigingen aan dit project. Nieuwste bovenaan.
Format gebaseerd op [Keep a Changelog](https://keepachangelog.com/nl/1.1.0/).

Categorieën: **Toegevoegd**, **Gewijzigd**, **Opgelost**, **Verwijderd**, **Beveiliging**, **Onderhoud**.

Eerdere wijzigingen (vóór oktober 2026) staan alleen in de git-geschiedenis.

## [Unreleased]

### Gewijzigd
- Deploy-workflow volgens `_standards/DEPLOY.md`: features via PR naar `staging` (branch deploy op `staging--narwalcreative.netlify.app`), gebundelde releases naar `main`. Branch protection op `staging`.
- `netlify.toml`: geen build bij commits met alleen documentatie. Met twee vergelijkingen, zodat een merge naar `staging` of `main` niet ten onrechte wordt overgeslagen.
- GitHub: `staging` is de standaardbranch, `main` is ook beschermd en branches worden na een merge automatisch verwijderd.
- `AGENTS.md`: regel over de public repo, afwijken van de flow melden; SLA-regel verwijderd.

### Beveiliging
- Security headers op alle pagina's (`src/middleware.ts`): `X-Content-Type-Options`, `Referrer-Policy` en `Permissions-Policy`.

### Onderhoud
- Updateronde december 2026: patches en minors bijgewerkt, o.a. Astro 5.18.2, Sanity 4.22.1, `@astrojs/netlify` 6.6.5, React 19.3.1 en Vite 7.3.8. `npm audit` van 119 naar 55 meldingen; de rest vraagt een major.
- Ongebruikte packages verwijderd: `@astrojs/node`, `@astrojs/partytown`, `@astrojs/mdx`, `graphql`, `graphql-tag`, `dotenv`, `accessible-astro-components`, `astro-compress`, `astro-icon`, `@iconify-json/ion`, `@iconify-json/mdi`, `svgo` en `concurrently`.
- Bewust vastgezet:
  - `@sanity/astro` op 3.3.0: vanaf 3.3.1 hoort daar `@sanity/visual-editing` 5.x bij, een major die samen met onze eigen `VisualEditing`-component getest moet worden.
  - `sanity-plugin-seofields` op 1.0.8: 1.12 voegt AI-koppelingen, een pro-package en nieuwe Studio-velden toe, en nieuwere versies weigeren vier waarden uit onze `hiddenFields`.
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
