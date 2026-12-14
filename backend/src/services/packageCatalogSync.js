'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { checkTagBalance } = require('./publishValidator');
const env = require('../config/env');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const READ_ONLY_FS_CODES = new Set(['EROFS', 'EACCES', 'EPERM', 'ENOENT']);
const TRANSIENT_FS_LOCK_CODES = new Set(['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES']);
const SLEEP_WAIT_ARRAY = new Int32Array(new SharedArrayBuffer(4));

function sleepMsSync(ms) {
  Atomics.wait(SLEEP_WAIT_ARRAY, 0, 0, ms);
}

const BASELINE_PACKAGE_CATEGORIES = [
  { slug: 'trekking', name: 'Trekking Packages', sortOrder: 1, listingPage: 'trekking', filterCategory: null },
  { slug: 'base-camp', name: 'Classic Base Camp Treks', sortOrder: 2, listingPage: 'trekking', filterCategory: 'base-camp' },
  { slug: 'peak-climbing', name: 'Peak Climbing Expeditions', sortOrder: 3, listingPage: 'trekking', filterCategory: 'peak-climbing' },
  { slug: 'circuits', name: 'High Passes & Circuits', sortOrder: 4, listingPage: 'trekking', filterCategory: 'circuits' },
  { slug: 'luxury-treks', name: 'Luxury Lodge & Heli Return Treks', sortOrder: 5, listingPage: 'trekking', filterCategory: 'luxury-heli' },
  { slug: 'short-treks', name: 'Short & Scenic Treks', sortOrder: 6, listingPage: 'trekking', filterCategory: 'short-treks' },
  { slug: 'restricted-area', name: 'Restricted Area Treks', sortOrder: 7, listingPage: 'trekking', filterCategory: 'restricted' },
  { slug: 'cultural-tours', name: 'Cultural & Heritage Tours', sortOrder: 8, listingPage: 'tour', filterCategory: 'cultural' },
  { slug: 'nature-wildlife', name: 'Wildlife, Nature & Romance Tours', sortOrder: 9, listingPage: 'tour', filterCategory: 'nature' },
  { slug: 'helicopter-tours', name: 'Helicopter Tours', sortOrder: 10, listingPage: 'tour', filterCategory: 'heli' },
  { slug: 'overland-tours', name: '4WD Overland & Pilgrimage Tours', sortOrder: 11, listingPage: 'tour', filterCategory: 'overland' },
  { slug: 'day-hikes', name: 'Active Day Hikes & Cycling Tours', sortOrder: 12, listingPage: 'tour', filterCategory: 'hikes' }
];

const CATEGORY_PLACEMENT_MAP = new Map([
  ['trekking', { listingPage: 'trekking', filterCategory: null }],
  ['base-camp', { listingPage: 'trekking', filterCategory: 'base-camp' }],
  ['peak-climbing', { listingPage: 'trekking', filterCategory: 'peak-climbing' }],
  ['circuits', { listingPage: 'trekking', filterCategory: 'circuits' }],
  ['luxury-treks', { listingPage: 'trekking', filterCategory: 'luxury-heli' }],
  ['luxury-heli', { listingPage: 'trekking', filterCategory: 'luxury-heli' }],
  ['short-treks', { listingPage: 'trekking', filterCategory: 'short-treks' }],
  ['restricted-area', { listingPage: 'trekking', filterCategory: 'restricted' }],
  ['restricted', { listingPage: 'trekking', filterCategory: 'restricted' }],
  ['cultural-tours', { listingPage: 'tour', filterCategory: 'cultural' }],
  ['cultural', { listingPage: 'tour', filterCategory: 'cultural' }],
  ['nature-wildlife', { listingPage: 'tour', filterCategory: 'nature' }],
  ['nature', { listingPage: 'tour', filterCategory: 'nature' }],
  ['helicopter-tours', { listingPage: 'tour', filterCategory: 'heli' }],
  ['heli', { listingPage: 'tour', filterCategory: 'heli' }],
  ['overland-tours', { listingPage: 'tour', filterCategory: 'overland' }],
  ['overland', { listingPage: 'tour', filterCategory: 'overland' }],
  ['day-hikes', { listingPage: 'tour', filterCategory: 'hikes' }],
  ['hikes', { listingPage: 'tour', filterCategory: 'hikes' }]
]);

