'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const DEFAULT_CHECK_SVG = `<svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg>`;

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

function sanitizeHref(href) {
  const s = String(href || '').trim();
  if (!s) return '#';
  if (/^(https?:|mailto:|tel:|#|\/|\.\.\/|\.)/i.test(s)) return s;
  return '#';
}

function extractSvgHtml($, $el) {
  const svg = $el.find('svg').first();
  if (!svg.length) return '';
  return $.html(svg);
}

function inferBadgeClass(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('recommended')) return 'badge-recommended';
  if (s.includes('optional')) return 'badge-optional';
  return 'badge-essential';
}

/**
 * Extracts all editable sections of equipment-checklist/index.html.
 */
function extractEquipmentPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  // 1. Hero
  const sHero = $('section.guide-hero-section');
  const chips = [];
  sHero.find('.guide-hero-meta > span.guide-meta-chip').each((_i, el) => {
    chips.push({ label: cleanText($(el).text()) });
  });

  // 2. Progress Tracker
  const prog = $('.checklist-progress-container');

  // 3. Checklist Categories (.checklist-group)
  const categories = [];
  $('.guide-body-content > .checklist-group').each((_i, grp) => {
    const $g = $(grp);
    const id = $g.attr('id') || `group-${_i + 1}`;
    const titleEl = $g.find('h3.checklist-group-title');
    const titleClone = titleEl.clone();
    titleClone.find('svg').remove();
    const introP = $g.children('p').first();
    const items = [];
    $g.find('.checklist-items-wrap > label.checklist-item').each((_j, lbl) => {
      const $l = $(lbl);
      const $title = $l.find('.checklist-item-title');
      const $badge = $title.find('span').last();
      const badgeLabel = $badge.length ? cleanText($badge.text()) : 'Essential';
      const badgeClass = $badge.attr('class') || inferBadgeClass(badgeLabel);
      const $tClone = $title.clone();
      $tClone.find('span').remove();
      items.push({
        dataId: $l.find('input.gear-check').attr('data-id') || '',
        title: cleanText($tClone.text()),
        badgeLabel,
        badgeClass,
        descHtml: cleanText($l.find('.checklist-item-desc').html() || $l.find('.checklist-item-desc').text())
      });
    });

    categories.push({
      id,
      title: cleanText(titleClone.text()),
      badgeLabel: cleanText($g.find('.checklist-group-header > span').last().text() || 'Essential'),
      intro: introP.length ? cleanText(introP.text()) : '',
      items
    });
  });

  // 4. Rental Guide (#rental-guide)
  const rental = $('#rental-guide');
  const rentalRows = [];
  rental.find('table.guide-data-table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    if (tds.length < 4) return;
    const actionSpan = tds.eq(1).find('span').first();
    const style = actionSpan.attr('style') || '';
    const colorMatch = style.match(/color:\s*([^;]+)/i);
    rentalRows.push({
      item: cleanText(tds.eq(0).text()),
      action: cleanText(tds.eq(1).text()),
      actionColor: colorMatch ? colorMatch[1].trim() : '#1A96C8',
      rentalRate: cleanText(tds.eq(2).text()),
      purchasePrice: cleanText(tds.eq(3).text())
    });
  });
  const tipEm = rental.find('p').last().find('em').first();

  // 5. Sidebar Navigation
  const aside = $('aside .guide-sidebar-nav');
  const navLinks = [];
  aside.find('ul.guide-sidebar-links > li > a').each((_i, a) => {
    const $a = $(a);
    const clone = $a.clone();
    clone.find('svg').remove();
    navLinks.push({
      label: cleanText(clone.text()),
      href: $a.attr('href') || '#'
    });
  });
  const relatedLinks = [];
  aside.children('div').last().find('a').each((_i, a) => {
    relatedLinks.push({
      label: cleanText($(a).text()),
      href: $(a).attr('href') || '#'
    });
  });

  return {
    hero: {
      badge: cleanText(sHero.find('.badge').first().text()),
      title: cleanText(sHero.find('h1.guide-hero-title').text()),
      desc: cleanText(sHero.find('p.guide-hero-desc').text()),
      chips
    },
    progress: {
      title: cleanText(prog.find('h3').first().text()),
      resetLabel: cleanText(prog.find('#reset-checklist-btn').text())
    },
    categories,
    rentalGuide: {
      title: cleanText(rental.find('h3').first().text()),
      intro: cleanText(rental.children('p').first().text()),
      rows: rentalRows,
      tip: cleanText(tipEm.text())
    },
    sidebar: {
      navTitle: cleanText(aside.find('h3.guide-sidebar-title').text()),
      navLinks,
      relatedTitle: cleanText(aside.children('div').last().find('h4').first().text()),
      relatedLinks
    }
  };
}

