(function () {
  'use strict';

  function resolveImgUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 180);
  }

  function stripHtml(html) {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function computeDraftWordStats(draft) {
    const parts = [stripHtml(draft.lead)];
    if (draft.quickAnswerEnabled && draft.quickAnswer) {
      parts.push(draft.quickAnswer.title || '');
      parts.push(stripHtml(draft.quickAnswer.content));
    }
    for (const sec of (draft.sections || [])) {
      parts.push(sec.h2 || '');
      parts.push(stripHtml(sec.content));
    }
    for (const f of (draft.faqs || [])) {
      parts.push(f.q || '');
      parts.push(stripHtml(f.a));
    }
    const wordCount = parts.join(' ').trim().split(/\s+/).filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
    return { wordCount, readingMinutes };
  }

  function meterInfo(len, min, max, hardMax) {
    if (!len) return { cls: 'is-muted', text: 'Empty', pct: 0 };
    const pct = Math.min(100, Math.round((len / hardMax) * 100));
    if (len < min) return { cls: 'is-warn', text: 'Too short', pct };
    if (len <= max) return { cls: 'is-ok', text: 'Optimal', pct };
    return { cls: 'is-over', text: 'Too long', pct };
  }

  function moveArrItem(arr, idx, dir) {
    const next = idx + dir;
    if (next < 0 || next >= arr.length) return;
    const tmp = arr[idx];
    arr[idx] = arr[next];
    arr[next] = tmp;
  }

  function pickMedia(ctx, onPicked) {
    if (window.NutSectionEditor && typeof window.NutSectionEditor.openMediaPicker === 'function') {
      window.NutSectionEditor.openMediaPicker({
        api: ctx.api,
        toast: ctx.toast,
        esc: ctx.esc,
        onSelect: (chosen) => onPicked(String(chosen || '').replace(/^\/+/, ''))
      });
    } else {
      ctx.toast('Media picker not loaded.', 'error');
    }
  }

  function toDateInputValue(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toISOString().split('T')[0];
    } catch (_e) {
      return '';
    }
  }

  function splitHtmlByH2(html) {
    const raw = String(html || '').trim();
    if (!raw) return [];
    const tmp = document.createElement('div');
    tmp.innerHTML = raw;
    const nodes = Array.from(tmp.childNodes);
    const out = [];
    let current = { h2: '', contentNodes: [] };

    const flush = () => {
      const wrap = document.createElement('div');
      current.contentNodes.forEach((n) => wrap.appendChild(n.cloneNode(true)));
      const content = wrap.innerHTML.trim();
      if (current.h2 || content) {
        out.push({
          id: slugify(current.h2 || `section-${out.length + 1}`) || `section-${out.length + 1}`,
          h2: current.h2 || `Section ${out.length + 1}`,
          content
        });
      }
    };

    for (const node of nodes) {
      if (node.nodeType === 1 && node.tagName && node.tagName.toUpperCase() === 'H2') {
        if (current.h2 || current.contentNodes.length > 0) {
          flush();
        }
        current = { h2: (node.textContent || '').trim(), contentNodes: [] };
      } else {
        current.contentNodes.push(node);
      }
    }
    if (current.h2 || current.contentNodes.length > 0) {
      flush();
    }
    return out;
  }

  function buildRichTextEditorHtml(key, valueHtml, sourceMode, esc, extraClass = '') {
    const safeHtml = String(valueHtml || '');
    return `
      <div class="pe-rte-wrap ${extraClass}" data-rte-wrap="${esc(key)}">
        <div class="pe-rte-toolbar">
          <div class="pe-rte-row">
            <button type="button" class="pe-rte-btn" data-rte-cmd="undo" title="Undo" aria-label="Undo">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-cmd="redo" title="Redo" aria-label="Redo">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
            </button>
            <span class="pe-rte-sep"></span>
            <select class="pe-rte-select" data-rte-block-sel title="Block Format" aria-label="Block Format">
              <option value="P">Paragraph</option>
              <option value="H2">Heading 2</option>
              <option value="H3">Heading 3</option>
              <option value="H4">Heading 4</option>
              <option value="BLOCKQUOTE">Quote</option>
            </select>
            <span class="pe-rte-sep"></span>
            <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="bold" title="Bold"><strong>B</strong></button>
            <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="italic" title="Italic"><em>I</em></button>
            <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="underline" title="Underline"><u>U</u></button>
            <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>
            <button type="button" class="pe-rte-btn" data-rte-cmd="removeFormat" title="Clear Formatting">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="M15 15l5 5"/><path d="M20 15l-5 5"/></svg>
            </button>
            <span class="pe-rte-sep"></span>
            <button type="button" class="pe-rte-btn" data-rte-cmd="insertUnorderedList" title="Bullet List">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-cmd="insertOrderedList" title="Numbered List">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>
            </button>
            <span class="pe-rte-sep"></span>
            <button type="button" class="pe-rte-btn" data-rte-action="link" title="Insert Link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-action="image" title="Insert Image from Media Library">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-action="table" title="Insert Table">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-action="callout" title="Insert Tip / Callout Box">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
            </button>
            <button type="button" class="pe-rte-btn" data-rte-action="hr" title="Insert Divider Line">&mdash;</button>
            <span class="pe-rte-sep"></span>
            <button type="button" class="pe-rte-btn" data-rte-action="find" title="Find &amp; Replace">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
            <button type="button" class="pe-rte-btn ${sourceMode ? 'active' : ''}" data-rte-action="source" title="Toggle HTML Source" style="font-size:0.74rem;padding:0 8px;">&lt;/&gt; HTML</button>
            <button type="button" class="pe-rte-btn" data-rte-action="expand" title="Fullscreen Editor">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            </button>
          </div>
          <div class="pe-rte-findbar" data-rte-findbar hidden>
            <input type="text" data-rte-find-q placeholder="Find text or HTML...">
            <input type="text" data-rte-rep-q placeholder="Replace with...">
            <button type="button" class="btn btn-outline btn-xs" data-rte-rep-all>Replace All</button>
            <button type="button" class="btn btn-outline btn-xs" data-rte-find-close>&times;</button>
          </div>
          <div class="pe-rte-imgbar" data-rte-imgbar hidden>
            <strong style="color:var(--sidebar-bg);">Image Size:</strong>
            <button type="button" class="btn btn-teal btn-xs" data-rte-img-preset="wide">Wide (100% &times; 480px)</button>
            <button type="button" class="btn btn-outline btn-xs" data-rte-img-preset="compact">Compact (100% &times; 340px)</button>
            <button type="button" class="btn btn-outline btn-xs" data-rte-img-preset="tall">Tall (100% &times; 580px)</button>
            <button type="button" class="btn btn-outline btn-xs" data-rte-img-preset="auto">Auto Ratio</button>
            <label>W <input type="text" data-rte-img-w placeholder="100%"></label>
            <label>H <input type="text" data-rte-img-h placeholder="480px"></label>
            <label>Focus
              <select data-rte-img-pos>
                <option value="center 22%">Top / Face</option>
                <option value="center center">Center</option>
                <option value="center 75%">Lower</option>
              </select>
            </label>
            <button type="button" class="btn btn-danger btn-xs" data-rte-img-del>Remove</button>
            <button type="button" class="btn btn-outline btn-xs" data-rte-img-close>&times;</button>
          </div>
        </div>
        ${sourceMode
          ? `<textarea class="pe-rte-source code-textarea" data-rte-source rows="12" style="width:100%;border:none;border-radius:0;min-height:240px;padding:14px;">${esc(safeHtml)}</textarea>`
          : `<div class="pe-rte-canvas" data-rte-canvas contenteditable="true">${safeHtml}</div>`
        }
      </div>
    `;
  }

  function wireRichTextEditor(wrapEl, ctx, { getHtml, setHtml, onChange, onToggleSource }) {
    if (!wrapEl) return;
    const canvas = wrapEl.querySelector('[data-rte-canvas]');
    const sourceEl = wrapEl.querySelector('[data-rte-source]');
    const blockSel = wrapEl.querySelector('[data-rte-block-sel]');
    const findBar = wrapEl.querySelector('[data-rte-findbar]');
    const imgBar = wrapEl.querySelector('[data-rte-imgbar]');
    let selectedImg = null;

    const syncSelectedImgInputs = () => {
      if (!imgBar || !selectedImg) return;
      const wIn = imgBar.querySelector('[data-rte-img-w]');
      const hIn = imgBar.querySelector('[data-rte-img-h]');
      const pSel = imgBar.querySelector('[data-rte-img-pos]');
      if (wIn) wIn.value = selectedImg.style.width || '100%';
      if (hIn) hIn.value = selectedImg.style.height || '480px';
      if (pSel) pSel.value = selectedImg.style.objectPosition || 'center 22%';
    };

    const selectImageEl = (imgEl) => {
      if (!canvas) return;
      canvas.querySelectorAll('img.is-selected-img').forEach((el) => el.classList.remove('is-selected-img'));
      selectedImg = imgEl || null;
      if (selectedImg && imgBar) {
        selectedImg.classList.add('is-selected-img');
        imgBar.hidden = false;
        syncSelectedImgInputs();
      } else if (imgBar) {
        imgBar.hidden = true;
      }
    };

    const commitCanvasWithoutSelectedMarker = () => {
      if (!canvas) return;
      const clone = canvas.cloneNode(true);
      clone.querySelectorAll('img.is-selected-img').forEach((el) => el.classList.remove('is-selected-img'));
      setHtml(clone.innerHTML);
      if (onChange) onChange();
    };

    const insertHtml = (snippet) => {
      if (canvas) {
        canvas.focus();
        document.execCommand('insertHTML', false, snippet);
        setHtml(canvas.innerHTML);
        if (onChange) onChange();
      } else if (sourceEl) {
        const start = sourceEl.selectionStart || sourceEl.value.length;
        const val = sourceEl.value;
        sourceEl.value = val.slice(0, start) + snippet + val.slice(sourceEl.selectionEnd || start);
        setHtml(sourceEl.value);
        if (onChange) onChange();
      }
    };

    if (canvas) {
      canvas.addEventListener('input', () => {
        commitCanvasWithoutSelectedMarker();
      });
      canvas.addEventListener('click', (e) => {
        const img = e.target && e.target.closest ? e.target.closest('img') : null;
        if (img && canvas.contains(img)) {
          selectImageEl(img);
        } else {
          selectImageEl(null);
        }
      });
    }
    if (sourceEl) {
      sourceEl.addEventListener('input', () => {
        setHtml(sourceEl.value);
        if (onChange) onChange();
      });
    }

    if (blockSel) {
      blockSel.addEventListener('change', () => {
        if (!canvas) return;
        canvas.focus();
        document.execCommand('formatBlock', false, blockSel.value);
        setHtml(canvas.innerHTML);
        if (onChange) onChange();
      });
    }

    wrapEl.querySelectorAll('[data-rte-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!canvas) return;
        canvas.focus();
        document.execCommand(btn.dataset.rteCmd, false, null);
        setHtml(canvas.innerHTML);
        if (onChange) onChange();
      });
    });

    wrapEl.querySelectorAll('[data-rte-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.rteAction;
        if (act === 'link') {
          const url = window.prompt('Enter link URL (e.g. https://... or /trek/everest-base-camp-trek/):', 'https://');
          if (!url || !url.trim()) return;
          if (canvas) {
            canvas.focus();
            const sel = window.getSelection();
            if (sel && sel.toString().trim()) {
              document.execCommand('createLink', false, url.trim());
            } else {
              const label = window.prompt('Link label text:', 'Read more');
              if (label) insertHtml(`<a href="${ctx.esc(url.trim())}">${ctx.esc(label)}</a>`);
            }
            setHtml(canvas.innerHTML);
            if (onChange) onChange();
          }
        } else if (act === 'image') {
          pickMedia(ctx, (picked) => {
            if (!picked) return;
            const alt = window.prompt('Image alt text (for SEO & accessibility):', '') || '';
            const src = resolveImgUrl(picked);
            insertHtml(`<figure><img src="${ctx.esc(src)}" alt="${ctx.esc(alt)}" loading="lazy" style="width: 100%; height: 480px; max-width: 100%; object-fit: cover; object-position: center 22%; border-radius: 14px;"></figure><p></p>`);
            if (canvas) {
              const allImgs = canvas.querySelectorAll('img');
              if (allImgs.length) selectImageEl(allImgs[allImgs.length - 1]);
            }
          });
        } else if (act === 'table') {
          const dims = window.prompt('Table size (rows x cols, e.g. 4x3):', '4x3');
          if (!dims) return;
          const m = dims.match(/(\d+)\s*[xX,×]\s*(\d+)/);
          const rows = Math.min(20, Math.max(2, m ? parseInt(m[1], 10) : 3));
          const cols = Math.min(10, Math.max(2, m ? parseInt(m[2], 10) : 3));
          const ths = Array.from({ length: cols }, (_v, c) => `<th>Header ${c + 1}</th>`).join('');
          const trs = Array.from({ length: rows - 1 }, (_v, r) =>
            `<tr>${Array.from({ length: cols }, (_w, c) => `<td>Row ${r + 1}, Col ${c + 1}</td>`).join('')}</tr>`
          ).join('');
          insertHtml(`<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table><p></p>`);
        } else if (act === 'callout') {
          insertHtml('<blockquote><p><strong>Expert Tip:</strong> Write an important trekking insight or planning tip here.</p></blockquote><p></p>');
        } else if (act === 'hr') {
          insertHtml('<hr><p></p>');
        } else if (act === 'find' && findBar) {
          findBar.hidden = !findBar.hidden;
          if (!findBar.hidden) {
            const qInput = findBar.querySelector('[data-rte-find-q]');
            if (qInput) qInput.focus();
          }
        } else if (act === 'source') {
          if (onToggleSource) onToggleSource();
        } else if (act === 'expand') {
          wrapEl.classList.toggle('is-expanded');
        }
      });
    });

    if (findBar) {
      const closeBtn = findBar.querySelector('[data-rte-find-close]');
      const repAllBtn = findBar.querySelector('[data-rte-rep-all]');
      if (closeBtn) closeBtn.addEventListener('click', () => { findBar.hidden = true; });
      if (repAllBtn) {
        repAllBtn.addEventListener('click', () => {
          const q = findBar.querySelector('[data-rte-find-q]').value;
          const rep = findBar.querySelector('[data-rte-rep-q]').value;
          if (!q) return;
          const next = String(getHtml() || '').split(q).join(rep);
          setHtml(next);
          if (canvas) canvas.innerHTML = next;
          if (sourceEl) sourceEl.value = next;
          if (onChange) onChange();
          ctx.toast('Replaced all matches.');
        });
      }
    }

    if (imgBar) {
      const applyImgStyle = (w, h, fit, pos) => {
        if (!selectedImg) return;
        selectedImg.style.width = w;
        selectedImg.style.height = h;
        selectedImg.style.maxWidth = '100%';
        selectedImg.style.objectFit = fit;
        selectedImg.style.objectPosition = pos || 'center 22%';
        selectedImg.style.borderRadius = '14px';
        syncSelectedImgInputs();
        commitCanvasWithoutSelectedMarker();
      };
      imgBar.querySelectorAll('[data-rte-img-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const preset = btn.dataset.rteImgPreset;
          if (preset === 'wide') applyImgStyle('100%', '480px', 'cover', 'center 22%');
          else if (preset === 'compact') applyImgStyle('100%', '340px', 'cover', 'center 22%');
          else if (preset === 'tall') applyImgStyle('100%', '580px', 'cover', 'center 22%');
          else if (preset === 'auto') applyImgStyle('100%', 'auto', 'contain', 'center center');
        });
      });
      const wIn = imgBar.querySelector('[data-rte-img-w]');
      const hIn = imgBar.querySelector('[data-rte-img-h]');
      const pSel = imgBar.querySelector('[data-rte-img-pos]');
      if (wIn) wIn.addEventListener('change', () => {
        if (!selectedImg) return;
        selectedImg.style.width = wIn.value.trim() || '100%';
        selectedImg.style.maxWidth = '100%';
        commitCanvasWithoutSelectedMarker();
      });
      if (hIn) hIn.addEventListener('change', () => {
        if (!selectedImg) return;
        const val = hIn.value.trim() || '480px';
        selectedImg.style.height = val;
        selectedImg.style.objectFit = val === 'auto' ? 'contain' : 'cover';
        commitCanvasWithoutSelectedMarker();
      });
      if (pSel) pSel.addEventListener('change', () => {
        if (!selectedImg) return;
        selectedImg.style.objectPosition = pSel.value || 'center 22%';
        commitCanvasWithoutSelectedMarker();
      });
      const delImgBtn = imgBar.querySelector('[data-rte-img-del]');
      if (delImgBtn) delImgBtn.addEventListener('click', () => {
        if (!selectedImg) return;
        const fig = selectedImg.closest('figure');
        if (fig) fig.remove();
        else selectedImg.remove();
        selectImageEl(null);
        commitCanvasWithoutSelectedMarker();
      });
      const closeImgBtn = imgBar.querySelector('[data-rte-img-close]');
      if (closeImgBtn) closeImgBtn.addEventListener('click', () => selectImageEl(null));
    }
  }

  function buildDefaultDraft(options) {
    const firstCat = (options.categories && options.categories[0]) || null;
    const firstAuthor = (options.authors && options.authors[0]) || null;
    return {
      id: null,
      title: '',
      h1: '',
      breadcrumbTitle: '',
      slug: '',
      status: 'DRAFT',
      isFeatured: false,
      categoryId: firstCat ? firstCat.id : null,
      subCategory: '',
      authorId: firstAuthor ? firstAuthor.id : null,
      publishedAt: '',
      readingMinutesOverride: '',
      heroImageUrl: '',
      heroAlt: '',
      heroCaption: '',
      lead: '',
      excerpt: '',
      quickAnswerEnabled: false,
      quickAnswer: {
        title: 'Quick Summary & Essential Takeaways',
        content: '',
        ctaText: ''
      },
      sidebarCta: {
        eyebrow: 'Kathmandu Direct • Est. 2014',
        title: 'Plan Your Trip With Local Experts',
        desc: 'Speak directly with our licensed Kathmandu trekking guides for custom itineraries, permits, and live trail advice.',
        primaryLabel: 'Plan Your Trek',
        showWhatsapp: true
      },
      relatedArticles: {
        enabled: true,
        eyebrow: 'Continue Your Journey',
        heading: 'Related Himalayan Guides & Tips',
        subtitle: 'Explore more expert-written articles, packing checklists, and route comparisons from our senior guides.',
        ctaLabel: '',
        postIds: []
      },
      sectionOverrides: null,
      sections: [
        { id: 'overview', h2: 'Overview & Key Highlights', content: '<p>Start writing your Himalayan guide here...</p>' }
      ],
      faqs: [],
      comparisonTable: [],
      seo: {
        metaTitle: '',
        metaDescription: '',
        canonicalUrl: '',
        keywords: '',
        ogTitle: '',
        ogDescription: '',
        robotsDirective: 'index,follow'
      }
    };
  }

  function hydrateDraft(post) {
    const qaRaw = post.quickAnswerJson && typeof post.quickAnswerJson === 'object' && !Array.isArray(post.quickAnswerJson)
      ? post.quickAnswerJson
      : null;
    const qaContent = qaRaw ? (qaRaw.content || qaRaw.contentHtml || '') : '';
    const qaEnabled = Boolean(qaRaw && (qaContent || qaRaw.ctaText));

    const sections = Array.isArray(post.sectionsJson) && post.sectionsJson.length
      ? post.sectionsJson.map((s, i) => ({
          id: (s && s.id) || `section-${i + 1}`,
          h2: (s && s.h2) || '',
          content: (s && s.content) || ''
        }))
      : [{ id: 'article-body', h2: post.h1 || post.title || 'Article Body', content: '' }];

    const faqs = Array.isArray(post.faqJson)
      ? post.faqJson.map((f) => ({
          category: (f && f.category) || 'general',
          q: (f && (f.q || f.question)) || '',
          a: (f && (f.a || f.answer || f.answerHtml)) || ''
        }))
      : [];

    const comparisonTable = Array.isArray(post.comparisonTableJson)
      ? post.comparisonTableJson.map((r) => (r && typeof r === 'object' ? { ...r } : {})).filter((r) => Object.keys(r).length > 0)
      : [];

    const seoObj = post.seo || {};
    const heroPath = (post.heroMedia && (post.heroMedia.legacyLocalPath || post.heroMedia.secureUrl)) || '';

    return {
      id: post.id,
      title: post.title || '',
      h1: post.h1 || post.title || '',
      breadcrumbTitle: post.breadcrumbTitle || '',
      slug: post.slug || '',
      status: post.status || 'DRAFT',
      isFeatured: Boolean(post.isFeatured),
      categoryId: post.categoryId || null,
      subCategory: post.subCategory || '',
      authorId: post.authorId || null,
      publishedAt: toDateInputValue(post.publishedAt),
      readingMinutesOverride: '',
      heroImageUrl: heroPath,
      heroAlt: (post.heroMedia && post.heroMedia.altText) || '',
      heroCaption: post.heroCaption || '',
      lead: post.lead || '',
      excerpt: post.excerpt || '',
      quickAnswerEnabled: qaEnabled,
      quickAnswer: {
        title: (qaRaw && qaRaw.title) || 'Quick Summary & Essential Takeaways',
        content: qaContent,
        ctaText: (qaRaw && qaRaw.ctaText) || ''
      },
      sidebarCta: {
        eyebrow: (qaRaw && qaRaw.sidebarCta && qaRaw.sidebarCta.eyebrow) || 'Kathmandu Direct • Est. 2014',
        title: (qaRaw && qaRaw.sidebarCta && qaRaw.sidebarCta.title) || 'Plan Your Trip With Local Experts',
        desc: (qaRaw && qaRaw.sidebarCta && qaRaw.sidebarCta.desc) || 'Speak directly with our licensed Kathmandu trekking guides for custom itineraries, permits, and live trail advice.',
        primaryLabel: (qaRaw && qaRaw.sidebarCta && qaRaw.sidebarCta.primaryLabel) || 'Plan Your Trek',
        showWhatsapp: (qaRaw && qaRaw.sidebarCta && qaRaw.sidebarCta.showWhatsapp !== undefined) ? Boolean(qaRaw.sidebarCta.showWhatsapp) : true
      },
      relatedArticles: {
        enabled: (qaRaw && qaRaw.relatedArticles && qaRaw.relatedArticles.enabled !== undefined)
          ? Boolean(qaRaw.relatedArticles.enabled)
          : true,
        eyebrow: (qaRaw && qaRaw.relatedArticles && qaRaw.relatedArticles.eyebrow) || 'Continue Your Journey',
        heading: (qaRaw && qaRaw.relatedArticles && qaRaw.relatedArticles.heading) || 'Related Himalayan Guides & Tips',
        subtitle: (qaRaw && qaRaw.relatedArticles && qaRaw.relatedArticles.subtitle) || 'Explore more expert-written articles, packing checklists, and route comparisons from our senior guides.',
        ctaLabel: (qaRaw && qaRaw.relatedArticles && qaRaw.relatedArticles.ctaLabel) || '',
        postIds: (qaRaw && qaRaw.relatedArticles && Array.isArray(qaRaw.relatedArticles.postIds))
          ? qaRaw.relatedArticles.postIds.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0).slice(0, 3)
          : []
      },
      sectionOverrides: (qaRaw && qaRaw.sectionOverrides) || null,
      sections,
      faqs,
      comparisonTable,
      seo: {
        metaTitle: seoObj.metaTitle || '',
        metaDescription: seoObj.metaDescription || '',
        canonicalUrl: seoObj.canonicalUrl || '',
        keywords: seoObj.keywords || '',
        ogTitle: seoObj.ogTitle || '',
        ogDescription: seoObj.ogDescription || '',
        robotsDirective: seoObj.robotsDirective || 'index,follow'
      }
    };
  }

  async function openBlogEditor(id, ctx) {
    const { api, toast, esc, openModal, closeModal, onSaved, onOpenSections } = ctx;
    const isNew = !id;

    let options = { categories: [], authors: [], articles: [] };
    let draft;
    try {
      const optRes = await api('/blogs/options');
      options = optRes.data || { categories: [], authors: [], articles: [] };
      if (isNew) {
        draft = buildDefaultDraft(options);
      } else {
        const res = await api(`/blogs/${id}`);
        draft = hydrateDraft(res.data.post);
      }
    } catch (err) {
      toast(err.message, 'error');
      return;
    }

    let activeStep = ctx.initialStep || 'basics';
    let slugTouched = !isNew;
    let h1Synced = isNew || draft.h1 === draft.title;
    let serpDevice = 'desktop';
    let qaSourceMode = false;
    let relSearchQuery = '';
    let relCatFilter = 'all';
    const sectionSourceModes = new Set();
    const collapsedSections = new Set();
    let isDirty = false;

    const STEPS = [
      { key: 'audit', num: '0', group: 'Diagnostics', label: 'Section-by-Section Audit', title: 'Page Section-by-Section Analyzer & Quick Fixes', desc: 'Inspect every section of this article (SEO Head, Hero, Author, Body/TOC, Excerpt, FAQs, Sidebar, Related) and apply one-click fixes.' },
      { key: 'basics', num: '1', group: 'Editorial Setup', label: 'Basics, Author & Hero', title: 'Article Basics, Author & Hero Image', desc: 'Headline, URL slug, category, author attribution, publishing status, hero media, and lead intro.' },
      { key: 'content', num: '2', group: 'Body & Media', label: 'Content & Sections', title: 'Article Body, Quick Summary & Sections', desc: 'Compose rich sections with headings, images, tables, and an optional Quick Takeaways callout.' },
      { key: 'faqs', num: '3', group: null, label: 'FAQs, Table & Sidebar', title: 'FAQs, Comparison Table & Sidebar CTA', desc: 'Structured Q&A (feeds FAQPage JSON-LD schema), comparison data table, and right-sidebar CTA card.' },
      { key: 'related', num: '4', group: null, label: 'Related Articles', title: 'Related Articles Section', desc: 'Toggle visibility, customize the heading and CTA copy, and pick up to 3 curated articles (or auto-fill topic matches).' },
      { key: 'seo', num: '5', group: 'Search & Preview', label: 'SEO & SERP Studio', title: 'SEO Meta, OpenGraph & Google SERP Studio', desc: 'Optimize search title, description, canonical URL, social sharing tags, and content readiness.' },
      { key: 'preview', num: '6', group: null, label: 'Editorial Preview', title: 'Live Editorial Reader Preview', desc: 'Review the full formatted article layout, author attribution, sections, FAQs, and related guides before saving.' }
    ];

    function analyzeSections() {
      const stats = computeDraftWordStats(draft);
      const mt = (draft.seo.metaTitle || '').trim();
      const md = (draft.seo.metaDescription || '').trim();
      const exc = (draft.excerpt || '').trim();
      const lead = (draft.lead || '').trim();
      const author = (options.authors || []).find((a) => String(a.id) === String(draft.authorId));

      const dupBrand = /\|\s*Nepal Unique Treks\s*\|\s*Nepal Unique Treks/i.test(mt) || (mt.match(/Nepal Unique Treks/gi) || []).length > 1;
      const metaDescTruncated = Boolean(md && (/\.\.\.$/.test(md) || (md.length >= 140 && !/[.!?]$/.test(md))));
      const excerptTruncated = Boolean(exc && /\.\.\.$/.test(exc));

      const allBodyHtml = draft.sections.map((s) => s.content || '').join('\n');
      const internalLinksCount = (allBodyHtml.match(/<a\b[^>]*href=["'](?:\.\.\/|\/|https:\/\/www\.nepaluniquetreks\.com)/gi) || []).length;
      const hasRedundantH2 = draft.sections.some((s) => s.h2 && /^\s*<h2\b/i.test(s.content || ''));
      const h2Count = draft.sections.filter((s) => s.h2 && s.h2.trim()).length + (allBodyHtml.match(/<h[23]\b/gi) || []).length;
      const splitCandidate = draft.sections.some((s) => (String(s.content || '').match(/<h2\b/gi) || []).length >= 2);

      const items = [
        {
          id: 'head-seo',
          section: '1. <head> & SEO Metadata',
          step: 'seo',
          status: (!mt || !md || dupBrand || mt.length > 70 || metaDescTruncated) ? 'warn' : 'ok',
          summary: [
            `Meta Title: ${mt.length} chars${dupBrand ? ' (duplicate brand name detected)' : (mt.length > 70 ? ' (too long for Google SERP)' : '')}`,
            `Meta Description: ${md.length} chars${metaDescTruncated ? ' (appears truncated mid-sentence)' : (!md ? ' (missing)' : '')}`,
            `Keywords: ${draft.seo.keywords ? 'Set' : 'Missing'} · OG Title: ${draft.seo.ogTitle ? 'Set' : 'Fallback'}`
          ],
          fixes: [
            ...(dupBrand || mt.length > 70 ? [{ id: 'fix-metatitle', label: 'Clean Meta Title' }] : []),
            ...((!md || metaDescTruncated) && (lead || exc) ? [{ id: 'fix-metadesc', label: 'Rebuild Meta Description' }] : [])
          ]
        },
        {
          id: 'hero-media',
          section: '2. Split Hero, Image & Lead',
          step: 'basics',
          status: (draft.h1 && draft.heroImageUrl && draft.heroAlt && lead.length >= 60) ? 'ok' : 'warn',
          summary: [
            `H1: "${(draft.h1 || draft.title || 'Missing').slice(0, 60)}" · Hero Image: ${draft.heroImageUrl ? 'Set' : 'Missing'}`,
            `Alt Text: ${draft.heroAlt ? 'Set' : 'Missing'} · Caption: ${draft.heroCaption ? 'Set' : 'Empty'}`,
            `Lead Intro: ${lead.length} chars`
          ],
          fixes: []
        },
        {
          id: 'author-bio',
          section: '3. Author Attribution & Bio Box',
          step: 'basics',
          status: (author && author.bio && author.avatarMedia) ? 'ok' : 'warn',
          summary: [
            `Author: ${author ? author.name : 'Not assigned'} (${author && author.roleTitle ? author.roleTitle : 'No role'})`,
            `Bio in DB: ${author && author.bio ? 'Complete' : 'Missing bio'} · Avatar Asset: ${author && author.avatarMedia ? 'Linked' : 'Fallback only'}`
          ],
          fixes: []
        },
        {
          id: 'body-toc',
          section: '4. Article Body, TOC & Internal Links',
          step: 'content',
          status: (stats.wordCount >= 450 && h2Count >= 2 && internalLinksCount >= 1 && !hasRedundantH2) ? 'ok' : 'warn',
          summary: [
            `${stats.wordCount} words (${stats.readingMinutes} min read) · ${draft.sections.length} structured section(s)`,
            `Sidebar TOC ("On This Page"): ${h2Count >= 2 ? `Active (${h2Count} headings)` : 'Hidden (needs ≥2 H2/H3 headings)'}`,
            `Quick Summary Box: ${draft.quickAnswerEnabled ? 'Enabled' : 'Disabled'} · Internal Links: ${internalLinksCount}${hasRedundantH2 ? ' · Redundant leading <h2> in body' : ''}`
          ],
          fixes: [
            ...(hasRedundantH2 ? [{ id: 'fix-strip-h2', label: 'Strip Redundant Leading <h2>' }] : []),
            ...(splitCandidate ? [{ id: 'fix-split-h2', label: 'Split into Sections by <h2>' }] : []),
            ...(!draft.quickAnswerEnabled ? [{ id: 'fix-add-qa', label: 'Enable Quick Summary Box' }] : [])
          ]
        },
        {
          id: 'card-excerpt',
          section: '5. Directory Card Excerpt',
          step: 'basics',
          status: (exc && !excerptTruncated && exc.length >= 60) ? 'ok' : 'warn',
          summary: [
            `Excerpt: ${exc.length} chars${excerptTruncated ? ' (truncated with "...")' : (!exc ? ' (missing)' : '')}`
          ],
          fixes: [
            ...((excerptTruncated || !exc) && lead ? [{ id: 'fix-excerpt', label: 'Use Clean Lead as Excerpt' }] : [])
          ]
        },
        {
          id: 'faqs-table',
          section: '6. FAQs & Comparison Table',
          step: 'faqs',
          status: (draft.faqs.length >= 2) ? 'ok' : 'warn',
          summary: [
            `FAQs: ${draft.faqs.length} item(s) (${draft.faqs.length >= 2 ? 'FAQPage JSON-LD active' : 'Recommended ≥2 for rich results'})`,
            `Comparison Table: ${draft.comparisonTable.length ? `${draft.comparisonTable.length} rows` : 'None'}`
          ],
          fixes: [
            ...(draft.faqs.length === 0 ? [{ id: 'fix-add-faqs', label: 'Add 2 Starter FAQs' }] : []),
            ...(draft.comparisonTable.length === 0 ? [{ id: 'fix-add-table', label: 'Add Starter Comparison Table' }] : [])
          ]
        },
        {
          id: 'sidebar-cta',
          section: '7. Sidebar CTA & Share Card',
          step: 'faqs',
          status: 'ok',
          summary: [
            `CTA Title: "${draft.sidebarCta.title}" · Primary Button: "${draft.sidebarCta.primaryLabel}"`,
            `WhatsApp Button: ${draft.sidebarCta.showWhatsapp ? 'Visible' : 'Hidden'}`
          ],
          fixes: []
        },
        {
          id: 'related-articles',
          section: '8. Related Articles Section',
          step: 'related',
          status: (!draft.relatedArticles.enabled || draft.relatedArticles.postIds.length === 3) ? 'ok' : 'warn',
          summary: [
            `Section: ${draft.relatedArticles.enabled ? 'Visible' : 'Hidden'} · Heading: "${draft.relatedArticles.heading}"`,
            `Selection: ${draft.relatedArticles.postIds.length ? `${draft.relatedArticles.postIds.length}/3 curated article(s)` : '0 curated (uses smart auto-match on publish)'}`
          ],
          fixes: [
            ...(draft.relatedArticles.enabled && draft.relatedArticles.postIds.length < 3 ? [{ id: 'fix-fill-related', label: 'Auto-Fill 3 Smart Matches' }] : [])
          ]
        }
      ];

      const okCount = items.filter((it) => it.status === 'ok').length;
      return { items, okCount, total: items.length };
    }

    function computeSmartRelatedIds() {
      const stopWords = new Set(['trek', 'trekking', 'nepal', 'in', 'the', 'and', 'for', 'of', 'to', 'is', 'a', 'with', 'guide', 'best', 'why', 'how']);
      const curId = Number(draft.id) || 0;
      const tokens = `${draft.slug || ''} ${draft.title || ''} ${draft.h1 || ''}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !stopWords.has(w));
      const tokenSet = new Set(tokens);
      const pool = (options.articles || []).filter((a) => Number(a.id) !== curId);
      const scored = pool.map((a) => {
        const hay = `${a.slug || ''} ${a.title || ''} ${a.h1 || ''}`.toLowerCase();
        let score = (a.status === 'PUBLISHED' ? 100 : 0);
        if (draft.categoryId && Number(a.categoryId) === Number(draft.categoryId)) score += 6;
        for (const t of tokenSet) {
          if (hay.includes(t)) score += 10;
        }
        return { id: Number(a.id), score, publishedAt: a.publishedAt ? new Date(a.publishedAt).getTime() : 0 };
      });
      scored.sort((a, b) => (b.score - a.score) || (b.publishedAt - a.publishedAt) || (b.id - a.id));
      return scored.slice(0, 3).map((s) => s.id);
    }

    function stepBadge(key) {
      if (key === 'audit') {
        const a = analyzeSections();
        return `${a.okCount}/${a.total}`;
      }
      if (key === 'content') return draft.sections.length;
      if (key === 'faqs') return draft.faqs.length;
      if (key === 'related') return draft.relatedArticles.enabled ? `${draft.relatedArticles.postIds.length}/3` : 'Off';
      if (key === 'seo') return computeSeoChecks().score + '/6';
      return null;
    }

    function computeSeoChecks() {
      const seo = draft.seo;
      const mt = (seo.metaTitle || '').trim();
      const md = (seo.metaDescription || '').trim();
      const { wordCount } = computeDraftWordStats(draft);
      const checks = [
        { label: 'Meta title optimal (30–65 chars)', ok: mt.length >= 30 && mt.length <= 65 },
        { label: 'Meta description optimal (110–160 chars)', ok: md.length >= 110 && md.length <= 160 },
        { label: 'Hero image & descriptive alt text set', ok: Boolean(draft.heroImageUrl.trim() && draft.heroAlt.trim()) },
        { label: 'Lead intro & card excerpt filled', ok: Boolean(draft.lead.trim() && draft.excerpt.trim()) },
        { label: `Substantial article depth (${wordCount}/300+ words)`, ok: wordCount >= 300 },
        { label: `Structured FAQs added (${draft.faqs.length}/2+ items)`, ok: draft.faqs.length >= 2 }
      ];
      return { mt, md, wordCount, checks, score: checks.filter((c) => c.ok).length };
    }

    function updateLiveHeaderStats() {
      const { wordCount, readingMinutes } = computeDraftWordStats(draft);
      const effectiveMins = draft.readingMinutesOverride ? Number(draft.readingMinutesOverride) : readingMinutes;
      const statEl = document.querySelector('#be-live-stats');
      if (statEl) {
        statEl.textContent = `${wordCount.toLocaleString()} words · ${effectiveMins} min read`;
      }
      const dirtyEl = document.querySelector('#be-dirty-pill');
      if (dirtyEl) dirtyEl.hidden = !isDirty;
    }

    function markDirty() {
      isDirty = true;
      updateLiveHeaderStats();
    }

    function buildBasicsPane() {
      const selectedAuthor = (options.authors || []).find((a) => String(a.id) === String(draft.authorId));
      const authorAvatar = selectedAuthor && selectedAuthor.avatarMedia
        ? resolveImgUrl(selectedAuthor.avatarMedia.legacyLocalPath || selectedAuthor.avatarMedia.secureUrl)
        : '/images/dil-gurung.jpg';
      const heroPreviewSrc = resolveImgUrl(draft.heroImageUrl);

      return `
        <div class="pe-basic-grid">
          <div class="pe-form-rows">
            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row"><h4 class="pe-card-title">Headlines &amp; URL Slug</h4></div>
                <label class="checkbox-row" style="font-size:0.78rem;">
                  <input id="be-sync-h1" type="checkbox" ${h1Synced ? 'checked' : ''}> Keep H1 synced with Title
                </label>
              </div>
              <div class="pe-form-rows">
                <div class="field">
                  <label for="be-title">Article Title *</label>
                  <input id="be-title" type="text" value="${esc(draft.title)}" placeholder="e.g. Best Time for Everest Base Camp Trek" required>
                </div>
                <div class="field">
                  <label for="be-h1">Display Headline (&lt;h1&gt;) *</label>
                  <input id="be-h1" type="text" value="${esc(draft.h1)}" placeholder="Main headline shown on article page" required>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="be-slug">URL Slug * <span class="cell-sub">(/blog/slug/)</span></label>
                    <input id="be-slug" type="text" value="${esc(draft.slug)}" placeholder="best-time-for-everest-base-camp-trek" pattern="[a-z0-9-]+" required>
                  </div>
                  <div class="field">
                    <label for="be-breadcrumb">Breadcrumb Short Title</label>
                    <input id="be-breadcrumb" type="text" value="${esc(draft.breadcrumbTitle)}" placeholder="Optional short trail label">
                  </div>
                </div>
              </div>
            </div>

            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row"><h4 class="pe-card-title">Category &amp; Author Attribution</h4></div>
                <button type="button" id="be-toggle-newcat" class="btn btn-outline btn-xs">+ New Category</button>
              </div>
              <div id="be-newcat-box" class="be-inline-create" hidden>
                <input id="be-newcat-name" type="text" placeholder="Category name (e.g. Trekking Permits)">
                <input id="be-newcat-slug" type="text" placeholder="slug (auto)">
                <button type="button" id="be-create-cat-btn" class="btn btn-teal btn-xs">Create</button>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="be-category">Category</label>
                  <select id="be-category">
                    <option value="">Uncategorized</option>
                    ${(options.categories || []).map((c) => `
                      <option value="${c.id}" ${String(draft.categoryId) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>
                    `).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="be-subcat">Subcategory / Eyebrow Badge</label>
                  <input id="be-subcat" type="text" value="${esc(draft.subCategory)}" placeholder="e.g. Khumbu Seasonal Guide">
                </div>
              </div>
              <div class="form-grid-2" style="margin-top:10px;align-items:center;">
                <div class="field">
                  <label for="be-author">Author Profile</label>
                  <select id="be-author">
                    <option value="">Default Author</option>
                    ${(options.authors || []).map((a) => `
                      <option value="${a.id}" ${String(draft.authorId) === String(a.id) ? 'selected' : ''}>${esc(a.name)}${a.roleTitle ? ` — ${esc(a.roleTitle)}` : ''}</option>
                    `).join('')}
                  </select>
                </div>
                <div class="be-author-chip" id="be-author-preview">
                  <img src="${esc(authorAvatar)}" alt="" class="be-author-avatar">
                  <div style="min-width:0;">
                    <strong>${esc(selectedAuthor ? selectedAuthor.name : 'Dil Gurung')}</strong>
                    <div class="cell-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(selectedAuthor ? (selectedAuthor.roleTitle || 'Mountain Guide') : 'Default Author')}</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row"><h4 class="pe-card-title">Lead Intro &amp; Card Excerpt</h4></div>
                <button type="button" id="be-copy-lead-excerpt" class="btn btn-outline btn-xs">Use Lead as Excerpt</button>
              </div>
              <div class="pe-form-rows">
                <div class="field">
                  <label for="be-lead">Hero Lead Intro <span class="cell-sub">(Displayed in article hero below title; separate paragraphs with blank lines)</span></label>
                  <textarea id="be-lead" rows="3" placeholder="Concise opening summary that hooks the reader...">${esc(draft.lead)}</textarea>
                </div>
                <div class="field">
                  <label for="be-excerpt">Directory Card Excerpt <span class="cell-sub">(${draft.excerpt.length} chars — shown on /blog/ archive &amp; related cards)</span></label>
                  <textarea id="be-excerpt" rows="2" placeholder="1–2 sentence summary for blog cards...">${esc(draft.excerpt)}</textarea>
                </div>
              </div>
            </div>
          </div>

          <div class="pe-form-rows">
            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row"><h4 class="pe-card-title">Publishing Settings</h4></div>
              </div>
              <div class="pe-form-rows">
                <div class="field">
                  <label for="be-status">Status</label>
                  <select id="be-status">
                    ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `
                      <option value="${s}" ${draft.status === s ? 'selected' : ''}>${s}</option>
                    `).join('')}
                  </select>
                </div>
                <label class="checkbox-row" style="padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:#fafcfb;">
                  <input id="be-featured" type="checkbox" ${draft.isFeatured ? 'checked' : ''}>
                  <span><strong>Featured Article</strong> <span class="cell-sub">(Highlighted in blog directory)</span></span>
                </label>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="be-pubdate">Publish Date</label>
                    <input id="be-pubdate" type="date" value="${esc(draft.publishedAt)}">
                  </div>
                  <div class="field">
                    <label for="be-readmins">Read Time (min)</label>
                    <input id="be-readmins" type="number" min="1" max="120" value="${esc(draft.readingMinutesOverride)}" placeholder="Auto (${computeDraftWordStats(draft).readingMinutes}m)">
                  </div>
                </div>
              </div>
            </div>

            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row"><h4 class="pe-card-title">Hero Cover Image</h4></div>
                <div class="actions-row">
                  <button type="button" id="be-pick-hero" class="btn btn-teal btn-xs">Pick Media</button>
                  ${draft.heroImageUrl ? '<button type="button" id="be-clear-hero" class="btn btn-outline btn-xs">Clear</button>' : ''}
                </div>
              </div>
              <div class="pe-form-rows">
                <div class="be-hero-preview-wrap">
                  ${heroPreviewSrc
                    ? `<img id="be-hero-img-prev" src="${esc(heroPreviewSrc)}" alt="" class="be-hero-preview-img">`
                    : `<div id="be-hero-img-empty" class="be-hero-preview-empty">No hero image selected yet.<br>Click "Pick Media" to choose or upload one.</div>`}
                </div>
                <div class="field">
                  <label for="be-hero-url">Image Path or URL</label>
                  <input id="be-hero-url" type="text" value="${esc(draft.heroImageUrl)}" placeholder="uploads/example.jpg or https://...">
                </div>
                <div class="field">
                  <label for="be-hero-alt">Alt Text (SEO &amp; Accessibility)</label>
                  <input id="be-hero-alt" type="text" value="${esc(draft.heroAlt)}" placeholder="Describe what is shown in the hero photo">
                </div>
                <div class="field">
                  <label for="be-hero-caption">Photo Caption (optional)</label>
                  <input id="be-hero-caption" type="text" value="${esc(draft.heroCaption)}" placeholder="e.g. Khumbu High Trail, Everest Region">
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function buildContentPane() {
      const stats = computeDraftWordStats(draft);
      const hasSplitCandidate = draft.sections.some((s) => (s.content.match(/<h2\b/gi) || []).length >= 2);
      return `
        <div class="pe-form-rows">
          <div class="be-content-topbar">
            <div class="be-content-stats">
              <span class="badge badge-green">${stats.wordCount.toLocaleString()} words</span>
              <span class="badge badge-blue">${stats.readingMinutes} min read</span>
              <span class="badge badge-slate">${draft.sections.length} ${draft.sections.length === 1 ? 'section' : 'sections'}</span>
            </div>
            <div class="actions-row">
              ${hasSplitCandidate ? '<button type="button" id="be-split-h2-btn" class="btn btn-outline btn-xs" title="Split monolithic HTML body into individual sections at every H2 heading">Split by &lt;h2&gt; Headings</button>' : ''}
              <button type="button" id="be-add-section-btn" class="btn btn-teal btn-xs">+ Add Article Section</button>
            </div>
          </div>

          ${draft.sections.length > 1 ? `
            <div class="pe-pack-jump-bar" aria-label="Jump to article section">
              ${draft.sections.map((s, idx) => `
                <button type="button" class="pe-pack-jump-pill" data-be-jump-sec="${idx}">
                  <span>${idx + 1}. ${esc((s.h2 || 'Untitled').slice(0, 32))}${(s.h2 || '').length > 32 ? '…' : ''}</span>
                </button>
              `).join('')}
            </div>
          ` : ''}

          <!-- Quick Answer / Key Takeaways Box -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Quick Answer / Key Takeaways Box</h4>
                <span class="pe-count-badge">${draft.quickAnswerEnabled ? 'Active' : 'Disabled'}</span>
              </div>
              <label class="checkbox-row" style="font-size:0.82rem;">
                <input id="be-qa-toggle" type="checkbox" ${draft.quickAnswerEnabled ? 'checked' : ''}> Include Quick Summary Box
              </label>
            </div>
            ${draft.quickAnswerEnabled ? `
              <div class="pe-form-rows">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="be-qa-title">Box Heading</label>
                    <input id="be-qa-title" type="text" value="${esc(draft.quickAnswer.title)}" placeholder="Quick Summary &amp; Essential Takeaways">
                  </div>
                  <div class="field">
                    <label for="be-qa-cta">Optional Highlight / CTA Note</label>
                    <input id="be-qa-cta" type="text" value="${esc(draft.quickAnswer.ctaText)}" placeholder="e.g. October &amp; April offer the clearest Everest views">
                  </div>
                </div>
                <div class="field">
                  <label>Quick Summary Content</label>
                  ${buildRichTextEditorHtml('qa', draft.quickAnswer.content, qaSourceMode, esc, 'pe-rte-compact')}
                </div>
              </div>
            ` : '<p class="cell-sub">Enable this to show a high-impact summary callout box at the top of the article (great for featured snippets &amp; scannable guides).</p>'}
          </div>

          <!-- Sections List -->
          <div class="pe-form-rows" id="be-sections-list">
            ${draft.sections.map((sec, idx) => {
              const isCollapsed = collapsedSections.has(idx);
              const secWords = stripHtml(sec.content).split(/\s+/).filter(Boolean).length;
              return `
                <div class="pe-card be-section-card" id="be-sec-card-${idx}" data-sec-idx="${idx}">
                  <div class="pe-card-head">
                    <div class="pe-card-title-row" style="min-width:0;">
                      <span class="pe-outline-num">${idx + 1}</span>
                      <h4 class="pe-card-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sec.h2 || `Section ${idx + 1}`)}</h4>
                      <span class="pe-count-badge">${secWords}w</span>
                    </div>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs be-sec-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up">&uarr;</button>
                      <button type="button" class="btn btn-outline btn-xs be-sec-down" data-idx="${idx}" ${idx === draft.sections.length - 1 ? 'disabled' : ''} title="Move Down">&darr;</button>
                      <button type="button" class="btn btn-outline btn-xs be-sec-dup" data-idx="${idx}" title="Duplicate Section">&#10697;</button>
                      <button type="button" class="btn btn-outline btn-xs be-sec-collapse" data-idx="${idx}">${isCollapsed ? 'Expand' : 'Collapse'}</button>
                      <button type="button" class="btn btn-danger btn-xs be-sec-del" data-idx="${idx}" ${draft.sections.length <= 1 ? 'disabled' : ''} title="Remove Section">&times;</button>
                    </div>
                  </div>
                  <div class="pe-form-rows" ${isCollapsed ? 'hidden' : ''}>
                    <div class="form-grid-2">
                      <div class="field">
                        <label>Section Heading (&lt;h2&gt;)</label>
                        <input type="text" class="be-sec-h2" data-idx="${idx}" value="${esc(sec.h2)}" placeholder="e.g. Best Time to Trek Everest Base Camp">
                      </div>
                      <div class="field">
                        <label>Anchor ID <span class="cell-sub">(#for Table of Contents)</span></label>
                        <input type="text" class="be-sec-id" data-idx="${idx}" value="${esc(sec.id)}" placeholder="best-time-to-trek">
                      </div>
                    </div>
                    <div class="field">
                      <label>Section Body Content</label>
                      ${buildRichTextEditorHtml(`sec-${idx}`, sec.content, sectionSourceModes.has(idx), esc)}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function buildFaqsPane() {
      const cmp = draft.comparisonTable || [];
      const cols = cmp.length > 0 ? Object.keys(cmp[0]) : ['Feature', 'Option A', 'Option B'];

      return `
        <div class="pe-form-rows">
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Article FAQs (Generates FAQPage Schema)</h4>
                <span class="pe-count-badge">${draft.faqs.length} FAQs</span>
              </div>
              <div class="actions-row">
                <button type="button" id="be-add-starter-faqs" class="btn btn-outline btn-xs">+ Add 2 Starter FAQs</button>
                <button type="button" id="be-add-faq" class="btn btn-teal btn-xs">+ Add FAQ</button>
              </div>
            </div>

            ${draft.faqs.length ? `
              <div class="pe-form-rows">
                ${draft.faqs.map((f, idx) => `
                  <div class="repeater-card form-stack" data-faq-idx="${idx}" style="gap:10px;">
                    <div class="de-row-head">
                      <div class="de-row-title-wrap">
                        <span class="pe-outline-num">${idx + 1}</span>
                        <strong style="font-size:0.86rem;">FAQ Item #${idx + 1}</strong>
                      </div>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs be-faq-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs be-faq-down" data-idx="${idx}" ${idx === draft.faqs.length - 1 ? 'disabled' : ''}>&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs be-faq-del" data-idx="${idx}">&times;</button>
                      </div>
                    </div>
                    <div class="form-grid-2">
                      <div class="field">
                        <label>Question *</label>
                        <input type="text" class="be-faq-q" data-idx="${idx}" value="${esc(f.q)}" placeholder="e.g. Which month is best for Everest Base Camp Trek?">
                      </div>
                      <div class="field">
                        <label>Category Tag</label>
                        <input type="text" class="be-faq-cat" data-idx="${idx}" value="${esc(f.category || 'general')}" placeholder="general / permits / altitude / gear">
                      </div>
                    </div>
                    <div class="field">
                      <label>Answer (supports plain text or HTML paragraphs/lists)</label>
                      <textarea class="be-faq-a" data-idx="${idx}" rows="3" placeholder="Write a clear, helpful answer...">${esc(f.a)}</textarea>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="pe-empty-strip">No article FAQs added yet. Adding 3–5 targeted FAQs improves Google rich results via FAQPage JSON-LD.</div>'}
          </div>

          <!-- Comparison Table Builder -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Comparison / Data Table (Optional)</h4>
                <span class="pe-count-badge">${cmp.length} Rows</span>
              </div>
              <div class="actions-row">
                ${cmp.length ? '<button type="button" id="be-cmp-add-col" class="btn btn-outline btn-xs">+ Add Column</button>' : ''}
                <button type="button" id="be-cmp-add-row" class="btn btn-teal btn-xs">+ Add Row</button>
              </div>
            </div>
            ${cmp.length ? `
              <div class="table-wrap">
                <table class="be-cmp-table">
                  <thead>
                    <tr>
                      ${cols.map((col, cIdx) => `
                        <th>
                          <div style="display:flex;gap:4px;align-items:center;">
                            <input type="text" class="be-cmp-col-name" data-cidx="${cIdx}" value="${esc(col)}" style="padding:4px 8px;font-size:0.78rem;font-weight:700;">
                            ${cols.length > 1 ? `<button type="button" class="btn btn-danger btn-xs be-cmp-del-col" data-cidx="${cIdx}" title="Delete column">&times;</button>` : ''}
                          </div>
                        </th>
                      `).join('')}
                      <th style="width:52px;"></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${cmp.map((row, rIdx) => `
                      <tr>
                        ${cols.map((col) => `
                          <td><input type="text" class="be-cmp-cell" data-ridx="${rIdx}" data-col="${esc(col)}" value="${esc(row[col] == null ? '' : String(row[col]))}" style="padding:5px 8px;font-size:0.8rem;"></td>
                        `).join('')}
                        <td><button type="button" class="btn btn-danger btn-xs be-cmp-del-row" data-ridx="${rIdx}">&times;</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="pe-empty-strip">No comparison table rows yet. Click "+ Add Row" to create a structured comparison table (e.g. Seasons, Elevations, or Route Specs).</div>'}
          </div>

          <!-- Sidebar CTA Card Settings -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Right Sidebar Trip-Planning CTA Card</h4>
              </div>
              <label class="checkbox-row" style="font-size:0.82rem;">
                <input id="be-sb-wa" type="checkbox" ${draft.sidebarCta.showWhatsapp ? 'checked' : ''}> Show WhatsApp Button
              </label>
            </div>
            <div class="pe-form-rows">
              <div class="form-grid-2">
                <div class="field">
                  <label for="be-sb-eyebrow">Eyebrow Label</label>
                  <input id="be-sb-eyebrow" type="text" value="${esc(draft.sidebarCta.eyebrow)}" placeholder="Kathmandu Direct • Est. 2014">
                </div>
                <div class="field">
                  <label for="be-sb-btn">Primary Button Label</label>
                  <input id="be-sb-btn" type="text" value="${esc(draft.sidebarCta.primaryLabel)}" placeholder="Plan Your Trek">
                </div>
              </div>
              <div class="field">
                <label for="be-sb-title">Card Heading</label>
                <input id="be-sb-title" type="text" value="${esc(draft.sidebarCta.title)}" placeholder="Plan Your Trip With Local Experts">
              </div>
              <div class="field">
                <label for="be-sb-desc">Card Description</label>
                <textarea id="be-sb-desc" rows="2">${esc(draft.sidebarCta.desc)}</textarea>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function buildAuditPane() {
      const audit = analyzeSections();
      return `
        <div class="pe-form-rows">
          <div class="be-audit-summary-banner">
            <div>
              <span class="pe-outline-kicker" style="color:var(--primary-hover);">SECTION-BY-SECTION PAGE HEALTH</span>
              <h4 style="margin:2px 0 0;font-size:1.05rem;color:var(--sidebar-bg);">
                ${audit.okCount} of ${audit.total} Page Sections Optimal
              </h4>
            </div>
            <div class="actions-row">
              <span class="badge ${audit.okCount === audit.total ? 'badge-green' : 'badge-amber'}">${Math.round((audit.okCount / audit.total) * 100)}% Ready</span>
            </div>
          </div>

          <div class="pe-form-rows">
            ${audit.items.map((item) => `
              <div class="pe-card be-audit-card ${item.status === 'ok' ? 'is-ok' : 'is-warn'}">
                <div class="pe-card-head">
                  <div class="pe-card-title-row">
                    <span class="pe-seo-chk-ico" style="${item.status === 'ok' ? 'background:var(--primary-soft);color:var(--primary-hover);border:1px solid var(--primary-border);' : 'background:var(--gold-soft);color:#9a6419;border:1px solid #f2d5a4;'}">${item.status === 'ok' ? '&#10003;' : '!'}</span>
                    <h4 class="pe-card-title">${esc(item.section)}</h4>
                    <span class="badge ${item.status === 'ok' ? 'badge-green' : 'badge-amber'}">${item.status === 'ok' ? 'Optimal' : 'Needs Improvement'}</span>
                  </div>
                  <div class="actions-row">
                    ${item.fixes.map((fx) => `
                      <button type="button" class="btn btn-teal btn-xs" data-be-fix="${esc(fx.id)}">${esc(fx.label)}</button>
                    `).join('')}
                    <button type="button" class="btn btn-outline btn-xs" data-be-goto-step="${esc(item.step)}">Edit Section &rarr;</button>
                  </div>
                </div>
                <ul class="be-audit-lines">
                  ${item.summary.map((line) => `<li>${esc(line)}</li>`).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function buildRelatedPane() {
      const rel = draft.relatedArticles;
      const curId = Number(draft.id) || 0;
      const allPool = (options.articles || []).filter((a) => Number(a.id) !== curId);
      const articleById = new Map(allPool.map((a) => [Number(a.id), a]));
      const selectedArticles = rel.postIds.map((pid) => articleById.get(Number(pid))).filter(Boolean);

      const q = relSearchQuery.trim().toLowerCase();
      const filteredPool = allPool.filter((a) => {
        if (relCatFilter !== 'all' && String(a.categoryId || '') !== relCatFilter) return false;
        if (q) {
          const hay = `${a.h1 || ''} ${a.title || ''} ${a.slug || ''} ${a.category?.name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const publishedCount = allPool.filter((a) => a.status === 'PUBLISHED').length + (draft.status === 'PUBLISHED' ? 1 : 0);

      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Related Articles Section Settings</h4>
              <span class="badge ${rel.enabled ? 'badge-green' : 'badge-amber'}">${rel.enabled ? 'Visible on Page' : 'Hidden'}</span>
            </div>
            <label class="pe-toggle-row">
              <input id="be-rel-enabled" type="checkbox" ${rel.enabled ? 'checked' : ''}>
              <span>Show Related Articles Section</span>
            </label>
          </div>
          <p class="pe-hint">Controls the <code>&lt;!-- Related Articles Section --&gt;</code> rendered at the bottom of the blog post. Choose up to 3 curated articles below or leave empty to auto-match by topic.</p>
          <div class="pe-form-rows ${rel.enabled ? '' : 'pe-is-dimmed'}" style="margin-top:10px;">
            <div class="form-grid-2">
              <div class="field">
                <label for="be-rel-eyebrow">Section Eyebrow</label>
                <input id="be-rel-eyebrow" type="text" value="${esc(rel.eyebrow)}" placeholder="Continue Your Journey">
              </div>
              <div class="field">
                <label for="be-rel-heading">Section Heading (H2)</label>
                <input id="be-rel-heading" type="text" value="${esc(rel.heading)}" placeholder="Related Himalayan Guides & Tips">
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="be-rel-subtitle">Section Subtitle</label>
                <input id="be-rel-subtitle" type="text" value="${esc(rel.subtitle)}" placeholder="Explore more expert-written articles...">
              </div>
              <div class="field">
                <label for="be-rel-cta-label">Bottom Button Label (Optional)</label>
                <input id="be-rel-cta-label" type="text" value="${esc(rel.ctaLabel)}" placeholder="Browse All ${publishedCount || 'Our'} Articles →">
              </div>
            </div>
          </div>
        </div>

        <div class="pe-card ${rel.enabled ? '' : 'pe-is-dimmed'}">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Curated Related Articles (${selectedArticles.length}/3)</h4>
            </div>
            <div class="actions-row">
              <button type="button" id="be-rel-autofill" class="btn btn-teal btn-xs">Auto-Fill 3 Smart Matches</button>
              ${selectedArticles.length ? '<button type="button" id="be-rel-clear" class="btn btn-outline btn-xs">Clear Selection</button>' : ''}
            </div>
          </div>

          <div class="be-rel-selected-tray">
            ${[0, 1, 2].map((slotIdx) => {
              const art = selectedArticles[slotIdx];
              if (!art) {
                return `
                  <div class="pe-rec-slot">
                    <span class="pe-rec-slot-num">${slotIdx + 1}</span>
                    <div class="pe-rec-slot-info">
                      <span class="pe-rec-slot-title" style="color:var(--text-muted);font-weight:500;">Empty Slot (Click card below)</span>
                      <span class="pe-rec-slot-meta">${selectedArticles.length === 0 ? 'Auto-matched on publish' : 'Optional slot'}</span>
                    </div>
                  </div>
                `;
              }
              const thumbUrl = art.heroMedia ? resolveImgUrl(art.heroMedia.legacyLocalPath || art.heroMedia.secureUrl || '') : '';
              return `
                <div class="pe-rec-slot is-filled">
                  <span class="pe-rec-slot-num">${slotIdx + 1}</span>
                  ${thumbUrl ? `<img class="pe-rec-slot-thumb" src="${esc(thumbUrl)}" alt="${esc(art.h1 || art.title)}">` : ''}
                  <div class="pe-rec-slot-info">
                    <span class="pe-rec-slot-title" title="${esc(art.h1 || art.title)}">${esc(art.h1 || art.title)}</span>
                    <span class="pe-rec-slot-meta">${esc(art.category?.name || 'Guide')} · ${art.readingMinutes || 5} min</span>
                  </div>
                  <div class="pe-rec-slot-actions">
                    ${slotIdx > 0 ? `<button type="button" class="btn btn-outline btn-xs" data-be-rel-move="-1" data-idx="${slotIdx}" title="Move left">&larr;</button>` : ''}
                    ${slotIdx < selectedArticles.length - 1 ? `<button type="button" class="btn btn-outline btn-xs" data-be-rel-move="1" data-idx="${slotIdx}" title="Move right">&rarr;</button>` : ''}
                    <button type="button" class="btn btn-danger btn-xs" data-be-rel-remove="${art.id}" title="Remove">&times;</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="pe-rec-toolbar">
            <div class="pe-rec-search-wrap">
              <input id="be-rel-search" type="search" value="${esc(relSearchQuery)}" placeholder="Search articles by title, slug, or category...">
            </div>
            <div class="pe-rec-filter-pills">
              <button type="button" class="pe-rec-filter-btn ${relCatFilter === 'all' ? 'is-active' : ''}" data-be-rel-cat="all">All</button>
              ${(options.categories || []).map((c) => `
                <button type="button" class="pe-rec-filter-btn ${relCatFilter === String(c.id) ? 'is-active' : ''}" data-be-rel-cat="${c.id}">${esc(c.name)}</button>
              `).join('')}
            </div>
            <span class="pe-rec-match-count">${filteredPool.length} article${filteredPool.length === 1 ? '' : 's'}</span>
          </div>

          <div class="pe-rec-picker-grid">
            ${filteredPool.length ? filteredPool.map((art) => {
              const isSelected = rel.postIds.includes(Number(art.id));
              const thumbUrl = art.heroMedia ? resolveImgUrl(art.heroMedia.legacyLocalPath || art.heroMedia.secureUrl || '') : '';
              return `
                <button type="button" class="pe-rec-card ${isSelected ? 'is-selected' : ''}" data-be-rel-pick="${art.id}">
                  <div class="pe-rec-card-thumb">
                    ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="${esc(art.h1 || art.title)}" loading="lazy">` : '<span class="pe-rec-card-thumb-empty">No Image</span>'}
                    <span class="pe-rec-type-tag">${esc(art.category?.name || 'Blog')}</span>
                  </div>
                  <div class="pe-rec-card-body">
                    <span class="pe-rec-card-title">${esc(art.h1 || art.title)}</span>
                    <span class="pe-rec-card-meta">${art.status === 'PUBLISHED' ? 'Published' : esc(art.status)} · ${art.readingMinutes || 5} min · ${esc(art.author?.name || 'Editorial Team')}</span>
                  </div>
                </button>
              `;
            }).join('') : '<p class="pe-hint">No articles match your search or category filter.</p>'}
          </div>
        </div>
      `;
    }

    function buildSeoPane() {
      const sm = computeSeoChecks();
      const mtM = meterInfo(sm.mt.length, 30, 65, 80);
      const mdM = meterInfo(sm.md.length, 110, 160, 180);
      const livePath = draft.slug ? `/blog/${draft.slug}/` : '/blog/new-article/';
      const serpTitle = sm.mt || (draft.title ? `${draft.title} — Nepal Unique Treks` : 'Article Title — Nepal Unique Treks');
      const serpDesc = sm.md || draft.excerpt || draft.lead || 'Add a compelling meta description to improve click-through rate in Google search results.';
      const serpUrl = (draft.seo.canonicalUrl || '').trim() || `https://www.nepaluniquetreks.com${livePath}`;

      return `
        <div class="pe-seo-studio-grid">
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row"><h4 class="pe-card-title">Search Engine &amp; OpenGraph Metadata</h4></div>
              <div class="actions-row">
                <button type="button" id="be-seo-autofill" class="btn btn-outline btn-xs">Auto-Fill from Article</button>
              </div>
            </div>
            <div class="pe-form-rows">
              <div class="field">
                <div class="pe-meter-label-row">
                  <label for="be-seo-title">Meta Title</label>
                  <span class="pe-meter-pill ${mtM.cls}">${sm.mt.length} chars · ${mtM.text}</span>
                </div>
                <input id="be-seo-title" type="text" value="${esc(draft.seo.metaTitle)}" placeholder="Recommended: 45–65 characters">
                <div class="pe-meter-bar"><span class="${mtM.cls}" style="width:${mtM.pct}%"></span></div>
              </div>
              <div class="field">
                <div class="pe-meter-label-row">
                  <label for="be-seo-desc">Meta Description</label>
                  <span class="pe-meter-pill ${mdM.cls}">${sm.md.length} chars · ${mdM.text}</span>
                </div>
                <textarea id="be-seo-desc" rows="3" placeholder="Recommended: 120–160 characters summarizing the guide...">${esc(draft.seo.metaDescription)}</textarea>
                <div class="pe-meter-bar"><span class="${mdM.cls}" style="width:${mdM.pct}%"></span></div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="be-seo-canonical">Canonical URL</label>
                  <input id="be-seo-canonical" type="text" value="${esc(draft.seo.canonicalUrl)}" placeholder="https://www.nepaluniquetreks.com${esc(livePath)}">
                </div>
                <div class="field">
                  <label for="be-seo-robots">Robots Directive</label>
                  <select id="be-seo-robots">
                    ${['index,follow', 'noindex,follow', 'index,nofollow', 'noindex,nofollow'].map((r) => `
                      <option value="${r}" ${(draft.seo.robotsDirective || 'index,follow') === r ? 'selected' : ''}>${r}</option>
                    `).join('')}
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="be-seo-keywords">Focus Keywords (comma-separated)</label>
                <input id="be-seo-keywords" type="text" value="${esc(draft.seo.keywords)}" placeholder="e.g. everest base camp weather, best time ebc trek, nepal trekking seasons">
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="be-seo-ogtitle">OpenGraph Social Title</label>
                  <input id="be-seo-ogtitle" type="text" value="${esc(draft.seo.ogTitle)}" placeholder="Defaults to Meta Title">
                </div>
                <div class="field">
                  <label for="be-seo-ogdesc">OpenGraph Social Description</label>
                  <input id="be-seo-ogdesc" type="text" value="${esc(draft.seo.ogDescription)}" placeholder="Defaults to Meta Description">
                </div>
              </div>
            </div>
          </div>

          <div class="pe-form-rows">
            <div class="pe-serp-card ${serpDevice === 'mobile' ? 'is-mobile' : ''}">
              <div class="pe-serp-card-top">
                <span class="pe-outline-kicker" style="color:var(--sidebar-bg);">GOOGLE SEARCH PREVIEW</span>
                <div class="pe-serp-device-switch">
                  <button type="button" class="pe-serp-dev-btn ${serpDevice === 'desktop' ? 'active' : ''}" data-be-serp-dev="desktop">Desktop</button>
                  <button type="button" class="pe-serp-dev-btn ${serpDevice === 'mobile' ? 'active' : ''}" data-be-serp-dev="mobile">Mobile</button>
                </div>
              </div>
              <div class="pe-serp-result-box">
                <div class="pe-serp-site-row">
                  <span class="pe-serp-favicon">NU</span>
                  <div class="pe-serp-site-meta">
                    <div class="pe-serp-site-name">Nepal Unique Treks</div>
                    <div class="pe-serp-breadcrumb" id="be-serp-url">${esc(serpUrl)}</div>
                  </div>
                </div>
                <div class="pe-serp-title" id="be-serp-title">${esc(serpTitle)}</div>
                <div class="pe-serp-desc" id="be-serp-desc">${esc(serpDesc)}</div>
              </div>
            </div>

            <div class="pe-seo-checklist-box">
              <div class="pe-seo-checklist-title">Content &amp; SEO Readiness (${sm.score}/6)</div>
              <ul class="pe-seo-checklist">
                ${sm.checks.map((c) => `
                  <li class="${c.ok ? 'is-ok' : 'is-pending'}">
                    <span class="pe-seo-chk-ico">${c.ok ? '&#10003;' : '!'}</span>
                    <span>${esc(c.label)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>
        </div>
      `;
    }

    function buildPreviewPane() {
      const cat = (options.categories || []).find((c) => String(c.id) === String(draft.categoryId));
      const author = (options.authors || []).find((a) => String(a.id) === String(draft.authorId));
      const stats = computeDraftWordStats(draft);
      const mins = draft.readingMinutesOverride ? Number(draft.readingMinutesOverride) : stats.readingMinutes;
      const heroSrc = resolveImgUrl(draft.heroImageUrl);
      const cmp = draft.comparisonTable || [];
      const cmpCols = cmp.length ? Object.keys(cmp[0]) : [];

      return `
        <div class="be-preview-article">
          <header class="be-prev-hero">
            <div class="be-prev-hero-copy">
              <div class="be-prev-cat-row">
                <span class="badge badge-green">${esc(cat ? cat.name : 'Trekking Guide')}</span>
                ${draft.subCategory ? `<span class="badge badge-blue">${esc(draft.subCategory)}</span>` : ''}
                ${draft.isFeatured ? '<span class="badge badge-amber">Featured</span>' : ''}
              </div>
              <h1 class="be-prev-h1">${esc(draft.h1 || draft.title || 'Untitled Article')}</h1>
              <div class="be-prev-meta">
                <span>By <strong>${esc(author ? author.name : 'Dil Gurung')}</strong></span>
                <span>&bull;</span>
                <span>${mins} min read (${stats.wordCount.toLocaleString()} words)</span>
                ${draft.publishedAt ? `<span>&bull;</span><span>Published ${esc(draft.publishedAt)}</span>` : ''}
              </div>
              ${draft.lead ? `<p class="be-prev-lead">${esc(draft.lead)}</p>` : ''}
            </div>
            ${heroSrc ? `
              <figure class="be-prev-hero-fig">
                <img src="${esc(heroSrc)}" alt="${esc(draft.heroAlt || draft.h1)}">
                ${draft.heroCaption ? `<figcaption>${esc(draft.heroCaption)}</figcaption>` : ''}
              </figure>
            ` : ''}
          </header>

          ${draft.quickAnswerEnabled && draft.quickAnswer.content ? `
            <div class="be-prev-qa">
              <h3>${esc(draft.quickAnswer.title || 'Quick Summary')}</h3>
              <div>${draft.quickAnswer.content}</div>
              ${draft.quickAnswer.ctaText ? `<p class="be-prev-qa-cta">${esc(draft.quickAnswer.ctaText)}</p>` : ''}
            </div>
          ` : ''}

          <div class="be-prev-body">
            ${draft.sections.map((s) => `
              <section class="be-prev-section">
                ${s.h2 ? `<h2>${esc(s.h2)}</h2>` : ''}
                <div>${s.content || ''}</div>
              </section>
            `).join('')}

            ${cmp.length && cmpCols.length ? `
              <section class="be-prev-section">
                <h2>Comparison Table</h2>
                <div class="table-wrap">
                  <table>
                    <thead><tr>${cmpCols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
                    <tbody>${cmp.map((r) => `<tr>${cmpCols.map((c) => `<td>${esc(r[c] || '')}</td>`).join('')}</tr>`).join('')}</tbody>
                  </table>
                </div>
              </section>
            ` : ''}

            ${draft.faqs.length ? `
              <section class="be-prev-section">
                <h2>Frequently Asked Questions</h2>
                <div class="be-prev-faqs">
                  ${draft.faqs.map((f) => `
                    <div class="be-prev-faq-item">
                      <h4>${esc(f.q)}</h4>
                      <div>${f.a}</div>
                    </div>
                  `).join('')}
                </div>
              </section>
            ` : ''}
            ${draft.relatedArticles.enabled ? `
              <section class="be-prev-section">
                <p class="pe-hint" style="margin-bottom:4px;">${esc(draft.relatedArticles.eyebrow)}</p>
                <h2>${esc(draft.relatedArticles.heading)}</h2>
                <p class="pe-hint">${esc(draft.relatedArticles.subtitle)}</p>
                ${draft.relatedArticles.postIds.length ? `
                  <div class="be-rel-selected-tray" style="margin-top:10px;">
                    ${draft.relatedArticles.postIds.map((pid) => {
                      const art = (options.articles || []).find((a) => Number(a.id) === Number(pid));
                      return art ? `
                        <div class="pe-rec-slot is-filled">
                          <div class="pe-rec-slot-info">
                            <span class="pe-rec-slot-title">${esc(art.h1 || art.title)}</span>
                            <span class="pe-rec-slot-meta">${esc(art.category?.name || 'Guide')} · ${art.readingMinutes || 5} min</span>
                          </div>
                        </div>
                      ` : '';
                    }).join('')}
                  </div>
                ` : '<p class="pe-hint" style="margin-top:8px;">Smart Auto-Match enabled — top 3 relevant articles will be chosen automatically on publish.</p>'}
              </section>
            ` : ''}
          </div>
        </div>
      `;
    }

    function renderWorkspace() {
      const curStep = STEPS.find((st) => st.key === activeStep) || STEPS[0];
      const curIdx = STEPS.findIndex((st) => st.key === activeStep);
      const livePath = draft.slug ? `/blog/${draft.slug}/` : '/blog/new-article/';
      const stats = computeDraftWordStats(draft);
      const effectiveMins = draft.readingMinutesOverride ? Number(draft.readingMinutesOverride) : stats.readingMinutes;

      let paneHtml = '';
      if (activeStep === 'audit') paneHtml = buildAuditPane();
      else if (activeStep === 'basics') paneHtml = buildBasicsPane();
      else if (activeStep === 'content') paneHtml = buildContentPane();
      else if (activeStep === 'faqs') paneHtml = buildFaqsPane();
      else if (activeStep === 'related') paneHtml = buildRelatedPane();
      else if (activeStep === 'seo') paneHtml = buildSeoPane();
      else if (activeStep === 'preview') paneHtml = buildPreviewPane();

      const bodyHtml = `
        <div class="pe-shell">
          <div class="pe-workspace">
            <aside class="pe-outline-rail" aria-label="Blog Article Sections">
              <div class="pe-outline-head">
                <span class="pe-outline-kicker">BLOG ARTICLE STUDIO</span>
                ${!isNew && draft.slug
                  ? `<a href="${esc(livePath)}" target="_blank" rel="noopener" class="pe-outline-url" title="Open live article">${esc(livePath)} &nearr;</a>`
                  : `<span class="pe-outline-url">${esc(livePath)}</span>`}
              </div>
              <nav class="pe-outline-nav">
                ${STEPS.map((st) => {
                  const cnt = stepBadge(st.key);
                  return `
                    ${st.group ? `<div class="pe-outline-group">${esc(st.group)}</div>` : ''}
                    <button type="button" class="pe-outline-item ${st.key === activeStep ? 'active' : ''}" data-be-step="${st.key}">
                      <span class="pe-outline-num">${esc(st.num)}</span>
                      <span class="pe-outline-label">${esc(st.label)}</span>
                      ${cnt !== null ? `<span class="pe-outline-count">${esc(String(cnt))}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </nav>
            </aside>

            <div class="pe-workspace-main">
              <div class="pe-section-banner">
                <div>
                  <div class="pe-section-step-tag">STEP ${curIdx + 1} OF ${STEPS.length}</div>
                  <h3 class="pe-section-banner-title">${esc(curStep.title)}</h3>
                  <p class="pe-section-banner-desc">${esc(curStep.desc)}</p>
                </div>
                <div class="pe-section-banner-nav">
                  ${!isNew && onOpenSections ? `<button type="button" id="be-dom-sections-btn" class="btn btn-outline btn-xs" title="Inspect &amp; override raw HTML DOM sections">DOM Sections &nearr;</button>` : ''}
                  <button type="button" id="be-prev-step" class="btn btn-outline btn-xs" ${curIdx === 0 ? 'disabled' : ''}>&larr; Prev</button>
                  <button type="button" id="be-next-step" class="btn btn-outline btn-xs" ${curIdx === STEPS.length - 1 ? 'disabled' : ''}>Next &rarr;</button>
                </div>
              </div>

              <div class="pe-scroll-body" id="be-scroll-body">
                ${paneHtml}
              </div>

              <div class="be-footer-bar">
                <div class="be-footer-left">
                  <span class="badge ${draft.status === 'PUBLISHED' ? 'badge-green' : (draft.status === 'REVIEW' ? 'badge-amber' : 'badge-slate')}">${esc(draft.status)}</span>
                  <span id="be-live-stats" class="cell-sub">${stats.wordCount.toLocaleString()} words &middot; ${effectiveMins} min read</span>
                  <span id="be-dirty-pill" class="badge badge-amber" ${isDirty ? '' : 'hidden'}>Unsaved Changes</span>
                </div>
                <div class="actions-row">
                  <button type="button" id="be-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
                  <button type="button" id="be-save-btn" class="btn btn-primary btn-sm">${isNew ? 'Create Article' : 'Save Changes'}</button>
                  <button type="button" id="be-save-publish-btn" class="btn btn-teal btn-sm">${draft.status === 'PUBLISHED' ? 'Save &amp; Render HTML' : 'Save &amp; Publish'}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      openModal(isNew ? 'New Blog Article' : `Edit Article: ${draft.title}`, bodyHtml, '1200px');
      bindWorkspaceEvents();
    }

    function bindWorkspaceEvents() {
      const body = document.getElementById('modal-body');
      if (!body) return;

      body.querySelectorAll('[data-be-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeStep = btn.dataset.beStep;
          renderWorkspace();
        });
      });

      const prevBtn = body.querySelector('#be-prev-step');
      const nextBtn = body.querySelector('#be-next-step');
      if (prevBtn) prevBtn.addEventListener('click', () => {
        const idx = STEPS.findIndex((s) => s.key === activeStep);
        if (idx > 0) { activeStep = STEPS[idx - 1].key; renderWorkspace(); }
      });
      if (nextBtn) nextBtn.addEventListener('click', () => {
        const idx = STEPS.findIndex((s) => s.key === activeStep);
        if (idx < STEPS.length - 1) { activeStep = STEPS[idx + 1].key; renderWorkspace(); }
      });

      const domBtn = body.querySelector('#be-dom-sections-btn');
      if (domBtn && onOpenSections) {
        domBtn.addEventListener('click', () => onOpenSections(draft));
      }

      const cancelBtn = body.querySelector('#be-cancel-btn');
      if (cancelBtn) cancelBtn.addEventListener('click', () => closeModal());

      const saveBtn = body.querySelector('#be-save-btn');
      const savePubBtn = body.querySelector('#be-save-publish-btn');
      if (saveBtn) saveBtn.addEventListener('click', () => submitArticle(false));
      if (savePubBtn) savePubBtn.addEventListener('click', () => submitArticle(true));

      // Step 0: Audit quick fixes & jump buttons
      if (activeStep === 'audit') {
        body.querySelectorAll('[data-be-goto-step]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeStep = btn.dataset.beGotoStep;
            renderWorkspace();
          });
        });
        body.querySelectorAll('[data-be-fix]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const fixId = btn.dataset.beFix;
            if (fixId === 'fix-metatitle') {
              const base = (draft.h1 || draft.title || '').trim();
              draft.seo.metaTitle = `${base} — Nepal Unique Treks`.slice(0, 65);
              toast('Meta Title cleaned and shortened.');
            } else if (fixId === 'fix-metadesc') {
              const src = (draft.lead || draft.excerpt || '').trim();
              draft.seo.metaDescription = src.slice(0, 158);
              toast('Meta Description rebuilt from Lead Intro.');
            } else if (fixId === 'fix-excerpt') {
              draft.excerpt = (draft.lead || '').trim().slice(0, 220);
              toast('Card Excerpt replaced from Lead Intro.');
            } else if (fixId === 'fix-strip-h2') {
              draft.sections = draft.sections.map((s) => ({
                ...s,
                content: String(s.content || '').replace(/^\s*<h2\b[^>]*>[\s\S]*?<\/h2>\s*/i, '')
              }));
              toast('Removed redundant leading <h2> from section content.');
            } else if (fixId === 'fix-split-h2') {
              const nextSecs = [];
              for (const sec of draft.sections) {
                const parts = splitHtmlByH2(sec.content);
                if (parts.length > 1) parts.forEach((p) => nextSecs.push(p));
                else nextSecs.push(sec);
              }
              draft.sections = nextSecs;
              toast(`Split article into ${nextSecs.length} sections.`);
            } else if (fixId === 'fix-add-qa') {
              draft.quickAnswerEnabled = true;
              if (!draft.quickAnswer.content) {
                draft.quickAnswer.content = `<p>${esc(draft.lead || 'Key highlights, licensing credentials, and practical advice from our Kathmandu team.')}</p>`;
              }
              toast('Quick Summary Box enabled.');
            } else if (fixId === 'fix-add-faqs') {
              draft.faqs.push(
                { category: 'general', q: `Why choose Nepal Unique Treks for ${draft.h1 || draft.title || 'this trek'}?`, a: '<p>We are a TAAN &amp; NTB government-licensed Kathmandu operator since 2014 with certified local Sherpa guides and transparent pricing.</p>' },
                { category: 'booking', q: 'Can itineraries be customized to my schedule?', a: '<p>Yes. Every trek and expedition can be tailored to your dates, fitness pace, and accommodation preferences.</p>' }
              );
              toast('Added 2 starter FAQs.');
            } else if (fixId === 'fix-add-table') {
              draft.comparisonTable = [
                { Criteria: 'Licensing & Safety', 'Nepal Unique Treks (Direct)': 'Gov. registered, TAAN & NTB licensed, 24/7 rescue support', 'Overseas Brokers': 'Subcontracted locally with added markups' },
                { Criteria: 'Guide Experience', 'Nepal Unique Treks (Direct)': 'Certified local Sherpa & mountain leaders (10–22+ yrs)', 'Overseas Brokers': 'Variable third-party staffing' },
                { Criteria: 'Pricing Transparency', 'Nepal Unique Treks (Direct)': 'Direct Kathmandu rates, zero middleman fees', 'Overseas Brokers': '20–40% agency commission' }
              ];
              toast('Added starter comparison table.');
            } else if (fixId === 'fix-fill-related') {
              const picks = computeSmartRelatedIds();
              if (picks.length) {
                draft.relatedArticles.enabled = true;
                draft.relatedArticles.postIds = picks;
                toast(`Selected ${picks.length} smart-matched related article(s).`);
              } else {
                toast('No other articles available yet.', 'error');
              }
            }
            markDirty();
            renderWorkspace();
          });
        });
      }

      // Step 1 bindings
      if (activeStep === 'basics') {
        const titleEl = body.querySelector('#be-title');
        const h1El = body.querySelector('#be-h1');
        const slugEl = body.querySelector('#be-slug');
        const syncH1El = body.querySelector('#be-sync-h1');

        if (syncH1El) {
          syncH1El.addEventListener('change', () => {
            h1Synced = syncH1El.checked;
            if (h1Synced && h1El) {
              h1El.value = titleEl.value;
              draft.h1 = draft.title;
            }
          });
        }
        if (titleEl) {
          titleEl.addEventListener('input', () => {
            draft.title = titleEl.value;
            if (h1Synced && h1El) {
              h1El.value = titleEl.value;
              draft.h1 = titleEl.value;
            }
            if (!slugTouched && slugEl) {
              draft.slug = slugify(titleEl.value);
              slugEl.value = draft.slug;
            }
            markDirty();
          });
        }
        if (h1El) {
          h1El.addEventListener('input', () => {
            draft.h1 = h1El.value;
            if (h1El.value !== draft.title) {
              h1Synced = false;
              if (syncH1El) syncH1El.checked = false;
            }
            markDirty();
          });
        }
        if (slugEl) {
          slugEl.addEventListener('input', () => {
            slugTouched = true;
            draft.slug = slugify(slugEl.value);
            markDirty();
          });
          slugEl.addEventListener('blur', () => {
            slugEl.value = draft.slug;
          });
        }

        const bindVal = (sel, key) => {
          const el = body.querySelector(sel);
          if (el) el.addEventListener('input', () => { draft[key] = el.value; markDirty(); });
        };
        bindVal('#be-breadcrumb', 'breadcrumbTitle');
        bindVal('#be-subcat', 'subCategory');
        bindVal('#be-lead', 'lead');
        bindVal('#be-excerpt', 'excerpt');
        bindVal('#be-hero-alt', 'heroAlt');
        bindVal('#be-hero-caption', 'heroCaption');
        bindVal('#be-readmins', 'readingMinutesOverride');

        const heroUrlEl = body.querySelector('#be-hero-url');
        if (heroUrlEl) {
          heroUrlEl.addEventListener('input', () => {
            draft.heroImageUrl = heroUrlEl.value.trim();
            markDirty();
          });
          heroUrlEl.addEventListener('change', () => renderWorkspace());
        }

        const catSel = body.querySelector('#be-category');
        if (catSel) catSel.addEventListener('change', () => { draft.categoryId = catSel.value ? Number(catSel.value) : null; markDirty(); });

        const authorSel = body.querySelector('#be-author');
        if (authorSel) {
          authorSel.addEventListener('change', () => {
            draft.authorId = authorSel.value ? Number(authorSel.value) : null;
            markDirty();
            renderWorkspace();
          });
        }

        const statusSel = body.querySelector('#be-status');
        if (statusSel) statusSel.addEventListener('change', () => { draft.status = statusSel.value; markDirty(); });

        const featChk = body.querySelector('#be-featured');
        if (featChk) featChk.addEventListener('change', () => { draft.isFeatured = featChk.checked; markDirty(); });

        const pubDateEl = body.querySelector('#be-pubdate');
        if (pubDateEl) pubDateEl.addEventListener('change', () => { draft.publishedAt = pubDateEl.value; markDirty(); });

        const copyLeadBtn = body.querySelector('#be-copy-lead-excerpt');
        if (copyLeadBtn) {
          copyLeadBtn.addEventListener('click', () => {
            draft.excerpt = (draft.lead || '').slice(0, 260);
            markDirty();
            renderWorkspace();
          });
        }

        const pickHeroBtn = body.querySelector('#be-pick-hero');
        if (pickHeroBtn) {
          pickHeroBtn.addEventListener('click', () => {
            pickMedia(ctx, (picked) => {
              draft.heroImageUrl = picked;
              markDirty();
              renderWorkspace();
            });
          });
        }
        const clearHeroBtn = body.querySelector('#be-clear-hero');
        if (clearHeroBtn) {
          clearHeroBtn.addEventListener('click', () => {
            draft.heroImageUrl = '';
            markDirty();
            renderWorkspace();
          });
        }

        // Quick Category Creator
        const toggleNewCatBtn = body.querySelector('#be-toggle-newcat');
        const newCatBox = body.querySelector('#be-newcat-box');
        const newCatName = body.querySelector('#be-newcat-name');
        const newCatSlug = body.querySelector('#be-newcat-slug');
        const createCatBtn = body.querySelector('#be-create-cat-btn');
        if (toggleNewCatBtn && newCatBox) {
          toggleNewCatBtn.addEventListener('click', () => {
            newCatBox.hidden = !newCatBox.hidden;
            if (!newCatBox.hidden && newCatName) newCatName.focus();
          });
        }
        if (newCatName && newCatSlug) {
          newCatName.addEventListener('input', () => {
            newCatSlug.value = slugify(newCatName.value);
          });
        }
        if (createCatBtn) {
          createCatBtn.addEventListener('click', async () => {
            const name = (newCatName && newCatName.value.trim()) || '';
            const slug = slugify((newCatSlug && newCatSlug.value.trim()) || name);
            if (!name || slug.length < 2) {
              toast('Enter a valid category name (min 2 chars).', 'error');
              return;
            }
            createCatBtn.disabled = true;
            try {
              const out = await api('/blogs/categories', {
                method: 'POST',
                body: JSON.stringify({ name, slug })
              });
              const created = out.data && out.data.category;
              if (created) {
                options.categories.push(created);
                draft.categoryId = created.id;
                toast(`Category "${created.name}" created.`);
                renderWorkspace();
              }
            } catch (err) {
              toast(err.message, 'error');
              createCatBtn.disabled = false;
            }
          });
        }
      }

      // Step 2 bindings
      if (activeStep === 'content') {
        const qaToggle = body.querySelector('#be-qa-toggle');
        if (qaToggle) {
          qaToggle.addEventListener('change', () => {
            draft.quickAnswerEnabled = qaToggle.checked;
            markDirty();
            renderWorkspace();
          });
        }
        const qaTitleEl = body.querySelector('#be-qa-title');
        if (qaTitleEl) qaTitleEl.addEventListener('input', () => { draft.quickAnswer.title = qaTitleEl.value; markDirty(); });
        const qaCtaEl = body.querySelector('#be-qa-cta');
        if (qaCtaEl) qaCtaEl.addEventListener('input', () => { draft.quickAnswer.ctaText = qaCtaEl.value; markDirty(); });

        const qaWrap = body.querySelector('[data-rte-wrap="qa"]');
        if (qaWrap) {
          wireRichTextEditor(qaWrap, ctx, {
            getHtml: () => draft.quickAnswer.content,
            setHtml: (val) => { draft.quickAnswer.content = val; },
            onChange: markDirty,
            onToggleSource: () => { qaSourceMode = !qaSourceMode; renderWorkspace(); }
          });
        }

        body.querySelectorAll('[data-be-jump-sec]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const target = body.querySelector(`#be-sec-card-${btn.dataset.beJumpSec}`);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        });

        const addSecBtn = body.querySelector('#be-add-section-btn');
        if (addSecBtn) {
          addSecBtn.addEventListener('click', () => {
            const n = draft.sections.length + 1;
            draft.sections.push({
              id: `section-${n}`,
              h2: `New Section ${n}`,
              content: '<p>Write section content here...</p>'
            });
            markDirty();
            renderWorkspace();
          });
        }

        const splitH2Btn = body.querySelector('#be-split-h2-btn');
        if (splitH2Btn) {
          splitH2Btn.addEventListener('click', () => {
            const nextSections = [];
            for (const sec of draft.sections) {
              const parts = splitHtmlByH2(sec.content);
              if (parts.length > 1) {
                parts.forEach((p, idx) => {
                  nextSections.push({
                    id: p.id || `sec-${nextSections.length + 1}`,
                    h2: p.h2 || (idx === 0 ? sec.h2 : `Section ${nextSections.length + 1}`),
                    content: p.content
                  });
                });
              } else {
                nextSections.push(sec);
              }
            }
            if (nextSections.length > draft.sections.length) {
              draft.sections = nextSections;
              collapsedSections.clear();
              markDirty();
              toast(`Split article into ${nextSections.length} sections.`);
              renderWorkspace();
            }
          });
        }

        body.querySelectorAll('.be-sec-h2').forEach((inp) => {
          inp.addEventListener('input', () => {
            const idx = Number(inp.dataset.idx);
            const prevAutoId = slugify(draft.sections[idx].h2);
            draft.sections[idx].h2 = inp.value;
            if (!draft.sections[idx].id || draft.sections[idx].id === prevAutoId || /^section-\d+$/.test(draft.sections[idx].id)) {
              const nextId = slugify(inp.value) || `section-${idx + 1}`;
              draft.sections[idx].id = nextId;
              const idInp = body.querySelector(`.be-sec-id[data-idx="${idx}"]`);
              if (idInp) idInp.value = nextId;
            }
            markDirty();
          });
        });
        body.querySelectorAll('.be-sec-id').forEach((inp) => {
          inp.addEventListener('input', () => {
            const idx = Number(inp.dataset.idx);
            draft.sections[idx].id = slugify(inp.value) || `section-${idx + 1}`;
            markDirty();
          });
        });

        body.querySelectorAll('.be-sec-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            moveArrItem(draft.sections, Number(btn.dataset.idx), -1);
            markDirty();
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-sec-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            moveArrItem(draft.sections, Number(btn.dataset.idx), 1);
            markDirty();
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-sec-dup').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            const orig = draft.sections[idx];
            draft.sections.splice(idx + 1, 0, {
              id: `${orig.id}-copy`,
              h2: `${orig.h2} (Copy)`,
              content: orig.content
            });
            markDirty();
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-sec-collapse').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            if (collapsedSections.has(idx)) collapsedSections.delete(idx);
            else collapsedSections.add(idx);
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-sec-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (draft.sections.length <= 1) return;
            draft.sections.splice(Number(btn.dataset.idx), 1);
            markDirty();
            renderWorkspace();
          });
        });

        draft.sections.forEach((sec, idx) => {
          const wrapEl = body.querySelector(`[data-rte-wrap="sec-${idx}"]`);
          if (wrapEl) {
            wireRichTextEditor(wrapEl, ctx, {
              getHtml: () => draft.sections[idx].content,
              setHtml: (val) => { draft.sections[idx].content = val; },
              onChange: markDirty,
              onToggleSource: () => {
                if (sectionSourceModes.has(idx)) sectionSourceModes.delete(idx);
                else sectionSourceModes.add(idx);
                renderWorkspace();
              }
            });
          }
        });
      }

      // Step 3 bindings
      if (activeStep === 'faqs') {
        const addFaqBtn = body.querySelector('#be-add-faq');
        if (addFaqBtn) {
          addFaqBtn.addEventListener('click', () => {
            draft.faqs.push({ category: 'general', q: '', a: '' });
            markDirty();
            renderWorkspace();
          });
        }
        const addStarterBtn = body.querySelector('#be-add-starter-faqs');
        if (addStarterBtn) {
          addStarterBtn.addEventListener('click', () => {
            draft.faqs.push(
              { category: 'general', q: 'What is the best time of year for this trip?', a: '<p>Spring (March–May) and Autumn (September–November) offer the clearest mountain views and most stable trail conditions.</p>' },
              { category: 'permits', q: 'Do I need a licensed guide and permits?', a: '<p>Yes. Nepal Unique Treks arranges all National Park, Conservation Area, and rural municipality permits plus licensed local guides.</p>' }
            );
            markDirty();
            renderWorkspace();
          });
        }

        body.querySelectorAll('.be-faq-q').forEach((inp) => {
          inp.addEventListener('input', () => { draft.faqs[Number(inp.dataset.idx)].q = inp.value; markDirty(); });
        });
        body.querySelectorAll('.be-faq-cat').forEach((inp) => {
          inp.addEventListener('input', () => { draft.faqs[Number(inp.dataset.idx)].category = inp.value; markDirty(); });
        });
        body.querySelectorAll('.be-faq-a').forEach((inp) => {
          inp.addEventListener('input', () => { draft.faqs[Number(inp.dataset.idx)].a = inp.value; markDirty(); });
        });
        body.querySelectorAll('.be-faq-up').forEach((btn) => {
          btn.addEventListener('click', () => { moveArrItem(draft.faqs, Number(btn.dataset.idx), -1); markDirty(); renderWorkspace(); });
        });
        body.querySelectorAll('.be-faq-down').forEach((btn) => {
          btn.addEventListener('click', () => { moveArrItem(draft.faqs, Number(btn.dataset.idx), 1); markDirty(); renderWorkspace(); });
        });
        body.querySelectorAll('.be-faq-del').forEach((btn) => {
          btn.addEventListener('click', () => { draft.faqs.splice(Number(btn.dataset.idx), 1); markDirty(); renderWorkspace(); });
        });

        // Comparison table bindings
        const addRowBtn = body.querySelector('#be-cmp-add-row');
        if (addRowBtn) {
          addRowBtn.addEventListener('click', () => {
            const cols = draft.comparisonTable.length > 0
              ? Object.keys(draft.comparisonTable[0])
              : ['Feature', 'Season / Option A', 'Season / Option B'];
            const row = {};
            cols.forEach((c) => { row[c] = ''; });
            draft.comparisonTable.push(row);
            markDirty();
            renderWorkspace();
          });
        }
        const addColBtn = body.querySelector('#be-cmp-add-col');
        if (addColBtn) {
          addColBtn.addEventListener('click', () => {
            const name = window.prompt('New column header name:', 'Notes');
            if (!name || !name.trim()) return;
            const colKey = name.trim();
            draft.comparisonTable.forEach((r) => {
              if (!Object.prototype.hasOwnProperty.call(r, colKey)) r[colKey] = '';
            });
            markDirty();
            renderWorkspace();
          });
        }
        body.querySelectorAll('.be-cmp-col-name').forEach((inp) => {
          inp.addEventListener('change', () => {
            const cIdx = Number(inp.dataset.cidx);
            const oldCols = Object.keys(draft.comparisonTable[0] || {});
            const oldKey = oldCols[cIdx];
            const nextKey = inp.value.trim() || oldKey;
            if (nextKey === oldKey) return;
            draft.comparisonTable = draft.comparisonTable.map((row) => {
              const out = {};
              oldCols.forEach((k, idx) => {
                out[idx === cIdx ? nextKey : k] = row[k];
              });
              return out;
            });
            markDirty();
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-cmp-del-col').forEach((btn) => {
          btn.addEventListener('click', () => {
            const cIdx = Number(btn.dataset.cidx);
            const cols = Object.keys(draft.comparisonTable[0] || {});
            const targetKey = cols[cIdx];
            if (!targetKey || cols.length <= 1) return;
            draft.comparisonTable.forEach((r) => { delete r[targetKey]; });
            markDirty();
            renderWorkspace();
          });
        });
        body.querySelectorAll('.be-cmp-cell').forEach((inp) => {
          inp.addEventListener('input', () => {
            const rIdx = Number(inp.dataset.ridx);
            const col = inp.dataset.col;
            if (draft.comparisonTable[rIdx]) draft.comparisonTable[rIdx][col] = inp.value;
            markDirty();
          });
        });
        body.querySelectorAll('.be-cmp-del-row').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.comparisonTable.splice(Number(btn.dataset.ridx), 1);
            markDirty();
            renderWorkspace();
          });
        });

        const sbEyebrow = body.querySelector('#be-sb-eyebrow');
        const sbTitle = body.querySelector('#be-sb-title');
        const sbDesc = body.querySelector('#be-sb-desc');
        const sbBtn = body.querySelector('#be-sb-btn');
        const sbWa = body.querySelector('#be-sb-wa');
        if (sbEyebrow) sbEyebrow.addEventListener('input', () => { draft.sidebarCta.eyebrow = sbEyebrow.value; markDirty(); });
        if (sbTitle) sbTitle.addEventListener('input', () => { draft.sidebarCta.title = sbTitle.value; markDirty(); });
        if (sbDesc) sbDesc.addEventListener('input', () => { draft.sidebarCta.desc = sbDesc.value; markDirty(); });
        if (sbBtn) sbBtn.addEventListener('input', () => { draft.sidebarCta.primaryLabel = sbBtn.value; markDirty(); });
        if (sbWa) sbWa.addEventListener('change', () => { draft.sidebarCta.showWhatsapp = sbWa.checked; markDirty(); });
      }

      // Step 4 bindings (Related Articles)
      if (activeStep === 'related') {
        const relEnabledEl = body.querySelector('#be-rel-enabled');
        const relEyebrowEl = body.querySelector('#be-rel-eyebrow');
        const relHeadingEl = body.querySelector('#be-rel-heading');
        const relSubtitleEl = body.querySelector('#be-rel-subtitle');
        const relCtaEl = body.querySelector('#be-rel-cta-label');
        if (relEnabledEl) {
          relEnabledEl.addEventListener('change', () => {
            draft.relatedArticles.enabled = relEnabledEl.checked;
            markDirty();
            renderWorkspace();
          });
        }
        if (relEyebrowEl) relEyebrowEl.addEventListener('input', () => { draft.relatedArticles.eyebrow = relEyebrowEl.value; markDirty(); });
        if (relHeadingEl) relHeadingEl.addEventListener('input', () => { draft.relatedArticles.heading = relHeadingEl.value; markDirty(); });
        if (relSubtitleEl) relSubtitleEl.addEventListener('input', () => { draft.relatedArticles.subtitle = relSubtitleEl.value; markDirty(); });
        if (relCtaEl) relCtaEl.addEventListener('input', () => { draft.relatedArticles.ctaLabel = relCtaEl.value; markDirty(); });

        const autoFillBtn = body.querySelector('#be-rel-autofill');
        if (autoFillBtn) {
          autoFillBtn.addEventListener('click', () => {
            const picks = computeSmartRelatedIds();
            if (!picks.length) {
              toast('No other articles available to match.', 'error');
              return;
            }
            draft.relatedArticles.postIds = picks;
            markDirty();
            renderWorkspace();
            toast(`Selected ${picks.length} smart-matched related article(s).`);
          });
        }
        const clearBtn = body.querySelector('#be-rel-clear');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            draft.relatedArticles.postIds = [];
            markDirty();
            renderWorkspace();
          });
        }

        body.querySelectorAll('[data-be-rel-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const rid = Number(btn.dataset.beRelRemove);
            draft.relatedArticles.postIds = draft.relatedArticles.postIds.filter((x) => Number(x) !== rid);
            markDirty();
            renderWorkspace();
          });
        });

        body.querySelectorAll('[data-be-rel-move]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            const delta = Number(btn.dataset.beRelMove);
            const targetIdx = idx + delta;
            const list = draft.relatedArticles.postIds;
            if (targetIdx < 0 || targetIdx >= list.length) return;
            const [item] = list.splice(idx, 1);
            list.splice(targetIdx, 0, item);
            markDirty();
            renderWorkspace();
          });
        });

        const searchEl = body.querySelector('#be-rel-search');
        if (searchEl) {
          searchEl.addEventListener('input', () => {
            relSearchQuery = searchEl.value;
            const pos = searchEl.selectionStart;
            renderWorkspace();
            const freshSearch = body.querySelector('#be-rel-search');
            if (freshSearch) {
              freshSearch.focus();
              if (typeof pos === 'number') freshSearch.setSelectionRange(pos, pos);
            }
          });
        }

        body.querySelectorAll('[data-be-rel-cat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            relCatFilter = btn.dataset.beRelCat || 'all';
            renderWorkspace();
          });
        });

        body.querySelectorAll('[data-be-rel-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const aid = Number(btn.dataset.beRelPick);
            const idx = draft.relatedArticles.postIds.findIndex((x) => Number(x) === aid);
            if (idx >= 0) {
              draft.relatedArticles.postIds.splice(idx, 1);
            } else {
              if (draft.relatedArticles.postIds.length >= 3) {
                toast('You can select up to 3 related articles. Remove one first.', 'error');
                return;
              }
              draft.relatedArticles.postIds.push(aid);
            }
            markDirty();
            renderWorkspace();
          });
        });
      }

      // Step 5 bindings
      if (activeStep === 'seo') {
        const refreshSerpLive = () => {
          const titlePrev = body.querySelector('#be-serp-title');
          const descPrev = body.querySelector('#be-serp-desc');
          const urlPrev = body.querySelector('#be-serp-url');
          if (titlePrev) titlePrev.textContent = (draft.seo.metaTitle || '').trim() || (draft.title ? `${draft.title} — Nepal Unique Treks` : 'Article Title');
          if (descPrev) descPrev.textContent = (draft.seo.metaDescription || '').trim() || draft.excerpt || draft.lead || '';
          if (urlPrev) urlPrev.textContent = (draft.seo.canonicalUrl || '').trim() || `https://www.nepaluniquetreks.com/blog/${draft.slug || 'new-article'}/`;
        };

        const bindSeo = (sel, key, liveOnly) => {
          const el = body.querySelector(sel);
          if (!el) return;
          el.addEventListener('input', () => {
            draft.seo[key] = el.value;
            markDirty();
            if (liveOnly) refreshSerpLive();
          });
          if (!liveOnly) el.addEventListener('change', () => renderWorkspace());
        };
        bindSeo('#be-seo-title', 'metaTitle', true);
        bindSeo('#be-seo-desc', 'metaDescription', true);
        bindSeo('#be-seo-canonical', 'canonicalUrl', true);
        bindSeo('#be-seo-keywords', 'keywords', true);
        bindSeo('#be-seo-ogtitle', 'ogTitle', true);
        bindSeo('#be-seo-ogdesc', 'ogDescription', true);
        const robEl = body.querySelector('#be-seo-robots');
        if (robEl) robEl.addEventListener('change', () => { draft.seo.robotsDirective = robEl.value; markDirty(); });

        const autoBtn = body.querySelector('#be-seo-autofill');
        if (autoBtn) {
          autoBtn.addEventListener('click', () => {
            if (!draft.seo.metaTitle) {
              draft.seo.metaTitle = draft.title ? `${draft.title} — Nepal Unique Treks`.slice(0, 65) : '';
            }
            if (!draft.seo.metaDescription) {
              draft.seo.metaDescription = (draft.excerpt || draft.lead || '').slice(0, 158);
            }
            if (!draft.seo.canonicalUrl && draft.slug) {
              draft.seo.canonicalUrl = `https://www.nepaluniquetreks.com/blog/${draft.slug}/`;
            }
            markDirty();
            renderWorkspace();
          });
        }

        body.querySelectorAll('[data-be-serp-dev]').forEach((btn) => {
          btn.addEventListener('click', () => {
            serpDevice = btn.dataset.beSerpDev;
            renderWorkspace();
          });
        });
      }
    }

    async function submitArticle(andPublish) {
      const cleanSlug = slugify(draft.slug);
      if (!cleanSlug || cleanSlug.length < 2) {
        activeStep = 'basics';
        renderWorkspace();
        toast('Please enter a valid URL slug (at least 2 lowercase letters/numbers/hyphens).', 'error');
        return;
      }
      if (!draft.title.trim() || draft.title.trim().length < 2) {
        activeStep = 'basics';
        renderWorkspace();
        toast('Article title is required.', 'error');
        return;
      }

      const saveBtn = document.getElementById('be-save-btn');
      const pubBtn = document.getElementById('be-save-publish-btn');
      if (saveBtn) saveBtn.disabled = true;
      if (pubBtn) pubBtn.disabled = true;

      const targetStatus = andPublish ? 'PUBLISHED' : draft.status;
      const stats = computeDraftWordStats(draft);
      const readingMinutes = draft.readingMinutesOverride
        ? Math.max(1, parseInt(draft.readingMinutesOverride, 10) || stats.readingMinutes)
        : stats.readingMinutes;

      const cleanSections = draft.sections
        .map((s, idx) => ({
          id: slugify(s.id || s.h2) || `section-${idx + 1}`,
          h2: String(s.h2 || '').trim(),
          content: String(s.content || '').trim()
        }))
        .filter((s) => s.h2 || s.content);

      const cleanFaqs = draft.faqs
        .map((f) => ({
          category: String(f.category || 'general').trim().toLowerCase() || 'general',
          q: String(f.q || '').trim(),
          a: String(f.a || '').trim()
        }))
        .filter((f) => f.q && f.a);

      const hasCustomSidebarCta = Boolean(
        draft.sidebarCta && (
          draft.sidebarCta.title !== 'Plan Your Trip With Local Experts'
          || draft.sidebarCta.primaryLabel !== 'Plan Your Trek'
          || draft.sidebarCta.showWhatsapp === false
          || draft.sidebarCta.eyebrow !== 'Kathmandu Direct • Est. 2014'
        )
      );
      const hasCustomRelated = Boolean(
        draft.relatedArticles && (
          draft.relatedArticles.enabled === false
          || (Array.isArray(draft.relatedArticles.postIds) && draft.relatedArticles.postIds.length > 0)
          || draft.relatedArticles.eyebrow !== 'Continue Your Journey'
          || draft.relatedArticles.heading !== 'Related Himalayan Guides & Tips'
          || draft.relatedArticles.subtitle !== 'Explore more expert-written articles, packing checklists, and route comparisons from our senior guides.'
          || (draft.relatedArticles.ctaLabel || '').trim() !== ''
        )
      );
      const nextQuickAnswerJson = (draft.quickAnswerEnabled || hasCustomSidebarCta || hasCustomRelated || draft.sectionOverrides)
        ? {
            ...(draft.quickAnswerEnabled ? {
              title: draft.quickAnswer.title.trim() || 'Quick Summary & Essential Takeaways',
              content: draft.quickAnswer.content.trim(),
              ctaText: draft.quickAnswer.ctaText.trim()
            } : {}),
            ...(hasCustomSidebarCta ? {
              sidebarCta: {
                eyebrow: draft.sidebarCta.eyebrow.trim(),
                title: draft.sidebarCta.title.trim(),
                desc: draft.sidebarCta.desc.trim(),
                primaryLabel: draft.sidebarCta.primaryLabel.trim(),
                showWhatsapp: Boolean(draft.sidebarCta.showWhatsapp)
              }
            } : {}),
            ...(hasCustomRelated ? {
              relatedArticles: {
                enabled: Boolean(draft.relatedArticles.enabled),
                eyebrow: draft.relatedArticles.eyebrow.trim() || 'Continue Your Journey',
                heading: draft.relatedArticles.heading.trim() || 'Related Himalayan Guides & Tips',
                subtitle: draft.relatedArticles.subtitle.trim() || 'Explore more expert-written articles, packing checklists, and route comparisons from our senior guides.',
                ctaLabel: (draft.relatedArticles.ctaLabel || '').trim(),
                postIds: (draft.relatedArticles.postIds || []).map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0).slice(0, 3)
              }
            } : {}),
            ...(draft.sectionOverrides ? { sectionOverrides: draft.sectionOverrides } : {})
          }
        : null;

      const payload = {
        slug: cleanSlug,
        title: draft.title.trim(),
        h1: (draft.h1 || draft.title).trim(),
        breadcrumbTitle: draft.breadcrumbTitle.trim() || null,
        subCategory: draft.subCategory.trim() || null,
        categoryId: draft.categoryId ? Number(draft.categoryId) : null,
        authorId: draft.authorId ? Number(draft.authorId) : null,
        status: targetStatus,
        isFeatured: Boolean(draft.isFeatured),
        publishedAt: draft.publishedAt ? new Date(`${draft.publishedAt}T00:00:00Z`).toISOString() : null,
        readingMinutes,
        heroImageUrl: draft.heroImageUrl.trim() || null,
        heroAlt: draft.heroAlt.trim() || null,
        heroCaption: draft.heroCaption.trim() || null,
        lead: draft.lead.trim() || null,
        excerpt: draft.excerpt.trim() || null,
        quickAnswerJson: nextQuickAnswerJson,
        sectionsJson: cleanSections,
        comparisonTableJson: draft.comparisonTable.length ? draft.comparisonTable : null,
        faqJson: cleanFaqs,
        seo: {
          metaTitle: draft.seo.metaTitle.trim() || draft.title.trim(),
          metaDescription: draft.seo.metaDescription.trim() || null,
          canonicalUrl: draft.seo.canonicalUrl.trim() || null,
          keywords: draft.seo.keywords.trim() || null,
          ogTitle: draft.seo.ogTitle.trim() || null,
          ogDescription: draft.seo.ogDescription.trim() || null,
          robotsDirective: draft.seo.robotsDirective || 'index,follow'
        }
      };

      try {
        const res = await api(isNew ? '/blogs' : `/blogs/${id}`, {
          method: isNew ? 'POST' : 'PATCH',
          body: JSON.stringify(payload)
        });
        const data = res.data || {};
        if (data.publishWarning) {
          toast(`Saved, with publish note: ${data.publishWarning}`, 'warning');
        } else if (andPublish) {
          toast(data.publishedRoute ? `Published & rendered to ${data.publishedRoute}` : 'Article published.');
        } else {
          toast(isNew ? 'Blog article created.' : 'Blog article updated.');
        }
        closeModal();
        if (onSaved) onSaved();
      } catch (err) {
        toast(err.message, 'error');
        if (saveBtn) saveBtn.disabled = false;
        if (pubBtn) pubBtn.disabled = false;
      }
    }

    renderWorkspace();
  }

  window.NutBlogEditor = {
    openBlogEditor
  };
})();
