// Cookie-consent (vanilla-cookieconsent v3) + video-embeds na toestemming (iframemanager),
// volgens _standards/CONSENT.md. Gebundeld via npm, geen CDN.
//
// - Video's: de vraag staat op de video zelf ("Load video" / "Always allow"), los van de banner.
// - Google Analytics (Site Settings → Analytics): alleen dan een banner, en GA laadt pas na
//   "Accept". Zonder geldig ID, in dev en in de Presentation tool: geen banner.
// - Umami en Plausible: geen cookies, dus geen banner (script in DefaultLayout.astro).
// "Cookie Preferences" in de footer opent altijd het voorkeurenvenster.
import * as CookieConsent from 'vanilla-cookieconsent';
import '@orestbida/iframemanager';

export interface ConsentConfig {
  /** GA4 meet-ID: alleen dan een banner en een categorie Analytics. */
  googleId?: string;
  /** Naam van een cookieloze dienst, voor de uitleg in het voorkeurenvenster. */
  cookieless?: string;
}

// ── Google Analytics ─────────────────────────────────────────
// Eigen vlag in plaats van zoeken naar het <script>: de ClientRouter haalt dat bij de swap
// uit de <head>. Een tweede keer laden zou elke pagina dubbel tellen.
let gaLoaded = false;

function syncGoogleAnalytics(id?: string) {
  if (!id) return;
  const w = window as unknown as Record<string, unknown> & {
    dataLayer?: unknown[];
  };

  if (!CookieConsent.acceptedCategory('analytics')) {
    // Ingetrokken: cookieconsent wist de _ga-cookies (autoClear). Meten direct stoppen en
    // herladen, zodat ook het script weg is.
    if (gaLoaded) {
      w[`ga-disable-${id}`] = true;
      location.reload();
    }
    return;
  }
  if (gaLoaded) return;
  gaLoaded = true;

  const dataLayer = (w.dataLayer ??= []);
  function gtag(..._args: unknown[]) {
    // gtag verwacht het arguments-object, geen array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  }
  gtag('js', new Date());
  // Telt de eerste pagina. Paginawissels van de ClientRouter telt GA4 zelf via de
  // browsergeschiedenis (enhanced measurement), dus hier geen eigen page_view.
  gtag('config', id);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
}

// ── Video's ──────────────────────────────────────────────────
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

  // De banner gaat alleen over Google Analytics. Cookieconsents eigen knoppen zouden met
  // "Accept" ook YouTube en Vimeo toestaan, en met "Reject" een eerdere videokeuze wissen.
  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>(
        '#cc-main .cm [data-role="all"], #cc-main .cm [data-role="necessary"]',
      );
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      const media =
        CookieConsent.getUserPreferences().acceptedServices.media ?? [];
      CookieConsent.acceptCategory(
        button.dataset.role === 'all' ? ['analytics'] : [],
      );
      if (media.length) CookieConsent.acceptService(media, 'media');
      CookieConsent.hide();
      syncEmbeds();
    },
    true,
  );

  // Cookieconsent zet zijn venster één keer in <body>. De ClientRouter vervangt de hele body,
  // dus zonder dit verdwijnt de banner en opent "Cookie Preferences" na een navigatie niets meer.
  document.addEventListener('astro:before-swap', (event) => {
    const ui = document.getElementById('cc-main');
    if (ui) event.newDocument.body.append(ui);
    // Of het venster of de banner open is, staat als class op <html>; ook die vervangt de router.
    for (const name of ['show--consent', 'show--preferences']) {
      if (document.documentElement.classList.contains(name)) {
        event.newDocument.documentElement.classList.add(name);
      }
    }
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

const analyticsSection = ({ googleId, cookieless }: ConsentConfig) => {
  if (googleId) {
    return [
      {
        title: 'Analytics',
        description:
          'Google Analytics shows us how visitors use the site. It sets cookies and sends data to Google. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy policy</a>.',
        linkedCategory: 'analytics',
      },
    ];
  }
  if (cookieless) {
    return [
      {
        title: 'Analytics',
        description: `We count visits with ${cookieless}, without cookies or personal data. This does not need your permission.`,
      },
    ];
  }
  return [];
};

const startCookieConsent = (config: ConsentConfig) =>
  CookieConsent.run({
    autoShow: !!config.googleId, // banner alleen als er vooraf iets te vragen valt
    // Oude keuzes gelden niet voor Google: vóór december 2026 betekende "analytics" hier video's.
    revision: config.googleId ? 1 : 0,
    hideFromBots: false, // anders start hij niet in Playwright-tests
    onConsent: () => syncGoogleAnalytics(config.googleId),
    onChange: () => syncGoogleAnalytics(config.googleId),
    guiOptions: {
      consentModal: {
        layout: 'box',
        position: 'bottom left',
        equalWeightButtons: true,
      },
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
      ...(config.googleId && {
        analytics: {
          autoClear: { cookies: [{ name: /^_ga/ }, { name: '_gid' }] },
        },
      }),
    },
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'Cookies',
            description:
              'May we use Google Analytics to see how the site is used? It sets cookies and sends data to Google. Videos ask for permission separately.',
            acceptAllBtn: 'Accept',
            acceptNecessaryBtn: 'Reject',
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
              ...analyticsSection(config),
            ],
          },
        },
      },
    },
  });

let started: Promise<void> | undefined;

/** Bij elke astro:page-load. Cookieconsent start één keer, video's worden per pagina gekoppeld. */
export async function initConsent(config: ConsentConfig) {
  if (!started) {
    bindListeners();
    started = startCookieConsent(config);
  }
  await started;
  scanEmbeds();
}
