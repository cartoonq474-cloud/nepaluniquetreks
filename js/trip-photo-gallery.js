/**
 * Trip Photo Gallery & Cinema Lightbox Controller
 * Supports:
 * - Hero 5-photo collage click-to-lightbox & "See all photos" click-to-grid
 * - Dual-mode modal: Editorial Grid Overview <-> Fullscreen Cinema Lightbox
 * - Category filtering with live photo counts
 * - Interactive bottom filmstrip with auto-centering
 * - Keyboard navigation (Escape, ArrowLeft, ArrowRight, G)
 * - Touch swipe navigation & click-to-zoom on lightbox stage
 * - Accessible focus management & scroll locking
 */

function initTripPhotoGallery() {
  const modal = document.getElementById('media-modal');
  if (!modal) return;

  const gridEl = modal.querySelector('[data-tpg-grid]');
  const cardNodes = Array.from(modal.querySelectorAll('.tpg-card'));
  if (!cardNodes.length) return;

  // Build normalized photo collection from semantic HTML cards (Vite-safe resolved src)
  const photos = cardNodes.map((card, index) => {
    const img = card.querySelector('img');
    return {
      index,
      card,
      src: img ? img.getAttribute('src') : '',
      alt: img ? img.getAttribute('alt') || '' : '',
      title: card.getAttribute('data-title') || (img ? img.getAttribute('alt') : '') || `Photo ${index + 1}`,
      location: card.getAttribute('data-location') || 'Nepal Himalayas',
      altitude: card.getAttribute('data-altitude') || '',
      category: card.getAttribute('data-category') || 'all',
      categoryLabel: card.getAttribute('data-category-label') || 'Expedition',
      caption: card.getAttribute('data-caption') || ''
    };
  });

  // Modal UI elements
  const filterBtns = Array.from(modal.querySelectorAll('[data-tpg-filter]'));
  const gridCountEl = modal.querySelector('[data-tpg-grid-count]');
  const openSlideshowBtn = modal.querySelector('[data-tpg-open-slideshow]');
  const backToGridBtn = modal.querySelector('[data-tpg-back-grid]');
  const closeBtns = Array.from(modal.querySelectorAll('[data-tpg-close]'));

  // Lightbox elements
  const stageImg = modal.querySelector('[data-tpg-stage-img]');
  const stageLoader = modal.querySelector('[data-tpg-loader]');
  const stageWrap = modal.querySelector('[data-tpg-stage-wrap]');
  const counterEl = modal.querySelector('[data-tpg-counter]');
  const lbCategoryEl = modal.querySelector('[data-tpg-lb-category]');
  const lbTitleEl = modal.querySelector('[data-tpg-lb-title]');
  const lbMetaEl = modal.querySelector('[data-tpg-lb-meta]');
  const lbCaptionEl = modal.querySelector('[data-tpg-lb-caption]');
  const prevBtn = modal.querySelector('[data-tpg-prev]');
  const nextBtn = modal.querySelector('[data-tpg-next]');
  const zoomBtn = modal.querySelector('[data-tpg-zoom]');
  const filmstripEl = modal.querySelector('[data-tpg-filmstrip]');

  // State
  let activeCategory = 'all';
  let filteredPhotos = photos.slice();
  let currentFilteredPos = 0;
  let currentView = 'grid'; // 'grid' | 'lightbox'
  let isZoomed = false;
  let lastTriggerEl = null;

  const getScrollLockTargets = () => [document.documentElement, document.body];

  function lockScroll() {
    getScrollLockTargets().forEach(el => el.classList.add('tpg-scroll-lock'));
  }

  function unlockScroll() {
    getScrollLockTargets().forEach(el => el.classList.remove('tpg-scroll-lock'));
  }

  function preloadImage(url) {
    if (!url) return;
    const pre = new Image();
    pre.src = url;
  }

  function setZoom(zoomState) {
    isZoomed = Boolean(zoomState);
    modal.classList.toggle('is-zoomed', isZoomed);
    if (zoomBtn) {
      zoomBtn.setAttribute('aria-pressed', isZoomed ? 'true' : 'false');
      zoomBtn.setAttribute('aria-label', isZoomed ? 'Reset zoom' : 'Zoom in photo');
      zoomBtn.title = isZoomed ? 'Reset zoom' : 'Zoom in';
    }
  }

  function applyCategoryFilter(category) {
    activeCategory = category || 'all';

    filterBtns.forEach(btn => {
      const isMatch = btn.getAttribute('data-tpg-filter') === activeCategory;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    filteredPhotos = photos.filter(p => activeCategory === 'all' || p.category === activeCategory);

    if (gridEl) {
      gridEl.classList.toggle('tpg-grid--filtered', activeCategory !== 'all');
    }

    photos.forEach(p => {
      const visible = activeCategory === 'all' || p.category === activeCategory;
      p.card.hidden = !visible;
    });

    if (gridCountEl) {
      const count = filteredPhotos.length;
      gridCountEl.textContent = `${count} ${count === 1 ? 'photo' : 'photos'}`;
    }

    rebuildFilmstrip();
  }

  function rebuildFilmstrip() {
    if (!filmstripEl) return;
    filmstripEl.innerHTML = '';

    filteredPhotos.forEach((photo, pos) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpg-thumb';
      btn.setAttribute('data-tpg-thumb-pos', String(pos));
      btn.setAttribute('aria-label', `View photo ${pos + 1}: ${photo.title}`);

      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.title;
      img.loading = 'lazy';
      btn.appendChild(img);

      btn.addEventListener('click', () => {
        showLightboxAt(pos);
      });

      filmstripEl.appendChild(btn);
    });
  }

  function syncActiveFilmstrip(pos) {
    if (!filmstripEl) return;
    const thumbs = filmstripEl.querySelectorAll('.tpg-thumb');
    thumbs.forEach((thumb, i) => {
      const isActive = i === pos;
      thumb.classList.toggle('active', isActive);
      thumb.setAttribute('aria-current', isActive ? 'true' : 'false');
      if (isActive && typeof thumb.scrollIntoView === 'function') {
        thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  function showLightboxAt(pos) {
    if (!filteredPhotos.length) return;
    const total = filteredPhotos.length;
    currentFilteredPos = ((pos % total) + total) % total;
    const photo = filteredPhotos[currentFilteredPos];

    setZoom(false);

    if (stageImg) {
      stageImg.classList.add('is-loading');
      if (stageLoader) stageLoader.classList.add('active');

      const nextSrc = photo.src;
      const onReady = () => {
        stageImg.classList.remove('is-loading');
        if (stageLoader) stageLoader.classList.remove('active');
      };

      stageImg.onload = onReady;
      stageImg.onerror = onReady;
      stageImg.src = nextSrc;
      stageImg.alt = photo.alt || photo.title;

      if (stageImg.complete && stageImg.naturalWidth > 0) {
        onReady();
      }
    }

    if (counterEl) {
      counterEl.textContent = `${currentFilteredPos + 1} / ${total}`;
    }
    if (lbCategoryEl) {
      lbCategoryEl.textContent = photo.categoryLabel;
    }
    if (lbTitleEl) {
      lbTitleEl.textContent = photo.title;
    }
    if (lbMetaEl) {
      lbMetaEl.textContent = photo.altitude ? `${photo.location} • ${photo.altitude}` : photo.location;
    }
    if (lbCaptionEl) {
      lbCaptionEl.textContent = photo.caption;
    }

    // Update nav buttons visibility when only 1 item
    const hasMultiple = total > 1;
    if (prevBtn) prevBtn.disabled = !hasMultiple;
    if (nextBtn) nextBtn.disabled = !hasMultiple;

    syncActiveFilmstrip(currentFilteredPos);

    // Preload adjacent photos for instant transitions
    if (hasMultiple) {
      const nextPhoto = filteredPhotos[(currentFilteredPos + 1) % total];
      const prevPhoto = filteredPhotos[(currentFilteredPos - 1 + total) % total];
      preloadImage(nextPhoto.src);
      preloadImage(prevPhoto.src);
    }
  }

  function setView(viewName) {
    currentView = viewName === 'lightbox' ? 'lightbox' : 'grid';
    modal.setAttribute('data-view', currentView);
    if (currentView !== 'lightbox') {
      setZoom(false);
    }
  }

  function openGallery({ view = 'grid', photoIndex = 0, triggerEl = null, resetFilter = false } = {}) {
    lastTriggerEl = triggerEl || document.activeElement;

    if (resetFilter && activeCategory !== 'all') {
      applyCategoryFilter('all');
    }

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    lockScroll();

    if (view === 'lightbox') {
      let targetPos = filteredPhotos.findIndex(p => p.index === photoIndex);
      if (targetPos === -1) {
        applyCategoryFilter('all');
        targetPos = Math.max(0, filteredPhotos.findIndex(p => p.index === photoIndex));
      }
      setView('lightbox');
      showLightboxAt(targetPos);
      if (backToGridBtn) {
        setTimeout(() => backToGridBtn.focus({ preventScroll: true }), 40);
      }
    } else {
      setView('grid');
      const gridScroll = modal.querySelector('.tpg-grid-body');
      if (gridScroll) gridScroll.scrollTop = 0;
      const firstClose = modal.querySelector('.tpg-grid-shell [data-tpg-close]');
      if (firstClose) {
        setTimeout(() => firstClose.focus({ preventScroll: true }), 40);
      }
    }
  }

  function closeGallery() {
    if (!modal.classList.contains('active')) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    setZoom(false);
    unlockScroll();

    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus({ preventScroll: true });
    }
  }

  // Wire hero collage triggers (5 tiles + "See all photos" button)
  const heroTiles = Array.from(document.querySelectorAll('.trek-gallery-collage [data-gallery-index]'));
  heroTiles.forEach(tile => {
    const openFromTile = () => {
      const idx = parseInt(tile.getAttribute('data-gallery-index') || '0', 10);
      openGallery({ view: 'lightbox', photoIndex: idx, triggerEl: tile, resetFilter: true });
    };

    tile.addEventListener('click', (e) => {
      if (e.target.closest('.trek-gallery-see-all-btn')) return;
      openFromTile();
    });

    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openFromTile();
      }
    });
  });

  const seeAllBtns = Array.from(document.querySelectorAll('.trek-gallery-see-all-btn'));
  seeAllBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openGallery({ view: 'grid', triggerEl: btn, resetFilter: true });
    });
  });

  // Wire grid cards -> open lightbox at clicked card
  photos.forEach(photo => {
    const openCard = () => {
      const pos = filteredPhotos.findIndex(p => p.index === photo.index);
      setView('lightbox');
      showLightboxAt(pos >= 0 ? pos : 0);
    };

    photo.card.addEventListener('click', openCard);
    photo.card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCard();
      }
    });
  });

  // Wire category filters
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-tpg-filter') || 'all';
      applyCategoryFilter(cat);
    });
  });

  // Wire view switches & close controls
  if (openSlideshowBtn) {
    openSlideshowBtn.addEventListener('click', () => {
      setView('lightbox');
      showLightboxAt(0);
    });
  }

  if (backToGridBtn) {
    backToGridBtn.addEventListener('click', () => {
      setView('grid');
    });
  }

  closeBtns.forEach(btn => {
    btn.addEventListener('click', closeGallery);
  });

  // Backdrop click to close
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeGallery();
    }
  });

  // Prev / Next navigation
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showLightboxAt(currentFilteredPos - 1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showLightboxAt(currentFilteredPos + 1);
    });
  }

  // Zoom toggle
  if (zoomBtn) {
    zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setZoom(!isZoomed);
    });
  }
  if (stageImg) {
    stageImg.addEventListener('click', (e) => {
      e.stopPropagation();
      setZoom(!isZoomed);
    });
  }

  // Touch swipe support on lightbox stage
  if (stageWrap) {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchActive = false;

    stageWrap.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || isZoomed) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchActive = true;
    }, { passive: true });

    stageWrap.addEventListener('touchend', (e) => {
      if (!touchActive || !e.changedTouches.length) return;
      touchActive = false;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0) {
          showLightboxAt(currentFilteredPos + 1);
        } else {
          showLightboxAt(currentFilteredPos - 1);
        }
      }
    }, { passive: true });
  }

  // Global keyboard shortcuts & focus trap while modal is active
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) return;

    if (e.key === 'Tab') {
      const activeShell = modal.querySelector(
        currentView === 'lightbox' ? '.tpg-lightbox-shell' : '.tpg-grid-shell'
      );
      if (activeShell) {
        const focusables = Array.from(
          activeShell.querySelectorAll('button:not([disabled]), [tabindex="0"]:not([hidden])')
        ).filter(el => el.offsetParent !== null);
        if (focusables.length) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      if (isZoomed) {
        setZoom(false);
      } else {
        closeGallery();
      }
    } else if (currentView === 'lightbox' && e.key === 'ArrowRight') {
      e.preventDefault();
      showLightboxAt(currentFilteredPos + 1);
    } else if (currentView === 'lightbox' && e.key === 'ArrowLeft') {
      e.preventDefault();
      showLightboxAt(currentFilteredPos - 1);
    } else if (e.key === 'g' || e.key === 'G') {
      if (currentView === 'lightbox') {
        e.preventDefault();
        setView('grid');
      }
    }
  });

  // Initial filter/filmstrip setup
  applyCategoryFilter('all');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTripPhotoGallery);
} else {
  initTripPhotoGallery();
}
