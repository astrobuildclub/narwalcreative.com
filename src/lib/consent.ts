// Cookie-consent (vanilla-cookieconsent v3) + video-embeds na toestemming (iframemanager),
// volgens _standards/CONSENT.md. Gebundeld via npm, geen CDN.
//
// De site heeft geen analytics, dus er is geen banner vooraf. De vraag staat op de video zelf
// ("Load video" / "Always allow"). "Cookie Preferences" in de footer opent het voorkeurenvenster.
// Komt er een dienst bij die vooraf toestemming nodig heeft: zie CONSENT.md §2 en §3.
import * as CookieConsent from 'vanilla-cookieconsent';
import '@orestbida/iframemanager';

type IframeManager = {
  run: (config: unknown) => void;
  reset: (hard?: boolean) => void;
  acceptService: (name: string) => void;
  rejectService: (name: string) => void;
};
const im = () =>
  (window as unknown as { iframemanager: () => IframeManager }).iframemanager();

const MEDIA = ['youtube', 'vimeo'] as const;

const languages = (service: string, privacyUrl: string) => ({
  en: {
    notice: `This video is hosted by ${service}, which may set cookies when it loads. <a href="${privacyUrl}" target="_blank" rel="noopener noreferrer">${service} privacy policy</a>.`,
    loadBtn: 'Load video',
    loadAllBtn: 'Always allow',
  },
});

const iframeConfig = () => ({
  currLang: 'en',
  // Parameters (autoplay, loop, dnt) staan per video in data-params (VideoBlock.astro).
  // thumbnailUrl: altijd via onze eigen server, nooit rechtstreeks naar ytimg.com of vimeocdn.com.
  services: {
    youtube: {
      embedUrl: 'https://www.youtube-nocookie.com/embed/{data-id}',
      thumbnailUrl: '/api/video-thumbnail/youtube/{data-id}',
      iframe: {
        allow:
          'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen;',
      },
      cookie: { name: 'cc_youtube' },
      languages: languages('YouTube', 'https://policies.google.com/privacy'),
    },
    vimeo: {
      embedUrl: 'https://player.vimeo.com/video/{data-id}',
      thumbnailUrl: '/api/video-thumbnail/vimeo/{data-id}',
      iframe: { allow: 'autoplay; fullscreen; picture-in-picture;' },
      cookie: { name: 'cc_vimeo' },
      languages: languages('Vimeo', 'https://vimeo.com/privacy'),
    },
  },
  // "Always allow" op een video ook vastleggen in de cookievoorkeuren.
  onChange: ({
    changedServices,
    eventSource,
  }: {
    changedServices: string[];
    eventSource: { type: string; action: string };
  }) => {
    if (eventSource.type !== 'click') return;
    const accepted =
      CookieConsent.getUserPreferences().acceptedServices.media ?? [];
    const next =
      eventSource.action === 'accept'
        ? [...new Set([...accepted, ...changedServices])]
        : accepted.filter((s) => !changedServices.includes(s));
    CookieConsent.acceptService(next, 'media');
  },
});

/** Alle video's op de pagina gelijkzetten met de opgeslagen keuze. */
function syncEmbeds() {
  for (const service of MEDIA) {
    if (CookieConsent.acceptedService(service, 'media')) {
      im().acceptService(service);
    } else {
      im().rejectService(service);
    }
  }
}

/** Video's in de (nieuwe) pagina koppelen. Hard reset: elke pagina begint schoon. */
function scanEmbeds() {
  im().reset(true);
  im().run(iframeConfig());
  syncEmbeds();
}

function bindListeners() {
  // Cookieconsent koppelt [data-cc] maar één keer; knoppen die de ClientRouter later in de
  // pagina zet, zou hij missen. Daarom één listener op document. Capture-fase, zodat
  // cookieconsents eigen handler op de knop niet ook nog afgaat.
  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest('[data-cc="show-preferencesModal"]')) return;
      event.preventDefault();
      event.stopPropagation();
      CookieConsent.showPreferences();
    },
    true,
  );

  // Cookieconsent zet zijn venster één keer in <body>. De ClientRouter vervangt de hele body,
  // dus zonder dit opent "Cookie Preferences" na een navigatie niets meer.
  document.addEventListener('astro:before-swap', (event) => {
    const ui = document.getElementById('cc-main');
    if (ui) event.newDocument.body.append(ui);
  });

  // Cookieconsent meldt alleen diensten die eerst waren toegestaan. Een video die met
  // "Load video" eenmalig is geladen, bleef anders staan na opslaan. Het kruisje is geen keuze.
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('#cc-main .pm__btn')) return;
    setTimeout(syncEmbeds);
  });
}

const mediaService = (name: (typeof MEDIA)[number], label: string) => ({
  label,
  onAccept: () => im().acceptService(name),
  onReject: () => im().rejectService(name),
});

const startCookieConsent = () =>
  CookieConsent.run({
    autoShow: false, // niets op de site vraagt vooraf toestemming
    hideFromBots: false, // anders start hij niet in Playwright-tests
    guiOptions: {
      preferencesModal: { layout: 'box', equalWeightButtons: true },
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      media: {
        services: {
          youtube: mediaService('youtube', 'YouTube'),
          vimeo: mediaService('vimeo', 'Vimeo'),
        },
      },
    },
    language: {
      default: 'en',
      translations: {
        en: {
          // Verplicht in het type; wordt niet getoond (autoShow: false).
          consentModal: {
            title: 'Cookies',
            description:
              'Videos from YouTube and Vimeo only load with your permission.',
            acceptAllBtn: 'Allow all',
            acceptNecessaryBtn: 'Necessary only',
            showPreferencesBtn: 'Preferences',
          },
          preferencesModal: {
            title: 'Cookie Preferences',
            acceptAllBtn: 'Allow all',
            acceptNecessaryBtn: 'Necessary only',
            savePreferencesBtn: 'Save preferences',
            closeIconLabel: 'Close',
            serviceCounterLabel: 'service|services',
            sections: [
              {
                description:
                  'Choose what you allow. You can change this at any time via "Cookie Preferences" at the bottom of every page.',
              },
              {
                title: 'Necessary',
                description:
                  'Remembers your choices here and your colour theme (light or dark). No tracking.',
                linkedCategory: 'necessary',
              },
              {
                title: 'Embedded media',
                description:
                  'Videos from YouTube and Vimeo. These services may set cookies as soon as a video loads.',
                linkedCategory: 'media',
              },
            ],
          },
        },
      },
    },
  });

let started: Promise<void> | undefined;

/** Bij elke astro:page-load. Cookieconsent start één keer, video's worden per pagina gekoppeld. */
export async function initConsent() {
  if (!started) {
    bindListeners();
    started = startCookieConsent();
  }
  await started;
  scanEmbeds();
}