/**
 * Syncs structured sectionsJson & SEO back into equipment-checklist/index.html DOM.
 */
function syncEquipmentPageDom(rawHtml, page) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const sec = (page && page.sectionsJson && typeof page.sectionsJson === 'object') ? page.sectionsJson : {};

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
    $('meta[property="og:url"]').first().attr('content', seo.canonicalUrl);
  }

  // 1. Hero
  if (sec.hero) {
    const sHero = $('section.guide-hero-section');
    if (sec.hero.badge) sHero.find('.badge').first().text(sec.hero.badge);
    if (sec.hero.title) sHero.find('h1.guide-hero-title').text(sec.hero.title);
    else if (page && page.title) sHero.find('h1.guide-hero-title').text(page.title);
    if (sec.hero.desc) sHero.find('p.guide-hero-desc').text(sec.hero.desc);
    if (Array.isArray(sec.hero.chips)) {
      const chipEls = sHero.find('.guide-hero-meta > span.guide-meta-chip');
      sec.hero.chips.forEach((c, idx) => {
        const $c = chipEls.eq(idx);
        if (!$c.length || !c.label) return;
        const svg = extractSvgHtml($, $c);
        $c.html(`${svg ? `${svg} ` : ''}${escapeHtml(c.label)}`);
      });
    }
  }

  // 2. Progress Tracker Header
  if (sec.progress) {
    const prog = $('.checklist-progress-container');
    if (sec.progress.title) prog.find('h3').first().text(sec.progress.title);
    if (sec.progress.resetLabel) prog.find('#reset-checklist-btn').text(sec.progress.resetLabel);
  }

  // 3. Checklist Categories & Sequential Gear Checkboxes
  if (Array.isArray(sec.categories) && sec.categories.length) {
    // Capture existing group SVGs by category ID so icons stay crisp
    const svgMap = new Map();
    $('.guide-body-content > .checklist-group').each((_i, grp) => {
      const gid = $(grp).attr('id');
      if (gid) svgMap.set(gid, extractSvgHtml($, $(grp).find('h3.checklist-group-title')));
    });

    let seqIndex = 0;
    const groupsHtml = sec.categories
      .map((cat, idx) => {
        const catId = String(cat.id || `category-${idx + 1}`).replace(/[^a-z0-9_-]/gi, '');
        const svgHtml = svgMap.get(catId) || DEFAULT_CHECK_SVG;
        const introHtml = cat.intro
          ? `\n              <p style="font-size: 0.92rem; color: #64748B; margin-bottom: 16px; line-height: 1.55;">\n                ${escapeHtml(cat.intro)}\n              </p>`
          : '';
        const itemsHtml = (Array.isArray(cat.items) ? cat.items : [])
          .filter((it) => it && it.title)
          .map((it) => {
            seqIndex += 1;
            const badgeLbl = it.badgeLabel || 'Essential';
            const badgeCls = it.badgeClass || inferBadgeClass(badgeLbl);
            return `
                <label class="checklist-item">
                  <input name="gear_${seqIndex}" type="checkbox" class="gear-check" data-id="gear-${seqIndex}">
                  <div class="checklist-item-content">
                    <span class="checklist-item-title">${escapeHtml(it.title)} <span class="${escapeHtml(badgeCls)}">${escapeHtml(badgeLbl)}</span></span>
                    <p class="checklist-item-desc">${it.descHtml || ''}</p>
                  </div>
                </label>`;
          })
          .join('\n');

        return `
            <div class="checklist-group" id="${escapeHtml(catId)}">
              <div class="checklist-group-header">
                <h3 class="checklist-group-title">${svgHtml} ${escapeHtml(cat.title || '')}</h3>
                <span class="badge-essential">${escapeHtml(cat.badgeLabel || 'Essential')}</span>
              </div>${introHtml}
              <div class="checklist-items-wrap">
                ${itemsHtml}
              </div>
            </div>`;
      })
      .join('\n');

    // Replace existing .checklist-group elements while preserving #rental-guide
    const bodyContent = $('.guide-body-content');
    const rentalEl = $('#rental-guide');
    const rentalOuter = rentalEl.length ? $.html(rentalEl) : '';
    bodyContent.html(`${groupsHtml}\n\n            ${rentalOuter}`);
    $('#checklist-counter').text(`0 of ${seqIndex} items packed (0%)`);
  }

  // 4. Rental Guide Table
  if (sec.rentalGuide) {
    const rg = sec.rentalGuide;
    const rental = $('#rental-guide');
    if (rg.title) rental.find('h3').first().text(rg.title);
    if (rg.intro) rental.children('p').first().text(rg.intro);
    if (Array.isArray(rg.rows) && rg.rows.length) {
      const tbodyHtml = rg.rows
        .filter((r) => r && r.item)
        .map((r) => `
                    <tr>
                      <td><strong>${escapeHtml(r.item)}</strong></td>
                      <td><span style="color: ${escapeHtml(r.actionColor || '#1A96C8')}; font-weight: 700;">${escapeHtml(r.action || '')}</span></td>
                      <td>${escapeHtml(r.rentalRate || '')}</td>
                      <td>${escapeHtml(r.purchasePrice || '')}</td>
                    </tr>`)
        .join('\n');
      rental.find('table.guide-data-table tbody').html(tbodyHtml);
    }
    if (rg.tip !== undefined) {
      rental.find('p').last().find('em').first().text(rg.tip);
    }
  }

  // 5. Sidebar Navigation & Related Guides
  if (sec.sidebar) {
    const aside = $('aside .guide-sidebar-nav');
    if (sec.sidebar.navTitle) aside.find('h3.guide-sidebar-title').text(sec.sidebar.navTitle);
    if (Array.isArray(sec.sidebar.navLinks)) {
      const existingAs = aside.find('ul.guide-sidebar-links > li > a');
      sec.sidebar.navLinks.forEach((lnk, idx) => {
        const $a = existingAs.eq(idx);
        if (!$a.length || !lnk.label) return;
        const svg = extractSvgHtml($, $a);
        if (lnk.href) $a.attr('href', sanitizeHref(lnk.href));
        $a.html(`${svg ? `${svg} ` : ''}${escapeHtml(lnk.label)}`);
      });
    }
    const relDiv = aside.children('div').last();
    if (sec.sidebar.relatedTitle) relDiv.find('h4').first().text(sec.sidebar.relatedTitle);
    if (Array.isArray(sec.sidebar.relatedLinks) && sec.sidebar.relatedLinks.length) {
      const linksHtml = sec.sidebar.relatedLinks
        .filter((r) => r && r.label)
        .map((r, i, arr) => `<a href="${escapeHtml(sanitizeHref(r.href))}" style="font-size: 0.88rem; color: #1A96C8; font-weight: 600; text-decoration: none; display: block;${i < arr.length - 1 ? ' margin-bottom: 6px;' : ''}">${escapeHtml(r.label)}</a>`)
        .join('\n                ');
      relDiv.find('a').remove();
      relDiv.append(`\n                ${linksHtml}`);
    }
  }

  return $.html();
}

function loadEquipmentDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'equipment-checklist', 'index.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractEquipmentPageSections(rawHtml);
}

module.exports = {
  extractEquipmentPageSections,
  syncEquipmentPageDom,
  loadEquipmentDefaultsFromHtml
};
