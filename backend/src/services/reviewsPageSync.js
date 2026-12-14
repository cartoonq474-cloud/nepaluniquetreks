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
 * Extracts all editable sections of reviews.html (preserving the 62 standalone review cards container).
 */
function extractReviewsPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const secs = $('main > section');

  // 01. Hero & Scorecard
  const sHero = secs.eq(0);
  const scMain = sHero.find('.scorecard-main-stat');
  const distRows = [];
  sHero.find('.rating-breakdown-box > .rating-bar-row').each((_i, row) => {
    const $r = $(row);
    const fillStyle = $r.find('.rating-bar-fill').attr('style') || '';
    const wMatch = fillStyle.match(/width:\s*([^;]+)/i);
    distRows.push({
      label: cleanText($r.find('.rating-bar-label').text()),
      width: wMatch ? wMatch[1].trim() : '0%',
      percentText: cleanText($r.find('.rating-bar-percent').text())
    });
  });

  // 02. Platform Verification Seals
  const sPlat = secs.eq(1);
  const platforms = [];
  sPlat.find('.platform-badges-grid > .platform-badge-card').each((_i, card) => {
    const $c = $(card);
    const a = $c.find('a').first();
    platforms.push({
      title: cleanText($c.find('.platform-logo-title').text()),
      ratingText: cleanText($c.find('strong').first().text()),
      countText: cleanText($c.find('> span').first().text()),
      ctaLabel: cleanText(a.text()),
      ctaHref: a.attr('href') || '#'
    });
  });

  // 03. Video Stories Showcase
  const sVid = secs.eq(2);
  const videos = [];
  sVid.find('.video-stories-grid > .video-story-card').each((_i, card) => {
    const $c = $(card);
    videos.push({
      videoSrc: $c.attr('data-video-src') || '',
      videoTitle: $c.attr('data-video-title') || '',
      videoSub: $c.attr('data-video-sub') || '',
      thumbUrl: $c.find('img.video-story-img').attr('src') || '',
      pill: cleanText($c.find('.video-story-pill').text()),
      name: cleanText($c.find('h3.video-story-name').text()),
      country: cleanText($c.find('.video-story-country').text()),
      quote: cleanText($c.find('p.video-story-quote').text()),
      ctaLabel: cleanText($c.find('.video-story-cta span').first().text())
    });
  });

  // 04. Verified Reviews Browser Header (#verified-reviews)
  const sBrowse = $('#verified-reviews').length ? $('#verified-reviews') : secs.eq(3);

  // 05. Guide Leaderboard
  const sGuides = secs.eq(4);
  const guides = [];
  sGuides.find('.guide-leaderboard-grid > .guide-leaderboard-card').each((_i, card) => {
    const $c = $(card);
    const a = $c.find('a.btn').first();
    const ratingDiv = $c.find('div[style*="color: #F59E0B"]').first().clone();
    ratingDiv.find('.stars-gold').remove();
    guides.push({
      imageUrl: $c.find('img.guide-leaderboard-img').attr('src') || '',
      name: cleanText($c.find('h3').first().text()),
      role: cleanText($c.find('span[style*="color: #64748B"]').first().text()),
      ratingMeta: cleanText(ratingDiv.text()),
      quote: cleanText($c.find('p').first().text()),
      ctaLabel: cleanText(a.text()),
      ctaHref: a.attr('href') || '#'
    });
  });

  // 06. FAQs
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
      title: cleanText(sHero.find('h1.reviews-hero-title').text()),
      desc: cleanText(sHero.find('p.reviews-hero-desc').text()),
      bigRating: cleanText(scMain.find('.big-rating-number').text()),
      statHeadline: cleanText(scMain.find('strong').first().text()),
      statSub: cleanText(scMain.find('> div > span').last().text()),
      bars: distRows,
      primaryBtnLabel: cleanText(sHero.find('a.btn').first().text()),
      secondaryBtnLabel: cleanText(sHero.find('button.open-review-modal-btn').first().text())
    },
    platformsSection: {
      badge: cleanText(sPlat.find('.badge').first().text()),
      title: cleanText(sPlat.find('h2').first().text()),
      cards: platforms
    },
    videoSection: {
      pill: cleanText(sVid.find('.pill').first().text()),
      title: cleanText(sVid.find('h2').first().text()),
      desc: cleanText(sVid.find('.text-center p').first().text()),
      videos
    },
    browseSection: {
      badge: cleanText(sBrowse.find('.badge').first().text()),
      title: cleanText(sBrowse.find('h2').first().text()),
      desc: cleanText(sBrowse.find('.text-center p').first().text()),
      searchPlaceholder: $('#review-search-input').attr('placeholder') || '',
      countStatus: cleanText($('#reviews-count-status').text())
    },
    leaderboard: {
      pill: cleanText(sGuides.find('.pill').first().text()),
      title: cleanText(sGuides.find('h2').first().text()),
      desc: cleanText(sGuides.find('.text-center p').first().text()),
      guides
    },
    faqs: {
      badge: cleanText(sFaq.find('.badge').first().text()),
      title: cleanText(sFaq.find('h2').first().text()),
      items: faqItems
    }
  };
}

