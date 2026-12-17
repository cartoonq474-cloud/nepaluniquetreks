'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
let generateMobileAccordion = () => '';
let generateMegaMenu = () => '';
let generateTourDropdown = () => '';
try {
  ({ generateMobileAccordion, generateMegaMenu, generateTourDropdown } = require('../../../scripts/menu_generators'));
} catch (_err) {
  // Legacy menu_generators not present in Vite ESM layout; header chrome is injected via scripts/lib/site-chrome.mjs
}

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const FAQ_CAT_DEFAULTS = [
  { enumKey: 'GENERAL', domKey: 'general', label: 'General Information' },
  { enumKey: 'BOOKING', domKey: 'permits', label: 'Permits and Logistics' },
  { enumKey: 'GENERAL', domKey: 'accommodation', label: 'Accommodation and Food' },
  { enumKey: 'HEALTH', domKey: 'health', label: 'Health and Safety' },
  { enumKey: 'BOOKING', domKey: 'payments', label: 'Payments & Extra Costs' },
  { enumKey: 'GENERAL', domKey: 'cultural', label: 'Cultural Insights' }
];

function getFaqCategoryIconSvg(domKey, label) {
  const raw = `${String(domKey || '')} ${String(label || '')}`.toLowerCase();
  if (/(permit|logistic|visa|document|flight|transport)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>';
  }
  if (/(accomm|lodge|hotel|food|meal|tea ?house|stay|dining)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>';
  }
  if (/(health|safety|altitude|insur|medical|rescue|acclimat)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>';
  }
  if (/(pay|cost|price|book|deposit|tip|extra|money|refund|cancel)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>';
  }
  if (/(cultur|etiquette|local|custom|sherpa|guide|heritage|insight)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>';
  }
  if (/(gear|pack|equip|bag|boot|cloth|porter)/.test(raw)) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>';
  }
  return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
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

function normalizeItineraryImgSrc(rawSrc, prefix = '../../') {
  const s = String(rawSrc || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  const cleaned = s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
  return `${prefix}${cleaned}`;
}

function normalizeItineraryDescriptionHtml(rawHtml, prefix = '../../') {
  const raw = String(rawHtml || '').trim();
  if (!raw) return '';
  const initial = raw.startsWith('<') ? raw : `<p>${escapeHtml(raw)}</p>`;
  const $ = cheerio.load(`<div id="__itin_desc__">${initial}</div>`, null, false);
  const root = $('#__itin_desc__');

  // Remove empty paragraphs (<p></p>, <p><br></p>, <p>&nbsp;</p>) unless they contain an img/iframe
  root.find('p').each((_, el) => {
    const $p = $(el);
    if ($p.find('img, iframe, video').length === 0 && !$p.text().replace(/\u00a0/g, '').trim()) {
      $p.remove();
    }
  });

  if (root.find('.itinerary-photos-grid').length > 0) {
    return (root.html() || '').trim();
  }

  // Separate accidental text nodes inside <figure> into a <p> before the <figure>
  root.find('figure').each((_, el) => {
    const $fig = $(el);
    const textParts = [];
    $fig.contents().each((__, node) => {
      if (node.type === 'text' && node.data && node.data.replace(/\u00a0/g, '').trim()) {
        textParts.push(node.data.trim());
        $(node).remove();
      }
    });
    if (textParts.length > 0) {
      $fig.before(`<p>${escapeHtml(textParts.join(' '))}</p>`);
    }
    if ($fig.find('img').length === 0 && !$fig.text().replace(/\u00a0/g, '').trim()) {
      $fig.remove();
    }
  });

  // Normalize all <img> attributes
  root.find('img').each((_, img) => {
    const $img = $(img);
    const nextSrc = normalizeItineraryImgSrc($img.attr('src'), prefix);
    if (nextSrc) $img.attr('src', nextSrc);
    $img.removeAttr('style');
    if (!$img.attr('loading')) $img.attr('loading', 'lazy');
    if (!$img.attr('decoding')) $img.attr('decoding', 'async');
  });

  // Group standalone image blocks into Gold Standard single-figure or responsive multi-photo grid
  const isImageOnlyBlock = (node) => {
    if (!node) return false;
    if (node.type === 'tag' && node.name === 'img') return true;
    if (node.type === 'tag' && (node.name === 'figure' || node.name === 'p')) {
      const $el = $(node);
      return $el.find('img').length > 0 && !$el.text().replace(/\u00a0/g, '').trim();
    }
    return false;
  };

  const topNodes = root.contents().toArray();
  let run = [];
  const flushRun = () => {
    if (run.length === 0) return;
    const imgs = [];
    run.forEach((n) => {
      const $n = $(n);
      if (n.type === 'tag' && n.name === 'img') {
        imgs.push($.html($n));
      } else {
        $n.find('img').each((_, im) => imgs.push($.html($(im))));
      }
    });
    if (imgs.length >= 2) {
      const gridHtml = `<div class="itinerary-photos-grid">${imgs
        .map((imgHtml) => `<div class="itinerary-photo-wrapper">${imgHtml}</div>`)
        .join('')}</div>`;
      $(run[0]).before(gridHtml);
      run.forEach((n) => $(n).remove());
    } else if (imgs.length === 1) {
      $(run[0]).before(`<figure class="itinerary-single-figure">${imgs[0]}</figure>`);
      run.forEach((n) => $(n).remove());
    }
    run = [];
  };

  for (const node of topNodes) {
    if (node.type === 'text' && !String(node.data || '').trim()) {
      continue;
    }
    if (isImageOnlyBlock(node)) {
      run.push(node);
    } else {
      flushRun();
    }
  }
  flushRun();

  return (root.html() || '').trim();
}

function stripTags(str) {
  return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function toRelMedia(raw, prefix = '../../') {
  if (!raw) return `${prefix}images/hero-himalayas.jpg`;
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return `${prefix}${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '')}`;
}

function formatDifficultyLabel(raw) {
  const s = String(raw || 'MODERATE').trim();
  if (!s) return 'Moderate';
  return s
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function truncateWords(text, maxLen = 135) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen).replace(/\s+\S*$/, '').trim();
  return `${sliced || clean.slice(0, maxLen).trim()}…`;
}

function cleanDayTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '')
    .replace(/^[:–—-]+\s*/, '')
    .trim() || String(rawTitle || '').trim();
}

