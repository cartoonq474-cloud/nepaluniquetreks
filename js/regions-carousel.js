/**
 * Single-Row Trekking Regions Carousel Controller (#regions)
 * Provides non-auto-scrolling, click-driven prev/next stepping with responsive card counts.
 */
function initRegionsCarousel() {
  const section = document.getElementById('regions');
  if (!section) return;

  const viewport = section.querySelector('.regions-carousel-viewport');
  const track = section.querySelector('.regions-carousel-track');
  const cards = track ? Array.from(track.querySelectorAll('.dest-package-card')) : [];
  const prevBtns = Array.from(section.querySelectorAll('.regions-nav-btn--prev, .regions-mobile-btn--prev'));
  const nextBtns = Array.from(section.querySelectorAll('.regions-nav-btn--next, .regions-mobile-btn--next'));
  const dotsWrap = section.querySelector('.regions-dots');

  if (!viewport || !track || cards.length === 0) return;

  let currentIndex = 0;
  let dots = [];

  const getStepMetrics = () => {
    const cardWidth = cards[0].getBoundingClientRect().width;
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap || '16') || 16;
    const step = cardWidth + gap;
    const viewportWidth = viewport.clientWidth;
    if (!step || !viewportWidth) {
      return { step: 0, visibleCount: 1, maxIndex: 0, maxOffset: 0 };
    }
    const visibleCount = Math.max(1, Math.min(cards.length, Math.round((viewportWidth + gap) / step)));
    const maxIndex = Math.max(0, cards.length - visibleCount);
    const maxOffset = Math.max(0, track.scrollWidth - viewportWidth);
    return { step, visibleCount, maxIndex, maxOffset };
  };

  const buildDots = (stopCount) => {
    if (!dotsWrap) return [];
    dotsWrap.innerHTML = '';
    const list = [];
    for (let i = 0; i < stopCount; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'regions-dot';
      dot.setAttribute('aria-label', `Show trekking region ${i + 1} of ${stopCount}`);
      dot.addEventListener('click', () => {
        currentIndex = i;
        renderCarousel();
      });
      dotsWrap.appendChild(dot);
      list.push(dot);
    }
    return list;
  };

  const renderCarousel = () => {
    const { step, maxIndex, maxOffset } = getStepMetrics();
    if (!step) return;

    currentIndex = Math.min(maxIndex, Math.max(0, currentIndex));
    const targetOffset = currentIndex >= maxIndex ? maxOffset : Math.min(maxOffset, currentIndex * step);
    track.style.transform = `translateX(-${targetOffset}px)`;

    const atStart = currentIndex <= 0;
    const atEnd = currentIndex >= maxIndex;
    prevBtns.forEach((btn) => {
      btn.disabled = atStart;
      btn.setAttribute('aria-disabled', String(atStart));
    });
    nextBtns.forEach((btn) => {
      btn.disabled = atEnd;
      btn.setAttribute('aria-disabled', String(atEnd));
    });

    const stopCount = maxIndex + 1;
    if (dots.length !== stopCount) {
      dots = buildDots(stopCount);
    }
    dots.forEach((dot, idx) => {
      const isActive = idx === currentIndex;
      dot.classList.toggle('is-active', isActive);
      dot.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
  };

  const stepBy = (delta) => {
    const { maxIndex } = getStepMetrics();
    currentIndex = Math.min(maxIndex, Math.max(0, currentIndex + delta));
    renderCarousel();
  };

  prevBtns.forEach((btn) => btn.addEventListener('click', () => stepBy(-1)));
  nextBtns.forEach((btn) => btn.addEventListener('click', () => stepBy(1)));

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      dots = [];
      renderCarousel();
    }, 120);
  });

  renderCarousel();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRegionsCarousel);
} else {
  initRegionsCarousel();
}
