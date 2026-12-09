import { initTrackCarousel } from './track-carousel.js';

/**
 * Interactive Carousel Slider for Explore Nepal by Trekking Region (#regions)
 * Displays 4 cards per frame on desktop, 2 on tablet, 1 on mobile (<= 640px).
 */
function initRegionsCarousel() {
  const container = document.getElementById('regions-carousel-container');
  if (!container) return;

  const cards = Array.from(container.querySelectorAll('.dest-package-card'));
  if (cards.length === 0) return;

  const fitRegionCardTitles = () => {
    cards.forEach((card) => {
      const content = card.querySelector('.dest-card-content');
      const title = card.querySelector('.dest-card-title');
      const link = card.querySelector('.dest-card-title-link');
      const text = card.querySelector('.dest-card-title-text') || link;
      if (!content || !title || !link || !text) return;

      title.style.fontSize = '';
      link.style.fontSize = '';
      const availableWidth = content.clientWidth;
      const textWidth = Math.max(text.getBoundingClientRect().width, link.scrollWidth);
      if (availableWidth > 0 && textWidth > availableWidth) {
        const computedSize = parseFloat(window.getComputedStyle(link).fontSize);
        if (computedSize > 0) {
          const fittedSize = Math.max(12, (computedSize * (availableWidth - 2)) / textWidth);
          title.style.fontSize = `${fittedSize.toFixed(2)}px`;
        }
      }
    });
  };

  initTrackCarousel({
    container,
    prevBtns: [
      document.getElementById('regions-prev-btn'),
      document.getElementById('regions-mobile-prev-btn'),
    ],
    nextBtns: [
      document.getElementById('regions-next-btn'),
      document.getElementById('regions-mobile-next-btn'),
    ],
    dotsWrap: document.querySelector('#regions .regions-carousel-dots'),
    cardSelector: '.dest-package-card',
    dotClass: 'carousel-dot',
    dotLabelPrefix: 'Show trekking regions',
    onResize: fitRegionCardTitles,
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitRegionCardTitles);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRegionsCarousel);
} else {
  initRegionsCarousel();
}