// Legacy imported tours whose DB `type` was set to TREK during initial HTML import
const LEGACY_TOUR_SLUGS = new Set([
  'upper-mustang-jeep-tour',
  'upper-mustang-tiji-festival'
]);

const TOUR_BADGE_GRADIENTS = {
  cultural: 'linear-gradient(135deg, #D97706, #B45309)',
  nature: 'linear-gradient(135deg, #059669, #047857)',
  heli: 'linear-gradient(135deg, #0E3458, #1A96C8)',
  overland: 'linear-gradient(135deg, #0284C7, #0369A1)',
  hikes: 'linear-gradient(135deg, #2563EB, #1D4ED8)'
};

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function cleanPlainText(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateSummary(str, maxLen = 155) {
  const clean = cleanPlainText(str);
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function formatDayLabel(days) {
  const n = Math.max(1, Number(days) || 1);
  return `${n} ${n === 1 ? 'Day' : 'Days'}`;
}

function toListingMediaSrc(raw, prefix = '../') {
  if (!raw) return `${prefix}images/hero-himalayas.jpg`;
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  const cleaned = s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
  return cleaned ? `${prefix}${cleaned}` : `${prefix}images/hero-himalayas.jpg`;
}

function resolveCategoryListingMeta(category) {
  if (!category) return null;
  const slug = String(category.slug || '').toLowerCase().trim();
  if (CATEGORY_PLACEMENT_MAP.has(slug)) {
    return CATEGORY_PLACEMENT_MAP.get(slug);
  }
  const combined = `${slug} ${String(category.name || '').toLowerCase()}`;
  if (/(tour|cultural|heritage|heli|wildlife|safari|nature|honeymoon|overland|jeep|hike|cycling|bike)/.test(combined)) {
    let filterCategory = 'cultural';
    if (/heli/.test(combined)) filterCategory = 'heli';
    else if (/wildlife|nature|safari|romance|honeymoon/.test(combined)) filterCategory = 'nature';
    else if (/overland|jeep|pilgrimage/.test(combined)) filterCategory = 'overland';
    else if (/hike|cycl|bike/.test(combined)) filterCategory = 'hikes';
    return { listingPage: 'tour', filterCategory };
  }
  if (/(trek|peak|climb|circuit|base-camp|luxury|restricted)/.test(combined)) {
    let filterCategory = null;
    if (/peak|climb/.test(combined)) filterCategory = 'peak-climbing';
    else if (/luxury|heli/.test(combined)) filterCategory = 'luxury-heli';
    else if (/restricted|wilderness/.test(combined)) filterCategory = 'restricted';
    else if (/circuit|pass/.test(combined)) filterCategory = 'circuits';
    else if (/short|scenic/.test(combined)) filterCategory = 'short-treks';
    else if (/base/.test(combined)) filterCategory = 'base-camp';
    return { listingPage: 'trekking', filterCategory };
  }
  return null;
}

function inferTrekFilterCategory(pkg) {
  const hay = `${pkg.slug || ''} ${pkg.title || ''}`.toLowerCase();
  if (pkg.type === 'PEAK_CLIMB' || /peak|climb/.test(hay)) return 'peak-climbing';
  if (/luxury|heli/.test(hay)) return 'luxury-heli';
  if (/mustang|dolpo|manaslu|tsum|nar-phu|nar phu|kanchenjunga|makalu|restricted/.test(hay)) return 'restricted';
  if (/circuit|pass/.test(hay)) return 'circuits';
  if ((Number(pkg.durationDays) || 0) > 0 && Number(pkg.durationDays) <= 9) return 'short-treks';
  if (/base-camp|base camp|\bebc\b|\babc\b/.test(hay)) return 'base-camp';
  return 'circuits';
}

function inferTourFilterCategory(pkg) {
  const hay = `${pkg.slug || ''} ${pkg.title || ''}`.toLowerCase();
  if (/heli/.test(hay)) return 'heli';
  if (/jeep|overland|kailash|mansarovar|4wd|pilgrim/.test(hay)) return 'overland';
  if (/hike|cycling|bike|bicycle/.test(hay)) return 'hikes';
  if (/safari|chitwan|honeymoon|wildlife|nature|jungle|romance/.test(hay)) return 'nature';
  return 'cultural';
}

function resolveRegionKey(pkg) {
  const reg = pkg.destination && pkg.destination.regionKey ? String(pkg.destination.regionKey).toLowerCase() : '';
  if (reg) {
    if (['ganesh-himal', 'makalu', 'rolwaling'].includes(reg)) return 'remote';
    return reg;
  }
  const hay = `${pkg.slug || ''} ${pkg.title || ''}`.toLowerCase();
  if (/everest|khumbu|gokyo|island-peak|mera-peak|lobuche|pikey|tengboche|ebc/.test(hay)) return 'everest';
  if (/annapurna|mardi|poon|khopra|mohare|panchase|tilicho|nar-phu|abc/.test(hay)) return 'annapurna';
  if (/langtang|gosaikunda|helambu|tamang|yala/.test(hay)) return 'langtang';
  if (/manaslu|tsum/.test(hay)) return 'manaslu';
  if (/mustang/.test(hay)) return 'mustang';
  if (/kanchenjunga/.test(hay)) return 'kanchenjunga';
  if (/kathmandu|chisapani|nagarkot|jamacho/.test(hay)) return 'kathmandu';
  if (/dolpo|makalu|rolwaling|rara|ruby/.test(hay)) return 'remote';
  return 'everest';
}

function resolveDurationBucket(days) {
  const d = Number(days) || 1;
  if (d <= 7) return 'short';
  if (d <= 12) return 'medium';
  return 'long';
}

function resolveDifficultyMeta(diff) {
  const raw = String(diff || 'MODERATE').toUpperCase();
  if (raw === 'EASY') return { key: 'easy-moderate', label: 'easy moderate' };
  if (raw === 'CHALLENGING') return { key: 'challenging', label: 'challenging' };
  if (raw === 'STRENUOUS') return { key: 'strenuous', label: 'strenuous' };
  return { key: 'moderate', label: 'moderate' };
}

function resolvePrimaryImagePath(pkg) {
  const galleries = Array.isArray(pkg.galleries) ? pkg.galleries : [];
  const main = galleries.find((g) => g && g.slot === 'HERO_MAIN' && g.media) || galleries.find((g) => g && g.media);
  const raw = main && main.media ? (main.media.legacyLocalPath || main.media.secureUrl) : '';
  if (!raw) return 'images/hero-himalayas.jpg';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '') || 'images/hero-himalayas.jpg';
}

function resolvePackageListingPlacement(pkg) {
  const catMeta = resolveCategoryListingMeta(pkg.category);
  let listingPage;
  let filterCategory;

  if (catMeta) {
    listingPage = catMeta.listingPage;
    filterCategory = catMeta.filterCategory || (listingPage === 'tour' ? inferTourFilterCategory(pkg) : inferTrekFilterCategory(pkg));
  } else if (pkg.type === 'TOUR' || LEGACY_TOUR_SLUGS.has(pkg.slug)) {
    listingPage = 'tour';
    filterCategory = inferTourFilterCategory(pkg);
  } else {
    listingPage = 'trekking';
    filterCategory = inferTrekFilterCategory(pkg);
  }

  const daysNum = Math.max(1, Number(pkg.durationDays) || 1);
  const priceNum = Math.max(0, Math.round(Number(pkg.startingPriceUsd || 0)));
  const altitudeM = pkg.maxAltitudeM ? Math.round(Number(pkg.maxAltitudeM)) : null;
  const diffMeta = resolveDifficultyMeta(pkg.difficulty);
  const regionKey = resolveRegionKey(pkg);
  const detailFolder = pkg.type === 'TOUR' || LEGACY_TOUR_SLUGS.has(pkg.slug) ? 'tour' : 'trek';
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : {};
  const sidebarBadge = tagsMeta.sidebarBadge && String(tagsMeta.sidebarBadge).trim();
  const catName = pkg.category && pkg.category.name ? String(pkg.category.name).trim() : '';
  const destName = pkg.destination && pkg.destination.name ? String(pkg.destination.name).trim() : '';
  const badgeText = catName || (sidebarBadge && sidebarBadge.toUpperCase() !== 'BEST SELLER' ? sidebarBadge : '') || destName || (listingPage === 'tour' ? 'Curated Tour' : 'Guided Trek');
  const summaryText = truncateSummary(pkg.heroSummary || pkg.overviewHtml || `${pkg.title} — ${formatDayLabel(daysNum)} guided itinerary in Nepal.`);
  const imagePath = resolvePrimaryImagePath(pkg);

  return {
    listingPage,
    filterCategory,
    regionKey,
    durationBucket: resolveDurationBucket(daysNum),
    difficultyKey: diffMeta.key,
    difficultyLabel: diffMeta.label,
    daysNum,
    dayLabel: formatDayLabel(daysNum),
    priceNum,
    priceFormatted: priceNum.toLocaleString('en-US'),
    altitudeM,
    altitudeLabel: altitudeM ? `${altitudeM.toLocaleString('en-US')} m` : (destName || 'Himalayas'),
    detailFolder,
    detailPath: `/${detailFolder}/${pkg.slug}/`,
    imagePath,
    badgeText,
    summaryText,
    destName: destName || 'Nepal Himalayas',
    catName: catName || (listingPage === 'tour' ? 'Guided Tour' : 'Himalayan Trek')
  };
}

function buildTrekCardHtml(pkg, placement, prefix = '../') {
  const imgSrc = toListingMediaSrc(placement.imagePath, prefix);
  const href = `${prefix}${placement.detailFolder}/${pkg.slug}/`;
  const isQuote = Boolean(pkg.priceOnRequest) || placement.priceNum <= 0;
  const seasons = Array.isArray(pkg.bestSeasonsJson) && pkg.bestSeasonsJson.length > 0
    ? pkg.bestSeasonsJson.map((s) => String(s).toLowerCase()).join(' ')
    : 'spring autumn';
  const searchBlob = `${pkg.title || ''} ${placement.destName} ${placement.regionKey} ${placement.difficultyLabel} ${seasons} ${placement.summaryText}`.toLowerCase();
  const priceBlockHtml = isQuote
    ? `<span class="pkg-price-label">Custom quote</span>
                  <strong class="pkg-price-value pkg-price-value--quote">Price on Request</strong>`
    : `<span class="pkg-price-label">Starting from</span>
                  <strong class="pkg-price-value">USD ${escapeHtml(placement.priceFormatted)}</strong>`;

  return `
          <!-- CMS Trek Card: ${escapeHtml(pkg.title)} -->
          <article class="trek-catalog-card pkg-photo-card" data-cms-package-id="${pkg.id}" data-id="${escapeHtml(pkg.slug)}" data-slug="${escapeHtml(pkg.slug)}" data-title="${escapeHtml(String(pkg.title || '').toLowerCase())}" data-region="${escapeHtml(placement.regionKey)}" data-category="${escapeHtml(placement.filterCategory)}" data-duration="${escapeHtml(placement.durationBucket)}" data-days="${placement.daysNum}" data-difficulty="${escapeHtml(placement.difficultyKey)}" data-price="${isQuote ? 0 : placement.priceNum}" data-altitude="${placement.altitudeM || 0}" data-seasons="${escapeHtml(seasons)}" data-popularity="1" data-search="${escapeHtml(searchBlob)}">
            <div class="pkg-photo-media">
              <a href="${escapeHtml(href)}" class="pkg-photo-media-link" aria-label="View ${escapeHtml(pkg.title)}">
                <img loading="lazy" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(pkg.title)} — Nepal Unique Treks" class="pkg-photo-img" decoding="async">
              </a>
            </div>
            <div class="pkg-photo-body">
              <div class="pkg-meta-rating-row" aria-label="${escapeHtml(placement.dayLabel)}, rated 5.0 out of 5">
                <span class="pkg-meta-duration">${escapeHtml(placement.dayLabel)}</span>
                <span class="pkg-meta-dot" aria-hidden="true">•</span>
                <span class="pkg-rating-inline"><span class="pkg-star-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></span><span class="pkg-rating-score">5.0</span></span>
              </div>
              <h3 class="pkg-photo-title"><a href="${escapeHtml(href)}" class="pkg-title-link">${escapeHtml(pkg.title)}</a></h3>
              <div class="pkg-photo-footer">
                <div class="pkg-price-wrap">
                  ${priceBlockHtml}
                </div>
                <div class="pkg-actions-wrap">
                  <a href="${escapeHtml(href)}" class="pkg-btn-view">VIEW TRIP</a>
                </div>
              </div>
            </div>
          </article>`;
}

function buildTourCardHtml(pkg, placement, prefix = '../') {
  const imgSrc = toListingMediaSrc(placement.imagePath, prefix);
  const href = `${prefix}${placement.detailFolder}/${pkg.slug}/`;
  const isQuote = Boolean(pkg.priceOnRequest) || placement.priceNum <= 0;
  const searchBlob = `${pkg.title || ''} ${placement.destName} ${placement.filterCategory} ${placement.dayLabel} ${placement.summaryText}`.toLowerCase();
  const priceBlockHtml = isQuote
    ? `<span class="pkg-price-label">Custom quote</span>
                  <strong class="pkg-price-value pkg-price-value--quote">Price on Request</strong>`
    : `<span class="pkg-price-label">Starting from</span>
                  <strong class="pkg-price-value">USD ${escapeHtml(placement.priceFormatted)}</strong>`;

  return `
          <!-- CMS Tour Card: ${escapeHtml(pkg.title)} -->
          <article class="tour-card pkg-photo-card" data-cms-package-id="${pkg.id}" data-id="${escapeHtml(pkg.slug)}" data-slug="${escapeHtml(pkg.slug)}" data-category="${escapeHtml(placement.filterCategory)}" data-duration="${escapeHtml(placement.durationBucket)}" data-days="${placement.daysNum}" data-price="${isQuote ? 0 : placement.priceNum}" data-title="${escapeHtml(String(pkg.title || '').toLowerCase())}" data-order="1" data-search="${escapeHtml(searchBlob)}">
            <div class="pkg-photo-media">
              <a href="${escapeHtml(href)}" class="pkg-photo-media-link" aria-label="View ${escapeHtml(pkg.title)}">
                <img loading="lazy" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(pkg.title)}" class="pkg-photo-img" decoding="async">
              </a>
            </div>
            <div class="pkg-photo-body">
              <div class="pkg-meta-rating-row" aria-label="${escapeHtml(placement.dayLabel)}, rated 5.0 out of 5">
                <span class="pkg-meta-duration">${escapeHtml(placement.dayLabel)}</span>
                <span class="pkg-meta-dot" aria-hidden="true">&bull;</span>
                <span class="pkg-rating-inline"><span class="pkg-star-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span><span class="pkg-rating-score">5.0</span></span>
              </div>
              <h3 class="pkg-photo-title"><a href="${escapeHtml(href)}" class="pkg-title-link">${escapeHtml(pkg.title)}</a></h3>
              <div class="pkg-photo-footer">
                <div class="pkg-price-wrap">
                  ${priceBlockHtml}
                </div>
                <div class="pkg-actions-wrap">
                  <a href="${escapeHtml(href)}" class="pkg-btn-view">VIEW TRIP</a>
                </div>
              </div>
            </div>
          </article>`;
}

function findCardsBySlug($, containerSelector, cardSelector, slug) {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug) return $([]);
  return $(`${containerSelector}`).find(cardSelector).filter((_i, el) => {
    const $c = $(el);
    const dataSlug = String($c.attr('data-slug') || $c.attr('data-id') || '').trim().toLowerCase();
    if (dataSlug && dataSlug === cleanSlug) return true;
    const href = String($c.find('a[href]').last().attr('href') || '').toLowerCase();
    return href.endsWith(`/${cleanSlug}/`) || href.endsWith(`/${cleanSlug}`);
  });
}

