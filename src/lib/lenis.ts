/*
  Lenis smooth scroll, gekoppeld aan de GSAP-ticker en ScrollTrigger.

  Eén instantie voor de hele ClientRouter-levensduur (zie _standards/TRANSITIONS.md §7):
  - interlude:leave  → stop(): geen scroll-inertie onder het vlak.
  - astro:after-swap → scrollpositie van de router overnemen (boven, of hersteld bij terug).
  - interlude:idle   → start() + ScrollTrigger.refresh(). Pas dan, want tijdens de
    transitie staat de pagina verschoven en zou ScrollTrigger verkeerd meten.

  Safari (WebKit): het scrollwiel blijft van de browser. Lenis is daar afgetopt op 60fps
  en vaste elementen haperen (zie "Limitations" in de Lenis-README). scrollTo(), ankers
  en stop() tijdens een transitie werken er wel gewoon.

  Geen autoToggle: die werkt via inline overflow en classes op <html>, en Astro
  vervangt de attributen van <html> bij elke swap.
*/
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

// Alle WebKit-browsers melden Apple als vendor; Chrome en Firefox op de Mac niet.
const isWebKit = navigator.vendor.startsWith('Apple');

const lenis = new Lenis({
  smoothWheel: !isWebKit,
  autoRaf: false,
  anchors: true,
  allowNestedScroll: true,
  stopInertiaOnNavigate: true,
});
window.__lenis = lenis;

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));

const refresh = () => {
  lenis.resize();
  ScrollTrigger.refresh();
};

document.addEventListener('interlude:leave', () => lenis.stop());
document.addEventListener('astro:after-swap', () => {
  lenis.resize();
  lenis.scrollTo(window.scrollY, { immediate: true, force: true });
});
document.addEventListener('interlude:idle', () => {
  lenis.start();
  refresh();
});
// Eerste load: de hoogte klopt pas als alle afbeeldingen er zijn.
window.addEventListener('load', refresh, { once: true });

export function getLenis() {
  return lenis;
}
