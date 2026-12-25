// ./sanity.config.ts
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './src/sanity/schemaTypes';
import { presentationTool } from 'sanity/presentation';
import { resolve } from './src/sanity/lib/resolve';
import { structure } from './src/sanity/deskStructure';
import { singletonActions, creatableTemplates } from './src/sanity/lib/singletons';
// Tabblad Manual (_standards/SANITY.md §7): eerst de Narwal-tekst, dan de algemene uitleg over de Studio.
// docs/handleiding-general.md is een vertaling van algemeen.md: wijzigt de standaard, werk hem dan bij.
import { handleiding } from './src/sanity/handleiding/handleiding';
import general from './docs/handleiding-general.md?raw';
import site from './docs/handleiding.md?raw';
import { tickets } from './src/sanity/tickets/tickets';
// plug-ins
import { linkField } from 'sanity-plugin-link-field';
import { media } from 'sanity-plugin-media';

// Studio in de site (/admin): preview op hetzelfde domein. In de gedeployde
// Studio op *.sanity.studio wijst de preview naar de live site.
const SITE_URL = 'https://narwalcreative.netlify.app';
const previewOrigin =
  typeof location === 'undefined'
    ? 'http://localhost:4321'
    : location.hostname.endsWith('.sanity.studio')
      ? SITE_URL
      : location.origin;

export default defineConfig({
  name: 'narwal-creative',
  title: 'Narwal Creative',
  // Vaste waarden zodat de gedeployde studio (sanity.studio) altijd werkt; .env wordt daar niet geladen
  projectId: 'q178y836',
  dataset: 'production',
  plugins: [
    structureTool({ structure }),
    presentationTool({
      resolve,
      previewUrl: {
        initial: previewOrigin,
        // Zet via /api/preview een cookie; drafts alleen in de Studio-iframe.
        // Zie ~/Code/_standards/SANITY.md
        previewMode: {
          enable: '/api/preview',
          disable: '/api/preview/disable',
        },
      },
    }),
    // Tabblad Tickets: meldingen van de redactie (_standards/TICKETS.md). Zonder PUBLIC_TICKETS_API geen tabblad.
    tickets({
      site: 'narwalcreative.com',
      mail: 'studio@mieras.xyz',
      api: import.meta.env.PUBLIC_TICKETS_API,
      taal: 'en',
    }),
    handleiding({ taal: 'en', inhoud: [site, general] }),
    // Tabblad Media en bron bij afbeeldingsvelden. Bunny-video's staan hier niet in.
    media(),
    linkField({
      linkableSchemaTypes: ['page', 'work'],
      // Vast: de plugin kent ook bestand, sms, WhatsApp en fax, maar de site toont die niet.
      enabledBuiltInLinkTypes: ['internal', 'external', 'email', 'phone'],
    }),
  ],
  schema: {
    types: schemaTypes,
    templates: creatableTemplates,
  },
  document: {
    actions: singletonActions,
  },
});