function updateTrekkingCounts($) {
  const cards = $('#treks-container').find('.trek-catalog-card, .pkg-photo-card, .card.trek-item');
  const total = cards.length;
  const regCounts = { all: total };
  const catCounts = { all: total };

  cards.each((_i, el) => {
    const r = String($(el).attr('data-region') || '').trim();
    const c = String($(el).attr('data-category') || '').trim();
    if (r) regCounts[r] = (regCounts[r] || 0) + 1;
    if (c) catCounts[c] = (catCounts[c] || 0) + 1;
  });

  $('#treks-count-display').text(`Showing All ${total} Available Treks`);
  $('#region-pills-status').text(`Select a Himalayan region to instant filter ${total} packages`);
  for (const [key, num] of Object.entries(regCounts)) {
    $(`#badge-count-${key}`).text(String(num));
  }
  $('#filter-category option').each((_i, opt) => {
    const val = $(opt).attr('value');
    const num = catCounts[val] || 0;
    const txt = $(opt).text().replace(/\(\d+\)\s*$/, `(${num})`);
    $(opt).text(txt);
  });
  $('#filter-region option').each((_i, opt) => {
    const val = $(opt).attr('value');
    const num = regCounts[val] || 0;
    const txt = $(opt).text().replace(/\(\d+\)\s*$/, `(${num})`);
    $(opt).text(txt);
  });
}