function slugifyCat(str) {
  return String(str || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'general';
}

function getFooterMarkup(_prefix = '../../') {
  // Exact <footer class="site-footer"> marker is required so scripts/lib/site-chrome.mjs
  // (Vite plugin + publish-time sync) injects the full multi-tier footer and AI Chatbot widget.
  return '<footer class="site-footer"><div class="container"><p>&copy; 2026 Nepal Unique Treks &amp; Expeditions Pvt. Ltd. All rights reserved.</p></div></footer>';
}

const STAR_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#1A96C8" stroke="none" style="display:inline-block; vertical-align:middle;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const DETAIL_BUBBLE_CHECK_SVG = '<svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const BLUE_CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><polyline points="20 6 9 17 4 12"/></svg>';

function buildReadBeforeIconSvg(key = '') {
  const k = String(key || '').toLowerCase();
  const base = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  if (k.includes('difficulty') || k.includes('fitness')) {
    return `<svg ${base}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;
  }
  if (k.includes('altitude') || k.includes('acclimat')) {
    return `<svg ${base}><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`;
  }
  if (k.includes('insurance') || k.includes('medical')) {
    return `<svg ${base}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`;
  }
  if (k.includes('accommodation') || k.includes('room') || k.includes('lodge')) {
    return `<svg ${base}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
  }
  if (k.includes('food') || k.includes('diet') || k.includes('meal')) {
    return `<svg ${base}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>`;
  }
  if (k.includes('water') || k.includes('drink')) {
    return `<svg ${base}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
  }
  if (k.includes('guide') || k.includes('porter')) {
    return `<svg ${base}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
  }
  if (k.includes('shower') || k.includes('charg') || k.includes('comm')) {
    return `<svg ${base}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
  }
  if (k.includes('flight') || k.includes('transport') || k.includes('delay')) {
    return `<svg ${base}><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`;
  }
  return `<svg ${base}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
}
const SPARKLE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#1A96C8" style="flex-shrink: 0;"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>';

function buildTripFactIcon(category) {
  const c = String(category || '').toLowerCase();
  if (c.includes('alt') || c.includes('elev')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>';
  }
  if (c.includes('diff') || c.includes('grade') || c.includes('fit')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';
  }
  if (c.includes('accomm') || c.includes('stay') || c.includes('lodge') || c.includes('hotel')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
  }
  if (c.includes('meal') || c.includes('food')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>';
  }
  if (c.includes('season') || c.includes('time') || c.includes('month')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  }
  if (c.includes('group') || c.includes('guide') || c.includes('team') || c.includes('porter') || c.includes('crew')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  }
  if (c.includes('permit') || c.includes('pass') || c.includes('visa') || c.includes('doc')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
  }
  if (c.includes('transport') || c.includes('flight') || c.includes('drive')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>';
  }
  if (c.includes('start') || c.includes('end') || c.includes('region') || c.includes('route') || c.includes('dest')) {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  }
  return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
}

function buildMetaItemHtml(badgeBg, badgeColor, svgInner, label, value) {
  if (!value) return '';
  return `
    <div class="itinerary-meta-box-item">
      <div class="itinerary-meta-box-badge" style="background: ${badgeBg}; color: ${badgeColor};">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${svgInner}</svg>
      </div>
      <div style="display: flex; flex-direction: column; min-width: 0;">
        <span style="font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.05em; color: #64748B; font-weight: 700; line-height: 1.2; margin-bottom: 3px;">${escapeHtml(label)}</span>
        <span style="font-size: 0.93rem; color: #0E3458; font-weight: 600; line-height: 1.4;">${escapeHtml(value)}</span>
      </div>
    </div>`;
}

function buildDefaultTripFacts(pkg, dayLabel) {
  const destName = (pkg.destination && pkg.destination.name) || 'Nepal Himalayas';
  const maxAltM = Number(pkg.maxAltitudeM || 0);
  const maxAltFt = maxAltM ? Math.round(maxAltM * 3.28084) : 0;
  const tripKind = pkg.type === 'TOUR' ? 'Cultural & Overland Tour' : (pkg.type === 'PEAK_CLIMB' ? 'Peak Climbing' : 'Trekking');
  const stays = pkg.type === 'TOUR' ? '3-Star & Heritage Hotels' : 'Hotel, Lodge & Tea House';
  const difficultyLabel = formatDifficultyLabel(pkg.difficulty || 'MODERATE');

  return [
    { category: 'Duration', value: dayLabel, subtitle: 'Kathmandu to departure' },
    { category: 'Max Altitude', value: maxAltM ? `${maxAltM.toLocaleString()} m (${maxAltFt.toLocaleString()} ft)` : 'Moderate Altitude', subtitle: 'Highest trail elevation', altitudeM: maxAltM || undefined },
    { category: 'Difficulty', value: difficultyLabel, subtitle: 'Balanced trail & scenic pace' },
    { category: 'Best Season', value: 'Spring & Autumn', subtitle: 'Mar–May & Sep–Nov' },
    { category: 'Destination', value: 'Nepal', subtitle: 'Himalayan trekking corridor' },
    { category: 'Activity', value: tripKind, subtitle: 'Guided alpine route' },
    { category: 'Accommodation', value: stays, subtitle: 'City hotels & mountain lodges' },
    { category: 'Transport', value: 'Private Vehicle / Domestic Flights', subtitle: 'All transfers included' },
    { category: 'Meals', value: pkg.type === 'TOUR' ? 'Daily Breakfasts' : 'B.L.D. during trek', subtitle: 'Trek meals + city breakfasts' },
    { category: 'Trip Type', value: pkg.type === 'TOUR' ? 'Private Guided' : 'Teahouse', subtitle: 'Lodge-to-lodge support' },
    { category: 'Trek Region', value: destName, subtitle: 'Conservation area route' },
    { category: 'Route Start Point', value: 'Tribhuvan Int’l Airport', subtitle: 'Trailhead entry point' },
    { category: 'Package Start Point', value: 'Kathmandu', subtitle: 'Airport arrival welcome' },
    { category: 'Package End Point', value: 'Kathmandu', subtitle: 'Departure transfer included' },
    { category: 'Group Size', value: '1–12 Trekkers', subtitle: 'Private departures available' },
    { category: 'Crew Support', value: 'English Guide + Porter', subtitle: 'Licensed guide, 1:2 porter' }
  ];
}

function buildHighlightIconSvg(idx = 0) {
  const icons = [
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
  ];
  return icons[idx % icons.length];
}

function getPackCategoryTheme(title = '', idx = 0) {
  const t = String(title || '').toLowerCase();
  if (t.includes('cloth') || t.includes('layer')) return 'clothing';
  if (t.includes('foot') || t.includes('glove') || t.includes('head') || t.includes('sleep') || t.includes('cold')) return 'footwear';
  if (t.includes('pack') || t.includes('equip') || t.includes('hik') || t.includes('gear') || t.includes('doc')) return 'packs';
  if (t.includes('med') || t.includes('toil') || t.includes('hyg') || t.includes('elect')) return 'medical';
  return ['clothing', 'footwear', 'packs', 'medical'][idx % 4];
}

function getReviewerInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'TR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildPackingCategorySvg(title, size = 20) {
  const t = String(title || '').toLowerCase();
  const wh = `width="${size}" height="${size}"`;
  if (t.includes('cloth') || t.includes('layer') || t.includes('wear')) {
    return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`;
  }
  if (t.includes('sleep') || t.includes('camp')) {
    return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }
  if (t.includes('toil') || t.includes('hyg') || t.includes('first aid') || t.includes('med')) {
    return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
  }
  if (t.includes('elect') || t.includes('power') || t.includes('tech')) {
    return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
  }
  if (t.includes('doc') || t.includes('personal') || t.includes('permit')) {
    return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
  }
  return `<svg ${wh} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="M12 2v20"/></svg>`;
}

function buildDefaultPackingCategories(isTour) {
  return [
    {
      title: 'Hiking Gear',
      icon: '🥾',
      bg: '#FFF7ED',
      color: '#EA580C',
      items: [
        { label: isTour ? 'Comfortable walking shoes' : 'Waterproof trekking boots', desc: 'Broken in beforehand with reliable grip on uneven terrain', qty: '1 pair' },
        { label: 'Daypack (25–35 L)', desc: 'For daily water, extra jacket, rain cover, camera and documents', qty: '1 pack' },
        { label: 'Trekking poles', desc: 'Adjustable poles for descents and steep stone staircases', qty: '1 pair' },
        { label: 'UV protection sunglasses', desc: 'Polarized or glacier-grade lens for high-altitude glare', qty: '1 pair' },
        { label: 'Headlamp + spare batteries', desc: 'Essential for dawn starts and mountain lodge evenings', qty: '1 unit' },
        { label: 'Reusable water bottles (1L)', desc: 'Wide-mouth insulated bottles or hydration flask', qty: '2 bottles' }
      ]
    },
    {
      title: 'Clothing & Layers',
      icon: '🧥',
      bg: '#EFF6FF',
      color: '#1D4ED8',
      items: [
        { label: 'Moisture-wicking base layers', desc: 'Lightweight merino or breathable synthetic tops', qty: '3–4 pcs' },
        { label: 'Warm fleece or mid-layer jacket', desc: 'Insulation layer for crisp mountain mornings', qty: '1 pc' },
        { label: 'Insulated down jacket', desc: 'Included complimentary on loan for high-altitude trips', qty: '1 pc' },
        { label: 'Waterproof / windproof shell jacket', desc: 'Breathable outer protection against wind and showers', qty: '1 pc' },
        { label: 'Convertible trekking trousers', desc: 'Quick-drying outdoor pants plus thermal leggings for cold nights', qty: '2–3 pairs' },
        { label: 'Thermal & hiking socks', desc: 'Wool-blend cushioned socks (avoid cotton on trail)', qty: '4–5 pairs' }
      ]
    },
    {
      title: 'Sleeping & Cold Weather',
      icon: '⛺',
      bg: '#F5F3FF',
      color: '#7C3AED',
      items: [
        { label: '4-season sleeping bag (-15°C to -20°C)', desc: 'Complimentary 4-season bag provided on loan by Nepal Unique Treks', qty: '1 bag' },
        { label: 'Warm wool beanie & neck gaiter', desc: 'Covers ears and keeps dust/wind away at high passes', qty: '1 set' },
        { label: 'Insulated outer & liner gloves', desc: 'Layered warmth for cold dawns above 4,000 m', qty: '1 pair each' }
      ]
    },
    {
      title: 'Toiletries & First Aid',
      icon: '🧼',
      bg: '#ECFDF5',
      color: '#059669',
      items: [
        { label: 'SPF 50+ sunscreen & SPF lip balm', desc: 'Strong UV intensity increases rapidly with elevation', qty: '1 each' },
        { label: 'Personal prescriptions & altitude tablets', desc: 'Diamox/ibuprofen/rehydration salts discussed with your doctor', qty: '1 kit' },
        { label: 'Quick-dry camp towel & wet wipes', desc: 'Biodegradable travel wipes and travel soap sheets', qty: '1 set' },
        { label: 'Hand sanitizer & blister plasters', desc: 'Compeed/moleskin patches for trail comfort', qty: '1 set' }
      ]
    },
    {
      title: 'Electronics & Power',
      icon: '🔌',
      bg: '#FEF3C7',
      color: '#D97706',
      items: [
        { label: '10,000–20,000 mAh power bank', desc: 'Cold drains batteries faster; keep electronics in sleeping bag overnight', qty: '1–2 units' },
        { label: 'Universal travel adapter & cables', desc: 'Nepal uses Type C, D and M sockets (230V)', qty: '1 set' },
        { label: 'Camera / smartphone & extra memory', desc: 'Weather-sealed pouch for high-altitude dust and moisture', qty: '1 set' }
      ]
    },
    {
      title: 'Travel Documents',
      icon: '📄',
      bg: '#FFF1F2',
      color: '#E11D48',
      items: [
        { label: 'Passport + 4 passport-size photos', desc: 'At least 6 months validity from arrival date; photos for permits', qty: '1 + 4 pcs' },
        { label: 'Travel & high-altitude evacuation insurance', desc: 'Printed & digital copy showing policy emergency hotline', qty: '1 copy' },
        { label: 'Local currency (NPR) cash', desc: 'For hot showers, charging, Wi-Fi, tips and snacks on route', qty: 'As needed' }
      ]
    }
  ];
}

function buildDefaultDetailTopics(pkg) {
  const maxM = pkg.maxAltitudeM ? `${pkg.maxAltitudeM.toLocaleString()} m` : 'high mountain sections';
  return [
    {
      id: 'difficulty',
      title: 'Trip Difficulty, Pacing & Physical Preparation',
      contentHtml: `<p>Prepare with regular brisk walks, stair climbing, or weekend hikes carrying a light daypack. Your guide sets a steady, conversational pace tailored to group comfort and trail conditions.</p>`
    },
    {
      id: 'altitude',
      title: `Altitude & Acclimatisation (Up to ${maxM})`,
      contentHtml: `<p>Scheduled acclimatisation stops and gradual elevation gain allow your body to adapt naturally. Hydrate regularly, eat warm meals, and report headaches or fatigue to your guide promptly.</p>`
    },
    {
      id: 'accommodation',
      title: 'Hotels in Kathmandu & Route Accommodation',
      contentHtml: `<p>Kathmandu stays are in comfortable twin-share 3-star heritage/boutique hotels with private bathrooms. Along the mountain stages, stays are in clean locally run teahouses or guesthouses.</p>`
    },
    {
      id: 'meals',
      title: 'Daily Meals, Drinking Water & Dietary Care',
      contentHtml: `<p>Freshly prepared breakfast, lunch, and dinner include Dal Bhat, noodles, soups, pasta, pancakes, and seasonal vegetables. Vegetarian, vegan, and allergy preferences are happily accommodated.</p>`
    },
    {
      id: 'guide-porters',
      title: 'Licensed Guides, Porters & Luggage Allowance',
      contentHtml: `<p>Your trip is led by a government-licensed English-speaking guide trained in altitude first aid. Complimentary 80L duffel bags are provided when porters are included (up to ~12–15 kg luggage per traveller).</p>`
    },
    {
      id: 'permits',
      title: 'Permits, Documentation & Entry Requirements',
      contentHtml: `<p>All national park fees, conservation permits, and restricted area documentation listed in the itinerary are arranged beforehand in Kathmandu—simply bring your passport and 4 passport photographs.</p>`
    },
    {
      id: 'insurance',
      title: 'Travel Insurance & 24/7 Emergency Support',
      contentHtml: `<p>Comprehensive travel insurance covering medical expenses and helicopter evacuation up to ${pkg.maxAltitudeM ? `${pkg.maxAltitudeM.toLocaleString()} m` : 'the trip max altitude'} is mandatory prior to departure.</p>`
    },
    {
      id: 'booking-payment',
      title: 'Flexible Booking, Deposit & Free Amendments',
      contentHtml: `<p>Lock in your dates with a straightforward trip confirmation. You can adjust departure dates or customize days in Kathmandu at any time before permit issuance with no hidden fees.</p>`
    }
  ];
}

function parseAltitudeMetersFromString(val) {
  const num = parseInt(String(val || '').replace(/,/g, ''), 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function resolveItineraryDayAltitudes(pkg, itineraryDays) {
  const days = Array.isArray(itineraryDays) ? itineraryDays : [];
  const peakM = Math.max(1400, Number(pkg && pkg.maxAltitudeM) || 2500);
  const baseM = Math.min(1400, peakM);
  const explicitVals = days.map((d) => Number(d && d.altitudeM)).filter((v) => v > 0);
  const hasVariedExplicitAlt = explicitVals.length > 0 && (
    new Set(explicitVals).size > 1 || Math.max(...explicitVals) >= peakM
  );
  const n = days.length;
  return days.map((d, idx) => {
    const explicit = Number(d && d.altitudeM);
    if (hasVariedExplicitAlt && explicit > 0) return explicit;
    if (n < 3 || peakM <= baseM) return explicit > 0 ? explicit : baseM;
    const peakIdx = Math.floor(n / 2);
    if (idx === 0 || idx === n - 1) return baseM;
    if (idx === peakIdx) return peakM;
    const ratio = idx < peakIdx
      ? idx / peakIdx
      : (n - 1 - idx) / Math.max(1, n - 1 - peakIdx);
    return Math.round((baseM + (peakM - baseM) * ratio) / 10) * 10;
  });
}

function buildAltitudeRuntimeData(pkg, itineraryDays) {
  const altObj = (pkg.altitudeProfileJson && typeof pkg.altitudeProfileJson === 'object') ? pkg.altitudeProfileJson : {};
  let points = Array.isArray(altObj.points) ? altObj.points.filter((p) => p && Number.isFinite(Number(p.altitudeM))) : [];
  if (points.length === 0 && Array.isArray(altObj.overnightTable) && altObj.overnightTable.length > 0) {
    points = altObj.overnightTable
      .map((r, idx) => {
        const m = parseAltitudeMetersFromString(r.altitude);
        return m ? {
          day: r.day || `Day ${idx + 1}`,
          spot: String(r.stop || 'Camp').slice(0, 28),
          altitudeM: m,
          altitudeFt: Math.round(m * 3.28084)
        } : null;
      })
      .filter(Boolean);
  }
  if (points.length === 0 && itineraryDays.length > 0) {
    const resolvedAlts = resolveItineraryDayAltitudes(pkg, itineraryDays);
    points = itineraryDays.map((d, idx) => {
      const altM = resolvedAlts[idx] || 1400;
      return {
        day: `Day ${d.dayNumber}`,
        spot: cleanDayTitle(d.title).slice(0, 28),
        altitudeM: altM,
        altitudeFt: Math.round(altM * 3.28084)
      };
    });
  }
  if (points.length === 1) {
    const only = points[0];
    const peakM = Math.max(Number(pkg.maxAltitudeM || 0), Number(only.altitudeM) || 1400);
    const totalDays = Math.max(1, Number(pkg.durationDays) || 1);
    const startM = Number(only.altitudeM) || 1400;
    const midDayLabel = totalDays > 2 ? `Day ${Math.ceil(totalDays / 2)}` : (totalDays === 2 ? 'Day 2' : 'High Point');
    const endDayLabel = totalDays > 1 ? `Day ${totalDays}` : 'Finish';
    points = [
      only,
      {
        day: midDayLabel,
        spot: peakM > startM ? `${cleanDayTitle(pkg.title).slice(0, 20)} High Point` : 'Route Highlight',
        altitudeM: peakM,
        altitudeFt: Math.round(peakM * 3.28084)
      },
      {
        day: endDayLabel,
        spot: 'Return / Departure',
        altitudeM: startM,
        altitudeFt: Math.round(startM * 3.28084)
      }
    ];
  }
  if (points.length === 0) {
    const maxM = pkg.maxAltitudeM || 2500;
    const totalDays = Math.max(1, Number(pkg.durationDays) || 3);
    points = [
      { day: 'Day 1', spot: 'Arrival', altitudeM: Math.min(1400, maxM), altitudeFt: Math.round(Math.min(1400, maxM) * 3.28084) },
      { day: totalDays > 2 ? `Day ${Math.ceil(totalDays / 2)}` : 'High Point', spot: cleanDayTitle(pkg.title).slice(0, 24), altitudeM: maxM, altitudeFt: Math.round(maxM * 3.28084) },
      { day: totalDays > 1 ? `Day ${totalDays}` : 'Return', spot: 'Departure', altitudeM: Math.min(1400, maxM), altitudeFt: Math.round(Math.min(1400, maxM) * 3.28084) }
    ];
  }
  return {
    name: `${pkg.title} (${pkg.durationDays} ${pkg.durationDays === 1 ? 'Day' : 'Days'})`,
    points
  };
}

function buildWeatherRuntimeData(pkg, itineraryDays) {
  const wObj = (pkg.weatherProfileJson && typeof pkg.weatherProfileJson === 'object') ? pkg.weatherProfileJson : {};
  const hasCustomDaily = Array.isArray(wObj.baseDailyData) && wObj.baseDailyData.length > 0;
  const hasCustomMonths = Array.isArray(wObj.monthData) && wObj.monthData.length === 12;

  const days = itineraryDays.length > 0
    ? (() => {
        const resolvedAlts = resolveItineraryDayAltitudes(pkg, itineraryDays);
        return itineraryDays.map((d, idx) => ({
          dayNumber: d.dayNumber,
          altitudeM: resolvedAlts[idx] || 1400
        }));
      })()
    : Array.from({ length: Math.min(pkg.durationDays || 5, 14) }, (_, idx) => ({
        dayNumber: idx + 1,
        altitudeM: pkg.maxAltitudeM && idx === Math.floor((pkg.durationDays || 5) / 2) ? pkg.maxAltitudeM : 1400
      }));

  const baseDailyData = hasCustomDaily
    ? wObj.baseDailyData.map((d, idx) => ({
        label: String(d.label || `Day ${idx + 1}`).trim(),
        min: Number.isFinite(Number(d.min)) ? Number(d.min) : 0,
        max: Number.isFinite(Number(d.max)) ? Number(d.max) : 15
      }))
    : days.map((d) => {
        const alt = d.altitudeM || 1400;
        const cooling = Math.round(Math.max(0, alt - 1400) / 1000 * 6);
        const min = Math.max(-14, 10 - cooling);
        const max = Math.max(-2, 23 - cooling);
        return {
          label: `Day ${d.dayNumber} (${alt.toLocaleString()} m)`,
          min,
          max
        };
      });

  const monthData = hasCustomMonths
    ? wObj.monthData.map((m) => ({
        name: m.name || m.month || 'Month',
        min: Number.isFinite(Number(m.min)) ? Number(m.min) : 0,
        max: Number.isFinite(Number(m.max)) ? Number(m.max) : 15
      }))
    : [
        { name: 'January', min: -2, max: 14 },
        { name: 'February', min: 0, max: 16 },
        { name: 'March', min: 4, max: 20 },
        { name: 'April', min: 8, max: 23 },
        { name: 'May', min: 11, max: 25 },
        { name: 'June', min: 14, max: 26 },
        { name: 'July', min: 15, max: 25 },
        { name: 'August', min: 15, max: 25 },
        { name: 'September', min: 13, max: 24 },
        { name: 'October', min: 8, max: 22 },
        { name: 'November', min: 3, max: 18 },
        { name: 'December', min: -1, max: 15 }
      ];

  return {
    ...wObj,
    regionTitle: wObj.regionTitle || (pkg.destination && pkg.destination.name) || `${pkg.title} Route Climate`,
    baseDailyData,
    monthData
  };
}

function buildDefaultDepartures(priceNum, durationDays = 10) {
  const days = Math.max(1, Number(durationDays || 10));
  const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const seeds = [
    { month: 'AUG', day: '05', sMonth: 7, sDay: 5, status: 'AVAILABLE' },
    { month: 'AUG', day: '09', sMonth: 7, sDay: 9, status: 'AVAILABLE' },
    { month: 'AUG', day: '13', sMonth: 7, sDay: 13, status: 'AVAILABLE' },
    { month: 'AUG', day: '17', sMonth: 7, sDay: 17, status: 'AVAILABLE' },
    { month: 'AUG', day: '21', sMonth: 7, sDay: 21, status: 'AVAILABLE' },
    { month: 'AUG', day: '24', sMonth: 7, sDay: 24, status: 'AVAILABLE' },
    { month: 'SEP', day: '02', sMonth: 8, sDay: 2, status: 'GUARANTEED' },
    { month: 'SEP', day: '10', sMonth: 8, sDay: 10, status: 'AVAILABLE' },
    { month: 'OCT', day: '04', sMonth: 9, sDay: 4, status: 'GUARANTEED' },
    { month: 'OCT', day: '15', sMonth: 9, sDay: 15, status: 'AVAILABLE' },
    { month: 'NOV', day: '02', sMonth: 10, sDay: 2, status: 'AVAILABLE' },
    { month: 'DEC', day: '01', sMonth: 11, sDay: 1, status: 'AVAILABLE' }
  ];
  const priceText = `$${priceNum.toLocaleString()} pp`;
  return seeds.map((sd) => {
    const endDt = new Date(2026, sd.sMonth, sd.sDay + Math.max(0, days - 1));
    const title = `${mNames[sd.sMonth]} ${sd.sDay} – ${mNames[endDt.getMonth()]} ${endDt.getDate()}, ${endDt.getFullYear()}`;
    return { month: sd.month, day: sd.day, title, status: sd.status, price: priceText };
  });
}

function buildInqModalHtml(_fullDisplayTitle, _whatsappDigits, _recommendedPackages) {
  return `<div id="inquiry-modal" class="modal-overlay" style="display: none;"></div>`;
}

/**
 * Renders a complete Everest Base Camp Gold-Standard Trek/Tour HTML page from a Prisma Package record
 * obeying all 19 AGENTS.md structural, SEO, JS-hook, and CSS-class rules.
 */
function renderCanonicalPackageHtml(pkg, siteSetting) {
  const prefix = '../../';
  const routeFolder = pkg.type === 'TOUR' ? 'tour' : 'trek';
  const dayLabel = `${pkg.durationDays} ${pkg.durationDays === 1 ? 'Day' : 'Days'}`;
  const fullDisplayTitle = `${pkg.title} — ${dayLabel}`;
  const rawCanonical = pkg.seo && pkg.seo.canonicalUrl ? String(pkg.seo.canonicalUrl).trim() : '';
  const canonicalUrl = /^https?:\/\/.+/i.test(rawCanonical)
    ? rawCanonical
    : `https://www.nepaluniquetreks.com/${routeFolder}/${pkg.slug}/`;
  const metaTitle = (pkg.seo && pkg.seo.metaTitle) || `${pkg.title} — ${dayLabel} — Nepal Unique Treks`;
  const metaDesc = (pkg.seo && pkg.seo.metaDescription) || pkg.heroSummary || `${pkg.title} (${dayLabel}) with Nepal Unique Treks.`;
  const priceNum = Number(pkg.startingPriceUsd || 995);
  const whatsappDigits = (siteSetting && siteSetting.whatsappNumber) || '9779851023285';
  const phoneDisplay = (siteSetting && siteSetting.primaryPhone) || '+9779851023285';
  const waPrefill = encodeURIComponent(`Hello Nepal Unique Treks, I would like to inquire about ${fullDisplayTitle} starting from USD ${priceNum}.`);

  const FALLBACK_HERO_GALLERY = [
    'images/hero-himalayas.jpg',
    'images/gallery-peak.jpg',
    'images/gallery-pass.jpg',
    'images/gallery-lake.jpg',
    'images/gallery-teahouse.jpg'
  ];
  const galleries = Array.isArray(pkg.galleries) ? pkg.galleries : [];
  const findGal = (slot, fallbackIdx) => (
    galleries.find((g) => g.slot === slot)
    || (galleries[fallbackIdx] && galleries[fallbackIdx].slot !== 'GALLERY' ? galleries[fallbackIdx] : null)
  );
  const resolveGalImg = (gal, fallbackIdx = 0) => {
    const raw = gal && gal.media ? (gal.media.legacyLocalPath || gal.media.secureUrl) : '';
    const fallbackPath = FALLBACK_HERO_GALLERY[fallbackIdx % FALLBACK_HERO_GALLERY.length];
    return raw ? toRelMedia(raw, prefix) : `${prefix}${fallbackPath}`;
  };
  const mainGal = findGal('HERO_MAIN', 0);
  const heroImgs = [
    { src: resolveGalImg(mainGal, 0), alt: (mainGal && (mainGal.caption || mainGal.media?.altText)) || `${pkg.title} Panoramic View` },
    ...(['HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4'].map((slot, i) => {
      const g = findGal(slot, i + 1);
      return {
        src: resolveGalImg(g, i + 1),
        alt: (g && (g.caption || g.media?.altText)) || `${pkg.title} Trail Highlight ${i + 1}`
      };
    }))
  ];
  const heroRawUrlSet = new Set([
    mainGal && mainGal.media ? (mainGal.media.legacyLocalPath || mainGal.media.secureUrl) : '',
    ...['HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4'].map((slot, i) => {
      const g = findGal(slot, i + 1);
      return g && g.media ? (g.media.legacyLocalPath || g.media.secureUrl) : '';
    })
  ].filter(Boolean));
  const heroSlotNames = new Set(['HERO_MAIN', 'HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4']);
  const extraGalleryImgs = galleries
    .filter((g) => g && g.media && (g.slot === 'GALLERY' || !heroSlotNames.has(g.slot)))
    .filter((g) => {
      const raw = g.media.legacyLocalPath || g.media.secureUrl || '';
      return raw && !heroRawUrlSet.has(raw);
    })
    .map((g, idx) => ({
      src: resolveGalImg(g),
      alt: (g.caption || g.media?.altText) || `${pkg.title} Gallery Photo ${idx + 1}`
    }));

  const mainRawImg = mainGal && mainGal.media ? (mainGal.media.legacyLocalPath || mainGal.media.secureUrl) : 'images/hero-himalayas.jpg';
  const ogImage = mainRawImg.startsWith('http')
    ? mainRawImg
    : `https://www.nepaluniquetreks.com/${mainRawImg.replace(/^\/+/, '')}`;

  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : {};
  const itineraryDays = Array.isArray(pkg.itineraryDays) ? pkg.itineraryDays : [];
  const highlights = Array.isArray(pkg.highlightsJson) && pkg.highlightsJson.length > 0
    ? pkg.highlightsJson
    : [`Guided ${pkg.durationDays}-day Himalayan journey led by certified Sherpa professionals.`];

  const rawTripFacts = Array.isArray(pkg.tripFactsJson) ? pkg.tripFactsJson : [];
  const defaultFacts = buildDefaultTripFacts(pkg, dayLabel);
  const tripFacts = rawTripFacts.length >= 4
    ? rawTripFacts
    : (rawTripFacts.length > 0 ? [...rawTripFacts, ...defaultFacts.slice(rawTripFacts.length)] : defaultFacts);
  const spotlightFacts = tripFacts.slice(0, 4);
  const gridFacts = tripFacts.slice(4);
  const heroTileCaptions = Array.isArray(tagsMeta.heroTileCaptions) ? tagsMeta.heroTileCaptions : [];
  const defaultTileSubs = [
    `${(pkg.destination && pkg.destination.name) || 'Nepal'}${pkg.maxAltitudeM ? ` • ${Number(pkg.maxAltitudeM).toLocaleString()}m` : ''}`,
    (pkg.destination && pkg.destination.name) || 'Himalayas',
    (pkg.destination && pkg.destination.name) || 'Himalayas',
    (pkg.destination && pkg.destination.name) || 'Himalayas',
    (pkg.destination && pkg.destination.name) || 'Himalayas'
  ];
  const defaultTileTitles = [
    `${pkg.title} Panorama`,
    'Scenic Trail & Valley Approach',
    'Mountain Lodges & Hospitality',
    'Alpenglow & Himalayan Horizons',
    'Alpine Passes & Ridges'
  ];
  const allModalPhotos = [
    ...heroImgs.map((img, i) => ({
      src: img.src,
      alt: img.alt,
      title: (heroTileCaptions[i] && heroTileCaptions[i].title) || img.alt || defaultTileTitles[i],
      sub: (heroTileCaptions[i] && heroTileCaptions[i].sub) || defaultTileSubs[i],
      category: i === 0 || i === 3 ? 'peaks' : (i === 1 || i === 4 ? 'trails' : 'experience'),
      categoryLabel: i === 0 || i === 3 ? 'Peaks & Panoramas' : (i === 1 || i === 4 ? 'Trails & Landscapes' : 'Camp & Culture')
    })),
    ...extraGalleryImgs.map((img, i) => ({
      src: img.src,
      alt: img.alt,
      title: img.alt || `${pkg.title} Photo ${i + 6}`,
      sub: (pkg.destination && pkg.destination.name) || 'Himalayas',
      category: i % 3 === 0 ? 'peaks' : (i % 3 === 1 ? 'trails' : 'experience'),
      categoryLabel: i % 3 === 0 ? 'Peaks & Panoramas' : (i % 3 === 1 ? 'Trails & Landscapes' : 'Camp & Culture')
    }))
  ];
  const heroMoreText = String(tagsMeta.heroMoreText || '').trim();
  const sectionHeadings = (tagsMeta.sectionHeadings && typeof tagsMeta.sectionHeadings === 'object') ? tagsMeta.sectionHeadings : {};

  const whyBookCards = Array.isArray(tagsMeta.whyBookCards) && tagsMeta.whyBookCards.length > 0
    ? tagsMeta.whyBookCards
    : [
        { title: 'Trip Briefing & Gear Check', desc: 'Before departing Kathmandu, our guides review every itinerary detail, inspect gear, and help arrange any final supplies.' },
        { title: 'Certified Guide & Support Crew', desc: 'Licensed English-speaking local guide trained in high-altitude safety, first aid, and regional culture.' },
        { title: 'Complimentary Expedition Gear', desc: '4-season sleeping bag, warm down jacket, and waterproof duffel bag provided for high-altitude comfort.' },
        { title: '24/7 Local Coordination', desc: 'Direct Kathmandu office monitoring for weather updates, transport changes, and personalized group flexibility.' }
      ];
  const whyBookIcons = [
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  ];

  const inclusions = Array.isArray(pkg.inclusionsJson) ? pkg.inclusionsJson : [];
  const exclusions = Array.isArray(pkg.exclusionsJson) ? pkg.exclusionsJson : [];
  const pricing = (pkg.groupPricingJson && !Array.isArray(pkg.groupPricingJson)) ? pkg.groupPricingJson : {};
  const sidebarTiers = Array.isArray(pricing.sidebarTiers) && pricing.sidebarTiers.length > 0
    ? pricing.sidebarTiers
    : [
        { label: '1 person (Solo Traveller)', price: `USD ${Math.round(priceNum * 1.15).toLocaleString()} / person` },
        { label: '2–4 people', price: `USD ${priceNum.toLocaleString()} / person` },
        { label: '5–9 people', price: `USD ${Math.round(priceNum * 0.92).toLocaleString()} / person (Best Rate)` },
        { label: '10+ people', price: 'Request a quote' }
      ];
  const sidebarBullets = Array.isArray(pricing.sidebarBullets) && pricing.sidebarBullets.length > 0
    ? pricing.sidebarBullets
    : [
        'Trip Leading by well trained Team',
        'Hassle-Free & Instant Booking',
        '100% Customers Satisfaction',
        'Reasonable Price & Best Service',
        'No Hidden Cost & Secure Payment'
      ];
  const rawDepartures = Array.isArray(pkg.departureDatesJson) ? pkg.departureDatesJson : [];
  const departures = (rawDepartures.length > 0 ? rawDepartures : buildDefaultDepartures(priceNum, pkg.durationDays)).map((dep) => {
    const titleStr = String(dep.title || '');
    const mMatch = titleStr.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})\b/i);
    const inferredMonth = mMatch ? mMatch[1].toUpperCase().slice(0, 3) : 'SEP';
    const inferredDay = mMatch ? mMatch[2].padStart(2, '0') : '05';
    const month = String(dep.month || '').trim().toUpperCase().slice(0, 3) || inferredMonth;
    const day = String(dep.day || '').trim().padStart(2, '0') || inferredDay;
    return { ...dep, month, day };
  });
  const depMonths = Array.from(new Set(departures.map((d) => d.month)));
  const firstMonth = depMonths[0] || 'SEP';
  const depYears = new Set();
  departures.forEach((d) => {
    const yMatches = String(d.title || '').match(/\b(20\d{2})\b/g);
    if (yMatches) yMatches.forEach((y) => depYears.add(Number(y)));
  });
  const sortedDepYears = Array.from(depYears).sort((a, b) => a - b);
  const yearBadgeLabel = sortedDepYears.length === 0
    ? `${new Date().getFullYear()}–${new Date().getFullYear() + 1}`
    : (sortedDepYears.length === 1 ? String(sortedDepYears[0]) : `${sortedDepYears[0]}–${sortedDepYears[sortedDepYears.length - 1]}`);
  const monthCounts = {};
  const monthTotals = {};
  departures.forEach((d) => { monthTotals[d.month] = (monthTotals[d.month] || 0) + 1; });
  const hasExtraDates = Object.values(monthTotals).some((c) => c > 5);

  const packing = (pkg.packingListJson && typeof pkg.packingListJson === 'object' && !Array.isArray(pkg.packingListJson))
    ? pkg.packingListJson
    : { intro: '', bannerTitle: '', bannerDesc: '', concludingNote: '', categories: [] };
  const rawPackingCats = Array.isArray(packing.categories) && packing.categories.length > 0
    ? packing.categories
    : buildDefaultPackingCategories(pkg.type === 'TOUR');
  const packingCats = rawPackingCats.map((cat, idx) => {
    const fallbackIcons = [
      { bg: '#FFF7ED', color: '#EA580C' },
      { bg: '#EFF6FF', color: '#1D4ED8' },
      { bg: '#F5F3FF', color: '#7C3AED' },
      { bg: '#ECFDF5', color: '#059669' },
      { bg: '#FEF3C7', color: '#D97706' },
      { bg: '#FFF1F2', color: '#E11D48' }
    ];
    const fb = fallbackIcons[idx % fallbackIcons.length];
    return {
      ...cat,
      slug: slugifyCat(cat.title),
      tabSvg: buildPackingCategorySvg(cat.title, 15),
      badgeSvg: buildPackingCategorySvg(cat.title, 20),
      bg: cat.bg || fb.bg,
      color: cat.color || fb.color,
      items: Array.isArray(cat.items) ? cat.items : []
    };
  });
  const totalPackingItems = packingCats.reduce((acc, c) => acc + c.items.length, 0);

  const readBefore = (pkg.readBeforeBookJson && typeof pkg.readBeforeBookJson === 'object' && !Array.isArray(pkg.readBeforeBookJson))
    ? pkg.readBeforeBookJson
    : { title: `Read Before You Book`, subtitle: '', secondarySubtitle: '', items: Array.isArray(pkg.readBeforeBookJson) ? pkg.readBeforeBookJson : [] };
  const detailTopics = Array.isArray(readBefore.items) && readBefore.items.length > 0
    ? readBefore.items
    : buildDefaultDetailTopics(pkg);

  const altObj = (pkg.altitudeProfileJson && typeof pkg.altitudeProfileJson === 'object') ? pkg.altitudeProfileJson : {};
  const resolvedDayAlts = resolveItineraryDayAltitudes(pkg, itineraryDays);
  let overnightTable = Array.isArray(altObj.overnightTable) && altObj.overnightTable.length > 0
    ? altObj.overnightTable
    : (itineraryDays.length >= 2
      ? itineraryDays.map((d, idx) => ({ day: `Day ${d.dayNumber}`, stop: cleanDayTitle(d.title), altitude: `${(resolvedDayAlts[idx] || 1400).toLocaleString()} m` }))
      : []);
  if (overnightTable.length === 0) {
    const day1 = itineraryDays[0];
    const baseAlt = (day1 && day1.altitudeM) ? day1.altitudeM : Math.min(1400, Number(pkg.maxAltitudeM || 1400));
    const peakAlt = Math.max(baseAlt, Number(pkg.maxAltitudeM || 2500));
    const totalDays = Math.max(1, Number(pkg.durationDays) || 3);
    overnightTable = [
      { day: 'Day 1', stop: day1 ? cleanDayTitle(day1.title) : 'Arrival & Briefing', altitude: `${baseAlt.toLocaleString()} m` },
      { day: totalDays > 2 ? `Day ${Math.ceil(totalDays / 2)}` : 'High Point', stop: `${pkg.title} High Point`, altitude: `${peakAlt.toLocaleString()} m` },
      { day: totalDays > 1 ? `Day ${totalDays}` : 'Return', stop: 'Return / Departure', altitude: `${baseAlt.toLocaleString()} m` }
    ];
  }
  const weatherObj = (pkg.weatherProfileJson && typeof pkg.weatherProfileJson === 'object') ? pkg.weatherProfileJson : {};

  const routeMapUrl = (pkg.routeMapMedia && (pkg.routeMapMedia.legacyLocalPath || pkg.routeMapMedia.secureUrl))
    || (tagsMeta.routeMap && tagsMeta.routeMap.imageUrl) || '';

  const expertCta = tagsMeta.expertCta || {};
  const bookingBanner = tagsMeta.bookingBanner || {};
  const bottomCta = tagsMeta.bottomCta || {};
  const sidebarBadge = tagsMeta.sidebarBadge || 'BEST SELLER';

  const faqs = Array.isArray(pkg.faqs) ? pkg.faqs : [];
  const faqCatMeta = Array.isArray(tagsMeta.faqCategories) && tagsMeta.faqCategories.length > 0 ? tagsMeta.faqCategories : FAQ_CAT_DEFAULTS;
  const recommendations = Array.isArray(pkg.recommendations) && pkg.recommendations.length > 0
    ? pkg.recommendations
    : (Array.isArray(pkg._fallbackRecommendations) ? pkg._fallbackRecommendations : []);
  const recPackagesList = recommendations.map((r) => r.recommendedPackage || r).filter(Boolean).slice(0, 4);

  const chartKey = pkg.trekKey || pkg.slug;
  const altRuntime = buildAltitudeRuntimeData(pkg, itineraryDays);
  const weatherRuntime = buildWeatherRuntimeData(pkg, itineraryDays);
  const tripChartPayload = {
    key: chartKey,
    name: altRuntime.name,
    weatherTitle: (weatherObj.weatherTitle && String(weatherObj.weatherTitle).trim()) || `${pkg.title} Seasonal Averages`,
    points: altRuntime.points,
    weatherPoints: weatherRuntime.baseDailyData,
    monthData: weatherRuntime.monthData
  };
  const routeBadgeImg = heroImgs[0].src;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristTrip',
        '@id': `${canonicalUrl}#trip`,
        name: fullDisplayTitle,
        description: metaDesc,
        touristType: ['Hikers', 'Trekking Enthusiasts'],
        subTrip: itineraryDays.map((d) => ({
          '@type': 'TouristTrip',
          name: `Day ${d.dayNumber}: ${cleanDayTitle(d.title)}`
        })),
        offers: {
          '@type': 'Offer',
          price: String(priceNum),
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: canonicalUrl
        }
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.nepaluniquetreks.com/' },
          { '@type': 'ListItem', position: 2, name: pkg.title, item: canonicalUrl }
        ]
      }
    ]
  };

  if (faqs.length > 0) {
    jsonLd['@graph'].push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: stripTags(f.answerHtml)
        }
      }))
    });
  }

  const STAR_GOLD_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" style="display:inline-block; vertical-align:middle;" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const EBC_SPARKLE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>';
  const EBC_CHECK_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const EBC_EXCL_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  const EXPAND_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
  const regionDisplayName = (pkg.destination && pkg.destination.name) || 'Nepal Himalayas';
  const groupDiscountLabel = tagsMeta.groupDiscountLabel || 'WE OFFER GROUP DISCOUNT';
  const bookingTrustItems = Array.isArray(tagsMeta.bookingTrustItems) && tagsMeta.bookingTrustItems.length > 0
    ? tagsMeta.bookingTrustItems.slice(0, 3)
    : ['100% Guaranteed Departures', '2–4 Hr Response Time', 'Licensed Local Nepal Guides'];
  const pageReviews = Array.isArray(tagsMeta.pageReviews) && tagsMeta.pageReviews.length > 0
    ? tagsMeta.pageReviews
    : [
        {
          name: 'Madeline Thomson',
          country: 'Australia',
          date: 'June 2026',
          badge: 'Verified Expedition',
          title: `Unforgettable ${pkg.title} journey — seamless safety & hospitality`,
          tripTitle: fullDisplayTitle,
          body: 'Our experience with Nepal Unique Treks went beyond every expectation. From airport pickup in Kathmandu to every mountain stop, Dil and the team kept us comfortable, well-acclimatised, and well-fed throughout the journey.',
          guideName: 'Dil Gurung',
          votes: 15
        },
        {
          name: 'Brenna Shaw',
          country: 'United States',
          date: 'May 2026',
          badge: 'Verified Expedition',
          title: '5-star planning, knowledgeable guides & zero hidden costs',
          tripTitle: fullDisplayTitle,
          body: 'Absolute 5-star planning from start to finish. Daily safety checks, clean accommodation arrangements, and zero hidden costs. Highly recommend booking directly with Nepal Unique Treks!',
          guideName: 'Dil Gurung',
          votes: 22
        }
      ];
  const reviewAvatarGrads = [
    'linear-gradient(135deg, #10271F, #22845F)',
    'linear-gradient(135deg, #047857, #10B981)',
    'linear-gradient(135deg, #1E1B4B, #4338CA)',
    'linear-gradient(135deg, #1E3A8A, #3B82F6)'
  ];
  const faqGroups = Array.isArray(tagsMeta.faqGroups) && tagsMeta.faqGroups.length > 0
    ? tagsMeta.faqGroups
        .map((g, gi) => ({
          domKey: slugifyCat(g.key || g.label || `cat-${gi + 1}`),
          label: g.label || `Category ${gi + 1}`,
          enumKey: g.enumKey || 'GENERAL',
          items: Array.isArray(g.items) ? g.items.filter((it) => it && it.question && it.answerHtml) : []
        }))
        .filter((g) => g.items.length > 0)
    : [];
  const effectiveFaqCats = faqGroups.length > 0
    ? faqGroups
    : faqCatMeta.map((cat, idx) => {
        const catFaqs = faqs.filter((f) => f.category === cat.enumKey);
        const defaultCatFaqs = [
          { question: `How do I book ${pkg.title}?`, answerHtml: '<p>Click Enquire Now or Book Now to confirm preferred dates and receive a full day-by-day proposal within 2–4 hours.</p>' },
          { question: 'What permits or gear are arranged?', answerHtml: '<p>All required travel/trekking permits listed in the package and complimentary expedition gear (down jacket, sleeping bag, duffel bag) are arranged in Kathmandu.</p>' }
        ];
        return {
          domKey: cat.domKey,
          label: cat.label,
          enumKey: cat.enumKey,
          items: catFaqs.length > 0 ? catFaqs : (idx === 0 ? defaultCatFaqs : [])
        };
      });

  return `<!DOCTYPE html>
<!-- cms-template: gold-standard-v2 -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(metaTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/png" href="${prefix}images/logo.png">
  <link rel="apple-touch-icon" href="${prefix}images/logo.png">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(metaTitle)}">
  <meta property="og:description" content="${escapeHtml(metaDesc)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(metaTitle)}">
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"></noscript>
  <link rel="preload" as="image" href="${escapeHtml(routeBadgeImg)}" fetchpriority="high">
  <link rel="stylesheet" href="${prefix}index.css?v=190">
  <style>
    .trek-sub-nav-btn.active {
      border-bottom-color: var(--color-copper-orange) !important;
    }
    .gear-section-title {
      border-left-color: var(--color-copper-orange) !important;
    }
  </style>
</head>
<body>
  <header class="main-header">
    <div class="container flex-between">
      <a href="${prefix}index.html" class="logo-brand" aria-label="Nepal Unique Treks">
        <img src="${prefix}images/logo.png" alt="Nepal Unique Treks" width="85" height="70" style="height: 70px; width: auto; object-fit: contain;" loading="eager" decoding="async" fetchpriority="high">
      </a>
      <nav>
        <ul class="nav-menu">
          <li class="nav-item-dropdown mega-nav-item">
            <div class="nav-link-row">
              <a href="${prefix}nepal-trekking-packages/" class="nav-link">All Treks <span class="nav-link-arrow-desktop">&#9662;</span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle All Treks submenu">&#9662;</button>
            </div>
            ${generateMobileAccordion(prefix)}
            ${generateMegaMenu(prefix)}
          </li>
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <a href="${prefix}nepal-tour-packages/" class="nav-link">Tours <span class="nav-link-arrow-desktop">&#9662;</span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Tours submenu">&#9662;</button>
            </div>
            ${generateTourDropdown(prefix)}
          </li>
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <a href="${prefix}nepal-travel-guide/" class="nav-link">Travel Guide <span class="nav-link-arrow-desktop">&#9662;</span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Travel Guide submenu">&#9662;</button>
            </div>
            <div class="nav-dropdown-menu">
              <a href="${prefix}nepal-travel-guide/" class="nav-dropdown-link">Nepal Travel Guide</a>
              <a href="${prefix}nepal-visa/" class="nav-dropdown-link">Nepal Visa</a>
              <a href="${prefix}equipment-checklist/" class="nav-dropdown-link">Equipment Checklist</a>
              <a href="${prefix}travel-insurance/" class="nav-dropdown-link">Travel Insurance</a>
              <a href="${prefix}recommended-medical-kit/" class="nav-dropdown-link">Recommended Medical Kit</a>
            </div>
          </li>
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <span class="nav-link">Company Info <span class="nav-link-arrow-desktop">&#9662;</span></span>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Company Info submenu">&#9662;</button>
            </div>
            <div class="nav-dropdown-menu">
              <a href="${prefix}about-us/" class="nav-dropdown-link">About Us</a>
              <a href="${prefix}team.html" class="nav-dropdown-link">Meet Our Team</a>
              <a href="${prefix}legal-documents.html" class="nav-dropdown-link">Legal Documents &amp; Licenses</a>
              <a href="${prefix}reviews.html" class="nav-dropdown-link">Reviews &amp; Testimonials</a>
              <a href="${prefix}custom-plan.html" class="nav-dropdown-link">Tailor-Made Trip Planner</a>
            </div>
          </li>
          <li><a href="${prefix}blog/" class="nav-link">Blog</a></li>
          <li><a href="${prefix}contact-us/" class="nav-link">Contact</a></li>
          <li class="mobile-nav-drawer-actions">
            <button type="button" class="btn btn-primary open-inquiry-btn mobile-drawer-cta" data-trek-title="${escapeHtml(fullDisplayTitle)}">Plan Custom Trip</button>
          </li>
        </ul>
      </nav>
      <div class="header-cta-desktop">
        <div class="currency-switcher">
          <button type="button" class="currency-switcher-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select currency">
            <span class="currency-switcher-label">USD ($)</span>
            <svg class="currency-switcher-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>
          <div class="currency-dropdown-menu" role="listbox" aria-label="Currency options">
            <button type="button" class="currency-option active" role="option" data-currency="USD" aria-selected="true">USD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="AUD" aria-selected="false">AUD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="EUR" aria-selected="false">EUR (€)</button>
            <button type="button" class="currency-option" role="option" data-currency="CHF" aria-selected="false">CHF (CHf)</button>
            <button type="button" class="currency-option" role="option" data-currency="GBP" aria-selected="false">GBP (£)</button>
            <button type="button" class="currency-option" role="option" data-currency="CAD" aria-selected="false">CAD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="SGD" aria-selected="false">SGD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="SEK" aria-selected="false">SEK (kr)</button>
            <button type="button" class="currency-option" role="option" data-currency="DKK" aria-selected="false">DKK (Kr.)</button>
            <button type="button" class="currency-option" role="option" data-currency="AED" aria-selected="false">AED (د.إ)</button>
          </div>
        </div>
        <button type="button" class="btn btn-primary open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}">Book Custom Trip</button>
      </div>
      <div class="mobile-header-actions">
        <div class="currency-switcher currency-switcher--mobile">
          <button type="button" class="currency-switcher-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select currency">
            <span class="currency-switcher-label">USD ($)</span>
            <svg class="currency-switcher-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>
          <div class="currency-dropdown-menu" role="listbox" aria-label="Currency options">
            <button type="button" class="currency-option active" role="option" data-currency="USD" aria-selected="true">USD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="AUD" aria-selected="false">AUD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="EUR" aria-selected="false">EUR (€)</button>
            <button type="button" class="currency-option" role="option" data-currency="CHF" aria-selected="false">CHF (CHf)</button>
            <button type="button" class="currency-option" role="option" data-currency="GBP" aria-selected="false">GBP (£)</button>
            <button type="button" class="currency-option" role="option" data-currency="CAD" aria-selected="false">CAD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="SGD" aria-selected="false">SGD ($)</button>
            <button type="button" class="currency-option" role="option" data-currency="SEK" aria-selected="false">SEK (kr)</button>
            <button type="button" class="currency-option" role="option" data-currency="DKK" aria-selected="false">DKK (Kr.)</button>
            <button type="button" class="currency-option" role="option" data-currency="AED" aria-selected="false">AED (د.إ)</button>
          </div>
        </div>
        <a href="https://wa.me/${escapeHtml(whatsappDigits)}?text=${waPrefill}" target="_blank" rel="noopener" class="mobile-quick-whatsapp" aria-label="Chat on WhatsApp">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
        </a>
        <button type="button" class="mobile-nav-toggle" aria-label="Toggle navigation" aria-expanded="false">
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
        </button>
      </div>
    </div>
  </header>

  <main>
    <article itemscope itemtype="https://schema.org/TouristTrip">
      <!-- Page Title Section (EBC Gold Standard) -->
      <section style="padding: 30px 0 10px 0; background: var(--color-neutral-50);">
        <div class="container">
          <h1 class="trek-hero-title" itemprop="name" style="font-size: clamp(2rem, 4vw, 2.8rem); margin-top: 6px; margin-bottom: 8px; color: var(--color-primary-navy);">${escapeHtml(pkg.title)}</h1>
          <p itemprop="description" style="font-size: 1.15rem; color: var(--color-neutral-600); line-height: 1.7; margin-top: 12px; margin-bottom: 0; max-width: 980px;">
            ${escapeHtml(pkg.heroSummary || metaDesc)}${heroMoreText ? `
            <span id="ebc-more-text" style="display: none;"> ${escapeHtml(heroMoreText)}</span>
            <button type="button" id="ebc-toggle-btn" style="background: none; border: none; color: #087F52; font-weight: 700; font-size: 1.05rem; cursor: pointer; padding: 0; margin-left: 6px; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;">
              Learn more <span style="font-size: 1.1rem; margin-left: 2px;">&rarr;</span>
            </button>` : ''}
          </p>${heroMoreText ? `
          <script>
            document.addEventListener('DOMContentLoaded', () => {
              const toggleBtn = document.getElementById('ebc-toggle-btn');
              const moreText = document.getElementById('ebc-more-text');
              if (toggleBtn && moreText) {
                toggleBtn.addEventListener('click', () => {
                  const isHidden = moreText.style.display === 'none';
                  moreText.style.display = isHidden ? 'inline' : 'none';
                  toggleBtn.innerHTML = isHidden ? 'Learn less <span style="font-size: 1.1rem; margin-left: 2px;">&#8593;</span>' : 'Learn more <span style="font-size: 1.1rem; margin-left: 2px;">&rarr;</span>';
                });
              }
            });
          </script>` : ''}
        </div>
      </section>

      <!-- Multi-Image Hero Bento Gallery (EBC Lightbox Triggers & Overlays) -->
      <div class="container" style="margin-bottom: 24px;">
        <div class="trek-gallery-collage" aria-label="${escapeHtml(pkg.title)} Photo Collage">
          <div class="trek-gallery-main" role="button" tabindex="0" data-gallery-index="0" aria-label="Open photo: ${escapeHtml(allModalPhotos[0].title)}">
            <img src="${escapeHtml(heroImgs[0].src)}" alt="${escapeHtml(heroImgs[0].alt)}" loading="eager" fetchpriority="high">
            <div class="trek-gallery-tile-overlay" aria-hidden="true">
              <span class="trek-gallery-tile-caption">
                ${escapeHtml(allModalPhotos[0].title)}
                <small>${escapeHtml(allModalPhotos[0].sub)}</small>
              </span>
              <span class="trek-gallery-tile-expand">${EXPAND_SVG}</span>
            </div>
          </div>
          ${heroImgs.slice(1, 5).map((img, i) => {
            const tilePhoto = allModalPhotos[i + 1] || { title: img.alt, sub: regionDisplayName };
            const posCls = i === 1 ? 'trek-gallery-sub-top-right' : (i === 3 ? 'trek-gallery-sub-bottom-right' : '');
            return `
            <div class="trek-gallery-sub ${posCls}" role="button" tabindex="0" data-gallery-index="${i + 1}" aria-label="Open photo: ${escapeHtml(tilePhoto.title)}">
              <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy">
              <div class="trek-gallery-tile-overlay" aria-hidden="true">
                <span class="trek-gallery-tile-caption">
                  ${escapeHtml(tilePhoto.title)}
                  <small>${escapeHtml(tilePhoto.sub)}</small>
                </span>
                <span class="trek-gallery-tile-expand">${EXPAND_SVG}</span>
              </div>
            </div>`;
          }).join('')}
          <button type="button" class="trek-gallery-see-all-btn" aria-haspopup="dialog" aria-controls="media-modal">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>See all photos</span>
            <span class="trek-gallery-see-all-count">${allModalPhotos.length}</span>
          </button>
        </div>
      </div>

      <!-- Key Trip Facts Grid (EBC 4 Spotlight + 12 Grid Architecture) -->
      <div class="container" style="margin-bottom: 24px;">
        <div class="abc-facts-card">
          <div class="abc-facts-header">
            <div class="abc-facts-heading-group">
              <div class="abc-facts-heading-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg>
              </div>
              <h2 class="abc-facts-title">Key Trip Facts</h2>
              <p class="abc-facts-subtitle">&bull; ${escapeHtml(pkg.title)}</p>
            </div>
          </div>

          <div class="abc-facts-spotlight">
            ${spotlightFacts.map((fact) => `
              <div class="abc-spotlight-tile">
                <div class="abc-spotlight-icon" aria-hidden="true">${buildTripFactIcon(fact.category)}</div>
                <div class="abc-fact-body">
                  <span class="abc-fact-label">${escapeHtml(fact.category)}</span>
                  <span class="abc-spotlight-value">${fact.altitudeM ? `<span data-altitude-m="${fact.altitudeM}">${escapeHtml(fact.value)}</span>` : escapeHtml(fact.value)}</span>
                  ${fact.subtitle ? `<span class="abc-fact-sub">${escapeHtml(fact.subtitle)}</span>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          ${gridFacts.length > 0 ? `
            <div class="abc-facts-grid">
              ${gridFacts.map((fact) => `
                <div class="abc-fact-tile">
                  <div class="abc-fact-icon" aria-hidden="true">${buildTripFactIcon(fact.category)}</div>
                  <div class="abc-fact-body">
                    <span class="abc-fact-label">${escapeHtml(fact.category)}</span>
                    <span class="abc-fact-value">${fact.altitudeM ? `<span data-altitude-m="${fact.altitudeM}">${escapeHtml(fact.value)}</span>` : escapeHtml(fact.value)}</span>
                    ${fact.subtitle ? `<span class="abc-fact-sub">${escapeHtml(fact.subtitle)}</span>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Sticky Scroll-Spy Sub-Navigation Bar (12 EBC Gold-Standard Tabs) -->
      <div class="trek-sub-nav">
        <div class="container">
          <div class="trek-sub-nav-list">
            <button type="button" class="trek-sub-nav-btn active" data-tab="overview">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>Overview
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="itinerary">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>Itinerary
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="includes">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>Includes &amp; Excludes
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="dates">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>Dates &amp; Availability
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="packing">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>Packing List
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="details">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>Trip Details
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="altitude">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>Altitude Profile
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="weather">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>Weather
            </button>
            ${routeMapUrl ? `
            <button type="button" class="trek-sub-nav-btn" data-tab="map">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/></svg>Map
            </button>` : ''}
            <button type="button" class="trek-sub-nav-btn" data-tab="booking">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>Booking
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="reviews">
              <svg class="icon-svg icon-sm icon-margin-right icon-svg-fill" style="fill: currentColor; stroke: none;" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>Reviews
            </button>
            <button type="button" class="trek-sub-nav-btn" data-tab="faqs">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><circle cx="12" cy="12" r="10"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>FAQs
            </button>
          </div>
        </div>
      </div>

      <!-- Main 2-Column Content Layout & Sticky Sidebar -->
      <section class="section-padding" style="padding-top: 10px;" data-trek-details-wrapper data-trek-key="${escapeHtml(pkg.trekKey)}">
        <div class="container trek-detail-layout" style="display: grid; grid-template-columns: 2.2fr 1fr; gap: 40px;">
          <div style="min-width: 0;">

            <!-- Section 1: Overview, Highlights & Why Book (EBC Emerald Showcase) -->
            <section id="section-overview" class="trek-detail-section">
              <div class="trip-overview-prose rte-overview-content" data-rte-overview>
                <h2>${escapeHtml(sectionHeadings.overviewTitle || `${pkg.title} Overview`)}</h2>
                ${pkg.overviewHtml || `<p>${escapeHtml(metaDesc)}</p>`}
              </div>

              ${expertCta && expertCta.title ? `
              <div class="trek-expert-cta-card">
                <div class="expert-cta-left">
                  <div class="expert-cta-badge-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#087F52" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                  </div>
                  <div class="expert-cta-text-group">
                    <h3 class="expert-cta-title">${escapeHtml(expertCta.title)}</h3>
                    <p class="expert-cta-subtitle">${escapeHtml(expertCta.subtitle || 'Chat with us — real Himalayan experts, not bots.')}</p>
                    <div class="expert-cta-status"><span class="status-dot"></span><span>${escapeHtml(expertCta.status || 'Replies within 2–4 hours')}</span></div>
                  </div>
                </div>
                <a href="https://wa.me/${escapeHtml(whatsappDigits)}?text=${waPrefill}" target="_blank" rel="noopener" class="expert-whatsapp-btn"><span>WhatsApp us</span></a>
              </div>` : ''}

              <div class="highlights-showcase">
                <div class="highlights-showcase-header">
                  <div class="highlights-showcase-title-wrap">
                    <div class="highlights-showcase-icon" aria-hidden="true">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    </div>
                    <div>
                      <h3 class="highlights-showcase-title">${escapeHtml(tagsMeta.highlightsTitle || `Key Highlights of ${pkg.title}`)}</h3>
                      <p class="highlights-showcase-subtitle">${escapeHtml(tagsMeta.highlightsSubtitle || `Signature Himalayan vistas, mountain heritage, and guided trail experiences across ${regionDisplayName}`)}</p>
                    </div>
                  </div>
                </div>
                <div class="highlight-card-grid">
                  ${highlights.map((h, hIdx) => {
                    let hTitle = '';
                    let hDesc = '';
                    if (typeof h === 'string') {
                      const colonIdx = h.indexOf(':');
                      if (colonIdx > 3 && colonIdx < 65) {
                        hTitle = h.slice(0, colonIdx).trim();
                        hDesc = h.slice(colonIdx + 1).trim();
                      } else {
                        hTitle = h;
                      }
                    } else if (h && typeof h === 'object') {
                      hTitle = String(h.title || h.text || '').trim();
                      hDesc = h.title && h.text ? String(h.text).trim() : '';
                    }
                    return `
                    <article class="highlight-luxury-card">
                      <div class="highlight-luxury-head">
                        <div class="highlight-luxury-icon" aria-hidden="true">${buildHighlightIconSvg(hIdx)}</div>
                        <h4 class="highlight-luxury-title">${escapeHtml(hTitle)}</h4>
                      </div>
                      ${hDesc ? `<p class="highlight-luxury-desc">${escapeHtml(hDesc)}</p>` : ''}
                    </article>`;
                  }).join('')}
                </div>
              </div>

              <div class="why-book-container">
                <div class="why-book-title-wrapper">
                  <h2 class="why-book-title">${escapeHtml(tagsMeta.whyBookTitle || `Why Book ${pkg.title} with Nepal Unique Treks?`)}</h2>
                </div>
                <p class="why-book-subtitle">
                  ${escapeHtml(tagsMeta.whyBookIntro || 'We prepare every traveller in Kathmandu and provide seamless mountain logistics from arrival to departure:')}
                </p>
                <div class="why-book-grid">
                  ${whyBookCards.map((c, idx) => `
                    <div class="why-book-card">
                      <div class="why-book-icon-box" aria-hidden="true">${whyBookIcons[idx % whyBookIcons.length]}</div>
                      <div class="why-book-card-content">
                        <h3 class="why-book-card-title">${escapeHtml(c.title)}</h3>
                        <p class="why-book-card-text">${escapeHtml(c.desc)}</p>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </section>

            <!-- Section 2: Day-by-Day Itinerary (EBC Emerald Header & Timeline Pins) -->
            <section id="section-itinerary" class="trek-detail-section">
              <div class="abc-itin-header">
                <div>
                  <h2 class="trek-section-title" style="margin: 0;">${escapeHtml(sectionHeadings.itineraryTitle || `${pkg.title} Itinerary: Day by Day`)}</h2>
                  <div class="abc-itin-title-accent" aria-hidden="true"></div>
                </div>
              </div>
              <p class="abc-itin-intro">${escapeHtml(tagsMeta.itineraryIntro || `${dayLabel} program for ${pkg.title}. Daily timings and sequences remain flexible according to weather, flight operations, and group pace.`)}</p>
              <div class="abc-itin-controls">
                <button type="button" id="toggle-all-itinerary" class="abc-itin-expand-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                  <span>Expand All</span>
                </button>
              </div>
              <div class="itinerary-timeline">
                ${itineraryDays.map((d, idx) => {
                  const titleText = cleanDayTitle(d.title);
                  const altM = Number(d.altitudeM || 0);
                  const altFt = altM ? Math.round(altM * 3.28084) : 0;
                  const rawSub = String(d.subtitle || '').trim();
                  const subText = altM
                    ? `Approx. <span data-altitude-m="${altM}">${altM.toLocaleString()} m / ${altFt.toLocaleString()} ft</span>`
                    : escapeHtml(rawSub || d.durationHours || 'Full trail schedule');
                  const metrics = [];
                  if (d.durationHours) {
                    metrics.push(`<div class="itinerary-metric-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span><strong>Duration:</strong> ${escapeHtml(d.durationHours)}</span></div>`);
                  }
                  if (d.distanceKm) {
                    metrics.push(`<div class="itinerary-metric-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg><span><strong>Distance:</strong> ${escapeHtml(d.distanceKm)}</span></div>`);
                  }
                  if (d.accommodation) {
                    metrics.push(`<div class="itinerary-metric-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span><strong>Accommodation:</strong> ${escapeHtml(d.accommodation)}</span></div>`);
                  }
                  return `
                    <div id="itin-day-${d.dayNumber}" class="itinerary-card${idx === 0 ? ' active' : ''}">
                      <div class="itinerary-header">
                        <div class="itinerary-header-left">
                          <h4 class="itinerary-day-title-new"><span class="day-label"><svg class="abc-itin-day-pin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>Day ${d.dayNumber}</span> ${escapeHtml(titleText)}</h4>
                          <p class="itinerary-day-subtitle-new">${subText}</p>
                        </div>
                        <div class="itinerary-header-right">
                          <div class="itinerary-toggle-btn-new" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                          </div>
                        </div>
                      </div>
                      <div class="itinerary-content"${idx === 0 ? ' style="max-height: 2000px;"' : ''}>
                        <div class="itinerary-content-inner">
                          ${metrics.length > 0 ? `<div class="itinerary-metrics-list">${metrics.join('')}</div>` : ''}
                          ${(d.meals || d.routeSummary) ? `
                            <div class="itinerary-meta-box">
                              ${d.meals ? `<div class="itinerary-meta-box-item"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg><span>Meals: ${escapeHtml(d.meals)}</span></div>` : ''}
                              ${d.routeSummary ? `<div class="itinerary-meta-box-item"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>Route: ${escapeHtml(d.routeSummary)}</span></div>` : ''}
                            </div>
                          ` : ''}
                          <div class="itinerary-description">${normalizeItineraryDescriptionHtml(d.descriptionHtml, prefix) || '<p>Guided trail stage with overnight arrangement.</p>'}</div>
                        </div>
                      </div>
                    </div>`;
                }).join('')}
              </div>
            </section>

            <!-- Section 3: Cost Includes & Excludes (EBC .abc-inc-panel Architecture) -->
            <section id="section-includes" class="trek-detail-section">
              <div class="abc-inc-header">
                <div class="abc-inc-header-main">
                  <h2 class="abc-inc-title">${escapeHtml(sectionHeadings.includesTitle || `What is Included & Excluded in ${pkg.title}`)}</h2>
                  <div class="abc-inc-title-accent"></div>
                </div>
              </div>
              <p class="abc-inc-intro">Transparency is fundamental to our Himalayan trekking ethos. We provide complete clarity on all inclusions, logistics, permits, and lodge standards so you know exactly what is arranged before departure.</p>

              <div class="abc-inc-stack">
                <div class="abc-inc-panel abc-inc-panel--included">
                  <div class="abc-inc-panel-head">
                    <div class="abc-inc-panel-head-left">
                      <div class="abc-inc-panel-icon" aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="16 9 10.5 14.5 8 12"/></svg>
                      </div>
                      <div>
                        <h3 class="abc-inc-panel-heading">What is Included</h3>
                        <p class="abc-inc-panel-sub">Stays, transport, trek meals, permits, gear &amp; mountain crew</p>
                      </div>
                    </div>
                  </div>
                  <ul class="abc-inc-grid">
                    ${(inclusions.length ? inclusions : [{ title: 'Experienced Guide Support', text: 'Licensed local guide and full Kathmandu trip coordination.' }]).map((item) => {
                      const titleStr = typeof item === 'string' ? item : item.title;
                      const descStr = typeof item === 'object' && item.text ? item.text : '';
                      return `
                      <li class="abc-inc-item${descStr ? '' : ' abc-inc-item--compact'}">
                        <span class="abc-inc-item-icon" aria-hidden="true">${EBC_CHECK_ICON}</span>
                        <div class="abc-inc-item-body">
                          <span class="abc-inc-item-title">${escapeHtml(titleStr)}</span>
                          ${descStr ? `<span class="abc-inc-item-desc">${escapeHtml(descStr)}</span>` : ''}
                        </div>
                      </li>`;
                    }).join('')}
                  </ul>
                </div>

                <div class="abc-inc-panel abc-inc-panel--excluded">
                  <div class="abc-inc-panel-head">
                    <div class="abc-inc-panel-head-left">
                      <div class="abc-inc-panel-icon" aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                      </div>
                      <div>
                        <h3 class="abc-inc-panel-heading">What is Not Included</h3>
                        <p class="abc-inc-panel-sub">International flights, visas, personal gear &amp; trail extras</p>
                      </div>
                    </div>
                  </div>
                  <ul class="abc-inc-grid">
                    ${(exclusions.length ? exclusions : [{ title: 'Personal Expenses & Insurance', text: 'International airfare, Nepal entry visa, travel insurance, and personal gratuities.' }]).map((item) => {
                      const titleStr = typeof item === 'string' ? item : item.title;
                      const descStr = typeof item === 'object' && item.text ? item.text : '';
                      return `
                      <li class="abc-inc-item abc-inc-item--excluded${descStr ? '' : ' abc-inc-item--compact'}">
                        <span class="abc-inc-item-icon" aria-hidden="true">${EBC_EXCL_ICON}</span>
                        <div class="abc-inc-item-body">
                          <span class="abc-inc-item-title">${escapeHtml(titleStr)}</span>
                          ${descStr ? `<span class="abc-inc-item-desc">${escapeHtml(descStr)}</span>` : ''}
                        </div>
                      </li>`;
                    }).join('')}
                  </ul>
                </div>
              </div>

              <div class="abc-inc-protection">
                <div class="abc-inc-protection-main">
                  <div class="abc-inc-protection-icon" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
                  </div>
                  <div class="abc-inc-protection-copy">
                    <h4 class="abc-inc-protection-title">${escapeHtml(tagsMeta.protectionTitle || '100% Financial Protection & Flexible Booking')}</h4>
                    <p class="abc-inc-protection-text">${escapeHtml(tagsMeta.protectionBody || 'Secure your preferred dates with a 20% deposit. Enjoy lifetime deposit flexibility and free date transfers up to 30 days before departure.')}</p>
                    <div class="abc-inc-protection-pills">
                      <span class="abc-inc-protection-pill">20% Deposit</span>
                      <span class="abc-inc-protection-pill">Lifetime Credit</span>
                      <span class="abc-inc-protection-pill">Free Date Transfers</span>
                    </div>
                  </div>
                </div>
                <a href="#section-booking" class="abc-inc-protection-cta">
                  Book With Confidence
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </a>
              </div>
            </section>

            <!-- Section 4: Dates & Availability (EBC Dual-Mode Interactive Calendar + Group Departures) -->
            <section id="section-dates" class="trek-detail-section">
              <div class="dates-section-header">
                <h2 class="trek-section-title" style="margin-bottom: 0;">${escapeHtml(sectionHeadings.datesTitle || 'Booking Dates & Availability')}</h2>
                <div class="dates-mode-toggle">
                  <button type="button" class="dates-mode-btn active" data-mode="group">Group Joining</button>
                  <button type="button" class="dates-mode-btn" data-mode="private">Private Date</button>
                </div>
              </div>
              <div class="dates-card-container">
                <div id="dates-group-view" class="dates-view-pane active">
                  <div class="dates-group-topbar">
                    <span class="dates-year-badge">${escapeHtml(yearBadgeLabel)}</span>
                    <div class="dates-month-tabs">
                      <button type="button" class="dates-month-tab active" data-month="ALL">ALL</button>
                      ${depMonths.map((m) => `<button type="button" class="dates-month-tab" data-month="${escapeHtml(m)}">${escapeHtml(m)}</button>`).join('')}
                    </div>
                  </div>
                  <div class="dates-departure-list">
                    ${departures.map((dep) => {
                      const rowMonth = dep.month;
                      monthCounts[rowMonth] = (monthCounts[rowMonth] || 0) + 1;
                      const isExtra = monthCounts[rowMonth] > 5;
                      const rawPrice = String(dep.price || (pkg.priceOnRequest ? 'Price on Request' : `$${priceNum.toLocaleString()} pp`)).trim();
                      const formattedPrice = /pp$|request/i.test(rawPrice) ? rawPrice : `${rawPrice} pp`;
                      const shortTitle = String(dep.title || '').split('•')[0].trim();
                      const inquiryTitle = shortTitle ? `${pkg.title} (${shortTitle})` : fullDisplayTitle;
                      return `
                        <div class="departure-item-row${isExtra ? ' extra-date' : ''}" data-month="${escapeHtml(rowMonth)}"${isExtra ? ' style="display: none;"' : ''}>
                          <div class="departure-date-badge">
                            <div class="calendar-day-num">${escapeHtml(dep.day)}</div>
                            <div class="calendar-month-txt">${escapeHtml(rowMonth)}</div>
                          </div>
                          <div class="departure-info">
                            <div class="departure-title">${escapeHtml(dep.title)}</div>
                            <span class="departure-status-pill">${escapeHtml(dep.status || 'AVAILABLE')}</span>
                          </div>
                          <div class="departure-action">
                            <div class="departure-price"><span class="price-val">${escapeHtml(formattedPrice)}</span></div>
                            <button type="button" class="btn-book-now open-inquiry-btn" data-trek-title="${escapeHtml(inquiryTitle)}">Book Now</button>
                          </div>
                        </div>`;
                    }).join('')}
                  </div>
                  ${hasExtraDates ? `
                  <div class="dates-load-more-wrapper">
                    <button type="button" id="btn-load-more-dates" class="btn-load-more-dates">Load more dates</button>
                  </div>` : ''}
                </div>
                <div id="dates-private-view" class="dates-view-pane" style="display: none;">
                  <div class="private-dates-header">
                    <div>
                      <h3 class="private-dates-title">Choose Your Private Departure</h3>
                      <p class="private-dates-desc">Select your preferred start date for this ${pkg.durationDays} ${pkg.durationDays === 1 ? 'Day' : 'Days'} ${escapeHtml(pkg.title)} itinerary.</p>
                    </div>
                  </div>
                  <div class="dual-calendar-card">
                    <div id="dual-calendar-mount" class="dual-calendar-mount" data-duration="${pkg.durationDays}"></div>
                  </div>
                  <div class="private-dates-action-bar">
                    <span id="private-selected-date-text" class="private-selected-prompt">Select a start date from the calendar.</span>
                    <button type="button" id="btn-select-private-date" class="btn-select-dates open-inquiry-btn" data-base-title="${escapeHtml(pkg.title)}" data-trek-title="${escapeHtml(pkg.title)} Private" disabled>Select dates &#8599;</button>
                  </div>
                </div>
              </div>
            </section>

            <!-- Section 5: Packing & Equipment Checklist (EBC .abc-pack-shell Architecture) -->
            <section id="section-packing" class="trek-detail-section">
              <h2 class="trek-section-title">${escapeHtml(sectionHeadings.packingTitle || `Comprehensive Packing List: ${pkg.title}`)}</h2>
              <p class="abc-pack-intro">
                ${packing.intro
                  ? escapeHtml(packing.intro)
                  : `${escapeHtml(pkg.title)} spans mild lower valleys to crisp alpine trails${pkg.maxAltitudeM ? ` reaching <span data-altitude-m="${Number(pkg.maxAltitudeM)}">${Number(pkg.maxAltitudeM).toLocaleString()} m</span>` : ''}. A disciplined layering strategy keeps you warm, dry, and comfortable at every stage—and your progress saves automatically in this browser as you check off each item.`}
              </p>

              <div class="abc-pack-shell">
                <div class="abc-pack-body">
                  <div class="abc-pack-grid" id="abcPackGrid">
                    ${packingCats.map((cat, cIdx) => {
                      const theme = getPackCategoryTheme(cat.title, cIdx);
                      return `
                      <div class="abc-pack-cat-card" data-pack-category="${escapeHtml(theme)}">
                        <div class="abc-pack-cat-header">
                          <div class="abc-pack-cat-title-wrap">
                            <span class="abc-pack-cat-icon abc-pack-cat-icon--${escapeHtml(theme)}" aria-hidden="true">${cat.badgeSvg}</span>
                            <h3 class="abc-pack-cat-heading">${cIdx + 1}. ${escapeHtml(cat.title)}</h3>
                          </div>
                          <span class="abc-pack-cat-status" data-cat-counter="${escapeHtml(theme)}">0 / ${cat.items.length}</span>
                        </div>
                        <div class="abc-pack-list">
                          ${cat.items.map((it, iIdx) => {
                            const isFree = /complimentary|included free|on loan|by nepal unique/i.test(`${it.label || ''} ${it.desc || ''} ${it.qty || ''}`);
                            return `
                            <label class="abc-pack-item gear-item-row" data-pack-item-cat="${escapeHtml(theme)}"${isFree ? ' data-pack-loan="true"' : ''}>
                              <input type="checkbox" id="pack_cat_${cIdx}_item_${iIdx}" class="gear-item-checkbox abc-pack-native-check">
                              <span class="abc-pack-checkbox-box" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                              <span class="abc-pack-item-body">
                                <span class="abc-pack-item-top">
                                  <span class="abc-pack-item-title gear-item-label">${escapeHtml(it.label)}</span>
                                  ${(it.qty || isFree) ? `
                                  <span class="abc-pack-item-tags">
                                    ${isFree ? '<span class="abc-pack-loan-tag">Included Free</span>' : ''}
                                    ${it.qty ? `<span class="abc-pack-qty">${escapeHtml(it.qty)}</span>` : ''}
                                  </span>` : ''}
                                </span>
                                ${it.desc ? `<span class="abc-pack-item-spec">${escapeHtml(it.desc)}</span>` : ''}
                              </span>
                            </label>`;
                          }).join('')}
                        </div>
                      </div>`;
                    }).join('')}
                  </div>

                  <div class="abc-pack-baggage-grid" aria-label="Baggage weight distribution guide">
                    <div class="abc-pack-baggage-card">
                      <span class="abc-pack-baggage-icon" aria-hidden="true">
                        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><line x1="4" y1="12" x2="20" y2="12"/></svg>
                      </span>
                      <div class="abc-pack-baggage-copy">
                        <div class="abc-pack-baggage-head">
                          <strong>${escapeHtml(packing.bannerTitle || 'Porter Expedition Duffel')}</strong>
                          <span class="abc-pack-weight-pill">10–12 kg max</span>
                        </div>
                        <p>${escapeHtml(packing.bannerDesc || 'Carried by your dedicated porter between lodges. Pack spare layers, evening footwear, toiletries, and your complimentary down jacket & sleeping bag.')}</p>
                      </div>
                    </div>
                    <div class="abc-pack-baggage-card">
                      <span class="abc-pack-baggage-icon abc-pack-baggage-icon--daypack" aria-hidden="true">
                        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 12h8"/></svg>
                      </span>
                      <div class="abc-pack-baggage-copy">
                        <div class="abc-pack-baggage-head">
                          <strong>Trail Daypack (28–35L)</strong>
                          <span class="abc-pack-weight-pill abc-pack-weight-pill--blue">3–5 kg max</span>
                        </div>
                        <p>Carried by you during walking hours: water bottles, hardshell, fleece, sunscreen, passport, and camera. Extra city luggage stays free at your hotel.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="abc-pack-footer">
                  <div class="abc-pack-footer-info">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <p>
                      ${escapeHtml(packing.concludingNote || 'Need to rent or pick up last-minute items in Nepal? Kathmandu (Thamel) and Pokhara (Lakeside) offer top-grade mountain gear shops, and our lead guide reviews your kit at the pre-trek briefing.')}
                      <a href="${prefix}equipment-checklist/" class="abc-pack-guide-link">View Full Himalayan Gear Guide &rarr;</a>
                    </p>
                  </div>
                  <button type="button" id="abcPackPrintBtn" class="abc-pack-print-btn" onclick="window.print();">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                    <span>Print Packing Checklist</span>
                  </button>
                </div>
              </div>
            </section>

            <!-- Section 6: Read Before You Book (EBC .abc-guides-header & Progress Tracker) -->
            <section id="section-details" class="trek-detail-section">
              <div class="abc-guides-header">
                <h2 class="abc-guides-title">${escapeHtml(readBefore.title || `Read Before You Book: ${detailTopics.length} In-Depth Trip Guides`)}</h2>
                <div class="abc-guides-accent"></div>
              </div>
              <p class="abc-guides-intro">${escapeHtml(readBefore.subtitle || `Prepare thoroughly for ${pkg.title}${pkg.maxAltitudeM ? ` reaching ${Number(pkg.maxAltitudeM).toLocaleString()} m` : ''}. We have documented every operational, physiological, and logistical detail—from lodge standards and altitude safety to physical training, permits, connectivity, and emergency rescue protocols.`)}</p>

              <div class="abc-guides-toolbar">
                <div class="details-bulk-actions">
                  <button type="button" id="guidesToggleAllBtn" class="guides-bulk-toggle-btn">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                    <span>Expand All</span>
                  </button>
                </div>
                <div class="details-progress-badge">
                  <div class="details-progress-ring-box">
                    <svg width="44" height="44" aria-hidden="true"><circle class="details-progress-ring-bg" r="18" cx="22" cy="22"></circle><circle class="details-progress-ring-bar" r="18" cx="22" cy="22"></circle></svg>
                  </div>
                  <div class="details-progress-text-box">
                    <span class="details-progress-count">0/${detailTopics.length} read</span>
                    <span class="details-progress-status">Nice start — keep going</span>
                  </div>
                </div>
              </div>

              <div class="detail-accordion-list">
                ${detailTopics.map((topic, idx) => `
                  <div class="detail-accordion-card" data-category="logistics" data-detail-id="${escapeHtml(topic.id || `topic-${idx + 1}`)}">
                    <div class="detail-accordion-header">
                      <div class="detail-accordion-header-left">
                        <div class="detail-icon-container">
                          ${buildReadBeforeIconSvg(topic.id || topic.title)}
                          <div class="detail-check-bubble" aria-hidden="true">${DETAIL_BUBBLE_CHECK_SVG}</div>
                        </div>
                        <h3 class="detail-accordion-title">${escapeHtml(topic.title)}</h3>
                      </div>
                      <div class="detail-accordion-chevron" aria-hidden="true">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                      </div>
                    </div>
                    <div class="detail-accordion-content">
                      <div class="detail-accordion-content-inner">${topic.contentHtml || ''}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- Section 7: Elevation Profile (Standalone Section matching EBC) -->
            <section id="section-altitude-profile" class="trek-detail-section">
              <div class="details-title-wrapper" style="margin-bottom: 24px;">
                <h2 class="details-main-title">${escapeHtml(altObj.sectionTitle || `Altitude Profile of ${pkg.title}`)}</h2>
                <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
              </div>
              <div style="background: white; padding: 24px; border-radius: var(--radius-md); border: 1px solid var(--color-neutral-100); box-shadow: var(--shadow-sm); margin-bottom: 30px;">
                <div id="altitude-chart-wrapper" data-trek-key="${escapeHtml(chartKey)}"></div>
              </div>
            </section>

            <!-- Section 8: Weather (Standalone Section matching EBC) -->
            <section id="section-weather" class="trek-detail-section">
              <div class="details-title-wrapper" style="margin-bottom: 24px;">
                <h2 class="details-main-title">${escapeHtml(weatherObj.sectionTitle || `Weather on ${pkg.title}`)}</h2>
                <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
              </div>
              <div style="background: white; padding: 24px; border-radius: var(--radius-md); border: 1px solid var(--color-neutral-100); box-shadow: var(--shadow-sm); margin-bottom: 30px;">
                <div id="weather-chart-wrapper" data-trek-key="${escapeHtml(chartKey)}"></div>
              </div>
            </section>

            ${routeMapUrl ? `
              <!-- Section: Route Map (EBC Card with Toolbar + Lightbox Modal) -->
              <section id="section-map" class="trek-detail-section" style="margin-bottom: 50px; scroll-margin-top: 140px;">
                <div style="margin-bottom: 20px;">
                  <h2 class="trek-section-title" style="margin-bottom: 8px; font-size: 1.85rem; font-weight: 700; color: #0E3458;">${escapeHtml((tagsMeta.routeMap && tagsMeta.routeMap.title) || `${pkg.title} Route Map`)}</h2>
                  <div style="width: 48px; height: 4px; background: #087F52; border-radius: 2px; margin-top: 8px;"></div>
                </div>
                <p style="color: var(--color-neutral-600, #475569); font-size: 1.05rem; line-height: 1.6; margin: 0 0 24px 0;">${escapeHtml((tagsMeta.routeMap && tagsMeta.routeMap.subtitle) || `Topographic route overview for ${fullDisplayTitle}.`)}</p>
                <div class="map-card" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.05); position: relative; margin-bottom: 25px;">
                  <div style="position: relative; overflow: hidden; cursor: zoom-in;" onclick="document.getElementById('map-modal-${escapeHtml(pkg.slug)}').style.display='flex'">
                    <img id="trek-route-map-img" src="${escapeHtml(toRelMedia(routeMapUrl, prefix))}" alt="${escapeHtml(`${pkg.title} Route Map`)}" style="width: 100%; height: auto; display: block;">
                    <div style="position: absolute; top: 16px; left: 16px; background: rgba(255, 255, 255, 0.94); color: #1B2921; border: 1px solid #C7D3CB; padding: 6px 14px; border-radius: 20px; font-size: 0.80rem; font-weight: 700; display: inline-flex; align-items: center; gap: 6px;">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="#087F52"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      <span>Official Route Map</span>
                    </div>
                    <div style="position: absolute; bottom: 16px; right: 16px; background: rgba(16, 39, 31, 0.88); color: #FFFFFF; padding: 8px 18px; border-radius: 30px; font-size: 0.84rem; font-weight: 600; display: inline-flex; align-items: center; gap: 8px;">
                      <span>Click to Enlarge Map</span>
                    </div>
                  </div>
                  <div style="background: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                    <span style="font-size: 0.85rem; color: #475569;"><strong style="color: #1B2921;">Standard:</strong> High-Resolution Topographic Map</span>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <a href="${escapeHtml(toRelMedia(routeMapUrl, prefix))}" target="_blank" download class="btn-sm" style="display: inline-flex; align-items: center; gap: 6px; background: #FFFFFF; border: 1px solid #C7D3CB; color: #1B2921; font-size: 0.82rem; font-weight: 600; padding: 6px 14px; border-radius: 6px; text-decoration: none;">Download Map</a>
                      <a href="${escapeHtml(toRelMedia(routeMapUrl, prefix))}" target="_blank" rel="noopener" class="btn-sm" style="display: inline-flex; align-items: center; gap: 6px; background: #087F52; color: #FFFFFF; font-size: 0.82rem; font-weight: 600; padding: 6px 14px; border-radius: 6px; text-decoration: none;">Full Screen</a>
                    </div>
                  </div>
                </div>
                <div id="map-modal-${escapeHtml(pkg.slug)}" style="display: none; position: fixed; inset: 0; background: rgba(10, 37, 64, 0.92); z-index: 9999; align-items: center; justify-content: center; padding: 20px;" onclick="if(event.target === this) this.style.display='none'">
                  <div style="position: relative; max-width: 95vw; max-height: 95vh; background: #FFFFFF; border-radius: 12px; overflow: hidden;">
                    <button type="button" onclick="document.getElementById('map-modal-${escapeHtml(pkg.slug)}').style.display='none'" style="position: absolute; top: 14px; right: 14px; z-index: 10; background: rgba(0,0,0,0.6); border: none; color: #FFFFFF; width: 36px; height: 36px; border-radius: 50%; cursor: pointer;" aria-label="Close Map Modal">&times;</button>
                    <img src="${escapeHtml(toRelMedia(routeMapUrl, prefix))}" alt="${escapeHtml(`${pkg.title} Full Route Map`)}" style="max-width: 100%; max-height: 90vh; object-fit: contain; display: block;" />
                  </div>
                </div>
              </section>
            ` : ''}

            <!-- Section 9: Booking Redirect CTA (EBC .exp-booking-cta Emerald Banner) -->
            <section id="section-booking" class="trek-detail-section">
              <div class="exp-booking-cta">
                <div class="exp-booking-cta-inner">
                  <h2 class="exp-booking-cta-title">${escapeHtml(bookingBanner.title || `Book ${pkg.title}`)}</h2>
                  <p class="exp-booking-cta-desc">
                    ${escapeHtml(bookingBanner.body || `Send us your preferred travel dates, number of travellers and any questions about ${fullDisplayTitle}. We'll check availability and confirm the price and arrangements for your group.`)}
                  </p>
                  <div class="exp-booking-cta-actions">
                    <button type="button" class="exp-booking-cta-btn exp-booking-cta-btn--enquire open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}">
                      Enquire Now
                    </button>
                    <a href="https://wa.me/${escapeHtml(whatsappDigits)}?text=${waPrefill}" target="_blank" rel="noopener noreferrer" class="exp-booking-cta-btn exp-booking-cta-btn--whatsapp">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display: block; flex-shrink: 0;"><path d="M12 3C6.9 3 2.8 6.8 2.8 11.5c0 1.8.6 3.5 1.7 4.9L3.2 21l4.8-1.3c1.2.5 2.6.8 4 .8 5.1 0 9.2-3.8 9.2-8.5S17.1 3 12 3z"/></svg>
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>
                  <div class="exp-booking-cta-divider" aria-hidden="true"></div>
                  <div class="exp-booking-cta-trust">
                    ${bookingTrustItems.map((item) => `
                      <span class="exp-booking-cta-trust-item">
                        ${EBC_CHECK_ICON}
                        ${escapeHtml(item)}
                      </span>
                    `).join('')}
                  </div>
                </div>
              </div>
            </section>

            <!-- Section 10: Reviews (EBC 2-Tab Customer + Platform Structure) -->
            <section id="section-reviews" class="trek-detail-section">
              <div class="details-title-wrapper" style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px; margin-bottom: 24px;">
                <div>
                  <h2 class="details-main-title">${escapeHtml(sectionHeadings.reviewsTitle || 'Traveler Reviews & Stories')}</h2>
                  <div style="width: 48px; height: 4px; background: #087F52; border-radius: 2px; margin-top: 8px;"></div>
                </div>
                <a href="${prefix}reviews.html" style="font-size: 0.92rem; font-weight: 700; color: #22845F; text-decoration: none;">All Verified Reviews &rarr;</a>
              </div>

              <div class="review-tabs-container" role="tablist" aria-label="Review categories">
                <button type="button" class="review-tab-btn active" data-target="pane-customer-reviews">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  Customer Reviews
                </button>
                <button type="button" class="review-tab-btn" data-target="pane-platform-reviews">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  Platform Reviews
                </button>
              </div>

              <!-- Pane 1: Customer Reviews -->
              <div id="pane-customer-reviews" class="review-pane-content active" style="display: block;">
                <div class="customer-reviews-stack">
                  ${pageReviews.map((rev, rIdx) => {
                    const initials = getReviewerInitials(rev.name);
                    const grad = reviewAvatarGrads[rIdx % reviewAvatarGrads.length];
                    const votes = Number(rev.votes || (15 + rIdx * 7));
                    const guide = rev.guideName || 'Dil Gurung';
                    return `
                    <article class="customer-review-card">
                      <div class="customer-review-header">
                        <div class="reviewer-profile">
                          <div class="reviewer-avatar" style="background: ${grad}; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.95rem;">${escapeHtml(initials)}</div>
                          <div>
                            <div class="reviewer-name-row">
                              <span class="reviewer-name">${escapeHtml(rev.name)}</span>
                              <span class="reviewer-country">${escapeHtml(rev.country || 'Verified Traveller')}</span>
                            </div>
                            <div class="review-date-txt">${escapeHtml(rev.date || 'June 2026')}</div>
                          </div>
                        </div>
                        <span class="verified-badge">${EBC_CHECK_ICON} ${escapeHtml(rev.badge || 'Verified Expedition')}</span>
                      </div>

                      <div class="review-rating-row">
                        <span class="stars-gold" aria-label="5 out of 5 stars">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</span>
                        <h3 class="review-heading-title">${escapeHtml(rev.title)}</h3>
                      </div>

                      <div class="review-meta-subline">
                        Trip: <a href="#section-dates" class="book-trek-link">${escapeHtml(rev.tripTitle || fullDisplayTitle)}</a>
                      </div>

                      <div class="review-body-text">
                        <p class="review-text-content">${escapeHtml(rev.body)}</p>
                        <button type="button" class="review-see-more-btn">See more</button>
                      </div>

                      ${rIdx === 0 ? `
                      <div class="review-photos-grid">
                        <img src="${escapeHtml(heroImgs[0].src)}" alt="${escapeHtml(heroImgs[0].alt)}" class="review-photo-thumb" loading="lazy">
                        <img src="${escapeHtml(heroImgs[1].src)}" alt="${escapeHtml(heroImgs[1].alt)}" class="review-photo-thumb" loading="lazy">
                        <img src="${escapeHtml(heroImgs[2].src)}" alt="${escapeHtml(heroImgs[2].alt)}" class="review-photo-thumb" loading="lazy">
                      </div>` : ''}

                      <div class="customer-review-footer">
                        <div class="guided-by-tag">
                          <img src="${prefix}images/dil-gurung.webp" alt="${escapeHtml(guide)}" class="guide-avatar-sm" loading="lazy">
                          <span>Guided by <strong>${escapeHtml(guide)}</strong></span>
                        </div>
                        <button type="button" class="helpful-vote-btn" data-votes="${votes}">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
                          Helpful (<span class="vote-count">${votes}</span>)
                        </button>
                      </div>
                    </article>`;
                  }).join('')}
                </div>
              </div>

              <!-- Pane 2: Platform Reviews -->
              <div id="pane-platform-reviews" class="review-pane-content" style="display: none;">
                <div class="platform-sub-tabs-wrapper">
                  <div class="platform-sub-tabs">
                    <button type="button" class="platform-sub-tab active" data-platform="all">All Platforms</button>
                    <button type="button" class="platform-sub-tab" data-platform="google">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/></svg>
                      Google Reviews
                    </button>
                    <button type="button" class="platform-sub-tab" data-platform="tripadvisor">TripAdvisor</button>
                    <button type="button" class="platform-sub-tab" data-platform="trustpilot">Trustpilot</button>
                    <button type="button" class="platform-sub-tab" data-platform="facebook">Facebook</button>
                  </div>
                </div>

                <div class="platform-summary-card">
                  <div class="summary-left">
                    <span class="stars-gold" aria-hidden="true">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</span>
                    <span class="summary-score">4.9 / 5</span>
                    <span class="summary-count">Across TripAdvisor, Google Reviews &amp; Trustpilot</span>
                  </div>
                  <a href="${prefix}reviews.html" class="btn-leave-review" style="text-decoration: none; display: inline-flex; align-items: center;">Explore All Stories &rarr;</a>
                </div>

                <div class="platform-cards-carousel">
                  <article class="platform-review-card platform-review-item" data-platform="google">
                    <div>
                      <div class="card-stars" aria-label="5 out of 5 stars">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</div>
                      <h3 class="card-review-title">Seamless Planning &amp; Expert Team</h3>
                      <p class="card-review-desc">Nepal Unique Treks organized every permit, hotel, and local guide seamlessly. Would travel with Dil and team again in a heartbeat.</p>
                    </div>
                    <div class="card-reviewer-meta">
                      <span class="reviewer-initial-badge blue-bg">MT</span>
                      <div>
                        <div class="reviewer-name">Madeline Thomson</div>
                        <div class="review-date">16 Jun 2026</div>
                      </div>
                    </div>
                  </article>
                  <article class="platform-review-card platform-review-item" data-platform="tripadvisor">
                    <div>
                      <div class="card-stars" aria-label="5 out of 5 stars">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</div>
                      <h3 class="card-review-title">Travelers' Choice Worthy Operator</h3>
                      <p class="card-review-desc">Prompt communication before arrival and calm, experienced guidance throughout the entire Himalayan route.</p>
                    </div>
                    <div class="card-reviewer-meta">
                      <span class="reviewer-initial-badge green-bg">JR</span>
                      <div>
                        <div class="reviewer-name">James R.</div>
                        <div class="review-date">12 Apr 2026</div>
                      </div>
                    </div>
                  </article>
                  <article class="platform-review-card platform-review-item" data-platform="trustpilot">
                    <div>
                      <div class="card-stars" aria-label="5 out of 5 stars">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</div>
                      <h3 class="card-review-title">Transparent &amp; Reliable Company</h3>
                      <p class="card-review-desc">No hidden costs, 100% transparent pricing, and instant communication. Best local Himalayan operator!</p>
                    </div>
                    <div class="card-reviewer-meta">
                      <span class="reviewer-initial-badge purple-bg">ET</span>
                      <div>
                        <div class="reviewer-name">Emily Taylor</div>
                        <div class="review-date">19 Feb 2026</div>
                      </div>
                    </div>
                  </article>
                  <article class="platform-review-card platform-review-item" data-platform="facebook">
                    <div>
                      <div class="card-stars" aria-label="5 out of 5 stars">${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}${STAR_GOLD_SVG}</div>
                      <h3 class="card-review-title">Warm Sherpa &amp; Gurung Hospitality</h3>
                      <p class="card-review-desc">Warm welcome in Kathmandu, spotless lodges along the trail, and a supportive crew from start to finish.</p>
                    </div>
                    <div class="card-reviewer-meta">
                      <span class="reviewer-initial-badge navy-bg">DS</span>
                      <div>
                        <div class="reviewer-name">Daniel S.</div>
                        <div class="review-date">25 Jan 2026</div>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </section>

            <!-- Section 11: Categorized FAQs (Rule 15 & EBC Category Pills) -->
            <section id="section-faqs" class="trek-detail-section">
              <h2 class="faq-section-accent-title"><span class="faq-accent-bar"></span>${escapeHtml(sectionHeadings.faqsTitle || `${pkg.title} FAQs`)}</h2>
              <div class="faq-layout-container">
                <div class="faq-sidebar-card">
                  <div class="faq-category-nav">
                    ${effectiveFaqCats.map((cat, idx) => `
                      <button type="button" class="faq-category-btn ${idx === 0 ? 'active' : ''}" data-category="${escapeHtml(cat.domKey)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
                        <span class="faq-cat-icon">
                          ${getFaqCategoryIconSvg(cat.domKey, cat.label)}
                        </span>
                        <span class="faq-cat-label">${escapeHtml(cat.label)}</span>
                        <span class="faq-cat-badge">${cat.items.length}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>
                <div class="faq-main-panel">
                  <div class="faq-panel-header">
                    <h3 class="faq-active-category-title" id="faq-current-category-title">${escapeHtml(effectiveFaqCats[0] ? effectiveFaqCats[0].label : 'FAQs')}</h3>
                    <button type="button" class="faq-expand-all-btn" id="faq-expand-all-btn">Expand All</button>
                  </div>
                  ${effectiveFaqCats.map((cat, idx) => `
                    <div class="faq-category-content ${idx === 0 ? 'active' : ''}" id="faq-cat-${escapeHtml(cat.domKey)}" data-category="${escapeHtml(cat.domKey)}">
                      ${cat.items.map((f) => `
                        <div class="faq-item">
                          <div class="faq-item-question" role="button" tabindex="0">
                            <h3 class="faq-question-title">${escapeHtml(f.question)}</h3>
                            <span class="faq-toggle-circle" aria-hidden="true">&#8744;</span>
                          </div>
                          <div class="faq-item-answer">${f.answerHtml || ''}</div>
                        </div>
                      `).join('')}
                    </div>
                  `).join('')}
                </div>
              </div>
              ${bottomCta && bottomCta.title ? `
              <div class="bottom-cta-card faq-bottom-cta-banner" style="background: linear-gradient(135deg, #10271F 0%, #174031 55%, #087F52 100%); border-radius: 16px; padding: 40px 32px; margin-top: 36px; box-shadow: 0 10px 30px rgba(16, 39, 31, 0.22); position: relative; overflow: hidden;">
                <div style="position: relative; z-index: 2; text-align: center; max-width: 780px; margin: 0 auto;">
                  <span style="display: inline-block; padding: 5px 16px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 30px; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #A7F3D0; margin-bottom: 14px;">${escapeHtml(bottomCta.badge || 'PLAN YOUR HIMALAYAN EXPEDITION')}</span>
                  <h3 style="font-size: 1.95rem; font-weight: 800; color: #FFFFFF; line-height: 1.25; margin: 0 0 12px 0;">${escapeHtml(bottomCta.title)}</h3>
                  <p style="font-size: 1rem; line-height: 1.65; color: #E2E8F0; margin: 0 auto 24px auto;">${escapeHtml(bottomCta.body || `Send your preferred dates and group size to confirm availability for ${fullDisplayTitle}.`)}</p>
                  <div style="display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap;">
                    <button type="button" class="btn open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}" style="background: #087F52; color: #FFFFFF; border: 1px solid rgba(255,255,255,0.28); border-radius: 50px; padding: 12px 28px; font-size: 1rem; font-weight: 700; cursor: pointer;">Enquire Now</button>
                    <a href="https://wa.me/${escapeHtml(whatsappDigits)}?text=${waPrefill}" target="_blank" rel="noopener noreferrer" style="background: #25D366; color: #FFFFFF; font-weight: 700; font-size: 1rem; padding: 12px 26px; border-radius: 50px; text-decoration: none;">Chat on WhatsApp</a>
                  </div>
                </div>
              </div>` : ''}
            </section>
          </div>

          <!-- Right Column: Sticky Booking Card (EBC #087F52 Emerald Architecture) -->
          <div class="trek-sidebar-col" style="position: relative; height: 100%;">
            <div class="sidebar-booking-card">
              <div style="position: absolute; top: 18px; right: 0; background: #087F52; color: #FFFFFF; font-size: 0.72rem; font-weight: 800; padding: 5px 14px; border-radius: 4px 0 0 4px; text-transform: uppercase; letter-spacing: 0.05em; box-shadow: 0 2px 6px rgba(8, 127, 82, 0.3);">
                ${escapeHtml(sidebarBadge)}
              </div>

              <span style="font-size: 0.75rem; font-weight: 800; color: #4B5951; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 4px;">FROM</span>
              <div style="display: flex; align-items: baseline; gap: 6px; margin-bottom: 16px; flex-wrap: wrap;">
                <span class="hero-price-val" style="font-size: 2.35rem; font-weight: 800; color: #1B2921; line-height: 1;">$${priceNum.toLocaleString()}</span>
                <span style="font-size: 0.92rem; color: #65736B; font-weight: 500;">/ person</span>
                <a href="#section-itinerary" style="font-size: 0.92rem; color: #4B5951; font-weight: 600; text-decoration: underline; margin-left: 4px;">${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'} trip</a>
              </div>

              <button type="button" class="group-discount-toggle" id="booking-discount-toggle" aria-expanded="false" aria-controls="booking-discount-content" style="border-top: 1px dashed #C7D3CB; border-bottom: 1px dashed #C7D3CB; border-left: none; border-right: none; padding: 10px 0; margin-bottom: 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; user-select: none; width: 100%; background: transparent; font-family: inherit;">
                <span style="font-size: 0.78rem; font-weight: 800; color: #1B2921; text-transform: uppercase; letter-spacing: 0.04em;">${escapeHtml(groupDiscountLabel)}</span>
                <span class="gd-arrow booking-discount-chevron" id="booking-discount-chevron" style="font-size: 0.85rem; color: #1B2921; transition: transform 0.2s ease;">&#9660;</span>
              </button>

              <div class="group-discount-content booking-discount-content" id="booking-discount-content">
                <div style="margin-bottom: 18px; background: #F7FAF7; border-radius: 10px; padding: 12px; font-size: 0.85rem; border: 1px solid #DDE6DF;">
                ${sidebarTiers.map((t, i) => `
                  <div style="display: flex; justify-content: space-between; padding: 4px 0;${i < sidebarTiers.length - 1 ? ' border-bottom: 1px solid #DDE6DF;' : ''}">
                    <span style="color: #65736B;">${escapeHtml(t.label)}</span>
                    <strong style="color: ${/best/i.test(String(t.price)) ? '#066A45' : '#1B2921'};">${escapeHtml(t.price)}</strong>
                  </div>
                `).join('')}
                </div>
              </div>

              <button type="button" class="btn open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}" style="width: 100%; padding: 14px; background: #087F52; color: #FFFFFF; border: none; border-radius: 50px; font-size: 1.05rem; font-weight: 800; cursor: pointer; margin-bottom: 12px; box-shadow: 0 4px 14px rgba(8, 127, 82, 0.25);">Book Now</button>
              <button type="button" class="btn open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}" style="width: 100%; padding: 12px; background: #FFFFFF; color: #1B2921; border: 1px solid #C7D3CB; border-radius: 50px; font-size: 0.98rem; font-weight: 700; cursor: pointer; margin-bottom: 22px;">Make an Enquiry</button>

              <ul style="list-style: none; padding: 0; margin: 0 0 20px 0; display: flex; flex-direction: column; gap: 11px;">
                ${sidebarBullets.map((b) => `
                  <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                    ${EBC_SPARKLE_SVG}
                    <span>${escapeHtml(b)}</span>
                  </li>
                `).join('')}
              </ul>

              <div style="border-top: 1px dashed #C7D3CB; padding-top: 18px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                  <span style="font-size: 0.72rem; font-weight: 800; color: #65736B; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 2px;">INSTANT HELP</span>
                  <strong style="font-size: 1.05rem; font-weight: 800; color: #1B2921;">Call or WhatsApp</strong>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <a href="tel:${escapeHtml(phoneDisplay.replace(/\s+/g, ''))}" aria-label="Call Us" class="sidebar-contact-btn sidebar-contact-btn--call">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                  </a>
                  <a href="https://wa.me/${escapeHtml(whatsappDigits)}?text=${waPrefill}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Us" class="sidebar-contact-btn sidebar-contact-btn--whatsapp">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Trip Photo Gallery Modal (#media-modal.tpg-modal for trip-photo-gallery.js) -->
      <div id="media-modal" class="tpg-modal" data-view="grid" role="dialog" aria-modal="true" aria-labelledby="tpg-modal-title" aria-hidden="true">
        <div class="tpg-grid-shell">
          <div class="tpg-grid-header">
            <div class="tpg-grid-header-top">
              <div>
                <div class="tpg-eyebrow">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  ${escapeHtml(pkg.title)}
                </div>
                <div class="tpg-heading-row">
                  <h2 id="tpg-modal-title" class="tpg-title">Trip Photo Gallery</h2>
                  <span class="tpg-count-pill" data-tpg-grid-count>${allModalPhotos.length} photos</span>
                </div>
              </div>
              <div class="tpg-header-actions">
                <button type="button" class="tpg-slideshow-btn" data-tpg-open-slideshow>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  <span>Slideshow</span>
                </button>
                <button type="button" class="tpg-close-btn" data-tpg-close aria-label="Close Trip Photo Gallery">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>
            <div class="tpg-filters" role="group" aria-label="Filter trip photos by category">
              <button type="button" class="tpg-filter-pill active" data-tpg-filter="all" aria-pressed="true">All Photos <span>${allModalPhotos.length}</span></button>
              <button type="button" class="tpg-filter-pill" data-tpg-filter="peaks" aria-pressed="false">Peaks &amp; Panoramas <span>${allModalPhotos.filter((p) => p.category === 'peaks').length}</span></button>
              <button type="button" class="tpg-filter-pill" data-tpg-filter="trails" aria-pressed="false">Trails &amp; Landscapes <span>${allModalPhotos.filter((p) => p.category === 'trails').length}</span></button>
              <button type="button" class="tpg-filter-pill" data-tpg-filter="experience" aria-pressed="false">Camp &amp; Culture <span>${allModalPhotos.filter((p) => p.category === 'experience').length}</span></button>
            </div>
          </div>
          <div class="tpg-grid-body">
            <div class="tpg-grid" data-tpg-grid>
              ${allModalPhotos.map((photo, pIdx) => `
              <figure class="tpg-card" role="button" tabindex="0"
                data-category="${escapeHtml(photo.category)}" data-category-label="${escapeHtml(photo.categoryLabel)}"
                data-title="${escapeHtml(photo.title)}"
                data-location="${escapeHtml(photo.sub)}" data-altitude="${pIdx === 0 && pkg.maxAltitudeM ? `${Number(pkg.maxAltitudeM).toLocaleString()}m` : ''}"
                data-caption="${escapeHtml(`${photo.title} along the ${pkg.title} route in ${regionDisplayName}.`)}">
                <span class="tpg-card-badge">${escapeHtml(pIdx === 0 && pkg.maxAltitudeM ? `${Number(pkg.maxAltitudeM).toLocaleString()}m` : regionDisplayName)}</span>
                <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" loading="lazy">
                <figcaption class="tpg-card-caption">
                  <div>
                    <p class="tpg-card-title">${escapeHtml(photo.title)}</p>
                    <span class="tpg-card-loc">${escapeHtml(photo.sub)} &bull; ${escapeHtml(photo.categoryLabel)}</span>
                  </div>
                  <span class="tpg-card-zoom-icon" aria-hidden="true">${EXPAND_SVG}</span>
                </figcaption>
              </figure>`).join('')}
            </div>
          </div>
        </div>
        <div class="tpg-lightbox-shell">
          <div class="tpg-lb-topbar">
            <button type="button" class="tpg-lb-back-btn" data-tpg-back-grid>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span>All Photos</span>
            </button>
            <div class="tpg-lb-status">
              <span class="tpg-lb-counter" data-tpg-counter>1 / ${allModalPhotos.length}</span>
              <span class="tpg-lb-cat-pill" data-tpg-lb-category>Peaks &amp; Panoramas</span>
            </div>
            <div class="tpg-lb-top-actions">
              <button type="button" class="tpg-lb-icon-btn" data-tpg-zoom aria-label="Zoom in photo" aria-pressed="false" title="Zoom in">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </button>
              <button type="button" class="tpg-lb-icon-btn" data-tpg-close aria-label="Close Lightbox" title="Close (Esc)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="tpg-lb-stage-wrap" data-tpg-stage-wrap>
            <button type="button" class="tpg-lb-nav tpg-lb-nav--prev" data-tpg-prev aria-label="Previous photo">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <div class="tpg-lb-loader" data-tpg-loader aria-hidden="true"></div>
            <img class="tpg-lb-img" data-tpg-stage-img src="" alt="">
            <button type="button" class="tpg-lb-nav tpg-lb-nav--next" data-tpg-next aria-label="Next photo">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <div class="tpg-lb-footer">
            <div class="tpg-lb-info">
              <div class="tpg-lb-title-row">
                <h3 class="tpg-lb-title" data-tpg-lb-title>${escapeHtml(allModalPhotos[0].title)}</h3>
                <span class="tpg-lb-meta" data-tpg-lb-meta>${escapeHtml(allModalPhotos[0].sub)}</span>
              </div>
              <p class="tpg-lb-caption" data-tpg-lb-caption></p>
            </div>
            <div class="tpg-filmstrip" data-tpg-filmstrip role="list" aria-label="Gallery thumbnails"></div>
          </div>
        </div>
      </div>

      <!-- Rule 2: Pre-Footer Inquiry Modal before You Might Also Like -->
      ${buildInqModalHtml(fullDisplayTitle, whatsappDigits, recPackagesList)}

      <!-- You Might Also Like (EBC .trek-catalog-card.pkg-photo-card 4-Card Section) -->
      <section class="you-might-like-section">
        <div class="container">
          <div class="yml-header">
            <span class="yml-pill-tag">MORE ADVENTURES</span>
            <div class="yml-title-row">
              <span class="yml-accent-bar"></span>
              <h2 class="yml-title">You Might Also Like</h2>
            </div>
            <p class="yml-subtitle">Consider these curated journeys in the Himalayas if you want an alternative pace, duration, or regional corridor.</p>
          </div>
          <div class="yml-cards-grid">
            ${recPackagesList.map((t) => {
              const tFolder = t.type === 'TOUR' ? 'tour' : 'trek';
              const rImg = resolveGalImg(t.galleries && t.galleries[0]) || routeBadgeImg;
              const rDays = `${t.durationDays} ${t.durationDays === 1 ? 'Day' : 'Days'}`;
              const rPrice = Number(t.startingPriceUsd || 0);
              const priceLabel = t.priceOnRequest ? 'On Request' : (rPrice > 0 ? `USD ${rPrice.toLocaleString()}` : 'View Rate');
              return `
              <article class="trek-catalog-card pkg-photo-card">
                <div class="pkg-photo-media">
                  <a href="${prefix}${tFolder}/${escapeHtml(t.slug)}/" class="pkg-photo-media-link" aria-label="View ${escapeHtml(t.title)}">
                    <img loading="lazy" src="${escapeHtml(rImg)}" alt="${escapeHtml(t.title)} — Nepal Unique Treks" class="pkg-photo-img" width="600" height="400">
                  </a>
                </div>
                <div class="pkg-photo-body">
                  <div class="pkg-meta-rating-row" aria-label="${escapeHtml(rDays)}, rated 5.0 out of 5">
                    <span class="pkg-meta-duration">${escapeHtml(rDays)}</span>
                    <span class="pkg-meta-dot" aria-hidden="true">&bull;</span>
                    <span class="pkg-rating-inline"><span class="pkg-star-icon" aria-hidden="true">${STAR_GOLD_SVG}</span><span class="pkg-rating-score">5.0</span></span>
                  </div>
                  <h3 class="pkg-photo-title"><a href="${prefix}${tFolder}/${escapeHtml(t.slug)}/" class="pkg-title-link">${escapeHtml(t.title)}</a></h3>
                  <div class="pkg-photo-footer">
                    <div class="pkg-price-wrap">
                      <span class="pkg-price-label">Starting from</span>
                      <strong class="pkg-price-value">${escapeHtml(priceLabel)}</strong>
                    </div>
                    <div class="pkg-actions-wrap">
                      <a href="${prefix}${tFolder}/${escapeHtml(t.slug)}/" class="pkg-btn-view">VIEW TRIP</a>
                    </div>
                  </div>
                </div>
              </article>`;
            }).join('')}
          </div>
        </div>
      </section>
    </article>
  </main>

  ${getFooterMarkup(prefix)}

  <a href="#booking-inquiry" class="mobile-book-cta open-inquiry-btn" data-trek-title="${escapeHtml(fullDisplayTitle)}">Book This Trip &mdash; From $${priceNum.toLocaleString()}</a>

  <script id="trip-chart-data" type="application/json">${JSON.stringify(tripChartPayload)}</script>
  <script type="module" src="${prefix}js/altitude-visualizer.js"></script>
  <script type="module" src="${prefix}js/weather-visualizer.js"></script>
  <script type="module" src="${prefix}js/inquiry-modal.js"></script>
  <script type="module" src="${prefix}js/trip-photo-gallery.js"></script>
  <script type="module" src="${prefix}js/trek-details.js?v=13"></script>
  <script type="module" src="${prefix}js/header-scroll.js"></script>
  <script type="module" src="${prefix}js/mega-menu.js"></script>
</body>
</html>`;
}

module.exports = {
  renderCanonicalPackageHtml,
  normalizeItineraryDescriptionHtml,
  buildDefaultTripFacts,
  buildDefaultPackingCategories,
  buildDefaultDetailTopics
};
