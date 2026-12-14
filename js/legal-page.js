// Interactive behavior for /legal/ — Lightbox Inspector & FAQ Accordion
document.addEventListener('DOMContentLoaded', () => {
  const docCards = Array.from(document.querySelectorAll('.legal-doc-card'));

  // 1. Document Lightbox Inspector Modal
  const modal = document.getElementById('legal-doc-modal');
  const modalMedia = document.getElementById('legal-modal-media');
  const modalImg = document.getElementById('legal-modal-img');
  const modalZoomBtn = document.getElementById('legal-modal-zoom');
  const modalAuthority = document.getElementById('legal-modal-authority');
  const modalTitle = document.getElementById('legal-modal-title');
  const modalReg = document.getElementById('legal-modal-reg');
  const modalValid = document.getElementById('legal-modal-valid');
  const modalDesc = document.getElementById('legal-modal-desc');
  const modalFullLink = document.getElementById('legal-modal-full-link');
  const modalCounter = document.getElementById('legal-modal-counter');
  const closeBtns = Array.from(document.querySelectorAll('[data-legal-modal-close]'));
  const prevBtn = document.getElementById('legal-modal-prev');
  const nextBtn = document.getElementById('legal-modal-next');

  let activeVisibleCards = [];
  let currentIndex = -1;
  let lastFocusedEl = null;

  const setZoom = (zoomed) => {
    if (!modalMedia || !modalZoomBtn) return;
    modalMedia.classList.toggle('is-zoomed', zoomed);
    modalZoomBtn.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
    const label = modalZoomBtn.querySelector('span');
    if (label) label.textContent = zoomed ? 'Reset Zoom' : 'Zoom In';
    if (!zoomed) {
      modalMedia.scrollTop = 0;
      modalMedia.scrollLeft = 0;
    }
  };

  const renderModalDoc = (index) => {
    if (!activeVisibleCards.length || index < 0 || index >= activeVisibleCards.length) return;
    currentIndex = index;
    setZoom(false);

    const card = activeVisibleCards[currentIndex];
    const thumbImg = card.querySelector('.legal-doc-thumb img');
    const src = (thumbImg && (thumbImg.currentSrc || thumbImg.getAttribute('src'))) || card.getAttribute('data-doc-src') || '';
    const title = card.getAttribute('data-doc-title') || '';
    const authority = card.getAttribute('data-doc-authority') || '';
    const reg = card.getAttribute('data-doc-reg') || '';
    const valid = card.getAttribute('data-doc-valid') || '';
    const desc = card.getAttribute('data-doc-desc') || '';

    if (modalImg) {
      modalImg.src = src;
      modalImg.alt = `${title} — ${authority}`;
    }
    if (modalAuthority) modalAuthority.textContent = authority;
    if (modalTitle) modalTitle.textContent = title;
    if (modalReg) modalReg.textContent = reg;
    if (modalValid) modalValid.textContent = valid;
    if (modalDesc) modalDesc.textContent = desc;
    if (modalFullLink) modalFullLink.href = src;
    if (modalCounter) {
      modalCounter.textContent = `${currentIndex + 1} / ${activeVisibleCards.length}`;
    }
  };

  const openModalForCard = (card) => {
    if (!modal || !card) return;
    activeVisibleCards = docCards.filter((c) => !c.hidden);
    const idx = activeVisibleCards.indexOf(card);
    if (idx === -1) return;

    lastFocusedEl = document.activeElement;
    renderModalDoc(idx);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const closeBtn = modal.querySelector('.legal-modal-close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    setZoom(false);
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  };

  docCards.forEach((card) => {
    const triggers = card.querySelectorAll('[data-open-doc-modal]');
    triggers.forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openModalForCard(card);
      });
      if (trigger.getAttribute('role') === 'button') {
        trigger.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModalForCard(card);
          }
        });
      }
    });
  });

  if (modalZoomBtn && modalMedia) {
    modalZoomBtn.addEventListener('click', () => {
      setZoom(!modalMedia.classList.contains('is-zoomed'));
    });
  }

  if (modalImg && modalMedia) {
    modalImg.addEventListener('click', () => {
      setZoom(!modalMedia.classList.contains('is-zoomed'));
    });
  }

  closeBtns.forEach((btn) => btn.addEventListener('click', closeModal));

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (!activeVisibleCards.length) return;
      const nextIdx = (currentIndex - 1 + activeVisibleCards.length) % activeVisibleCards.length;
      renderModalDoc(nextIdx);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (!activeVisibleCards.length) return;
      const nextIdx = (currentIndex + 1) % activeVisibleCards.length;
      renderModalDoc(nextIdx);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closeModal();
    } else if (e.key === 'ArrowLeft' && prevBtn) {
      prevBtn.click();
    } else if (e.key === 'ArrowRight' && nextBtn) {
      nextBtn.click();
    }
  });
});
