'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function normalizeRootMediaUrl(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function sanitizeHref(href) {
  const s = String(href || '').trim();
  if (!s) return '#';
  if (/^(https?:|mailto:|tel:|#|\/|\.\.\/|\.)/i.test(s)) return s;
  if (/^[a-z0-9_-]+(\/|[a-z0-9_.-]*\.html)?$/i.test(s)) return s;
  return '#';
}

function extractSvgHtml($, $el) {
  const svg = $el.find('svg').first();
  if (!svg.length) return '';
  return $.html(svg);
}

/**
 * Extracts all 6 sections of legal-documents.html into structured JSON.
 */
function extractLegalPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const secs = $('main > section');

  // 01. Hero
  const sHero = secs.eq(0);
  const trustCards = [];
  sHero.find('.legal-trust-strip > .legal-trust-card').each((_i, el) => {
    trustCards.push({
      number: cleanText($(el).find('.legal-trust-number').text()),
      label: cleanText($(el).find('.legal-trust-label').text())
    });
  });
  const heroBtns = sHero.find('a.btn');

  // 02. Verification Matrix
  const sMatrix = $('#verification-matrix').length ? $('#verification-matrix') : secs.eq(1);
  const matrixRows = [];
  sMatrix.find('table.matrix-table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    if (tds.length < 5) return;
    matrixRows.push({
      authority: cleanText(tds.eq(0).find('strong').first().text()),
      subAuthority: cleanText(tds.eq(0).find('span').first().text()),
      licenseNumber: cleanText(tds.eq(1).text()),
      scope: cleanText(tds.eq(2).text()),
      validity: cleanText(tds.eq(3).text()),
      status: cleanText(tds.eq(4).find('.matrix-status-pill').text())
    });
  });

  // 03. Document Gallery
  const sGal = $('#document-gallery').length ? $('#document-gallery') : secs.eq(2);
  const documents = [];
  sGal.find('.doc-cards-grid > .doc-card').each((_i, card) => {
    const $c = $(card);
    const thumb = $c.find('.doc-thumb-container').first();
    const metaItems = [];
    $c.find('ul.doc-meta-list > li.doc-meta-item').each((_j, li) => {
      metaItems.push({
        label: cleanText($(li).find('.doc-meta-label').text()),
        val: cleanText($(li).find('.doc-meta-val').text())
      });
    });
    documents.push({
      thumbBadge: cleanText($c.find('.doc-thumb-badge').text()),
      imageUrl: thumb.attr('data-doc-src') || $c.find('img.doc-thumb-img').attr('src') || '',
      authorityTag: cleanText($c.find('.doc-authority-tag').text()),
      title: cleanText($c.find('h3.doc-title-h3').text()),
      modalTitle: thumb.attr('data-doc-title') || '',
      modalAuthority: thumb.attr('data-doc-authority') || '',
      modalNum: thumb.attr('data-doc-num') || '',
      modalValid: thumb.attr('data-doc-valid') || '',
      modalDesc: thumb.attr('data-doc-desc') || '',
      metaItems,
      summary: cleanText($c.find('p.doc-desc-p').text()),
      buttonLabel: cleanText($c.find('button.btn-inspect-doc').text())
    });
  });

  // 04. Consumer Protection Pillars
  const sPil = secs.eq(3);
  const pillars = [];
  sPil.find('.pillar-card').each((_i, card) => {
    pillars.push({
      title: cleanText($(card).find('h3').first().text()),
      desc: cleanText($(card).find('p').first().text())
    });
  });

  // 05. Physical Office Presence
  const sOff = secs.eq(4);
  const infoBox = sOff.find('div[style*="border-radius: 16px"]').first();
  const infoRows = infoBox.children('div');
  const waLink = infoRows.eq(1).find('a').first();
  const offImg = sOff.find('img').first();
  const offOverlay = sOff.find('div[style*="backdrop-filter"]').first();

  // 06. Legal Verification FAQs
  const sFaq = secs.eq(5);
  const faqItems = [];
  sFaq.find('.region-faq-list > .faq-accordion-item').each((_i, it) => {
    faqItems.push({
      question: cleanText($(it).find('.faq-accordion-header span').first().text()),
      answerHtml: cleanText($(it).find('.faq-accordion-body').html())
    });
  });

  return {
    hero: {
      pill: cleanText(sHero.find('.pill').first().text()),
      title: cleanText(sHero.find('h1.legal-hero-title').text()),
      desc: cleanText(sHero.find('p.legal-hero-desc').text()),
      trustCards,
      primaryBtnLabel: cleanText(heroBtns.eq(0).text()),
      secondaryBtnLabel: cleanText(heroBtns.eq(1).text())
    },
    matrix: {
      badge: cleanText(sMatrix.find('.badge').first().text()),
      title: cleanText(sMatrix.find('h2').first().text()),
      desc: cleanText(sMatrix.find('.text-center p').first().text()),
      rows: matrixRows
    },
    gallery: {
      pill: cleanText(sGal.find('.pill').first().text()),
      title: cleanText(sGal.find('h2').first().text()),
      desc: cleanText(sGal.find('.text-center p').first().text()),
      documents
    },
    protection: {
      badge: cleanText(sPil.find('.badge').first().text()),
      title: cleanText(sPil.find('h2').first().text()),
      desc: cleanText(sPil.find('.text-center p').first().text()),
      pillars
    },
    office: {
      pill: cleanText(sOff.find('.pill').first().text()),
      title: cleanText(sOff.find('h2').first().text()),
      desc: cleanText(sOff.find('p').first().text()),
      address: cleanText(infoRows.eq(0).find('span').last().text()),
      whatsappDisplay: cleanText(waLink.text()),
      whatsappUrl: waLink.attr('href') || '',
      hours: cleanText(infoRows.eq(2).find('span').last().text()),
      directionsLabel: cleanText(sOff.find('a.btn').first().text()),
      scheduleLabel: cleanText(sOff.find('button.open-inquiry-btn').first().text()),
      imageUrl: offImg.attr('src') || '',
      overlayTitle: cleanText(offOverlay.find('strong').first().text()),
      overlaySubtitle: cleanText(offOverlay.find('span').first().text())
    },
    faqs: {
      badge: cleanText(sFaq.find('.badge').first().text()),
      title: cleanText(sFaq.find('h2').first().text()),
      items: faqItems
    }
  };
}

