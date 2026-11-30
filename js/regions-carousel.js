/**
 * Interactive Carousel Slider for Explore Nepal by Trekking Region (#regions)
 * Matches the Peak Climbing Packages horizontal carousel interaction without auto-scrolling.
 * Displays 4 cards per frame on desktop, 2 on tablet (<= 1024px), 1 on mobile (<= 640px).
 */

function initRegionsCarousel() {
  const container = document.getElementById('regions-carousel-container');
  const prevBtn = document.getElementById('regions-prev-btn');
  const nextBtn = document.getElementById('regions-next-btn');
  const dotsWrap = document.querySelector('#regions .regions-carousel-dots');

  if (!container) return;

  const cards = Array.from(container.querySelectorAll('.dest-package-card'));
  if (cards.length === 0) return;

  const getMetrics = () => {
    const card = cards[0];
    const styles = window.getComputedStyle(container);
    const gap = parseFloat(styles.columnGap || styles.gap || '20') || 20;
    const step = card ? card.offsetWidth + gap : container.offsetWidth;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const visibleCount = step > 0
      ? Math.max(1, Math.min(cards.length, Math.round((container.clientWidth + gap) / step)))
      : 1;
    const stopCount = Math.max(1, cards.length - visibleCount + 1);
    return { step, maxScroll, stopCount };
  };

  const applyDotState = (dots, activeIndex) => {
    dots.forEach((dot, index) => {
      const isActive = index === activeIndex;
      dot.classList.toggle('active', isActive);
      dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      if (isActive) {
        dot.style.background = '#087F52';
        dot.style.width = '48px';
        dot.style.borderRadius = '10px';
      } else {
        dot.style.background = '#C7D3CB';
        dot.style.width = '8px';
        dot.style.borderRadius = '50%';
      }
    });
  };

  let dots = Array.from(dotsWrap ? dotsWrap.querySelectorAll('.carousel-dot') : []);

  const syncDotsStructure = (stopCount) => {
    if (!dotsWrap || dots.length === stopCount) return;
    dotsWrap.innerHTML = '';
    const rebuilt = [];
    for (let i = 0; i < stopCount; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot';
      dot.setAttribute('aria-label', `Show trekking regions ${i + 1}`);
      dot.style.height = '6px';
      dot.style.padding = '0';
      dot.style.border = 'none';
      dot.style.display = 'inline-block';
      dot.style.cursor = 'pointer';
      dotsWrap.appendChild(dot);
      rebuilt.push(dot);
    }
    dots = rebuilt;
    bindDotListeners();
  };

  const scrollToStop = (index) => {
    const { step, maxScroll, stopCount } = getMetrics();
    const clamped = Math.max(0, Math.min(stopCount - 1, index));
    const targetLeft = clamped === stopCount - 1 ? maxScroll : Math.min(maxScroll, clamped * step);
    container.scrollTo({
      left: targetLeft,
      behavior: 'smooth',
    });
  };

  const bindDotListeners = () => {
    dots.forEach((dot, index) => {
      dot.onclick = () => scrollToStop(index);
    });
  };

  const syncScrollUI = () => {
    const { step, maxScroll, stopCount } = getMetrics();
    syncDotsStructure(stopCount);

    const scrollLeft = container.scrollLeft;
    const atStart = scrollLeft <= 4;
    const atEnd = maxScroll <= 4 || scrollLeft >= maxScroll - 4;

    if (prevBtn) {
      prevBtn.classList.toggle('is-edge', atStart);
      prevBtn.setAttribute('aria-disabled', String(atStart));
    }
    if (nextBtn) {
      nextBtn.classList.toggle('is-edge', atEnd);
      nextBtn.setAttribute('aria-disabled', String(atEnd));
    }

    if (dots.length > 0) {
      let activeIndex = 0;
      if (atEnd) {
        activeIndex = dots.length - 1;
      } else if (step > 0) {
        activeIndex = Math.min(dots.length - 1, Math.max(0, Math.round(scrollLeft / step)));
      }
      applyDotState(dots, activeIndex);
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const { step } = getMetrics();
      container.scrollBy({ left: -step, behavior: 'smooth' });
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const { step } = getMetrics();
      container.scrollBy({ left: step, behavior: 'smooth' });
    });
  }

  bindDotListeners();
  container.addEventListener('scroll', syncScrollUI, { passive: true });
  window.addEventListener('resize', syncScrollUI);
  syncScrollUI();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRegionsCarousel);
} else {
  initRegionsCarousel();
}
