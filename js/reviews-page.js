/**
 * Dedicated Reviews Page Interactive Script
 * Handles Region Filtering, Live Search, Helpful Vote Buttons, Modal, Live API Sync, and FAQ Accordion
 */
import { apiRequest, escapeHtml } from './api-client.js';

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('review-search-input');
  const filterPills = document.querySelectorAll('.filter-pill-btn');
  const reviewsGrid = document.getElementById('reviews-grid-container');
  const noResultsEl = document.getElementById('no-reviews-found');
  const resetBtn = document.getElementById('reset-filter-btn');

  let activeRegion = 'all';

  function filterCards() {
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const reviewCards = document.querySelectorAll('.review-card-standalone');
    let visibleCount = 0;

    reviewCards.forEach(card => {
      const cardRegion = card.getAttribute('data-region') || 'all';
      const cardText = card.innerText.toLowerCase();

      const matchesRegion = (activeRegion === 'all' || cardRegion === activeRegion);
      const matchesQuery = (query === '' || cardText.includes(query));

      if (matchesRegion && matchesQuery) {
        card.style.display = 'flex';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    if (noResultsEl) {
      noResultsEl.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  // 1. Region Filter Pills
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeRegion = pill.getAttribute('data-region') || 'all';
      filterCards();
    });
  });

  // 2. Live Search Input
  if (searchInput) {
    searchInput.addEventListener('input', filterCards);
  }

  // 2b. Reset Filter Button in No-Results Box
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      filterPills.forEach(p => p.classList.remove('active'));
      const allPill = document.querySelector('.filter-pill-btn[data-region="all"]');
      if (allPill) allPill.classList.add('active');
      activeRegion = 'all';
      filterCards();
    });
  }

  // 3. Helpful Vote Counter (delegated so dynamically loaded DB reviews also work)
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.review-helpful-btn');
    if (!btn) return;
    const countEl = btn.querySelector('.vote-count');
    if (!countEl) return;

    const reviewId = btn.getAttribute('data-review-id');
    let currentCount = parseInt(countEl.innerText, 10) || 0;
    if (btn.classList.contains('voted')) {
      btn.classList.remove('voted');
      countEl.innerText = Math.max(0, currentCount - 1);
    } else {
      btn.classList.add('voted');
      countEl.innerText = currentCount + 1;
      if (reviewId) {
        try {
          const updated = await apiRequest(`/public/reviews/${encodeURIComponent(reviewId)}/helpful`, { method: 'POST', body: '{}' });
          if (updated && typeof updated.helpfulCount === 'number') {
            countEl.innerText = updated.helpfulCount;
          }
        } catch (_err) {
          // Keep optimistic UI count if API unavailable
        }
      }
    }
  });

  // 3b. Hydrate newly approved reviews from Backend DB
  async function loadApprovedDbReviews() {
    if (!reviewsGrid) return;
    try {
      const data = await apiRequest('/public/reviews', { method: 'GET' });
      const list = Array.isArray(data && data.reviews) ? data.reviews : [];
      if (list.length === 0) return;

      const existingNames = new Set(
        Array.from(reviewsGrid.querySelectorAll('.review-author-name')).map((el) => el.textContent.trim().toLowerCase())
      );

      for (const rev of list) {
        const author = (rev.authorName || '').trim();
        if (!author || existingNames.has(author.toLowerCase())) continue;
        existingNames.add(author.toLowerCase());

        const pkgSlug = (rev.package && rev.package.slug) || '';
        let regionAttr = 'all';
        if (/everest|gokyo|ebc/.test(pkgSlug)) regionAttr = 'everest';
        else if (/annapurna|mardi|poon/.test(pkgSlug)) regionAttr = 'annapurna';
        else if (/manaslu|tsum/.test(pkgSlug)) regionAttr = 'manaslu';
        else if (/langtang/.test(pkgSlug)) regionAttr = 'langtang';
        else if (/mustang/.test(pkgSlug)) regionAttr = 'mustang';
        else if (/peak|climb/.test(pkgSlug)) regionAttr = 'climbing';

        const initials = author.split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || 'TR';
        const stars = '★'.repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)));

        const card = document.createElement('article');
        card.className = 'review-card-standalone';
        card.setAttribute('data-region', regionAttr);
        card.innerHTML = `
          <div>
            <div class="review-card-top-bar">
              <span class="verified-shield-badge">${rev.isVerified ? 'Verified Expedition' : 'Traveler Story'}</span>
              <span class="stars-gold">${stars}</span>
            </div>
            <div class="review-user-header">
              <div class="review-avatar-circle" style="background: linear-gradient(135deg, #10271F, #22845F);">${escapeHtml(initials)}</div>
              <div>
                <strong class="review-author-name">${escapeHtml(author)}</strong>
                <span style="color: #626563; font-size: 0.85rem;">${escapeHtml(rev.authorCountry || 'Global Traveler')}${rev.travelDateLabel ? ` • ${escapeHtml(rev.travelDateLabel)}` : ''}</span>
              </div>
            </div>
            <div class="review-tags-row">
              ${rev.package ? `<a href="trek/${escapeHtml(rev.package.slug)}/" class="review-trek-link-pill">${escapeHtml(rev.package.title)}</a>` : ''}
              ${rev.guideName ? `<span class="review-guide-link">Guide: ${escapeHtml(rev.guideName)}</span>` : ''}
            </div>
            ${rev.title ? `<h3 style="font-size: 1.25rem; color: #1B2921; margin: 12px 0 8px 0; line-height: 1.35;">"${escapeHtml(rev.title)}"</h3>` : ''}
            <p style="color: #4B5563; font-size: 0.95rem; line-height: 1.65; margin-bottom: 14px;">"${escapeHtml(rev.body)}"</p>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 14px; border-top: 1px solid #EEF2F0; margin-top: 10px;">
            <button type="button" class="review-helpful-btn" data-review-id="${escapeHtml(rev.id)}">
              Helpful (<span class="vote-count">${Number(rev.helpfulCount) || 0}</span>)
            </button>
            <span style="color: #8B9B91; font-size: 0.8rem; font-weight: 600;">Verified Trekker Review</span>
          </div>
        `;
        reviewsGrid.prepend(card);
      }
      filterCards();
    } catch (_err) {
      // Non-blocking: keep static reviews if API is offline
    }
  }
  loadApprovedDbReviews();

  // 4. Leave a Review Modal
  const reviewModal = document.getElementById('leave-review-modal');
  const openModalBtns = document.querySelectorAll('.open-review-modal-btn');
  const closeModalBtn = document.getElementById('review-modal-close-btn');
  const reviewForm = document.getElementById('leave-review-form');

  openModalBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (reviewModal) {
        reviewModal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  function closeReviewModal() {
    if (reviewModal) {
      reviewModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeReviewModal);
  }

  if (reviewModal) {
    reviewModal.addEventListener('click', (e) => {
      if (e.target === reviewModal) {
        closeReviewModal();
      }
    });
  }

  // Close modal on Escape key press
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && reviewModal && reviewModal.classList.contains('active')) {
      closeReviewModal();
    }
  });

  // 4b. Modal Star Rating Selector
  const starBtns = document.querySelectorAll('.modal-star-btn');
  const starInput = document.getElementById('review-rating-input');
  starBtns.forEach(star => {
    star.addEventListener('click', () => {
      const rating = parseInt(star.getAttribute('data-val'), 10) || 5;
      if (starInput) starInput.value = rating;
      starBtns.forEach(s => {
        const val = parseInt(s.getAttribute('data-val'), 10) || 0;
        s.style.color = val <= rating ? '#E9A544' : '#CBD5E1';
      });
    });
  });

  // 5. Form Submission Handler
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = reviewForm.querySelector('button[type="submit"]');
      const authorName = document.getElementById('review-author-name')?.value.trim() || '';
      const authorCountry = document.getElementById('review-author-country')?.value.trim() || '';
      const packageSlug = document.getElementById('review-trek-select')?.value || '';
      const guideName = document.getElementById('review-guide-name')?.value.trim() || '';
      const title = document.getElementById('review-headline')?.value.trim() || '';
      const body = document.getElementById('review-story')?.value.trim() || '';
      const rating = parseInt(document.getElementById('review-rating-input')?.value || '5', 10) || 5;

      let errorEl = document.getElementById('review-form-error');
      if (!errorEl) {
        errorEl = document.createElement('p');
        errorEl.id = 'review-form-error';
        errorEl.style.cssText = 'display:none;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;padding:10px 14px;border-radius:8px;font-size:0.9rem;margin-bottom:14px;';
        if (submitBtn) reviewForm.insertBefore(errorEl, submitBtn);
      }
      errorEl.style.display = 'none';

      if (body.length < 10) {
        errorEl.textContent = 'Please write at least 10 characters in your mountain story.';
        errorEl.style.display = 'block';
        document.getElementById('review-story')?.focus();
        return;
      }

      const origBtnText = submitBtn ? submitBtn.innerText : 'Submit Verified Review ↗';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Submitting Your Review...';
      }

      try {
        await apiRequest('/public/reviews', {
          method: 'POST',
          body: JSON.stringify({
            authorName,
            authorCountry,
            packageSlug: packageSlug || undefined,
            guideName: guideName || undefined,
            rating,
            title: title || undefined,
            body
          })
        });

        reviewForm.innerHTML = `
          <div style="text-align: center; padding: 32px 16px;">
            <div style="width: 68px; height: 68px; background: #F0F7F1; color: #087F52; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 18px; border: 2px solid #AAD9BD;">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#087F52" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <h3 style="font-size: 1.65rem; color: #1B2921; margin-bottom: 10px;">Review Submitted Successfully!</h3>
            <p style="color: #65736B; font-size: 1rem; line-height: 1.6; max-width: 480px; margin: 0 auto 24px auto;">
              Dhanyabad, ${escapeHtml(authorName)}! Thank you for sharing your Himalayan expedition memories with Nepal Unique Treks. Your review has been saved and will appear once verified.
            </p>
            <button type="button" id="review-success-close-btn" class="btn btn-primary" style="padding: 12px 30px; border-radius: 50px;">Close Window</button>
          </div>
        `;
        const successCloseBtn = document.getElementById('review-success-close-btn');
        if (successCloseBtn) {
          successCloseBtn.addEventListener('click', closeReviewModal);
        }
      } catch (err) {
        errorEl.textContent = err.message || 'Could not submit your review right now. Please try again.';
        errorEl.style.display = 'block';
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = origBtnText;
        }
      }
    });
  }

  // 6. FAQ Accordion Toggle
  const faqHeaders = document.querySelectorAll('.faq-accordion-header');
  faqHeaders.forEach(header => {
    header.addEventListener('click', (e) => {
      e.preventDefault();
      const item = header.parentElement;
      const isOpen = item.classList.contains('open') || item.classList.contains('active');
      
      document.querySelectorAll('.faq-accordion-item').forEach(el => el.classList.remove('open', 'active'));
      
      if (!isOpen) {
        item.classList.add('open', 'active');
      }
    });
  });
});
