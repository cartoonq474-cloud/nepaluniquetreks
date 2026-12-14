/**
 * Nepal Unique Treks — Newsletter Subscription Handler
 * Submits `#newsletter-form` to POST /api/v1/public/newsletter
 */
import { apiRequest } from './api-client.js';

function initNewsletterForm() {
  const form = document.getElementById('newsletter-form');
  const emailInput = document.getElementById('newsletter-email-input');
  if (!form || !emailInput) return;

  // Remove any legacy inline onsubmit attribute
  form.removeAttribute('onsubmit');

  let statusEl = document.getElementById('newsletter-status-msg');
  if (!statusEl) {
    statusEl = document.createElement('p');
    statusEl.id = 'newsletter-status-msg';
    statusEl.setAttribute('aria-live', 'polite');
    statusEl.style.cssText = 'margin-top:12px;font-size:0.9rem;font-weight:600;display:none;';
    form.insertAdjacentElement('afterend', statusEl);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!email) {
      emailInput.focus();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : 'SUBSCRIBE';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'SAVING...';
    }
    statusEl.style.display = 'none';

    try {
      const data = await apiRequest('/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({
          email,
          sourceUrl: window.location.href
        })
      });

      statusEl.style.color = '#059669';
      statusEl.textContent =
        data && data.alreadySubscribed
          ? 'You are already subscribed to Nepal Unique Treks trail & weather updates!'
          : 'Thank you for subscribing to Nepal Unique Treks updates!';
      statusEl.style.display = 'block';
      if (!(data && data.alreadySubscribed)) {
        form.reset();
      }
    } catch (err) {
      statusEl.style.color = '#dc2626';
      statusEl.textContent = err.message || 'Unable to subscribe right now. Please try again.';
      statusEl.style.display = 'block';
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNewsletterForm);
} else {
  initNewsletterForm();
}
