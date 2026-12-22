// ./src/lib/hls-video.ts
// Speler voor Bunny-video's: <video data-hls="…/playlist.m3u8">.
//
// - Adaptief: HLS kiest de kwaliteit bij de verbinding en de grootte van de speler.
//   Browsers met eigen HLS-ondersteuning (Safari) doen dat zelf, de rest via hls.js,
//   dat pas wordt opgehaald als er zo'n video op de pagina staat.
// - Zuinig: laden begint vlak voor de video in beeld komt; autoplay-loops
//   pauzeren zodra ze uit beeld zijn.
// - `data-autoplay` in plaats van `autoplay`: het script in DefaultLayout.astro herstart
//   en herlaadt elke gedempte autoplay-video en zou hls.js in de weg zitten.
// - Cleanup: bij elke page swap (ClientRouter) worden observers en hls.js opgeruimd.
import type Hls from 'hls.js';

const HLS_TYPE = 'application/vnd.apple.mpegurl';

let cleanups: Array<() => void> = [];

function setup(video: HTMLVideoElement) {
  const source = video.dataset.hls;
  if (!source) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const autoplay = video.dataset.autoplay !== undefined && !reducedMotion;
  // Zonder autoplay moet de bezoeker zelf kunnen starten.
  if (video.dataset.autoplay !== undefined && reducedMotion) {
    video.controls = true;
  }

  let hls: Hls | undefined;
  let attached = false;
  let disposed = false;
  let inView = false;
  let pausedByVisitor = false;
  let pausedByUs = false;

  const play = () => {
    if (autoplay && inView && !pausedByVisitor) video.play().catch(() => {});
  };

  const fallback = () => {
    hls?.destroy();
    hls = undefined;
    if (disposed || !video.dataset.mp4) return;
    video.src = video.dataset.mp4;
    play();
  };

  const attach = async () => {
    if (attached) return;
    attached = true;
    if (video.canPlayType(HLS_TYPE)) {
      video.addEventListener('error', fallback, { once: true });
      video.src = source;
      play();
      return;
    }
    try {
      const { default: HlsLight } = await import('hls.js/light');
      if (disposed) return;
      if (!HlsLight.isSupported()) return fallback();
      hls = new HlsLight({ capLevelToPlayerSize: true });
      hls.on(HlsLight.Events.ERROR, (_event, data) => {
        if (data.fatal) fallback();
      });
      hls.loadSource(source);
      hls.attachMedia(video);
      play();
    } catch {
      fallback();
    }
  };

  const onPause = () => {
    // Een pauze die niet van ons komt is een keuze van de bezoeker: niet herstarten.
    if (!pausedByUs && inView && !video.ended) pausedByVisitor = true;
    pausedByUs = false;
  };
  const onPlay = () => {
    pausedByVisitor = false;
  };
  video.addEventListener('pause', onPause);
  video.addEventListener('play', onPlay);

  const loadObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      loadObserver.disconnect();
      void attach();
    },
    { rootMargin: '300px 0px' },
  );
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) {
      play();
    } else if (autoplay && !video.paused) {
      pausedByUs = true;
      video.pause();
    }
  });
  loadObserver.observe(video);
  viewObserver.observe(video);

  cleanups.push(() => {
    disposed = true;
    loadObserver.disconnect();
    viewObserver.disconnect();
    video.removeEventListener('pause', onPause);
    video.removeEventListener('play', onPlay);
    hls?.destroy();
  });
}

function cleanup() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
}

document.addEventListener('astro:page-load', () => {
  cleanup();
  document.querySelectorAll<HTMLVideoElement>('video[data-hls]').forEach(setup);
});
document.addEventListener('astro:before-swap', cleanup);
