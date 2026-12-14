/**
 * Nepal Unique Treks — Custom Trip Builder Form Handler
 * Submits custom trip builder preferences to POST /api/v1/public/inquiries (source: CUSTOM_PLAN)
 */
import { apiRequest, escapeHtml } from './api-client.js';

function initCustomPlanForm() {
  const form = document.getElementById('custom-trip-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const regionEl = document.getElementById('custom-region');
    const durationEl = document.getElementById('custom-duration');
    const accEl = document.getElementById('custom-acc');
    const heliEl = document.getElementById('custom-heli');
    const paceEl = document.getElementById('custom-pace');
    const travelersEl = document.getElementById('custom-travelers');
    const nameEl = document.getElementById('cust-name');
    const emailEl = document.getElementById('cust-email');
    const notesEl = document.getElementById('cust-notes');
    const submitBtn = form.querySelector('button[type="submit"]');

    const name = nameEl ? nameEl.value.trim() : '';
    const email = emailEl ? emailEl.value.trim() : '';
    if (name.length < 2 || !email) {
      if (name.length < 2 && nameEl) nameEl.focus();
      else if (emailEl) emailEl.focus();
      return;
    }

    const regionVal = regionEl ? regionEl.value : 'everest';
    const regionLabel =
      regionEl && regionEl.options[regionEl.selectedIndex]
        ? regionEl.options[regionEl.selectedIndex].text
        : 'Himalayan Region';
    const durationVal = durationEl ? durationEl.value : '8-12';
    const accVal = accEl ? accEl.value : 'standard';
    const heliVal = heliEl ? heliEl.value : 'none';
    const paceVal = paceEl ? paceEl.value : 'standard';
    const travelersVal = travelersEl ? String(travelersEl.value || '2').trim() : '2';
    const notes = notesEl ? notesEl.value.trim() : '';

    let errorBox = document.getElementById('custom-plan-error-msg');
    if (!errorBox) {
      errorBox = document.createElement('p');
      errorBox.id = 'custom-plan-error-msg';
      errorBox.style.cssText =
        'display:none;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;padding:10px 14px;border-radius:8px;font-size:0.9rem;margin-bottom:14px;';
      if (submitBtn) form.insertBefore(errorBox, submitBtn);
    }
    errorBox.style.display = 'none';

    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Your Custom Proposal...';
    }

    const payload = {
      name,
      email,
      phone: 'Not provided',
      travelersLabel: `${travelersVal} ${Number(travelersVal) === 1 ? 'Traveler' : 'Travelers'}`,
      subject: `Custom Trip Plan: ${regionLabel}`,
      packageTitle: regionLabel,
      message:
        notes ||
        `Custom itinerary request for ${regionLabel} (${durationVal} days, ${accVal} accommodation, ${paceVal} pace).`,
      source: 'CUSTOM_PLAN',
      sourceUrl: window.location.href,
      customPlanJson: {
        region: regionVal,
        duration: durationVal,
        accommodation: accVal,
        helicopter: heliVal,
        pace: paceVal,
        travelers: travelersVal
      },
      clientEmailFallback: true
    };

    try {
      const data = await apiRequest('/public/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const refCode = (data && data.referenceCode) || '';
      const waUrl =
        (data && data.whatsappUrl) ||
        `https://wa.me/9779851023285?text=${encodeURIComponent(
          `Namaste Nepal Unique Treks! I submitted a custom trip request (${refCode}) for ${regionLabel}.`
        )}`;

      const card = form.closest('.card') || form.parentElement;
      if (card) {
        card.innerHTML = `
          <div style="text-align:center;padding:28px 14px;">
            <div style="width:68px;height:68px;margin:0 auto 18px;border-radius:50%;background:#ecfdf5;color:#059669;display:flex;align-items:center;justify-content:center;border:2px solid #a7f3d0;">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2 class="section-title" style="font-size:1.75rem;margin-bottom:10px;">Custom Proposal Request Received!</h2>
            <p style="color:#475569;font-size:1rem;line-height:1.65;max-width:520px;margin:0 auto 18px;">
              Namaste <strong>${escapeHtml(name)}</strong>! Our lead planner in Kathmandu has received your custom preferences for <strong>${escapeHtml(regionLabel)}</strong>.
              ${refCode ? `<br><span style="display:inline-block;margin-top:8px;padding:4px 12px;background:#f1f5f9;border-radius:999px;font-weight:700;color:#0f172a;font-size:0.88rem;">Reference: ${escapeHtml(refCode)}</span>` : ''}
            </p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px;">
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="background:#087F52;border-color:#087F52;">
                Chat on WhatsApp for Instant Reply
              </a>
              <button type="button" id="custom-plan-another-btn" class="btn" style="background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;">
                Create Another Plan
              </button>
            </div>
          </div>
        `;
        const anotherBtn = document.getElementById('custom-plan-another-btn');
        if (anotherBtn) {
          anotherBtn.addEventListener('click', () => window.location.reload());
        }
      }
    } catch (err) {
      errorBox.textContent = err.message || 'Could not submit your custom plan right now. Please try again or contact us on WhatsApp.';
      errorBox.style.display = 'block';
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCustomPlanForm);
} else {
  initCustomPlanForm();
}
