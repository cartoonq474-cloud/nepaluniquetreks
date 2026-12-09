/**
 * How It Works — Carousel Controller
 * Shows 4 cards at a time on desktop, slides to reveal the 5th.
 * Responsive: 3 on tablet, 2 on mobile.
 */
(function () {
  'use strict';

  function initHowItWorksCarousel() {
    const container = document.querySelector('.how-works-cards-grid.grid-5');
    const track = document.querySelector('.how-works-cards-track');
    const prevBtn = document.querySelector('.how-works-bottom-bar .prev-btn');
    const nextBtn = document.querySelector('.how-works-bottom-bar .next-btn');
    const progressFill = document.querySelector('.how-progress-line-fill');

    if (!container || !track || !prevBtn || !nextBtn) return;

    const cards = track.querySelectorAll('.how-step-card');
    const totalCards = cards.length;
    if (!totalCards) return;

    let currentIndex = 0;

    function getVisibleCount() {
      const width = window.innerWidth;
      if (width <= 640) return 2;
      if (width <= 1024) return 3;
      return 4;
    }

    function getGap() {
      const styles = window.getComputedStyle(track);
      const parsed = parseFloat(styles.columnGap || styles.gap || '20');
      return Number.isFinite(parsed) ? parsed : 20;
    }

    function getMaxIndex() {
      return Math.max(0, totalCards - getVisibleCount());
    }

    function updateCarousel() {
      const visibleCount = getVisibleCount();
      const maxIndex = getMaxIndex();

      // Clamp current index
      if (currentIndex > maxIndex) currentIndex = maxIndex;
      if (currentIndex < 0) currentIndex = 0;

      // Calculate card width and gap from actual rendered styles
      const cardWidth = cards[0].getBoundingClientRect().width;
      const gap = getGap();
      const offset = currentIndex * (cardWidth + gap);
      track.style.transform = 'translateX(-' + offset + 'px)';

      // Update button states
      const atStart = currentIndex <= 0;
      const atEnd = currentIndex >= maxIndex;

      prevBtn.classList.toggle('disabled', atStart);
      prevBtn.disabled = atStart;
      prevBtn.setAttribute('aria-disabled', String(atStart));

      nextBtn.classList.toggle('disabled', atEnd);
      nextBtn.disabled = atEnd;
      nextBtn.setAttribute('aria-disabled', String(atEnd));

      // Update progress bar
      if (progressFill) {
        const progress = maxIndex === 0 ? 100 : ((currentIndex + visibleCount) / totalCards) * 100;
        progressFill.style.width = Math.min(progress, 100) + '%';
      }
    }

    prevBtn.addEventListener('click', function () {
      if (currentIndex > 0) {
        currentIndex--;
        updateCarousel();
      }
    });

    nextBtn.addEventListener('click', function () {
      if (currentIndex < getMaxIndex()) {
        currentIndex++;
        updateCarousel();
      }
    });

    // Touch swipe support for mobile/tablet
    let touchStartX = 0;
    let touchStartY = 0;
    container.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    container.addEventListener('touchend', function (e) {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0 && currentIndex < getMaxIndex()) {
          currentIndex++;
          updateCarousel();
        } else if (dx > 0 && currentIndex > 0) {
          currentIndex--;
          updateCarousel();
        }
      }
    }, { passive: true });

    // Recalculate on resize
    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        updateCarousel();
      }, 150);
    });

    // Initial state
    updateCarousel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHowItWorksCarousel);
  } else {
    initHowItWorksCarousel();
  }
})();
