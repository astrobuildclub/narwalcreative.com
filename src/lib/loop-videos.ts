/*
  Stille loops zonder bediening: <video data-loop-video muted loop playsinline>.

  Spelen alleen vlak voor en tijdens het in beeld staan. Een pagina heeft er al snel
  tien; blijven die allemaal decoderen, dan hapert het scrollen, vooral in Safari.

  - `data-loop-video` in plaats van `autoplay`: het script in DefaultLayout.astro start
    elke gedempte autoplay-video binnen 100 ms opnieuw en maakt pauzeren onmogelijk.
  - Carrousel: slides liggen op elkaar en zijn dus allemaal "in beeld". Alleen de actieve
    slide speelt; swiper.js roept bij een wissel restartLoopVideos() en syncLoopVideos() aan.
  - Cleanup bij elke page swap (ClientRouter).
*/
const SELECTOR = 'video[data-loop-video]';

/** Video's die nu bijgehouden worden, met of ze in beeld staan. */
const inView = new Map<HTMLVideoElement, boolean>();
let observer: IntersectionObserver | undefined;

function isActiveSlide(video: HTMLVideoElement) {
  const slide = video.closest('.swiper-slide');
  if (!slide) return true;
  // Voordat Swiper klaar is, staat de eerste slide in beeld.
  const active =
    slide.parentElement?.querySelector('.swiper-slide-active') ??
    slide.parentElement?.querySelector('.swiper-slide');
  return slide === active;
}

const shouldPlay = (video: HTMLVideoElement) =>
  inView.get(video) === true && isActiveSlide(video);

function sync(video: HTMLVideoElement) {
  if (!shouldPlay(video)) {
    video.pause();
    return;
  }
  if (!video.paused) return;
  // Na een client-side swap kan een video in een mislukte laadstatus staan
  // (fout of readyState 0): dan expliciet opnieuw laden.
  if (video.error || video.readyState === HTMLMediaElement.HAVE_NOTHING) {
    video.load();
  }
  video.muted = true; // voorwaarde om zonder klik te mogen afspelen
  video.play().catch(() => {}); // geweigerd (energiebesparing): de poster blijft staan
}

/** Speel wat moet spelen en pauzeer de rest, binnen `root`. */
export function syncLoopVideos(root: ParentNode) {
  root.querySelectorAll<HTMLVideoElement>(SELECTOR).forEach((video) => {
    if (inView.has(video)) sync(video);
  });
}

/** Zoals syncLoopVideos, maar wat gaat spelen begint vooraan. */
export function restartLoopVideos(root: ParentNode) {
  root.querySelectorAll<HTMLVideoElement>(SELECTOR).forEach((video) => {
    if (!shouldPlay(video)) return;
    video.currentTime = 0;
    sync(video);
  });
}

// Browsers pauzeren stille video's soms zelf, bijvoorbeeld als er een met geluid start.
function onPause(event: Event) {
  const video = event.target as HTMLVideoElement;
  setTimeout(() => {
    if (inView.has(video) && shouldPlay(video)) sync(video);
  }, 100);
}

function init() {
  observer ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        inView.set(video, entry.isIntersecting);
        sync(video);
      });
    },
    { rootMargin: '200px 0px' },
  );
  document.querySelectorAll<HTMLVideoElement>(SELECTOR).forEach((video) => {
    if (inView.has(video)) return;
    inView.set(video, false);
    video.addEventListener('pause', onPause);
    observer?.observe(video);
  });
}

function cleanup() {
  observer?.disconnect();
  observer = undefined;
  inView.forEach((_, video) => {
    video.removeEventListener('pause', onPause);
    video.pause();
  });
  inView.clear();
}

// Direct, want de eerste astro:page-load komt pas na window.load.
init();
document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', cleanup);
// In een achtergrondtab geopend: de browser kan afspelen daar weigeren.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) inView.forEach((_, video) => sync(video));
});