function updateTourCounts($) {
  const cards = $('#tour-cards-container, #tours-container').first().find('.tour-card, .pkg-photo-card, .card.tour-item');
  const total = cards.length;
  const catCounts = { all: total };

  cards.each((_i, el) => {
    const c = String($(el).attr('data-category') || '').trim();
    if (c) {
      c.split(/\s+/).forEach((tok) => {
        if (tok) catCounts[tok] = (catCounts[tok] || 0) + 1;
      });
    }
  });

  $('#tours-count-display').text(`Showing All ${total} Available Tour Packages`);
  $('.category-pills-hint').text(`Select a travel style to instant filter ${total} tour packages`);
  $('.category-quick-pill').each((_i, btn) => {
    const cat = $(btn).attr('data-category');
    const num = catCounts[cat] || 0;
    const svg = $(btn).find('svg').first();
    const label = $(btn).text().replace(/\(\d+\)\s*$/, '').trim();
    const svgHtml = svg.length ? $.html(svg) + ' ' : '';
    $(btn).html(`${svgHtml}${escapeHtml(label)} (${num})`);
  });
  $('#filter-category option').each((_i, opt) => {
    const val = $(opt).attr('value');
    const num = catCounts[val] || 0;
    const txt = $(opt).text().replace(/\(\d+\)\s*$/, `(${num})`);
    $(opt).text(txt);
  });
}

