'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const DEFAULT_DOC_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;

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

/**
 * Factory creating extractor, DOM syncer, and default loader for card-based policy/legal pages.
 */
function createPolicyDocSync({ htmlFileName, heroSelector, containerSelector, cardSelector, cardClass }) {
  function extractSections(rawHtml) {
    const $ = cheerio.load(rawHtml, { decodeEntities: false });
    const sHero = $(heroSelector);
    const heroPs = sHero.find('p');

    const cards = [];
    $(`${containerSelector} > ${cardSelector}`).each((_i, card) => {
      const $c = $(card);
      const h2Clone = $c.find('h2').first().clone();
      h2Clone.find('svg').remove();

      const bodyClone = $c.clone();
      bodyClone.find('h2').first().remove();

      cards.push({
        title: cleanText(h2Clone.text()),
        bodyHtml: bodyClone.html().trim()
      });
    });

    return {
      hero: {
        title: cleanText(sHero.find('h1').first().text()),
        subtitle: cleanText(heroPs.eq(0).text()),
        lastUpdated: cleanText(heroPs.eq(1).text())
      },
      cards
    };
  }

  function syncDom(rawHtml, page) {
    const $ = cheerio.load(rawHtml, { decodeEntities: false });
    const sec = (page && page.sectionsJson && typeof page.sectionsJson === 'object') ? page.sectionsJson : {};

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

    if (sec.hero) {
      const sHero = $(heroSelector);
      const heroPs = sHero.find('p');
      if (sec.hero.title) sHero.find('h1').first().text(sec.hero.title);
      else if (page && page.title) sHero.find('h1').first().text(page.title);
      if (sec.hero.subtitle) heroPs.eq(0).text(sec.hero.subtitle);
      if (sec.hero.lastUpdated) heroPs.eq(1).text(sec.hero.lastUpdated);
    } else if (page && page.title) {
      $(heroSelector).find('h1').first().text(page.title);
    }

    if (Array.isArray(sec.cards) && sec.cards.length) {
      const existingSvgs = [];
      $(`${containerSelector} > ${cardSelector}`).each((_i, card) => {
        const svg = $(card).find('h2 svg').first();
        existingSvgs.push(svg.length ? $.html(svg) : DEFAULT_DOC_SVG);
      });

      const cardsHtml = sec.cards
        .filter((c) => c && c.title)
        .map((c, idx) => {
          const svgHtml = existingSvgs[idx] || DEFAULT_DOC_SVG;
          return `
    <div class="${cardClass}">
      <h2>
        ${svgHtml}
        ${escapeHtml(c.title)}
      </h2>
      ${c.bodyHtml || ''}
    </div>`;
        })
        .join('\n');

      $(containerSelector).html(`${cardsHtml}\n  `);
    }

    return $.html();
  }

  function loadDefaultsFromHtml() {
    const filePath = path.join(ROOT_DIR, htmlFileName);
    if (!fs.existsSync(filePath)) return null;
    const rawHtml = fs.readFileSync(filePath, 'utf8');
    return extractSections(rawHtml);
  }

  return { extractSections, syncDom, loadDefaultsFromHtml };
}

module.exports = { createPolicyDocSync };
