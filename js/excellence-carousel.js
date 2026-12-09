import { initTrackCarousel } from './track-carousel.js';

/**
 * Service Excellence Awards Carousel Controller
 * Displays 5 cards on desktop, 4/3 on tablet, and 2 full cards together on mobile.
 * Handles prev/next scrolling, disabled states, mobile dots sync, and keyboard navigation.
 */
function initExcellenceCarousel() {
  const section = document.getElementById('service-excellence');
  if (!section) return;

  const viewport = section.querySelector('.excellence-carousel-viewport');
  const track = section.querySelector('.excellence-carousel-track');
  if (!viewport || !track) return;

  initTrackCarousel({
    container: viewport,
    track,
    prevBtns: Array.from(section.querySelectorAll('.excellence-arrow--prev, .excellence-mobile-btn--prev')),
    nextBtns: Array.from(section.querySelectorAll('.excellence-arrow--next, .excellence-mobile-btn--next')),
    dotsWrap: section.querySelector('.excellence-dots'),
    cardSelector: '.excellence-card',
    dotClass: 'excellence-dot',
    dotLabelPrefix: 'Show awards group',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExcellenceCarousel);
} else {
  initExcellenceCarousel();
}