function upsertPackageCardInHtml(rawHtml, pageType, pkg, placement, prefix = '../') {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const isTour = pageType === 'tour';
  const containerSelector = isTour ? '#tour-cards-container, #tours-container' : '#treks-container';
  const cardSelector = isTour ? '.tour-card, .pkg-photo-card, .card.tour-item' : '.trek-catalog-card, .pkg-photo-card, .card.trek-item';
  const container = $(containerSelector).first();
  if (!container.length) return rawHtml;

  const existing = findCardsBySlug($, containerSelector, cardSelector, pkg.slug);
  const cardHtml = isTour
    ? buildTourCardHtml(pkg, placement, prefix)
    : buildTrekCardHtml(pkg, placement, prefix);

  if (existing.length > 0) {
    const first = existing.first();
    if (existing.length > 1) {
      existing.slice(1).remove();
    }
    if (first.attr('data-cms-package-id') || first.hasClass('trek-item') || first.hasClass('tour-item')) {
      first.replaceWith(cardHtml.trim());
    } else {
      // Preserve hand-crafted pkg-photo-card layout while updating CMS-managed metadata & display fields
      const href = `${prefix}${placement.detailFolder}/${pkg.slug}/`;
      const isQuote = Boolean(pkg.priceOnRequest) || placement.priceNum <= 0;
      first.attr('data-slug', pkg.slug);
      first.attr('data-category', placement.filterCategory);
      first.attr('data-duration', placement.durationBucket);
      first.attr('data-price', String(isQuote ? 0 : placement.priceNum));
      first.attr('data-days', String(placement.daysNum));
      first.attr('data-title', String(pkg.title || '').toLowerCase());
      if (!isTour) {
        first.attr('data-region', placement.regionKey);
        first.attr('data-difficulty', placement.difficultyKey);
        if (placement.altitudeM) first.attr('data-altitude', String(placement.altitudeM));
      }
      first.find('.pkg-title-link, .tour-item-title, .trek-item-title').first().text(pkg.title);
      first.find('.pkg-meta-duration').first().text(placement.dayLabel);
      const priceLabelEl = first.find('.pkg-price-label').first();
      const priceValEl = first.find('.pkg-price-value, .tour-price-value, .trek-price-value').first();
      if (priceLabelEl.length) priceLabelEl.text(isQuote ? 'Custom quote' : 'Starting from');
      if (priceValEl.length) {
        priceValEl.text(isQuote ? 'Price on Request' : `USD ${placement.priceFormatted}`);
        priceValEl.toggleClass('pkg-price-value--quote', isQuote);
      }
      first.find('a.pkg-btn-view, a.pkg-title-link, a.pkg-photo-media-link, a.tour-action-btn, a.trek-action-btn').attr('href', href);
      const img = first.find('img').first();
      if (img.length && placement.imagePath && placement.imagePath !== 'images/hero-himalayas.jpg') {
        img.attr('src', toListingMediaSrc(placement.imagePath, prefix)).attr('alt', pkg.title);
      }
    }
  } else {
    container.prepend(cardHtml + '\n');
  }

  if (isTour) updateTourCounts($);
  else updateTrekkingCounts($);

  return $.html();
}

