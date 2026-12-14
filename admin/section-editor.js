(function () {
  'use strict';

  function resolveUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '/images/hero-himalayas.jpg';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '')}`;
  }

  /**
   * Opens a reusable Media Library Picker modal over #admin-modal or a dedicated overlay.
   * Supports both single-select (`multiple = false`) and multi-select (`multiple = true`).
   */
  async function openMediaPicker({ api, toast, esc, onSelect, multiple = false }) {
    let overlay = document.getElementById('media-picker-backdrop');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'media-picker-backdrop';
      overlay.className = 'modal-backdrop';
      overlay.style.zIndex = '90';
      document.body.appendChild(overlay);
    }

    let query = '';
    let page = 1;
    const selectedMap = new Map();

    function syncMultiFooter() {
      const countEl = overlay.querySelector('#mp-sel-count');
      const btnEl = overlay.querySelector('#mp-confirm-multi');
      if (countEl) countEl.textContent = `${selectedMap.size} selected`;
      if (btnEl) btnEl.disabled = selectedMap.size === 0;
    }

    async function loadAndRender() {
      overlay.innerHTML = `
        <div class="modal-dialog" style="max-width:880px;" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${multiple ? 'Select Images / Videos from Media Library' : 'Select Image from Media Library'}</h3>
            <button type="button" id="mp-close" class="icon-btn">&times;</button>
          </div>
          <div class="modal-body">
            <div class="toolbar">
              <input id="mp-search" type="search" placeholder="Search media title, alt text, or path..." value="${esc(query)}">
              <button type="button" id="mp-search-btn" class="btn btn-primary btn-sm">Search</button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                + Quick Upload <input id="mp-quick-file" type="file" accept="image/*,video/*" ${multiple ? 'multiple' : ''} hidden>
              </label>
            </div>
            <div id="mp-grid-wrap" class="loading-box">Loading media library...</div>
            ${multiple ? `
              <div class="pe-mp-footer">
                <span id="mp-sel-count" class="cell-sub">${selectedMap.size} selected</span>
                <div class="actions-row">
                  <button type="button" id="mp-clear-multi" class="btn btn-outline btn-xs">Clear</button>
                  <button type="button" id="mp-confirm-multi" class="btn btn-teal btn-sm" ${selectedMap.size === 0 ? 'disabled' : ''}>Add Selected</button>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
      overlay.hidden = false;

      overlay.querySelector('#mp-close').addEventListener('click', () => { overlay.hidden = true; });
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.hidden = true;
      });
      overlay.querySelector('#mp-search-btn').addEventListener('click', () => {
        query = overlay.querySelector('#mp-search').value.trim();
        page = 1;
        loadAndRender();
      });
      overlay.querySelector('#mp-search').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') overlay.querySelector('#mp-search-btn').click();
      });

      if (multiple) {
        const clearBtn = overlay.querySelector('#mp-clear-multi');
        const confirmBtn = overlay.querySelector('#mp-confirm-multi');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            selectedMap.clear();
            overlay.querySelectorAll('[data-pick-path].is-selected').forEach((el) => el.classList.remove('is-selected'));
            syncMultiFooter();
          });
        }
        if (confirmBtn) {
          confirmBtn.addEventListener('click', () => {
            overlay.hidden = true;
            if (onSelect) onSelect(Array.from(selectedMap.values()));
          });
        }
      }

      overlay.querySelector('#mp-quick-file').addEventListener('change', async (e) => {
        const files = Array.from((e.target && e.target.files) || []);
        if (!files.length) return;
        const readAsDataUrl = (f) => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error(`Failed to read ${f.name}`));
          reader.readAsDataURL(f);
        });
        try {
          let uploadedCount = 0;
          for (const file of files) {
            const dataBase64 = await readAsDataUrl(file);
            const up = await api('/media/upload-local', {
              method: 'POST',
              body: JSON.stringify({
                filename: file.name,
                dataBase64,
                folder: 'images/uploads'
              })
            });
            const url = (up.data && up.data.asset && (up.data.asset.legacyLocalPath || up.data.asset.secureUrl)) || '';
            const clean = url.replace(/^\/+/, '');
            if (clean) {
              uploadedCount++;
              if (multiple) {
                selectedMap.set(clean, { path: clean, alt: file.name.replace(/\.[^.]+$/, '') });
              } else {
                toast('Image uploaded & selected.');
                overlay.hidden = true;
                if (onSelect) onSelect(clean);
                return;
              }
            }
          }
          if (multiple && uploadedCount > 0) {
            toast(`${uploadedCount} file(s) uploaded and selected.`);
            await loadAndRender();
          }
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: '18',
          ...(multiple ? {} : { resourceType: 'IMAGE' }),
          ...(query ? { q: query } : {})
        });
        const res = await api(`/media?${qs.toString()}`);
        const assets = (res.data && res.data.assets) || [];
        const meta = res.meta || { page: 1, totalPages: 1 };
        const wrap = overlay.querySelector('#mp-grid-wrap');

        if (!assets.length) {
          wrap.innerHTML = '<div class="empty-box">No media matched your search.</div>';
          return;
        }

        wrap.className = '';
        wrap.innerHTML = `
          <div class="media-picker-grid">
            ${assets.map((a) => {
              const pathVal = a.legacyLocalPath || a.secureUrl || '';
              const altVal = a.altText || a.title || '';
              const isSelected = multiple && selectedMap.has(pathVal);
              const isVid = String(a.resourceType || '').toUpperCase() === 'VIDEO' || /\.(mp4|webm|mov)$/i.test(pathVal);
              return `
                <button type="button" class="media-picker-item ${isSelected ? 'is-selected' : ''}" data-pick-path="${esc(pathVal)}" data-pick-alt="${esc(altVal)}">
                  ${isVid
                    ? `<div class="media-picker-vid">VIDEO</div>`
                    : `<img src="${esc(resolveUrl(pathVal))}" alt="${esc(altVal)}" loading="lazy">`}
                  <span>${esc(a.title || pathVal)}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div class="pagination-bar" style="padding:12px 0 0;">
            <span>Page ${meta.page} of ${meta.totalPages}</span>
            <div class="actions-row">
              <button type="button" id="mp-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
              <button type="button" id="mp-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        `;

        wrap.querySelectorAll('[data-pick-path]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p = btn.dataset.pickPath;
            const alt = btn.dataset.pickAlt || '';
            if (!multiple) {
              overlay.hidden = true;
              if (onSelect) onSelect(p);
              return;
            }
            if (selectedMap.has(p)) {
              selectedMap.delete(p);
              btn.classList.remove('is-selected');
            } else {
              selectedMap.set(p, { path: p, alt });
              btn.classList.add('is-selected');
            }
            syncMultiFooter();
          });
        });
        wrap.querySelector('#mp-prev').addEventListener('click', () => { page--; loadAndRender(); });
        wrap.querySelector('#mp-next').addEventListener('click', () => { page++; loadAndRender(); });
      } catch (err) {
        overlay.querySelector('#mp-grid-wrap').innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      }
    }

    await loadAndRender();
  }

  /**
   * Renders the full split-pane Visual Section Editor for any Page, Destination, Package, or Blog.
   */
  async function renderSectionEditor(container, { apiBasePath, entityTitle, liveUrl, onBack, api, toast, esc }) {
    container.innerHTML = '<div class="loading-box">Scanning page sections...</div>';

    let sections = [];
    let selectedKey = null;
    let activeSubTab = 'content';

    async function fetchSections() {
      const res = await api(`${apiBasePath}/sections`);
      sections = (res.data && res.data.sections) || [];
      if (!selectedKey || !sections.some((s) => s.key === selectedKey)) {
        selectedKey = sections[0] ? sections[0].key : null;
      }
    }

    function readFormIntoSection(cur) {
      if (!cur) return null;
      const form = container.querySelector('#se-form');
      if (!form) return null;

      cur.hidden = Boolean(container.querySelector('#se-hidden')?.checked);

      const eyeEl = container.querySelector('#se-eyebrow');
      if (eyeEl) cur.eyebrow = eyeEl.value;
      const headEl = container.querySelector('#se-heading');
      if (headEl) cur.heading = headEl.value;
      const headAccEl = container.querySelector('#se-heading-accent');
      if (headAccEl) cur.headingAccent = headAccEl.value;
      const subHeadInputEls = container.querySelectorAll('.se-subhead-input');
      if (subHeadInputEls.length) {
        cur.subHeadings = Array.from(subHeadInputEls).map((el, i) => ({
          ...((cur.subHeadings && cur.subHeadings[i]) || { tag: 'h3' }),
          index: i,
          text: el.value
        }));
        cur.subSectionHeading = cur.subHeadings[0] ? cur.subHeadings[0].text : '';
      } else {
        const subHeadEl = container.querySelector('#se-sub-heading');
        if (subHeadEl) {
          cur.subSectionHeading = subHeadEl.value;
          if (Array.isArray(cur.subHeadings) && cur.subHeadings.length) {
            cur.subHeadings[0].text = subHeadEl.value;
          }
        }
      }
      const subEl = container.querySelector('#se-subheading');
      if (subEl) cur.subheading = subEl.value;
      const quoteEl = container.querySelector('#se-quote');
      if (quoteEl) cur.quote = quoteEl.value;

      if (cur.founderBadge) {
        const fbName = container.querySelector('#se-fb-name');
        const fbTitle = container.querySelector('#se-fb-title');
        const fbMeta = container.querySelector('#se-fb-meta');
        if (fbName) cur.founderBadge.name = fbName.value;
        if (fbTitle) cur.founderBadge.title = fbTitle.value;
        if (fbMeta) cur.founderBadge.meta = fbMeta.value;
      }

      const paraEls = container.querySelectorAll('.se-para-input');
      if (paraEls.length) {
        cur.paragraphs = Array.from(paraEls).map((el, i) => ({
          index: i,
          text: el.value
        }));
      }

      const ctaTextEls = container.querySelectorAll('.se-cta-text');
      if (ctaTextEls.length) {
        cur.ctas = Array.from(ctaTextEls).map((el) => {
          const idx = Number(el.dataset.idx);
          const orig = (cur.ctas && cur.ctas[idx]) || {};
          const hrefEl = container.querySelector(`.se-cta-href[data-idx="${idx}"]`);
          const inqEl = container.querySelector(`.se-cta-inquiry[data-idx="${idx}"]`);
          return {
            ...orig,
            text: el.value,
            href: hrefEl ? hrefEl.value : (orig.href || ''),
            inquiryTitle: inqEl ? inqEl.value : (orig.inquiryTitle || '')
          };
        });
      }

      const imgSrcEls = container.querySelectorAll('.se-img-src');
      if (imgSrcEls.length) {
        cur.images = Array.from(imgSrcEls).map((el) => {
          const idx = Number(el.dataset.idx);
          const altEl = container.querySelector(`.se-img-alt[data-idx="${idx}"]`);
          return {
            index: idx,
            src: el.value.trim(),
            alt: altEl ? altEl.value : ''
          };
        });
      }

      const cardNodes = container.querySelectorAll('.se-card-editor');
      if (cardNodes.length) {
        cur.cards = Array.from(cardNodes).map((cardEl) => {
          const idx = Number(cardEl.dataset.cardIdx);
          const orig = (cur.cards && cur.cards[idx]) || {};
          const badgeEl = cardEl.querySelector('.se-card-badge');
          const subElC = cardEl.querySelector('.se-card-subtitle');
          const titleEl = cardEl.querySelector('.se-card-title');
          const bodyEl = cardEl.querySelector('.se-card-body');
          const metaEl = cardEl.querySelector('.se-card-meta');
          const hrefEl = cardEl.querySelector('.se-card-href');
          const imgEl = cardEl.querySelector('.se-card-img');
          const imgAltEl = cardEl.querySelector('.se-card-img-alt');
          const bulletEls = cardEl.querySelectorAll('.se-card-bullet');
          return {
            ...orig,
            badge: badgeEl ? badgeEl.value : (orig.badge || ''),
            subtitle: subElC ? subElC.value : (orig.subtitle || ''),
            title: titleEl ? titleEl.value : (orig.title || ''),
            body: bodyEl ? bodyEl.value : (orig.body || ''),
            meta: metaEl ? metaEl.value : (orig.meta || ''),
            bullets: bulletEls.length ? Array.from(bulletEls).map((b) => b.value) : (orig.bullets || []),
            href: hrefEl ? hrefEl.value : (orig.href || ''),
            imageSrc: imgEl ? imgEl.value.trim() : (orig.imageSrc || ''),
            imageAlt: imgAltEl ? imgAltEl.value : (orig.imageAlt || '')
          };
        });
      }

      const faqNodes = container.querySelectorAll('.se-faq-editor');
      if (faqNodes.length) {
        cur.faqs = Array.from(faqNodes).map((faqEl) => {
          const idx = Number(faqEl.dataset.faqIdx);
          const orig = (cur.faqs && cur.faqs[idx]) || {};
          const catEl = faqEl.querySelector('.se-faq-cat');
          const qEl = faqEl.querySelector('.se-faq-q');
          const aEl = faqEl.querySelector('.se-faq-a');
          return {
            ...orig,
            category: catEl ? catEl.value : (orig.category || ''),
            question: qEl ? qEl.value : '',
            answer: aEl ? aEl.value : ''
          };
        });
      }

      const listNodes = container.querySelectorAll('.se-list-editor');
      if (listNodes.length) {
        cur.lists = Array.from(listNodes).map((listEl) => {
          const idx = Number(listEl.dataset.listIdx);
          const orig = (cur.lists && cur.lists[idx]) || {};
          const itemEls = listEl.querySelectorAll('.se-list-item-input');
          return {
            ...orig,
            items: Array.from(itemEls).map((el) => el.value)
          };
        });
      }

      const tableNodes = container.querySelectorAll('.se-table-editor');
      if (tableNodes.length) {
        cur.tables = Array.from(tableNodes).map((tblEl) => {
          const idx = Number(tblEl.dataset.tableIdx);
          const orig = (cur.tables && cur.tables[idx]) || {};
          const headerEls = tblEl.querySelectorAll('.se-tbl-header-input');
          const rowEls = tblEl.querySelectorAll('.se-tbl-row');
          return {
            ...orig,
            headers: headerEls.length ? Array.from(headerEls).map((el) => el.value) : (orig.headers || []),
            rows: Array.from(rowEls).map((tr) =>
              Array.from(tr.querySelectorAll('.se-tbl-cell-input')).map((el) => el.value)
            )
          };
        });
      }

      const customEl = container.querySelector('#se-custom-html');
      if (customEl) cur.customHtml = customEl.value.trim();

      return cur;
    }

    function buildSavePayload(cur) {
      readFormIntoSection(cur);
      const payload = {
        hidden: Boolean(cur.hidden),
        customHtml: cur.customHtml || ''
      };

      if (cur.hasEyebrow || cur.eyebrow) payload.eyebrow = cur.eyebrow || '';
      if (cur.hasHeading !== false || cur.heading) payload.heading = cur.heading || '';
      if (cur.hasHeadingAccent || cur.headingAccent) payload.headingAccent = cur.headingAccent || '';
      if (Array.isArray(cur.subHeadings) && cur.subHeadings.length) {
        payload.subHeadings = cur.subHeadings.map((sh) => sh.text ?? '');
      } else if (cur.hasSubSectionHeading || cur.subSectionHeading) {
        payload.subSectionHeading = cur.subSectionHeading || '';
      }
      if (cur.hasSubheading || cur.subheading) payload.subheading = cur.subheading || '';
      if (cur.hasQuote || cur.quote) payload.quote = cur.quote || '';
      if (cur.founderBadge) {
        payload.founderBadge = {
          name: cur.founderBadge.name || '',
          title: cur.founderBadge.title || '',
          meta: cur.founderBadge.meta || ''
        };
      }
      if (cur.paragraphs && cur.paragraphs.length) {
        payload.paragraphs = cur.paragraphs.map((p) => p.text ?? '');
      }
      if (cur.ctas && cur.ctas.length) {
        payload.ctas = cur.ctas.map((c) => {
          const item = { text: c.text ?? '' };
          if (!c.isButton && c.href !== undefined) item.href = c.href;
          if (c.isButton && (c.hasInquiryTitle || c.inquiryTitle)) item.inquiryTitle = c.inquiryTitle || '';
          return item;
        });
      }
      if (cur.images && cur.images.length) {
        payload.images = cur.images.map((im) => ({ src: im.src || '', alt: im.alt || '' }));
      }
      if (cur.cards && cur.cards.length) {
        payload.cards = cur.cards.map((c) => {
          const item = {};
          if (c.hasTitle !== false || c.title) item.title = c.title ?? '';
          if (c.hasBadge || c.badge) item.badge = c.badge ?? '';
          if (c.hasSubtitle || c.subtitle) item.subtitle = c.subtitle ?? '';
          if (c.hasBody || c.body) item.body = c.body ?? '';
          if (c.hasMeta || c.meta) item.meta = c.meta ?? '';
          if (c.hasBullets || (Array.isArray(c.bullets) && c.bullets.length)) {
            item.bullets = (c.bullets || []).map((b) => String(b ?? '').trim()).filter(Boolean);
          }
          if (c.hasHref || c.href) item.href = c.href ?? '';
          if (c.hasImage || c.imageSrc) {
            item.imageSrc = c.imageSrc ?? '';
            item.imageAlt = c.imageAlt ?? '';
          }
          return item;
        });
      }
      if (cur.lists && cur.lists.length) {
        payload.lists = cur.lists.map((l) => ({
          items: (l.items || []).map((x) => String(x ?? '').trim()).filter(Boolean)
        }));
      }
      if (cur.tables && cur.tables.length) {
        payload.tables = cur.tables.map((t) => ({
          ...(Array.isArray(t.headers) && t.headers.length ? { headers: t.headers.map((h) => String(h ?? '')) } : {}),
          rows: (t.rows || []).map((r) => (r || []).map((cell) => String(cell ?? '')))
        }));
      }
      if (cur.faqs && cur.faqs.length) {
        payload.faqs = cur.faqs.map((f) => {
          const item = { question: f.question ?? '', answer: f.answer ?? '' };
          if (f.category !== undefined) item.category = f.category || '';
          return item;
        });
      }

      return payload;
    }

    function renderWorkspace() {
      const cur = sections.find((s) => s.key === selectedKey) || null;
      const curLists = cur && Array.isArray(cur.lists) ? cur.lists : [];
      const curTables = cur && Array.isArray(cur.tables) ? cur.tables : [];
      const curSubHeads = cur && Array.isArray(cur.subHeadings) ? cur.subHeadings : [];
      const curItemsTotal = cur ? (cur.cards.length + cur.faqs.length + curLists.length + curTables.length) : 0;

      container.innerHTML = `
        <div class="toolbar" style="justify-content:space-between;margin-bottom:16px;">
          <div class="actions-row">
            <button type="button" id="se-back-btn" class="btn btn-outline btn-sm">&larr; Back</button>
            <div>
              <strong style="font-size:1rem;">${esc(entityTitle)}</strong>
              <span class="cell-sub" style="margin-left:8px;">(${sections.length} editable sections)</span>
            </div>
          </div>
          ${liveUrl ? `<a href="${esc(liveUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Open Live Page &nearr;</a>` : ''}
        </div>

        ${!sections.length ? '<div class="panel panel-body empty-box">No HTML sections found for this item.</div>' : `
          <div class="section-editor-layout">
            <aside class="panel section-list-rail">
              <div class="panel-header"><h3>Page Sections (${sections.length})</h3></div>
              <div class="section-rail-items">
                ${sections.map((s) => `
                  <button type="button" class="section-list-item ${s.key === selectedKey ? 'active' : ''}" data-sec-key="${esc(s.key)}">
                    <div class="section-item-top">
                      <span class="section-num">${s.index + 1}</span>
                      <span class="section-item-title">${esc(s.label)}</span>
                    </div>
                    <div class="section-item-meta">
                      <span>#${esc(s.key)}</span>
                      ${s.cards && s.cards.length ? `<span class="se-rail-count">${s.cards.length} cards</span>` : ''}
                      ${s.faqs && s.faqs.length ? `<span class="se-rail-count">${s.faqs.length} FAQs</span>` : ''}
                      ${s.lists && s.lists.length ? `<span class="se-rail-count">${s.lists.length} lists</span>` : ''}
                      ${s.tables && s.tables.length ? `<span class="se-rail-count">${s.tables.length} tables</span>` : ''}
                      ${s.hasOverride ? '<span class="badge badge-blue">Edited</span>' : ''}
                      ${s.hidden ? '<span class="badge badge-red">Hidden</span>' : ''}
                    </div>
                  </button>
                `).join('')}
              </div>
            </aside>

            <div class="panel section-detail-pane">
              ${!cur ? '<div class="empty-box">Select a section to edit.</div>' : `
                <div class="panel-header">
                  <div>
                    <h3>${cur.index + 1}. ${esc(cur.label)}</h3>
                    <div class="cell-sub">
                      Key: <code>${esc(cur.key)}</code>
                      ${cur.eyebrow ? ` &bull; ${esc(cur.eyebrow)}` : ''}
                      &bull; ${cur.images.length} images &bull; ${cur.cards.length} cards &bull; ${cur.faqs.length} FAQs
                    </div>
                  </div>
                  <div class="actions-row">
                    ${cur.hasOverride ? `<button type="button" id="se-reset-btn" class="btn btn-outline btn-xs">Reset Override</button>` : ''}
                    <button type="button" id="se-save-btn" class="btn btn-primary btn-sm">Save Section</button>
                  </div>
                </div>

                <div class="panel-body">
                  <div class="sub-tabs" style="margin-bottom:16px;">
                    <button type="button" class="sub-tab ${activeSubTab === 'content' ? 'active' : ''}" data-se-tab="content">Text &amp; CTAs</button>
                    <button type="button" class="sub-tab ${activeSubTab === 'images' ? 'active' : ''}" data-se-tab="images">Images (${cur.images.length})</button>
                    <button type="button" class="sub-tab ${activeSubTab === 'items' ? 'active' : ''}" data-se-tab="items">Cards, Lists &amp; FAQs (${curItemsTotal})</button>
                    <button type="button" class="sub-tab ${activeSubTab === 'html' ? 'active' : ''}" data-se-tab="html">Advanced HTML</button>
                  </div>

                  <form id="se-form" class="form-stack">
                    <label class="checkbox-row" style="padding-top:0;">
                      <input id="se-hidden" type="checkbox" ${cur.hidden ? 'checked' : ''}>
                      Hide this section on the live website
                    </label>

                    <div data-se-pane="content" ${activeSubTab === 'content' ? '' : 'hidden'} class="form-stack">
                      ${cur.hasEyebrow || cur.eyebrow ? `
                        <div class="field">
                          <label for="se-eyebrow">Eyebrow / Pill Badge</label>
                          <input id="se-eyebrow" type="text" value="${esc(cur.eyebrow || '')}">
                        </div>
                      ` : ''}

                      ${cur.hasHeading !== false || cur.heading ? `
                        <div class="${cur.hasHeadingAccent || cur.headingAccent ? 'form-grid-2' : ''}">
                          <div class="field">
                            <label for="se-heading">Section Heading (${esc(cur.headingTag || 'h2')})</label>
                            <input id="se-heading" type="text" value="${esc(cur.heading || '')}">
                          </div>
                          ${cur.hasHeadingAccent || cur.headingAccent ? `
                            <div class="field">
                              <label for="se-heading-accent">Highlighted Accent Phrase (Green Span)</label>
                              <input id="se-heading-accent" type="text" value="${esc(cur.headingAccent || '')}" placeholder="Exact phrase from heading to highlight...">
                            </div>
                          ` : ''}
                        </div>
                      ` : ''}

                      ${cur.hasSubheading || cur.subheading ? `
                        <div class="field">
                          <label for="se-subheading">Intro / Subtitle Paragraph</label>
                          <textarea id="se-subheading" rows="2">${esc(cur.subheading || '')}</textarea>
                        </div>
                      ` : ''}

                      ${curSubHeads.length > 1 ? `
                        <div class="field">
                          <label>Sub-Headings (${curSubHeads.length})</label>
                          <div class="form-stack" style="gap:8px;">
                            ${curSubHeads.map((sh, idx) => `
                              <div class="actions-row" style="gap:8px;align-items:center;">
                                <span class="badge badge-slate" style="min-width:34px;text-align:center;">${esc(sh.tag || 'h3')}</span>
                                <input type="text" class="se-subhead-input" data-idx="${idx}" value="${esc(sh.text || '')}" style="flex:1;">
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : (cur.hasSubSectionHeading || cur.subSectionHeading || curSubHeads.length === 1 ? `
                        <div class="field">
                          <label for="se-sub-heading">Sub-Section Heading (${esc((curSubHeads[0] && curSubHeads[0].tag) || 'h3')})</label>
                          <input id="se-sub-heading" type="text" value="${esc((curSubHeads[0] && curSubHeads[0].text) || cur.subSectionHeading || '')}">
                        </div>
                      ` : '')}

                      ${cur.paragraphs.length ? `
                        <div class="field">
                          <label>Body Paragraphs (${cur.paragraphs.length})</label>
                          <div class="form-stack" style="gap:10px;">
                            ${cur.paragraphs.map((p, idx) => `
                              <textarea class="se-para-input" data-idx="${idx}" rows="${(p.text || '').length > 180 ? 3 : 2}">${esc(p.text)}</textarea>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}

                      ${cur.hasQuote || cur.quote ? `
                        <div class="field">
                          <label for="se-quote">Quote / Callout Statement</label>
                          <textarea id="se-quote" rows="3">${esc(cur.quote || '')}</textarea>
                        </div>
                      ` : ''}

                      ${cur.founderBadge ? `
                        <div class="field">
                          <label>Photo Badge Overlay</label>
                          <div class="repeater-card form-stack" style="gap:8px;">
                            <div class="form-grid-2">
                              <div class="field">
                                <label for="se-fb-name">Person Name</label>
                                <input id="se-fb-name" type="text" value="${esc(cur.founderBadge.name || '')}">
                              </div>
                              <div class="field">
                                <label for="se-fb-title">Role / Title</label>
                                <input id="se-fb-title" type="text" value="${esc(cur.founderBadge.title || '')}">
                              </div>
                            </div>
                            <div class="field">
                              <label for="se-fb-meta">Credential / Timeline Subline</label>
                              <input id="se-fb-meta" type="text" value="${esc(cur.founderBadge.meta || '')}">
                            </div>
                          </div>
                        </div>
                      ` : ''}

                      ${cur.ctas.length ? `
                        <div class="field">
                          <label>Buttons &amp; CTAs (${cur.ctas.length})</label>
                          <div class="form-stack" style="gap:10px;">
                            ${cur.ctas.map((c, idx) => `
                              <div class="repeater-card form-grid-2">
                                <div class="field">
                                  <label>Button ${idx + 1} Text</label>
                                  <input type="text" class="se-cta-text" data-idx="${idx}" value="${esc(c.text)}">
                                </div>
                                ${c.isButton ? `
                                  <div class="field">
                                    <label>Inquiry Modal Topic</label>
                                    <input type="text" class="se-cta-inquiry" data-idx="${idx}" value="${esc(c.inquiryTitle || '')}" ${c.hasInquiryTitle ? '' : 'placeholder="Opens inquiry modal" readonly'}>
                                  </div>
                                ` : `
                                  <div class="field">
                                    <label>Link URL</label>
                                    <input type="text" class="se-cta-href" data-idx="${idx}" value="${esc(c.href)}">
                                  </div>
                                `}
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}
                    </div>

                    <div data-se-pane="images" ${activeSubTab === 'images' ? '' : 'hidden'} class="form-stack">
                      ${!cur.images.length ? '<p class="cell-sub">This section contains no &lt;img&gt; elements.</p>' : cur.images.map((im, idx) => `
                        <div class="image-edit-row">
                          <img class="image-edit-thumb" id="se-img-prev-${idx}" src="${esc(resolveUrl(im.src))}" alt="${esc(im.alt)}">
                          <div class="form-stack" style="flex:1;gap:8px;">
                            <div class="field">
                              <label>Image #${idx + 1} Path / URL</label>
                              <div class="actions-row">
                                <input type="text" class="se-img-src" data-idx="${idx}" value="${esc(im.src)}" style="flex:1;">
                                <button type="button" class="btn btn-outline btn-xs se-pick-img" data-idx="${idx}">Pick Media</button>
                              </div>
                            </div>
                            <div class="field">
                              <label>Alt Text</label>
                              <input type="text" class="se-img-alt" data-idx="${idx}" value="${esc(im.alt)}">
                            </div>
                          </div>
                        </div>
                      `).join('')}
                    </div>

                    <div data-se-pane="items" ${activeSubTab === 'items' ? '' : 'hidden'} class="form-stack">
                      ${cur.cards.length ? `
                        <div class="field">
                          <div class="se-list-header">
                            <label style="margin:0;">Cards / Structured Items (${cur.cards.length})</label>
                            ${cur.canAddCards ? '<button type="button" id="se-add-card-btn" class="btn btn-outline btn-xs">+ Add Item</button>' : ''}
                          </div>
                          <div class="form-stack" style="gap:12px;">
                            ${cur.cards.map((c, idx) => `
                              <div class="repeater-card form-stack se-card-editor" data-card-idx="${idx}" style="gap:10px;">
                                <div class="se-repeater-head">
                                  <div class="actions-row" style="gap:8px;">
                                    <span class="badge badge-slate">#${idx + 1}</span>
                                    ${c.groupLabel ? `<span class="cell-sub" style="font-weight:600;">${esc(c.groupLabel)}</span>` : ''}
                                  </div>
                                  ${cur.canAddCards && cur.cards.length > 1 ? `<button type="button" class="btn btn-outline btn-xs se-remove-card" data-idx="${idx}" style="color:#b91c1c;">Remove</button>` : ''}
                                </div>

                                ${c.hasBadge || c.badge || c.hasSubtitle || c.subtitle ? `
                                  <div class="${(c.hasBadge || c.badge) && (c.hasSubtitle || c.subtitle) ? 'form-grid-2' : ''}">
                                    ${c.hasBadge || c.badge ? `
                                      <div class="field">
                                        <label>Badge / Year / Step / Time</label>
                                        <input type="text" class="se-card-badge" value="${esc(c.badge || '')}">
                                      </div>
                                    ` : ''}
                                    ${c.hasSubtitle || c.subtitle ? `
                                      <div class="field">
                                        <label>Subtitle / Label / Role / Period</label>
                                        <input type="text" class="se-card-subtitle" value="${esc(c.subtitle || '')}">
                                      </div>
                                    ` : ''}
                                  </div>
                                ` : ''}

                                ${c.hasTitle !== false || c.title || c.hasHref || c.href ? `
                                  <div class="${(c.hasTitle !== false || c.title) && (c.hasHref || c.href) ? 'form-grid-2' : ''}">
                                    ${c.hasTitle !== false || c.title ? `
                                      <div class="field">
                                        <label>Title / Value</label>
                                        <input type="text" class="se-card-title" value="${esc(c.title || '')}">
                                      </div>
                                    ` : ''}
                                    ${c.hasHref || c.href ? `
                                      <div class="field">
                                        <label>Link URL</label>
                                        <input type="text" class="se-card-href" value="${esc(c.href || '')}">
                                      </div>
                                    ` : ''}
                                  </div>
                                ` : ''}

                                ${c.hasBody || c.body ? `
                                  <div class="field">
                                    <label>${c.isMultilineBody ? 'Details (one line per row)' : 'Description'}</label>
                                    <textarea class="se-card-body" rows="${c.isMultilineBody ? 4 : ((c.body || '').length > 140 ? 3 : 2)}">${esc(c.body || '')}</textarea>
                                    ${c.isMultilineBody ? '<span class="cell-sub">Emails and +phone numbers are automatically linked on the live page.</span>' : ''}
                                  </div>
                                ` : ''}

                                ${c.hasMeta || c.meta ? `
                                  <div class="field">
                                    <label>Footer Meta / Credentials</label>
                                    <input type="text" class="se-card-meta" value="${esc(c.meta || '')}">
                                  </div>
                                ` : ''}

                                ${c.hasBullets || (c.bullets && c.bullets.length) ? `
                                  <div class="field">
                                    <div class="se-list-header">
                                      <label style="margin:0;">Checklist Points (${(c.bullets || []).length})</label>
                                      <button type="button" class="btn btn-outline btn-xs se-add-bullet" data-card-idx="${idx}">+ Add Point</button>
                                    </div>
                                    <div class="form-stack" style="gap:6px;">
                                      ${(c.bullets || []).map((b, bIdx) => `
                                        <div class="actions-row" style="gap:6px;">
                                          <input type="text" class="se-card-bullet" data-bidx="${bIdx}" value="${esc(b)}" style="flex:1;">
                                          <button type="button" class="btn btn-outline btn-xs se-remove-bullet" data-card-idx="${idx}" data-bidx="${bIdx}" title="Remove point">&times;</button>
                                        </div>
                                      `).join('')}
                                    </div>
                                  </div>
                                ` : ''}

                                ${c.hasImage || c.imageSrc ? `
                                  <div class="image-edit-row" style="padding:10px;background:#fff;">
                                    <img class="image-edit-thumb se-card-img-prev" data-card-idx="${idx}" src="${esc(resolveUrl(c.imageSrc))}" alt="${esc(c.imageAlt || c.title || '')}" style="width:76px;height:56px;">
                                    <div class="form-stack" style="flex:1;gap:6px;">
                                      <div class="field">
                                        <label>Card Image Path / URL</label>
                                        <div class="actions-row">
                                          <input type="text" class="se-card-img" data-img-idx="${c.imageIndex ?? -1}" value="${esc(c.imageSrc || '')}" style="flex:1;">
                                          <button type="button" class="btn btn-outline btn-xs se-pick-card-img" data-card-idx="${idx}">Pick Media</button>
                                        </div>
                                      </div>
                                      <div class="field">
                                        <label>Image Alt Text</label>
                                        <input type="text" class="se-card-img-alt" data-img-idx="${c.imageIndex ?? -1}" value="${esc(c.imageAlt || '')}">
                                      </div>
                                    </div>
                                  </div>
                                ` : ''}
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}

                      ${cur.faqs.length ? `
                        <div class="field">
                          <div class="se-list-header">
                            <label style="margin:0;">FAQ Accordions (${cur.faqs.length})</label>
                            ${cur.canAddFaqs ? '<button type="button" id="se-add-faq-btn" class="btn btn-outline btn-xs">+ Add FAQ</button>' : ''}
                          </div>
                          <div class="form-stack" style="gap:10px;">
                            ${cur.faqs.map((f, idx) => `
                              <div class="repeater-card form-stack se-faq-editor" data-faq-idx="${idx}" style="gap:8px;">
                                <div class="se-repeater-head">
                                  <span class="badge badge-slate">FAQ #${idx + 1}</span>
                                  <div class="actions-row" style="gap:8px;">
                                    ${cur.faqCategories && cur.faqCategories.length ? `
                                      <select class="se-faq-cat" aria-label="FAQ Category" style="padding:4px 8px;font-size:0.78rem;">
                                        <option value="">Uncategorized</option>
                                        ${cur.faqCategories.map((cat) => `<option value="${esc(cat.key)}" ${f.category === cat.key ? 'selected' : ''}>${esc(cat.label)}</option>`).join('')}
                                      </select>
                                    ` : ''}
                                    ${cur.canAddFaqs && cur.faqs.length > 1 ? `<button type="button" class="btn btn-outline btn-xs se-remove-faq" data-idx="${idx}" style="color:#b91c1c;">Remove</button>` : ''}
                                  </div>
                                </div>
                                <div class="field">
                                  <label>Question #${idx + 1}</label>
                                  <input type="text" class="se-faq-q" value="${esc(f.question)}">
                                </div>
                                <div class="field">
                                  <label>Answer</label>
                                  <textarea class="se-faq-a" rows="3">${esc(f.answer)}</textarea>
                                </div>
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}

                      ${curLists.length ? `
                        <div class="field">
                          <label>Bullet / Numbered Lists (${curLists.length})</label>
                          <div class="form-stack" style="gap:12px;">
                            ${curLists.map((lst, lIdx) => `
                              <div class="repeater-card form-stack se-list-editor" data-list-idx="${lIdx}" style="gap:8px;">
                                <div class="se-repeater-head">
                                  <span class="badge badge-slate">List #${lIdx + 1} (${esc(lst.tag || 'ul')})</span>
                                  <button type="button" class="btn btn-outline btn-xs se-add-list-item" data-list-idx="${lIdx}">+ Add Point</button>
                                </div>
                                <div class="form-stack" style="gap:6px;">
                                  ${(lst.items || []).map((itemTxt, iIdx) => `
                                    <div class="actions-row" style="gap:6px;">
                                      <input type="text" class="se-list-item-input" value="${esc(itemTxt)}" style="flex:1;">
                                      ${(lst.items || []).length > 1 ? `<button type="button" class="btn btn-outline btn-xs se-remove-list-item" data-list-idx="${lIdx}" data-item-idx="${iIdx}" title="Remove item">&times;</button>` : ''}
                                    </div>
                                  `).join('')}
                                </div>
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}

                      ${curTables.length ? `
                        <div class="field">
                          <label>Tables (${curTables.length})</label>
                          <div class="form-stack" style="gap:12px;">
                            ${curTables.map((tbl, tIdx) => `
                              <div class="repeater-card form-stack se-table-editor" data-table-idx="${tIdx}" style="gap:10px;overflow-x:auto;">
                                <div class="se-repeater-head">
                                  <span class="badge badge-slate">Table #${tIdx + 1} (${(tbl.rows || []).length} rows)</span>
                                  <button type="button" class="btn btn-outline btn-xs se-add-tbl-row" data-table-idx="${tIdx}">+ Add Row</button>
                                </div>
                                <table class="se-edit-table">
                                  ${tbl.headers && tbl.headers.length ? `
                                    <thead>
                                      <tr>
                                        ${tbl.headers.map((h) => `<th><input type="text" class="se-tbl-header-input" value="${esc(h)}"></th>`).join('')}
                                        <th></th>
                                      </tr>
                                    </thead>
                                  ` : ''}
                                  <tbody>
                                    ${(tbl.rows || []).map((row, rIdx) => `
                                      <tr class="se-tbl-row">
                                        ${(row || []).map((cell) => `<td><input type="text" class="se-tbl-cell-input" value="${esc(cell)}"></td>`).join('')}
                                        <td style="width:36px;">
                                          ${(tbl.rows || []).length > 1 ? `<button type="button" class="btn btn-outline btn-xs se-remove-tbl-row" data-table-idx="${tIdx}" data-row-idx="${rIdx}" title="Remove row">&times;</button>` : ''}
                                        </td>
                                      </tr>
                                    `).join('')}
                                  </tbody>
                                </table>
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}

                      ${!curItemsTotal ? '<p class="cell-sub">No cards, lists, tables, or FAQ items detected in this section. Use Text &amp; CTAs or Advanced HTML.</p>' : ''}
                    </div>

                    <div data-se-pane="html" ${activeSubTab === 'html' ? '' : 'hidden'} class="form-stack">
                      <div class="alert" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;margin-bottom:0;">
                        Optional: Leave blank to keep the structured fields above. Only paste custom HTML if you want to replace this entire section&apos;s inner markup.
                      </div>
                      <div class="field">
                        <label for="se-custom-html">Custom Inner HTML Override</label>
                        <textarea id="se-custom-html" class="code-textarea" rows="12" placeholder="Leave empty unless replacing full section HTML...">${esc(cur.customHtml || '')}</textarea>
                      </div>
                      <button type="button" id="se-load-current-html" class="btn btn-outline btn-xs" style="align-self:flex-start;">Load Current Section HTML into Editor</button>
                    </div>
                  </form>
                </div>
              `}
            </div>
          </div>
        `}
      `;

      container.querySelector('#se-back-btn').addEventListener('click', () => {
        if (onBack) onBack();
      });

      container.querySelectorAll('[data-sec-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedKey = btn.dataset.secKey;
          renderWorkspace();
        });
      });

      // Toggle sub-tabs without discarding unsaved form inputs
      container.querySelectorAll('[data-se-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSubTab = btn.dataset.seTab;
          container.querySelectorAll('[data-se-tab]').forEach((t) => {
            t.classList.toggle('active', t.dataset.seTab === activeSubTab);
          });
          container.querySelectorAll('[data-se-pane]').forEach((p) => {
            p.hidden = p.dataset.sePane !== activeSubTab;
          });
        });
      });

      if (!cur) return;

      const loadHtmlBtn = container.querySelector('#se-load-current-html');
      if (loadHtmlBtn) {
        loadHtmlBtn.addEventListener('click', () => {
          container.querySelector('#se-custom-html').value = cur.currentInnerHtml || '';
        });
      }

      // Sync image edits between Images tab and Cards tab
      const syncImgIdxToCard = (imgIdx, srcVal, altVal) => {
        if (imgIdx < 0) return;
        const cardImg = container.querySelector(`.se-card-img[data-img-idx="${imgIdx}"]`);
        const cardAlt = container.querySelector(`.se-card-img-alt[data-img-idx="${imgIdx}"]`);
        if (cardImg && srcVal !== undefined) {
          cardImg.value = srcVal;
          const prev = cardImg.closest('.se-card-editor')?.querySelector('.se-card-img-prev');
          if (prev) prev.src = resolveUrl(srcVal);
        }
        if (cardAlt && altVal !== undefined) cardAlt.value = altVal;
      };

      const syncCardToImgIdx = (imgIdx, srcVal, altVal) => {
        if (imgIdx < 0) return;
        const imgIn = container.querySelector(`.se-img-src[data-idx="${imgIdx}"]`);
        const imgAlt = container.querySelector(`.se-img-alt[data-idx="${imgIdx}"]`);
        const prev = container.querySelector(`#se-img-prev-${imgIdx}`);
        if (imgIn && srcVal !== undefined) imgIn.value = srcVal;
        if (prev && srcVal !== undefined) prev.src = resolveUrl(srcVal);
        if (imgAlt && altVal !== undefined) imgAlt.value = altVal;
      };

      container.querySelectorAll('.se-img-src').forEach((inp) => {
        inp.addEventListener('input', () => {
          const idx = Number(inp.dataset.idx);
          const prev = container.querySelector(`#se-img-prev-${idx}`);
          if (prev) prev.src = resolveUrl(inp.value);
          syncImgIdxToCard(idx, inp.value, undefined);
        });
      });

      container.querySelectorAll('.se-img-alt').forEach((inp) => {
        inp.addEventListener('input', () => {
          syncImgIdxToCard(Number(inp.dataset.idx), undefined, inp.value);
        });
      });

      container.querySelectorAll('.se-card-img').forEach((inp) => {
        inp.addEventListener('input', () => {
          const prev = inp.closest('.se-card-editor')?.querySelector('.se-card-img-prev');
          if (prev) prev.src = resolveUrl(inp.value);
          syncCardToImgIdx(Number(inp.dataset.imgIdx), inp.value, undefined);
        });
      });

      container.querySelectorAll('.se-card-img-alt').forEach((inp) => {
        inp.addEventListener('input', () => {
          syncCardToImgIdx(Number(inp.dataset.imgIdx), undefined, inp.value);
        });
      });

      container.querySelectorAll('.se-pick-img').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (pickedPath) => {
              const input = container.querySelector(`.se-img-src[data-idx="${idx}"]`);
              const prev = container.querySelector(`#se-img-prev-${idx}`);
              if (input) input.value = pickedPath;
              if (prev) prev.src = resolveUrl(pickedPath);
              syncImgIdxToCard(idx, pickedPath, undefined);
            }
          });
        });
      });

      container.querySelectorAll('.se-pick-card-img').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cardIdx = btn.dataset.cardIdx;
          openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (pickedPath) => {
              const cardEl = container.querySelector(`.se-card-editor[data-card-idx="${cardIdx}"]`);
              const input = cardEl?.querySelector('.se-card-img');
              const prev = cardEl?.querySelector('.se-card-img-prev');
              if (input) {
                input.value = pickedPath;
                syncCardToImgIdx(Number(input.dataset.imgIdx), pickedPath, undefined);
              }
              if (prev) prev.src = resolveUrl(pickedPath);
            }
          });
        });
      });

      // Dynamic Card / Bullet / FAQ add & remove
      container.querySelector('#se-add-card-btn')?.addEventListener('click', () => {
        readFormIntoSection(cur);
        const tpl = cur.cards[cur.cards.length - 1] || {};
        cur.cards.push({
          ...tpl,
          index: cur.cards.length,
          imageIndex: -1,
          badge: tpl.hasBadge ? 'New' : '',
          subtitle: tpl.hasSubtitle ? '' : '',
          title: 'New Item',
          body: tpl.hasBody ? '' : '',
          meta: tpl.hasMeta ? '' : '',
          bullets: tpl.hasBullets ? ['New point'] : [],
          href: tpl.hasHref ? '#' : ''
        });
        renderWorkspace();
      });

      container.querySelectorAll('.se-remove-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const idx = Number(btn.dataset.idx);
          if (cur.cards.length <= 1) return;
          cur.cards.splice(idx, 1);
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-add-bullet').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const cIdx = Number(btn.dataset.cardIdx);
          if (!cur.cards[cIdx]) return;
          cur.cards[cIdx].bullets = cur.cards[cIdx].bullets || [];
          cur.cards[cIdx].bullets.push('');
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-remove-bullet').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const cIdx = Number(btn.dataset.cardIdx);
          const bIdx = Number(btn.dataset.bidx);
          if (!cur.cards[cIdx] || !Array.isArray(cur.cards[cIdx].bullets)) return;
          cur.cards[cIdx].bullets.splice(bIdx, 1);
          renderWorkspace();
        });
      });

      container.querySelector('#se-add-faq-btn')?.addEventListener('click', () => {
        readFormIntoSection(cur);
        const defaultCat = cur.faqCategories && cur.faqCategories[0] ? cur.faqCategories[0].key : '';
        cur.faqs.push({
          index: cur.faqs.length,
          category: defaultCat,
          question: 'New Question?',
          answer: ''
        });
        renderWorkspace();
      });

      container.querySelectorAll('.se-remove-faq').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const idx = Number(btn.dataset.idx);
          if (cur.faqs.length <= 1) return;
          cur.faqs.splice(idx, 1);
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-add-list-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const lIdx = Number(btn.dataset.listIdx);
          if (!cur.lists || !cur.lists[lIdx]) return;
          cur.lists[lIdx].items = cur.lists[lIdx].items || [];
          cur.lists[lIdx].items.push('');
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-remove-list-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const lIdx = Number(btn.dataset.listIdx);
          const iIdx = Number(btn.dataset.itemIdx);
          if (!cur.lists || !cur.lists[lIdx] || cur.lists[lIdx].items.length <= 1) return;
          cur.lists[lIdx].items.splice(iIdx, 1);
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-add-tbl-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const tIdx = Number(btn.dataset.tableIdx);
          if (!cur.tables || !cur.tables[tIdx]) return;
          const tbl = cur.tables[tIdx];
          const colCount = (tbl.headers && tbl.headers.length) || (tbl.rows[0] && tbl.rows[0].length) || 2;
          tbl.rows.push(Array(colCount).fill(''));
          renderWorkspace();
        });
      });

      container.querySelectorAll('.se-remove-tbl-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          readFormIntoSection(cur);
          const tIdx = Number(btn.dataset.tableIdx);
          const rIdx = Number(btn.dataset.rowIdx);
          if (!cur.tables || !cur.tables[tIdx] || cur.tables[tIdx].rows.length <= 1) return;
          cur.tables[tIdx].rows.splice(rIdx, 1);
          renderWorkspace();
        });
      });

      const resetBtn = container.querySelector('#se-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', async () => {
          if (!confirm('Reset this section override in the database?')) return;
          try {
            await api(`${apiBasePath}/sections/${encodeURIComponent(cur.key)}`, { method: 'DELETE' });
            toast('Section override reset.');
            await fetchSections();
            renderWorkspace();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      }

      container.querySelector('#se-save-btn').addEventListener('click', async () => {
        const saveBtn = container.querySelector('#se-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        const payload = buildSavePayload(cur);

        try {
          const res = await api(`${apiBasePath}/sections/${encodeURIComponent(cur.key)}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
          sections = (res.data && res.data.sections) || sections;
          toast(`Saved section "${cur.label}"${res.data && res.data.staticSynced ? ' & synced HTML' : ''}.`);
          renderWorkspace();
        } catch (err) {
          toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Section';
        }
      });
    }

    try {
      await fetchSections();
      renderWorkspace();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    }
  }

  window.NutSectionEditor = {
    openMediaPicker,
    renderSectionEditor
  };
})();
