import { initTrackCarousel } from './track-carousel.js';

/**
 * Interactive Carousel Slider for Best Tour Packages in Nepal Section
 * Displays 3 cards per frame on desktop, 2 on tablet and mobile.
 */
function initTourPackagesCarousel() {
  const container = document.getElementById('tour-carousel-container');
  if (!container) return;

  initTrackCarousel({
    container,
    prevBtns: [
      document.getElementById('tour-prev-btn'),
      document.getElementById('tour-mobile-prev-btn'),
    ],
    nextBtns: [
      document.getElementById('tour-next-btn'),
      document.getElementById('tour-mobile-next-btn'),
    ],
    dotsWrap: document.querySelector('#tour-packages .tour-carousel-dots'),
    cardSelector: '.peak-package-card',
    dotClass: 'carousel-dot tour-carousel-dot',
    dotLabelPrefix: 'Show tour packages',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTourPackagesCarousel);
} else {
  initTourPackagesCarousel();
}