/**
 * Applies structured Page sectionsJson & SEO back into reviews.html DOM.
 */
function syncReviewsPageDom(rawHtml, page) {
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

  // 01. Hero & Scorecard
  if (sec.hero) {
    const h = sec.hero;
    const sHero = secs.eq(0);
    const pillEl = sHero.find('.pill').first();
    if (h.pill && pillEl.length) {
      const svg = extractSvgHtml($, pillEl);
      pillEl.html(`${svg ? `${svg}\n            ` : ''}${escapeHtml(h.pill)}`);
    }
    if (h.title) sHero.find('h1.reviews-hero-title').text(h.title);
    else if (page && page.title) sHero.find('h1.reviews-hero-title').text(page.title);
    if (h.desc) sHero.find('p.reviews-hero-desc').text(h.desc);

    const scMain = sHero.find('.scorecard-main-stat');
    if (h.bigRating) scMain.find('.big-rating-number').text(h.bigRating);
    if (h.statHeadline) scMain.find('strong').first().text(h.statHeadline);
    if (h.statSub) scMain.find('> div > span').last().text(h.statSub);

    if (Array.isArray(h.bars)) {
      const rows = sHero.find('.rating-breakdown-box > .rating-bar-row');
      h.bars.forEach((b, i) => {
        const $r = rows.eq(i);
        if (!$r.length) return;
        if (b.label) $r.find('.rating-bar-label').text(b.label);
        if (b.width) $r.find('.rating-bar-fill').attr('style', `width: ${b.width};`);
        if (b.percentText) $r.find('.rating-bar-percent').text(b.percentText);
      });
    }
    if (h.primaryBtnLabel) sHero.find('a.btn').first().text(h.primaryBtnLabel);
    if (h.secondaryBtnLabel) sHero.find('button.open-review-modal-btn').first().text(h.secondaryBtnLabel);
  }

  // 02. Platform Verification Seals
  if (sec.platformsSection) {
    const ps = sec.platformsSection;
    const sPlat = secs.eq(1);
    if (ps.badge) sPlat.find('.badge').first().text(ps.badge);
    if (ps.title) sPlat.find('h2').first().text(ps.title);
    if (Array.isArray(ps.cards)) {
      const existing = sPlat.find('.platform-badges-grid > .platform-badge-card');
      ps.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.title) $c.find('.platform-logo-title').text(c.title);
        if (c.ratingText) $c.find('strong').first().text(c.ratingText);
        if (c.countText) $c.find('> span').first().text(c.countText);
        const a = $c.find('a').first();
        if (c.ctaLabel) a.text(c.ctaLabel);
        if (c.ctaHref) a.attr('href', sanitizeHref(c.ctaHref));
      });
    }
  }

  // 03. Video Stories Showcase
  if (sec.videoSection) {
    const vs = sec.videoSection;
    const sVid = secs.eq(2);
    const pillEl = sVid.find('.pill').first();
    if (vs.pill && pillEl.length) {
      const svg = extractSvgHtml($, pillEl);
      pillEl.html(`${svg ? `${svg}\n            ` : ''}${escapeHtml(vs.pill)}`);
    }
    if (vs.title) sVid.find('h2').first().text(vs.title);
    if (vs.desc) sVid.find('.text-center p').first().text(vs.desc);
    if (Array.isArray(vs.videos)) {
      const existing = sVid.find('.video-stories-grid > .video-story-card');
      vs.videos.forEach((v, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (v.videoSrc) $c.attr('data-video-src', v.videoSrc);
        if (v.videoTitle) $c.attr('data-video-title', v.videoTitle);
        if (v.videoSub) $c.attr('data-video-sub', v.videoSub);
        if (v.thumbUrl) $c.find('img.video-story-img').attr('src', normalizeRootMediaUrl(v.thumbUrl));
        if (v.pill) $c.find('.video-story-pill').text(v.pill);
        if (v.name) $c.find('h3.video-story-name').text(v.name);
        if (v.country) $c.find('.video-story-country').text(v.country);
        if (v.quote) $c.find('p.video-story-quote').text(v.quote);
        if (v.ctaLabel) $c.find('.video-story-cta span').first().text(v.ctaLabel);
      });
    }
  }

  // 04. Verified Reviews Search Header
  if (sec.browseSection) {
    const br = sec.browseSection;
    const sBrowse = $('#verified-reviews').length ? $('#verified-reviews') : secs.eq(3);
    if (br.badge) sBrowse.find('.badge').first().text(br.badge);
    if (br.title) sBrowse.find('h2').first().text(br.title);
    if (br.desc) sBrowse.find('.text-center p').first().text(br.desc);
    if (br.searchPlaceholder) $('#review-search-input').attr('placeholder', br.searchPlaceholder);
    if (br.countStatus) $('#reviews-count-status').text(br.countStatus);
  }

  // 05. Guide Leaderboard
  if (sec.leaderboard) {
    const lb = sec.leaderboard;
    const sGuides = secs.eq(4);
    if (lb.pill) sGuides.find('.pill').first().text(lb.pill);
    if (lb.title) sGuides.find('h2').first().text(lb.title);
    if (lb.desc) sGuides.find('.text-center p').first().text(lb.desc);
    if (Array.isArray(lb.guides)) {
      const existing = sGuides.find('.guide-leaderboard-grid > .guide-leaderboard-card');
      lb.guides.forEach((g, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (g.imageUrl) $c.find('img.guide-leaderboard-img').attr('src', normalizeRootMediaUrl(g.imageUrl));
        if (g.name) $c.find('h3').first().text(g.name);
        if (g.role) $c.find('span[style*="color: #64748B"]').first().text(g.role);
        if (g.ratingMeta) {
          const rDiv = $c.find('div[style*="color: #F59E0B"]').first();
          const starsHtml = $.html(rDiv.find('.stars-gold').first());
          rDiv.html(`${starsHtml} ${escapeHtml(g.ratingMeta)}`);
        }
        if (g.quote) $c.find('p').first().text(g.quote);
        const a = $c.find('a.btn').first();
        if (g.ctaLabel) a.text(g.ctaLabel);
        if (g.ctaHref) a.attr('href', sanitizeHref(g.ctaHref));
      });
    }
  }

  // 06. FAQs
  if (sec.faqs) {
    const fq = sec.faqs;
    const sFaq = secs.eq(5);
    if (fq.badge) sFaq.find('.badge').first().text(fq.badge);
    if (fq.title) sFaq.find('h2').first().text(fq.title);
    if (Array.isArray(fq.items) && fq.items.length) {
      const html = fq.items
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
      sFaq.find('.region-faq-list').html(html);
    }
  }

  return $.html();
}

function loadReviewsDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'reviews.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractReviewsPageSections(rawHtml);
}

module.exports = {
  extractReviewsPageSections,
  syncReviewsPageDom,
  loadReviewsDefaultsFromHtml
};
