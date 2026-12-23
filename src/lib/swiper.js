// @ts-nocheck
// core version + navigation, pagination modules:
import Swiper from 'swiper';
import { Autoplay, Navigation, Controller, EffectFade } from 'swiper/modules';

// import Swiper and modules styles
import 'swiper/css';
import 'swiper/css/effect-fade';

import { numberWithZero, getCount } from '../lib/utils';
import { restartLoopVideos, syncLoopVideos } from '../lib/loop-videos';

/** @type {Array<{ destroy: (deleteInstance?: boolean, cleanStyles?: boolean) => void }>} */
let activeSwipers = [];

function destroyActiveSwipers() {
  activeSwipers.splice(0).forEach((swiper) => {
    try {
      swiper.destroy(true, true);
    } catch (e) {}
  });
}

document.addEventListener('astro:before-swap', destroyActiveSwipers);

document.addEventListener(
  'astro:page-load',
  function () {
    destroyActiveSwipers();

    const carousels = document.querySelectorAll('.carousel-gallery');

    carousels.forEach(function (comp, index) {
      const elBackgroundCarousel = comp.querySelector('.carousel-background');
      const elForegroundCarousel = comp.querySelector('.carousel-foreground');
      const elNextButton = comp.querySelector('.swiper-button-next');
      const elPrevButton = comp.querySelector('.swiper-button-prev');
      const elCurrentIndicator = comp.querySelector('.swiper-number-current');
      const elTotalIndicator = comp.querySelector('.swiper-number-total');

      if (
        elBackgroundCarousel &&
        elForegroundCarousel &&
        elNextButton &&
        elPrevButton
      ) {
        // Tel het aantal originele slides voordat Swiper wordt geïnitialiseerd
        const originalSlideCount = elBackgroundCarousel.querySelectorAll('.swiper-slide').length;

        // Background carousel - master met autoplay
        const backgroundSwiper = new Swiper(elBackgroundCarousel, {
          autoplay: {
            delay: 5000,
            disableOnInteraction: false, // Blijf autoplay doen na interactie
          },
          slidesPerView: 1,
          slidesPerGroup: 1,
          loop: true,
          speed: 400,
          effect: 'fade',
          fadeEffect: {
            crossFade: true,
          },
          allowTouchMove: true, // Touch events toestaan op background (master)
          navigation: {
            nextEl: elNextButton,
            prevEl: elPrevButton,
          },
          modules: [EffectFade, Navigation, Autoplay, Controller],
        });

        // Foreground carousel - volgt de background, GEEN autoplay
        const foregroundSwiper = new Swiper(elForegroundCarousel, {
          // GEEN autoplay - volgt background via controller
          navigation: false,
          slidesPerView: 1,
          slidesPerGroup: 1,
          speed: 600,
          loop: true,
          allowTouchMove: false, // Geen touch events - wordt doorgegeven aan background
          // Met allowTouchMove: false ziet Swiper elke muisbeweging tijdens een klik als
          // slepen en blokkeert hij de link. De eigen veegcode hieronder regelt dat al.
          preventClicks: false,
          preventClicksPropagation: false,
          modules: [Navigation, Controller], // Geen Autoplay module
        });

        activeSwipers.push(backgroundSwiper, foregroundSwiper);

        // Koppel carousels - background controleert foreground (master-slave)
        backgroundSwiper.controller.control = foregroundSwiper;

        // De link ligt over de hele slide. Vegen of slepen (>10px horizontaal)
        // bedient daarom hier de carrousel, en telt dan niet als klik.
        let start = null;
        let swiped = false;

        elForegroundCarousel.addEventListener('pointerdown', (e) => {
          start = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
          swiped = false;
        });
        elForegroundCarousel.addEventListener('pointermove', (e) => {
          if (!start || swiped) return;
          const diffX = start.x - e.clientX;
          const diffY = start.y - e.clientY;
          if (Math.abs(diffX) <= 10 || Math.abs(diffX) <= Math.abs(diffY)) return;
          swiped = true;
          if (diffX > 0) backgroundSwiper.slideNext();
          else backgroundSwiper.slidePrev();
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) =>
          elForegroundCarousel.addEventListener(type, () => (start = null)),
        );
        elForegroundCarousel.addEventListener(
          'click',
          (e) => {
            if (!swiped) return;
            swiped = false;
            e.preventDefault();
            e.stopPropagation();
          },
          true,
        );

        // Alleen de link van de zichtbare slide is met het toetsenbord te bereiken.
        // Op de klasse en niet op activeIndex: loop verplaatst slides in de DOM.
        const updateInert = () =>
          foregroundSwiper.slides.forEach((slide) => {
            slide.inert = !slide.classList.contains('swiper-slide-active');
          });
        updateInert();
        // Op de start van de achtergrond: dan heeft de voorgrond de nieuwe actieve klasse al.
        // Alleen het einde van de voorgrond is niet genoeg: dat event valt weg bij een klik
        // tijdens de wissel, en dan blijft de zichtbare slide onklikbaar.
        backgroundSwiper.on('slideChangeTransitionStart', updateInert);
        foregroundSwiper.on('slideChangeTransitionEnd', updateInert);

        // Niet doorschuiven zolang iemand met het toetsenbord op de link staat.
        elForegroundCarousel.addEventListener('focusin', (e) => {
          if (e.target.matches(':focus-visible')) backgroundSwiper.autoplay.stop();
        });
        elForegroundCarousel.addEventListener('focusout', () => {
          if (!backgroundSwiper.destroyed) backgroundSwiper.autoplay.start();
        });

        // Set initial indicator - gebruik realIndex voor loop compatibility
        const updateIndicators = () => {
          const realIndex =
            backgroundSwiper.realIndex !== undefined
              ? backgroundSwiper.realIndex
              : backgroundSwiper.activeIndex;

          let numCurrentSlide = realIndex + 1;
          let currentSlide = numberWithZero(numCurrentSlide);

          // Gebruik het originele aantal slides (geteld voordat Swiper werd geïnitialiseerd)
          let numTotalSlides = originalSlideCount;
          let totalSlides = numberWithZero(numTotalSlides);

          if (elCurrentIndicator) elCurrentIndicator.textContent = currentSlide;
          if (elTotalIndicator) elTotalIndicator.textContent = totalSlides;
        };

        // Initial update
        setTimeout(() => {
          updateIndicators();
        }, 100);

        // Update bij slide change - gebruik realIndex
        backgroundSwiper.on('slideChange', updateIndicators);

        // De nieuwe slide begint vooraan; de vorige speelt door tot de fade klaar is.
        // Niet op slideChange: dan staat de klasse swiper-slide-active nog op de oude slide.
        backgroundSwiper.on('slideChangeTransitionStart', () =>
          restartLoopVideos(elBackgroundCarousel),
        );
        const settle = () => {
          syncLoopVideos(elBackgroundCarousel);
          // Volgende slide alvast bufferen: Safari haalt bij preload="metadata" niet meer op.
          elBackgroundCarousel
            .querySelectorAll('.swiper-slide-next video')
            .forEach((video) => (video.preload = 'auto'));
        };
        backgroundSwiper.on('slideChangeTransitionEnd', settle);
        settle();
      }
    });
  },
  { once: false },
);