function removePackageCardFromHtml(rawHtml, pageType, slug) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const isTour = pageType === 'tour';
  const containerSelector = isTour ? '#tour-cards-container, #tours-container' : '#treks-container';
  const cardSelector = isTour ? '.tour-card, .pkg-photo-card, .card.tour-item' : '.trek-catalog-card, .pkg-photo-card, .card.trek-item';
  const existing = findCardsBySlug($, containerSelector, cardSelector, slug);
  if (!existing.length) return null;

  existing.remove();
  if (isTour) updateTourCounts($);
  else updateTrekkingCounts($);
  return $.html();
}

function writeListingFileSafe(filePath, html) {
  if (env.isVercel) return false;
  const mismatches = checkTagBalance(html);
  if (mismatches.length > 0) {
    throw new Error(`Listing HTML failed tag balance validation for ${path.basename(filePath)}: ${mismatches.join(', ')}`);
  }
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      fs.writeFileSync(filePath, html, 'utf8');
      return true;
    } catch (err) {
      if (err && TRANSIENT_FS_LOCK_CODES.has(err.code) && attempt < 11) {
        sleepMsSync(Math.min(50 * (attempt + 1), 250));
        continue;
      }
      if (err && READ_ONLY_FS_CODES.has(err.code)) return false;
      throw err;
    }
  }
  return false;
}

