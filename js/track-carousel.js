/**
 * Shared Horizontal Track Carousel Controller
 * Supports responsive multi-card tracks with desktop arrows, mobile bottom controls,
 * dynamic pagination dots, keyboard navigation, refresh() for dynamic content,
 * and deterministic one-by-one card scrolling.
 */
export function initTrackCarousel({
  container,
  track = null,
  prevBtns = [],
  nextBtns = [],
  dotsWrap = null,
  cardSelector,
  dotClass = 'carousel-dot',
  dotLabelPrefix = 'Show slide',
  onResize = null,
}) {
  if (!container) return null;

  const gapEl = track || container;
  let cards = Array.from(gapEl.querySelectorAll(cardSelector));
  const prevList = prevBtns.filter(Boolean);
  const nextList = nextBtns.filter(Boolean);
  let dots = [];
  let currentIndex = 0;
  let isProgrammatic = false;
  let animRaf = 0;

  const getMetrics = () => {
    if (cards.length === 0) {
      return { step: container.clientWidth || 1, paddingLeft: 0, maxScroll: 0, stopCount: 1 };
    }
    const firstCard = cards[0];
    const containerStyles = window.getComputedStyle(container);
    const trackStyles = track ? window.getComputedStyle(track) : containerStyles;
    const gap = parseFloat(trackStyles.columnGap || trackStyles.gap || '20') || 20;
    const paddingLeft =
      (parseFloat(containerStyles.paddingLeft || '0') || 0) +
      (track ? parseFloat(trackStyles.paddingLeft || '0') || 0 : 0);
    const cardWidth = firstCard ? firstCard.getBoundingClientRect().width : container.clientWidth;
    const step = cardWidth + gap;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const visibleCount =
      step > 0
        ? Math.max(1, Math.min(cards.length, Math.round((container.clientWidth + gap) / step)))
        : 1;
    const stopCount = Math.max(1, cards.length - visibleCount + 1);
    return { step, paddingLeft, maxScroll, stopCount };
  };

  const getActiveIndex = (scrollLeft, step, maxScroll, stopCount) => {
    if (maxScroll <= 4 || scrollLeft >= maxScroll - 4) return stopCount - 1;
    if (scrollLeft <= 4 || step <= 0) return 0;
    return Math.min(stopCount - 1, Math.max(0, Math.round(scrollLeft / step)));
  };

  const applyDotState = (activeIndex) => {
    dots.forEach((dot, index) => {
      const isActive = index === activeIndex;
      dot.classList.toggle('active', isActive);
      dot.classList.toggle('is-active', isActive);
      dot.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
  };

  const updateEdgeButtons = (atStart, atEnd) => {
    prevList.forEach((btn) => {
      btn.disabled = atStart;
      btn.classList.toggle('is-edge', atStart);
      btn.setAttribute('aria-disabled', String(atStart));
    });

    nextList.forEach((btn) => {
      btn.disabled = atEnd;
      btn.classList.toggle('is-edge', atEnd);
      btn.setAttribute('aria-disabled', String(atEnd));
    });
  };

  const cancelAnimation = () => {
    if (animRaf) {
      window.cancelAnimationFrame(animRaf);
      animRaf = 0;
    }
    isProgrammatic = false;
    container.style.scrollSnapType = '';
    container.style.scrollBehavior = '';
  };

  const syncDotsStructure = (stopCount) => {
    if (!dotsWrap) return;
    if (dots.length === stopCount) return;

    dotsWrap.innerHTML = '';
    const rebuilt = [];
    for (let i = 0; i < stopCount; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = dotClass;
      dot.setAttribute('aria-label', `${dotLabelPrefix} ${i + 1} of ${stopCount}`);
      dot.addEventListener('click', () => scrollToStop(i));
      dotsWrap.appendChild(dot);
      rebuilt.push(dot);
    }
    dots = rebuilt;
  };

  const syncScrollUI = () => {
    const { step, maxScroll, stopCount } = getMetrics();
    syncDotsStructure(stopCount);

    if (isProgrammatic) return;

    const scrollLeft = container.scrollLeft;
    const activeIndex = getActiveIndex(scrollLeft, step, maxScroll, stopCount);
    currentIndex = activeIndex;

    const atStart = maxScroll <= 4 || scrollLeft <= 4;
    const atEnd = maxScroll <= 4 || scrollLeft >= maxScroll - 4;

    updateEdgeButtons(atStart, atEnd);

    if (dots.length > 0) {
      applyDotState(activeIndex);
    }
  };

  const scrollToStop = (index) => {
    if (cards.length === 0) return;

    const { step, paddingLeft, maxScroll, stopCount } = getMetrics();
    syncDotsStructure(stopCount);

    const clamped = Math.max(0, Math.min(stopCount - 1, index));
    currentIndex = clamped;

    const targetCard = cards[clamped];
    const containerRect = container.getBoundingClientRect();
    const cardRect = targetCard ? targetCard.getBoundingClientRect() : null;
    const cardOffset = cardRect
      ? Math.max(0, cardRect.left - containerRect.left + container.scrollLeft - paddingLeft)
      : clamped * step;

    const targetLeft =
      clamped === 0
        ? 0
        : clamped === stopCount - 1
          ? maxScroll
          : Math.min(maxScroll, cardOffset);

    updateEdgeButtons(maxScroll <= 4 || clamped === 0, maxScroll <= 4 || clamped >= stopCount - 1);
    if (dots.length > 0) {
      applyDotState(clamped);
    }

    if (animRaf) {
      window.cancelAnimationFrame(animRaf);
      animRaf = 0;
    }

    const startLeft = container.scrollLeft;
    const deltaLeft = targetLeft - startLeft;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    isProgrammatic = true;
    container.style.scrollSnapType = 'none';
    container.style.scrollBehavior = 'auto';

    if (prefersReducedMotion || Math.abs(deltaLeft) < 1) {
      container.scrollLeft = targetLeft;
      cancelAnimation();
      syncScrollUI();
      return;
    }

    const duration = 280;
    const startTime = performance.now();

    const tick = (now) => {
      if (!isProgrammatic) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      container.scrollLeft = startLeft + deltaLeft * eased;

      if (progress < 1) {
        animRaf = window.requestAnimationFrame(tick);
      } else {
        container.scrollLeft = targetLeft;
        cancelAnimation();
        syncScrollUI();
      }
    };

    animRaf = window.requestAnimationFrame(tick);
  };

  const stepBy = (delta) => {
    const { step, maxScroll, stopCount } = getMetrics();
    if (!isProgrammatic) {
      currentIndex = getActiveIndex(container.scrollLeft, step, maxScroll, stopCount);
    }
    scrollToStop(currentIndex + delta);
  };

  prevList.forEach((btn) => btn.addEventListener('click', () => stepBy(-1)));
  nextList.forEach((btn) => btn.addEventListener('click', () => stepBy(1)));

  container.addEventListener('pointerdown', cancelAnimation, { passive: true });
  container.addEventListener('touchstart', cancelAnimation, { passive: true });
  container.addEventListener('wheel', cancelAnimation, { passive: true });

  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    }
  });

  let scrollRaf = 0;
  container.addEventListener(
    'scroll',
    () => {
      if (isProgrammatic || scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        syncScrollUI();
      });
    },
    { passive: true }
  );

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      cancelAnimation();
      if (typeof onResize === 'function') onResize();
      dots = [];
      syncScrollUI();
    }, 120);
  });

  const refresh = ({ resetScroll = false } = {}) => {
    cancelAnimation();
    cards = Array.from(gapEl.querySelectorAll(cardSelector));
    dots = [];
    if (resetScroll) {
      currentIndex = 0;
      container.style.scrollBehavior = 'auto';
      container.scrollLeft = 0;
      container.style.scrollBehavior = '';
    }
    syncScrollUI();
  };

  if (typeof onResize === 'function') onResize();
  syncScrollUI();

  return { refresh, syncScrollUI };
}
