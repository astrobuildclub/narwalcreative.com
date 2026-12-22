// ./src/lib/hls-video.ts
// Speler voor Bunny-video's: <video data-hls="…/playlist.m3u8">.
//
// - Adaptief: HLS kiest de kwaliteit bij de verbinding en de grootte van de speler.
//   Via hls.js, dat pas wordt opgehaald als er zo'n video op de pagina staat. Alleen
//   zonder MSE (oudere iPhones) speelt de browser HLS zelf af.
// - Direct scherp: browsers beginnen zelf op de laagste kwaliteit. Een loop van een paar
//   seconden is dan al helemaal geladen en blijft voor altijd wazig. Daarom starten we
//   op de kwaliteit die bij de speler past; bij een trage verbinding lager.
// - Zuinig: laden begint vlak voor de video in beeld komt; autoplay-loops
//   pauzeren zodra ze uit beeld zijn.
// - `data-autoplay` in plaats van `autoplay`: het script in DefaultLayout.astro herstart
//   en herlaadt elke gedempte autoplay-video en zou hls.js in de weg zitten.
// - Cleanup: bij elke page swap (ClientRouter) worden observers en hls.js opgeruimd.
import type Hls from 'hls.js';

const HLS_TYPE = 'application/vnd.apple.mpegurl';

// Aanname tot hls.js de verbinding zelf heeft gemeten. 1080p is ongeveer 6 Mbps.
const DEFAULT_BANDWIDTH = 10_000_000;

function estimateBandwidth() {
  // Alleen in Chromium; downlink is in Mbps en afgetopt op 10.
  const connection = (
    navigator as Navigator & {
      connection?: { downlink?: number; saveData?: boolean };
    }
  ).connection;
  if (connection?.saveData) return 1_500_000;
  return connection?.downlink
    ? connection.downlink * 1_000_000
    : DEFAULT_BANDWIDTH;
}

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
  let resizeObserver: ResizeObserver | undefined;
  let attached = false;
  let disposed = false;
  let inView = false;
  let pausedByVisitor = false;
  let pausedByUs = false;

  const play = () => {
    if (autoplay && inView && !pausedByVisitor) video.play().catch(() => {});
  };

  const fallback = () => {
    resizeObserver?.disconnect();
    hls?.destroy();
    hls = undefined;
    if (disposed || !video.dataset.mp4) return;
    video.src = video.dataset.mp4;
    play();
  };

  const playNative = () => {
    if (!video.canPlayType(HLS_TYPE)) return fallback();
    video.addEventListener('error', fallback, { once: true });
    video.src = source;
    play();
  };

  const attach = async () => {
    if (attached) return;
    attached = true;
    try {
      const { default: HlsLight } = await import('hls.js/light');
      if (disposed) return;
      if (!HlsLight.isSupported()) return playNative();
      const player = new HlsLight({
        startLevel: -1, // kies op basis van de schatting hieronder
        testBandwidth: false, // niet eerst een blokje in de laagste kwaliteit
        abrEwmaDefaultEstimate: estimateBandwidth(),
      });
      hls = player;

      // Niet meer ophalen dan zichtbaar is. Eigen berekening in plaats van
      // capLevelToPlayerSize: die is tevreden als breedte óf hoogte past, en met
      // object-fit: cover is dat te klein als de verhoudingen verschillen.
      const capToSize = () => {
        const scale = Math.min(devicePixelRatio, 2);
        player.autoLevelCapping = player.levels.findIndex(
          (level) =>
            level.width >= video.clientWidth * scale &&
            level.height >= video.clientHeight * scale,
        ); // -1 = geen limiet
      };
      player.on(HlsLight.Events.MANIFEST_PARSED, () => {
        capToSize();
        resizeObserver = new ResizeObserver(capToSize);
        resizeObserver.observe(video);
      });
      player.on(HlsLight.Events.ERROR, (_event, data) => {
        if (data.fatal) fallback();
      });
      player.loadSource(source);
      player.attachMedia(video);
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
    resizeObserver?.disconnect();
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