const LISTING_FILE_TARGETS = [
  { pageType: 'trekking', relPath: 'nepal-trekking-packages/index.html', prefix: '../' },
  { pageType: 'trekking', relPath: 'nepal-trekking-packages.html', prefix: '' },
  { pageType: 'tour', relPath: 'nepal-tour-packages/index.html', prefix: '../' },
  { pageType: 'tour', relPath: 'nepal-tour-packages.html', prefix: '' }
];

function syncPackageListingPagesForPackage(pkg, options = null) {
  if (!pkg || !pkg.slug) return { syncedFiles: 0, listingPage: null };
  if (String(pkg.title || '').startsWith('Redirecting to')) {
    return { syncedFiles: 0, listingPage: null };
  }
  const opts = typeof options === 'string'
    ? { previousSlug: options }
    : (options && typeof options === 'object' ? options : {});
  const previousSlug = opts.previousSlug || null;
  const previousListingPage = opts.previousListingPage || null;

  if (env.isVercel) {
    const placement = resolvePackageListingPlacement(pkg);
    return { syncedFiles: 0, listingPage: placement.listingPage };
  }

  if (pkg.status !== 'PUBLISHED') {
    const res = removePackageFromListingPages(pkg.slug);
    if (previousSlug && previousSlug !== pkg.slug) {
      removePackageFromListingPages(previousSlug);
    }
    return { syncedFiles: res.removedFiles, listingPage: null };
  }

  const placement = resolvePackageListingPlacement(pkg);
  let syncedFiles = 0;

  for (const target of LISTING_FILE_TARGETS) {
    const slugChanged = Boolean(previousSlug && previousSlug !== pkg.slug);
    if (target.pageType !== placement.listingPage) {
      // Skip parsing the opposite listing files when the package stayed on the same listing type and slug
      if (previousListingPage && previousListingPage === placement.listingPage && !slugChanged) {
        continue;
      }
    }

    const fullPath = path.join(ROOT_DIR, target.relPath);
    if (!fs.existsSync(fullPath)) continue;
    let raw = fs.readFileSync(fullPath, 'utf8');

    if (slugChanged) {
      const cleaned = removePackageCardFromHtml(raw, target.pageType, previousSlug);
      if (cleaned) raw = cleaned;
    }

    if (target.pageType === placement.listingPage) {
      const nextHtml = upsertPackageCardInHtml(raw, target.pageType, pkg, placement, target.prefix);
      if (nextHtml !== raw && writeListingFileSafe(fullPath, nextHtml)) {
        syncedFiles++;
      }
    } else {
      const removedHtml = removePackageCardFromHtml(raw, target.pageType, pkg.slug);
      if (removedHtml && writeListingFileSafe(fullPath, removedHtml)) {
        syncedFiles++;
      }
    }
  }

  return { syncedFiles, listingPage: placement.listingPage, filterCategory: placement.filterCategory };
}

function removePackageFromListingPages(slug) {
  if (!slug || env.isVercel) return { removedFiles: 0 };
  let removedFiles = 0;
  for (const target of LISTING_FILE_TARGETS) {
    const fullPath = path.join(ROOT_DIR, target.relPath);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    const nextHtml = removePackageCardFromHtml(raw, target.pageType, slug);
    if (nextHtml && writeListingFileSafe(fullPath, nextHtml)) {
      removedFiles++;
    }
  }
  return { removedFiles };
}

module.exports = {
  BASELINE_PACKAGE_CATEGORIES,
  resolveCategoryListingMeta,
  resolvePackageListingPlacement,
  buildTrekCardHtml,
  buildTourCardHtml,
  upsertPackageCardInHtml,
  removePackageCardFromHtml,
  syncPackageListingPagesForPackage,
  removePackageFromListingPages
};