/**
 * Applies structured Page sectionsJson & SEO fields back into legal-documents.html DOM.
 */
function syncLegalPageDom(rawHtml, page) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const sec = (page && page.sectionsJson && typeof page.sectionsJson === 'object') ? page.sectionsJson : {};
  const secs = $('main > section');

  // 0. SEO & Head Tags
  const seo = (page && page.seo) || {};
  const metaTitle = seo.metaTitle || (page && page.title);
  const metaDescription = seo.metaDescription;
  if (metaTitle) {
    $('title').first().text(metaTitle);
    $('meta[property="og:title"]').first().attr('content', metaTitle);
    $('meta[name="twitter:title"]').first().attr('content', metaTitle);
  }
  if (metaDescription) {
    $('meta[name="description"]').first().attr('content', metaDescription);
    $('meta[property="og:description"]').first().attr('content', metaDescription);
  }
  if (seo.canonicalUrl) {
    $('link[rel="canonical"]').first().attr('href', seo.canonicalUrl);
  }

  // 01. Hero
  if (sec.hero) {
    const h = sec.hero;
    const sHero = secs.eq(0);
    const pillEl = sHero.find('.pill').first();
    if (h.pill && pillEl.length) {
      const svg = extractSvgHtml($, pillEl);
      pillEl.html(`${svg ? `${svg}\n          ` : ''}${escapeHtml(h.pill)}`);
    }
    if (h.title) sHero.find('h1.legal-hero-title').text(h.title);
    else if (page && page.title) sHero.find('h1.legal-hero-title').text(page.title);
    if (h.desc) sHero.find('p.legal-hero-desc').text(h.desc);
    if (Array.isArray(h.trustCards)) {
      const existing = sHero.find('.legal-trust-strip > .legal-trust-card');
      h.trustCards.forEach((tc, i) => {
        const $tc = existing.eq(i);
        if (!$tc.length) return;
        if (tc.number) $tc.find('.legal-trust-number').text(tc.number);
        if (tc.label) $tc.find('.legal-trust-label').text(tc.label);
      });
    }
    const btns = sHero.find('a.btn');
    if (h.primaryBtnLabel && btns.eq(0).length) btns.eq(0).text(h.primaryBtnLabel);
    if (h.secondaryBtnLabel && btns.eq(1).length) btns.eq(1).text(h.secondaryBtnLabel);
  }

  // 02. Verification Matrix
  if (sec.matrix) {
    const mx = sec.matrix;
    const sMatrix = $('#verification-matrix').length ? $('#verification-matrix') : secs.eq(1);
    if (mx.badge) sMatrix.find('.badge').first().text(mx.badge);
    if (mx.title) sMatrix.find('h2').first().text(mx.title);
    if (mx.desc) sMatrix.find('.text-center p').first().text(mx.desc);
    if (Array.isArray(mx.rows) && mx.rows.length) {
      const rowsHtml = mx.rows
        .filter((r) => r && r.authority)
        .map((r) => `
              <tr>
                <td>
                  <strong style="color: #0E3458; display: block;">${escapeHtml(r.authority)}</strong>
                  <span style="font-size: 0.8rem; color: #64748B;">${escapeHtml(r.subAuthority || '')}</span>
                </td>
                <td><strong style="color: #1A96C8;">${escapeHtml(r.licenseNumber || '')}</strong></td>
                <td>${escapeHtml(r.scope || '')}</td>
                <td>${escapeHtml(r.validity || '')}</td>
                <td>
                  <span class="matrix-status-pill">
                    <span class="matrix-status-dot"></span> ${escapeHtml(r.status || 'Active & Verified')}
                  </span>
                </td>
              </tr>`)
        .join('\n');
      sMatrix.find('table.matrix-table tbody').html(rowsHtml);
    }
  }

  // 03. Document Scan Gallery
  if (sec.gallery) {
    const gl = sec.gallery;
    const sGal = $('#document-gallery').length ? $('#document-gallery') : secs.eq(2);
    if (gl.pill) sGal.find('.pill').first().text(gl.pill);
    if (gl.title) sGal.find('h2').first().text(gl.title);
    if (gl.desc) sGal.find('.text-center p').first().text(gl.desc);
    if (Array.isArray(gl.documents)) {
      const existing = sGal.find('.doc-cards-grid > .doc-card');
      gl.documents.forEach((doc, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        const cleanImg = normalizeRootMediaUrl(doc.imageUrl);
        const triggers = $c.find('.doc-open-trigger');
        triggers.each((_k, t) => {
          const $t = $(t);
          if (cleanImg) $t.attr('data-doc-src', cleanImg);
          if (doc.modalTitle) $t.attr('data-doc-title', doc.modalTitle);
          if (doc.modalAuthority) $t.attr('data-doc-authority', doc.modalAuthority);
          if (doc.modalNum) $t.attr('data-doc-num', doc.modalNum);
          if (doc.modalValid) $t.attr('data-doc-valid', doc.modalValid);
          if (doc.modalDesc) $t.attr('data-doc-desc', doc.modalDesc);
        });
        if (doc.thumbBadge) $c.find('.doc-thumb-badge').text(doc.thumbBadge);
        if (cleanImg) $c.find('img.doc-thumb-img').attr('src', cleanImg);
        if (doc.authorityTag) $c.find('.doc-authority-tag').text(doc.authorityTag);
        if (doc.title) $c.find('h3.doc-title-h3').text(doc.title);
        if (Array.isArray(doc.metaItems)) {
          const lis = $c.find('ul.doc-meta-list > li.doc-meta-item');
          doc.metaItems.forEach((m, mi) => {
            const $li = lis.eq(mi);
            if (!$li.length) return;
            if (m.label) $li.find('.doc-meta-label').text(m.label);
            if (m.val !== undefined) $li.find('.doc-meta-val').text(m.val);
          });
        }
        if (doc.summary) $c.find('p.doc-desc-p').text(doc.summary);
        if (doc.buttonLabel) {
          const btn = $c.find('button.btn-inspect-doc').first();
          const svg = extractSvgHtml($, btn);
          btn.html(`${svg ? `${svg}\n                  ` : ''}${escapeHtml(doc.buttonLabel)}`);
        }
      });
    }
  }

  // 04. Protection Pillars
  if (sec.protection) {
    const pr = sec.protection;
    const sPil = secs.eq(3);
    if (pr.badge) sPil.find('.badge').first().text(pr.badge);
    if (pr.title) sPil.find('h2').first().text(pr.title);
    if (pr.desc) sPil.find('.text-center p').first().text(pr.desc);
    if (Array.isArray(pr.pillars)) {
      const cards = sPil.find('.pillar-card');
      pr.pillars.forEach((p, idx) => {
        const $c = cards.eq(idx);
        if (!$c.length) return;
        if (p.title) $c.find('h3').first().text(p.title);
        if (p.desc) $c.find('p').first().text(p.desc);
      });
    }
  }

  // 05. Office Presence
  if (sec.office) {
    const of = sec.office;
    const sOff = secs.eq(4);
    if (of.pill) sOff.find('.pill').first().text(of.pill);
    if (of.title) sOff.find('h2').first().text(of.title);
    if (of.desc) sOff.find('p').first().text(of.desc);
    const infoBox = sOff.find('div[style*="border-radius: 16px"]').first();
    const infoRows = infoBox.children('div');
    if (of.address) infoRows.eq(0).find('span').last().text(of.address);
    const waLink = infoRows.eq(1).find('a').first();
    if (of.whatsappUrl) waLink.attr('href', sanitizeHref(of.whatsappUrl));
    if (of.whatsappDisplay) waLink.text(of.whatsappDisplay);
    if (of.hours) infoRows.eq(2).find('span').last().text(of.hours);
    if (of.directionsLabel) sOff.find('a.btn').first().text(of.directionsLabel);
    if (of.scheduleLabel) sOff.find('button.open-inquiry-btn').first().text(of.scheduleLabel);
    if (of.imageUrl) sOff.find('img').first().attr('src', normalizeRootMediaUrl(of.imageUrl));
    const offOverlay = sOff.find('div[style*="backdrop-filter"]').first();
    if (of.overlayTitle) offOverlay.find('strong').first().text(of.overlayTitle);
    if (of.overlaySubtitle) offOverlay.find('span').first().text(of.overlaySubtitle);
  }

  // 06. Legal Verification FAQs
  if (sec.faqs) {
    const fq = sec.faqs;
    const sFaq = secs.eq(5);
    if (fq.badge) sFaq.find('.badge').first().text(fq.badge);
    if (fq.title) sFaq.find('h2').first().text(fq.title);
    if (Array.isArray(fq.items) && fq.items.length) {
      const listHtml = fq.items
        .filter((it) => it && it.question)
        .map((it, idx) => `
          <div class="faq-accordion-item${idx === 0 ? ' open active' : ''}">
            <button class="faq-accordion-header">
              <span>${escapeHtml(it.question)}</span>
              <span>▾</span>
            </button>
            <div class="faq-accordion-body">
              ${it.answerHtml || escapeHtml(it.answer || '')}
            </div>
          </div>`)
        .join('\n');
      sFaq.find('.region-faq-list').html(listHtml);
    }
  }

  return $.html();
}

function loadLegalDefaultsFromHtml() {
  const candidates = [
    path.join(ROOT_DIR, 'legal', 'index.html'),
    path.join(ROOT_DIR, 'legal-documents.html')
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractLegalPageSections(rawHtml);
}

module.exports = {
  extractLegalPageSections,
  syncLegalPageDom,
  loadLegalDefaultsFromHtml
};
