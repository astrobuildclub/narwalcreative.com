/**
 * Curtain, Narwal-variant: een vlak groeit over de pagina en krimpt aan de andere kant weer weg.
 * Anders dan in `curtain` drijven ook het menu en de footer mee, niet alleen `<main>`.
 *
 * Eigen naam, zodat `add-interlude.sh` hem niet overschrijft (_standards/TRANSITIONS.md §7).
 * Trigger: elke interne link via <ClientRouter />. Opruimen: `clearProps` na `enter`; het vlak
 * haalt de engine zelf weg. Kleur: `--interlude-color` in DefaultLayout.astro.
 */
import { gsap } from 'gsap';
import { defineTransition, panel, sign } from '../lib/interlude';

// Instellingen
const LEAVE = { duration: 0.8, ease: 'power2.inOut' }; // bedekken
const ENTER = { duration: 0.9, ease: 'power2.out' }; // onthullen
const DRIFT = 100; // px die de pagina meebeweegt

/** Wat meedrijft: menu en .page-stack (inhoud + footer) van de pagina die nu in de DOM staat. */
const page = () =>
  document.querySelectorAll<HTMLElement>('body > :is(.site-navigation, .page-stack)');

export default defineTransition({
  name: 'curtain-narwal',
  entrance: 0.2, // reveals boven de vouw starten 0,2 s na enter(), zie whenPageReady()

  leave(context) {
    const up = sign(context) > 0; // terug: alles loopt andersom
    const el = panel(context, {
      style: { transformOrigin: up ? '50% 100%' : '50% 0%' },
    });
    return gsap
      .timeline({ defaults: LEAVE })
      .fromTo(el, { scaleY: 0 }, { scaleY: 1 })
      .to(page(), { y: up ? -DRIFT : DRIFT, opacity: 0 }, 0);
  },

  enter(context) {
    const up = sign(context) > 0;
    const el = panel(context, {
      style: { transformOrigin: up ? '50% 0%' : '50% 100%' },
    });
    return gsap
      .timeline({ defaults: ENTER })
      .fromTo(el, { scaleY: 1 }, { scaleY: 0 })
      .fromTo(
        page(),
        { y: up ? DRIFT : -DRIFT, opacity: 0 },
        { y: 0, opacity: 1, clearProps: 'transform,opacity' },
        0,
      );
  },
});
