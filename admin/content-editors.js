(function () {
  'use strict';

  /**
   * Full Multi-Tab Package Editor — delegates to the 8-Tab Visual Package Editor in package-editor.js when available.
   */
  async function openFullPackageEditor(id, ctx) {
    if (window.NutPackageEditor && typeof window.NutPackageEditor.openPackageEditor === 'function') {
      return window.NutPackageEditor.openPackageEditor(id, ctx);
    }
    const { api, toast, esc, openModal, closeModal, onSaved, onOpenSections } = ctx;
    try {
      const res = await api(`/packages/${id}`);
      const p = res.data.package;
      let activeTab = 'basic';

      const highlightsArr = Array.isArray(p.highlightsJson) ? [...p.highlightsJson] : [];
      const inclusionsArr = Array.isArray(p.inclusionsJson) ? [...p.inclusionsJson] : [];
      const exclusionsArr = Array.isArray(p.exclusionsJson) ? [...p.exclusionsJson] : [];
      const daysArr = Array.isArray(p.itineraryDays) ? p.itineraryDays.map((d) => ({ ...d })) : [];
      const faqsArr = Array.isArray(p.faqs) ? p.faqs.map((f) => ({ ...f })) : [];

      const bodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <div class="sub-tabs" id="pkg-full-tabs" style="margin-bottom:0;">
            <button type="button" class="sub-tab active" data-pkgtab="basic">Basics &amp; Pricing</button>
            <button type="button" class="sub-tab" data-pkgtab="overview">Overview &amp; Highlights</button>
            <button type="button" class="sub-tab" data-pkgtab="itinerary">Itinerary (${daysArr.length})</button>
            <button type="button" class="sub-tab" data-pkgtab="inc">Includes / Excludes</button>
            <button type="button" class="sub-tab" data-pkgtab="faqs">FAQs (${faqsArr.length})</button>
          </div>
          <button type="button" id="pkg-open-sections-btn" class="btn btn-outline btn-xs">Edit Page Sections &nearr;</button>
        </div>

        <form id="pkg-full-form" class="form-stack">
          <div data-pkgpane="basic" class="form-stack">
            <div class="field">
              <label for="fp-title">Package Title</label>
              <input id="fp-title" type="text" value="${esc(p.title)}" required>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="fp-days">Duration (Days)</label>
                <input id="fp-days" type="number" min="1" max="365" value="${p.durationDays}" required>
              </div>
              <div class="field">
                <label for="fp-alt">Max Altitude (m)</label>
                <input id="fp-alt" type="number" min="0" max="9000" value="${p.maxAltitudeM || ''}">
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="fp-price">Regular Price (USD)</label>
                <input id="fp-price" type="number" min="0" step="1" value="${Number(p.startingPriceUsd || 0)}" required>
              </div>
              <div class="field">
                <label for="fp-lux-price">Luxury Price (USD, optional)</label>
                <input id="fp-lux-price" type="number" min="0" step="1" value="${p.luxuryPriceUsd ? Number(p.luxuryPriceUsd) : ''}">
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="fp-diff">Difficulty</label>
                <select id="fp-diff">
                  ${['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS'].map((d) =>
                    `<option value="${d}" ${p.difficulty === d ? 'selected' : ''}>${d}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="fp-status">Status</label>
                <select id="fp-status">
                  ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                    `<option value="${s}" ${p.status === s ? 'selected' : ''}>${s}</option>`
                  ).join('')}
                </select>
              </div>
            </div>
            <div class="form-grid-2">
              <label class="checkbox-row"><input id="fp-featured" type="checkbox" ${p.isFeatured ? 'checked' : ''}> Featured Package</label>
              <label class="checkbox-row"><input id="fp-por" type="checkbox" ${p.priceOnRequest ? 'checked' : ''}> Price On Request</label>
            </div>
            <div class="field">
              <label for="fp-summary">Hero Summary</label>
              <textarea id="fp-summary" rows="3">${esc(p.heroSummary || '')}</textarea>
            </div>
          </div>

          <div data-pkgpane="overview" class="form-stack" hidden>
            <div class="field">
              <label for="fp-highlights">Highlights (one per line)</label>
              <textarea id="fp-highlights" rows="6">${esc(highlightsArr.join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="fp-overview">Overview Rich HTML</label>
              <textarea id="fp-overview" class="code-textarea" rows="10">${esc(p.overviewHtml || '')}</textarea>
            </div>
          </div>

          <div data-pkgpane="itinerary" class="form-stack" hidden>
            <div id="fp-days-list" class="form-stack" style="gap:10px;">
              ${daysArr.map((d, i) => `
                <div class="repeater-card form-stack" data-day-row="${i}" style="gap:8px;">
                  <div class="form-grid-2">
                    <div class="field">
                      <label>Day #</label>
                      <input type="number" class="fp-day-num" min="1" value="${d.dayNumber || i + 1}">
                    </div>
                    <div class="field">
                      <label>Altitude (m)</label>
                      <input type="number" class="fp-day-alt" value="${d.altitudeM || ''}">
                    </div>
                  </div>
                  <div class="field">
                    <label>Day Title</label>
                    <input type="text" class="fp-day-title" value="${esc(d.title || '')}" required>
                  </div>
                  <div class="form-grid-2">
                    <div class="field">
                      <label>Meals</label>
                      <input type="text" class="fp-day-meals" value="${esc(d.meals || '')}">
                    </div>
                    <div class="field">
                      <label>Accommodation</label>
                      <input type="text" class="fp-day-acc" value="${esc(d.accommodation || '')}">
                    </div>
                  </div>
                  <div class="field">
                    <label>Description HTML</label>
                    <textarea class="fp-day-desc" rows="2">${esc(d.descriptionHtml || '')}</textarea>
                  </div>
                </div>
              `).join('') || '<p class="cell-sub">No itinerary days added yet.</p>'}
            </div>
            <button type="button" id="fp-add-day-btn" class="btn btn-outline btn-xs" style="align-self:flex-start;">+ Add Itinerary Day</button>
          </div>

          <div data-pkgpane="inc" class="form-stack" hidden>
            <div class="field">
              <label for="fp-includes">Price Includes (one item per line)</label>
              <textarea id="fp-includes" rows="7">${esc(inclusionsArr.join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="fp-excludes">Price Excludes (one item per line)</label>
              <textarea id="fp-excludes" rows="6">${esc(exclusionsArr.join('\n'))}</textarea>
            </div>
          </div>

          <div data-pkgpane="faqs" class="form-stack" hidden>
            <div id="fp-faqs-list" class="form-stack" style="gap:10px;">
              ${faqsArr.map((f, i) => `
                <div class="repeater-card form-stack" data-faq-row="${i}" style="gap:8px;">
                  <div class="field">
                    <label>Question #${i + 1}</label>
                    <input type="text" class="fp-faq-q" value="${esc(f.question || '')}">
                  </div>
                  <div class="field">
                    <label>Answer</label>
                    <textarea class="fp-faq-a" rows="2">${esc(f.answerHtml || '')}</textarea>
                  </div>
                </div>
              `).join('') || '<p class="cell-sub">No package FAQs added yet.</p>'}
            </div>
            <button type="button" id="fp-add-faq-btn" class="btn btn-outline btn-xs" style="align-self:flex-start;">+ Add FAQ</button>
          </div>

          <button type="submit" id="fp-save-btn" class="btn btn-primary">Save All Package Changes</button>
        </form>
      `;

      openModal(`Edit Package: ${p.title}`, bodyHtml, '820px');

      const modalBody = document.getElementById('modal-body');
      modalBody.querySelectorAll('[data-pkgtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.pkgtab;
          modalBody.querySelectorAll('[data-pkgtab]').forEach((b) => b.classList.toggle('active', b.dataset.pkgtab === activeTab));
          modalBody.querySelectorAll('[data-pkgpane]').forEach((pane) => {
            pane.hidden = pane.dataset.pkgpane !== activeTab;
          });
        });
      });

      modalBody.querySelector('#pkg-open-sections-btn').addEventListener('click', () => {
        closeModal();
        if (onOpenSections) onOpenSections(p);
      });

      modalBody.querySelector('#fp-add-day-btn').addEventListener('click', () => {
        const list = modalBody.querySelector('#fp-days-list');
        const idx = list.querySelectorAll('[data-day-row]').length;
        const div = document.createElement('div');
        div.className = 'repeater-card form-stack';
        div.setAttribute('data-day-row', String(idx));
        div.style.gap = '8px';
        div.innerHTML = `
          <div class="form-grid-2">
            <div class="field"><label>Day #</label><input type="number" class="fp-day-num" min="1" value="${idx + 1}"></div>
            <div class="field"><label>Altitude (m)</label><input type="number" class="fp-day-alt" value=""></div>
          </div>
          <div class="field"><label>Day Title</label><input type="text" class="fp-day-title" value="Day ${idx + 1}" required></div>
          <div class="form-grid-2">
            <div class="field"><label>Meals</label><input type="text" class="fp-day-meals" value="Breakfast, Lunch, Dinner"></div>
            <div class="field"><label>Accommodation</label><input type="text" class="fp-day-acc" value="Teahouse Lodge"></div>
          </div>
          <div class="field"><label>Description HTML</label><textarea class="fp-day-desc" rows="2"></textarea></div>
        `;
        list.appendChild(div);
      });

      modalBody.querySelector('#fp-add-faq-btn').addEventListener('click', () => {
        const list = modalBody.querySelector('#fp-faqs-list');
        const idx = list.querySelectorAll('[data-faq-row]').length;
        const div = document.createElement('div');
        div.className = 'repeater-card form-stack';
        div.setAttribute('data-faq-row', String(idx));
        div.style.gap = '8px';
        div.innerHTML = `
          <div class="field"><label>Question #${idx + 1}</label><input type="text" class="fp-faq-q" value=""></div>
          <div class="field"><label>Answer</label><textarea class="fp-faq-a" rows="2"></textarea></div>
        `;
        list.appendChild(div);
      });

      modalBody.querySelector('#pkg-full-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const saveBtn = modalBody.querySelector('#fp-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        const altRaw = modalBody.querySelector('#fp-alt').value.trim();
        const luxRaw = modalBody.querySelector('#fp-lux-price').value.trim();

        const itineraryDays = Array.from(modalBody.querySelectorAll('[data-day-row]'))
          .map((row, idx) => {
            const title = row.querySelector('.fp-day-title').value.trim();
            if (!title) return null;
            const altVal = row.querySelector('.fp-day-alt').value.trim();
            return {
              dayNumber: parseInt(row.querySelector('.fp-day-num').value || String(idx + 1), 10),
              title,
              altitudeM: altVal ? parseInt(altVal, 10) : null,
              meals: row.querySelector('.fp-day-meals').value.trim() || null,
              accommodation: row.querySelector('.fp-day-acc').value.trim() || null,
              descriptionHtml: row.querySelector('.fp-day-desc').value.trim() || null
            };
          })
          .filter(Boolean);

        const faqs = Array.from(modalBody.querySelectorAll('[data-faq-row]'))
          .map((row, idx) => {
            const question = row.querySelector('.fp-faq-q').value.trim();
            const answerHtml = row.querySelector('.fp-faq-a').value.trim();
            if (!question || !answerHtml) return null;
            return { category: 'GENERAL', question, answerHtml, sortOrder: idx };
          })
          .filter(Boolean);

        const toLines = (val) => String(val || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

        try {
          await api(`/packages/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: modalBody.querySelector('#fp-title').value.trim(),
              durationDays: parseInt(modalBody.querySelector('#fp-days').value, 10),
              maxAltitudeM: altRaw ? parseInt(altRaw, 10) : null,
              startingPriceUsd: parseFloat(modalBody.querySelector('#fp-price').value),
              luxuryPriceUsd: luxRaw ? parseFloat(luxRaw) : null,
              priceOnRequest: modalBody.querySelector('#fp-por').checked,
              difficulty: modalBody.querySelector('#fp-diff').value,
              status: modalBody.querySelector('#fp-status').value,
              isFeatured: modalBody.querySelector('#fp-featured').checked,
              heroSummary: modalBody.querySelector('#fp-summary').value.trim() || null,
              highlightsJson: toLines(modalBody.querySelector('#fp-highlights').value),
              overviewHtml: modalBody.querySelector('#fp-overview').value.trim() || null,
              inclusionsJson: toLines(modalBody.querySelector('#fp-includes').value),
              exclusionsJson: toLines(modalBody.querySelector('#fp-excludes').value),
              itineraryDays,
              faqs
            })
          });
          toast('Package updated successfully.');
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save All Package Changes';
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /**
   * Global Header & Footer Menu Editor inside Website Settings
   */
  function renderMenusManager(container, menus, availableLocations, { api, toast, esc, onReload }) {
    const locations = availableLocations || ['HEADER_MOBILE', 'FOOTER_COL_1', 'FOOTER_COL_2', 'FOOTER_COL_3', 'FOOTER_COL_4', 'FOOTER_LEGAL'];
    const byLoc = new Map((menus || []).map((m) => [m.location, m]));
    let selectedLoc = locations[0];

    function renderLoc() {
      const existing = byLoc.get(selectedLoc) || { location: selectedLoc, title: selectedLoc, itemsJson: [] };
      const items = Array.isArray(existing.itemsJson) ? existing.itemsJson : [];

      container.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <h3>Header &amp; Footer Navigation Menus</h3>
            <select id="menu-loc-select" style="padding:7px 12px;border-radius:8px;border:1px solid #cbd5e1;">
              ${locations.map((loc) => `<option value="${esc(loc)}" ${loc === selectedLoc ? 'selected' : ''}>${esc(loc)}</option>`).join('')}
            </select>
          </div>
          <div class="panel-body">
            <form id="menu-edit-form" class="form-stack">
              <div class="field">
                <label for="menu-title-input">Menu Group Title</label>
                <input id="menu-title-input" type="text" value="${esc(existing.title || selectedLoc)}" required>
              </div>
              <div class="field">
                <label>Links (${items.length})</label>
                <div id="menu-links-list" class="form-stack" style="gap:8px;">
                  ${items.map((it, idx) => `
                    <div class="repeater-card form-grid-2" data-menu-row="${idx}">
                      <div class="field"><label>Label</label><input type="text" class="menu-lbl" value="${esc(it.label || '')}" required></div>
                      <div class="field"><label>URL / Href</label><input type="text" class="menu-href" value="${esc(it.href || '')}" required></div>
                    </div>
                  `).join('') || '<p class="cell-sub">No links in this menu yet.</p>'}
                </div>
                <button type="button" id="menu-add-link" class="btn btn-outline btn-xs" style="align-self:flex-start;margin-top:8px;">+ Add Link</button>
              </div>
              <div>
                <button type="submit" class="btn btn-primary">Save Menu (${esc(selectedLoc)})</button>
              </div>
            </form>
          </div>
        </div>
      `;

      container.querySelector('#menu-loc-select').addEventListener('change', (e) => {
        selectedLoc = e.target.value;
        renderLoc();
      });

      container.querySelector('#menu-add-link').addEventListener('click', () => {
        const list = container.querySelector('#menu-links-list');
        const idx = list.querySelectorAll('[data-menu-row]').length;
        const div = document.createElement('div');
        div.className = 'repeater-card form-grid-2';
        div.setAttribute('data-menu-row', String(idx));
        div.innerHTML = `
          <div class="field"><label>Label</label><input type="text" class="menu-lbl" value="" required></div>
          <div class="field"><label>URL / Href</label><input type="text" class="menu-href" value="/" required></div>
        `;
        list.appendChild(div);
      });

      container.querySelector('#menu-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const itemsJson = Array.from(container.querySelectorAll('[data-menu-row]'))
          .map((row) => ({
            label: row.querySelector('.menu-lbl').value.trim(),
            href: row.querySelector('.menu-href').value.trim()
          }))
          .filter((x) => x.label && x.href);

        try {
          await api(`/settings/menus/${encodeURIComponent(selectedLoc)}`, {
            method: 'PUT',
            body: JSON.stringify({
              title: container.querySelector('#menu-title-input').value.trim(),
              itemsJson
            })
          });
          toast(`Menu ${selectedLoc} saved.`);
          if (onReload) onReload();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    renderLoc();
  }

  window.NutContentEditors = {
    openFullPackageEditor,
    renderMenusManager
  };
})();
