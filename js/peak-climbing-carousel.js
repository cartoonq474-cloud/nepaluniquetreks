import { initTrackCarousel } from './track-carousel.js';

/**
 * Interactive Carousel Slider for Summit Expeditions (Peak Climbing Section)
 * Displays 3 cards per frame on desktop, 2 on tablet and mobile.
 */
function initPeakClimbingCarousel() {
  const container = document.getElementById('peak-carousel-container');
  if (!container) return;

  initTrackCarousel({
    container,
    prevBtns: [
      document.getElementById('peak-prev-btn'),
      document.getElementById('peak-mobile-prev-btn'),
    ],
    nextBtns: [
      document.getElementById('peak-next-btn'),
      document.getElementById('peak-mobile-next-btn'),
    ],
    dotsWrap: document.querySelector('#peak-climbing .peak-carousel-dots'),
    cardSelector: '.peak-package-card',
    dotClass: 'carousel-dot',
    dotLabelPrefix: 'Show peak climbing packages',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPeakClimbingCarousel);
} else {
  initPeakClimbingCarousel();
}
