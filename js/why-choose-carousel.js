import { initTrackCarousel } from './track-carousel.js';

/**
 * Why Choose Nepal Unique Treks — Carousel Controller
 * Displays 4 cards on desktop and 2 cards on tablet and mobile in a single scrollable row.
 * Clicking prev/next arrows scrolls one card at a time deterministically.
 */
function initWhyChooseCarousel() {
  const section = document.getElementById('why-choose-us');
  if (!section) return;

  const viewport = section.querySelector('.why-carousel-viewport');
  const track = section.querySelector('.why-pillars-grid');
  if (!viewport || !track) return;

  initTrackCarousel({
    container: viewport,
    track,
    prevBtns: Array.from(section.querySelectorAll('.why-arrow--prev, .why-mobile-btn--prev')),
    nextBtns: Array.from(section.querySelectorAll('.why-arrow--next, .why-mobile-btn--next')),
    dotsWrap: section.querySelector('.why-dots'),
    cardSelector: '.why-pillar-card',
    dotClass: 'why-dot',
    dotLabelPrefix: 'Show Why Choose group',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWhyChooseCarousel);
} else {
  initWhyChooseCarousel();
}
