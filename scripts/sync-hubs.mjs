import fs from 'fs';
import path from 'path';
import {
  REPO_ROOT,
  encodeAssetPath,
  escapeHtmlAttr,
  escapeHtmlText,
  htmlToNormalizedPlainText
} from './lib/trip-utils.mjs';
import { renderPhotoPackageCard } from '../js/package-card.js';

const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'content', 'trip-manifest.json'), 'utf8'));
const activeEntries = manifest.packages.filter(p => !p.deferred);
const tripsBySlug = new Map();

for (const entry of activeEntries) {
  const tripPath = path.join(REPO_ROOT, 'content', 'trips', `${entry.sourceSlug}.json`);
  const data = JSON.parse(fs.readFileSync(tripPath, 'utf8'));
  tripsBySlug.set(entry.sourceSlug, { entry, data });
}

function findBalancedEnd(html, startIdx, tag = 'div') {
  let depth = 0;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = startIdx;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] === '/') {
      depth--;
      if (depth === 0) return m.index + m[0].length;
    } else if (!m[0].endsWith('/>')) {
      depth++;
    }
  }
  return -1;
}

function getShortDesc(data, maxLen = 155) {
  const txt = htmlToNormalizedPlainText(data.heroLead || data.metaDescription || data.title);
  if (txt.length <= maxLen) return txt;
  return `${txt.slice(0, maxLen - 3).replace(/\s+\S*$/, '')}...`;
}

function getHeroImg(data, prefix = '../') {
  const rel = data.galleryImages?.[0] || 'images/logo.png';
  return `${prefix}${encodeAssetPath(rel)}`;
}

function formatPriceText(data) {
  const p = data.pricing?.primaryPriceUsd;
  return p ? `$${p.toLocaleString()}` : 'Price on Request';
}

function mapTrekFilterRegion(entry) {
  const slug = entry.sourceSlug;
  const r = entry.regionLabel;
  if (r === 'Everest') return 'everest';
  if (r === 'Annapurna') return 'annapurna';
  if (r === 'Langtang') return 'langtang';
  if (r === 'Manaslu') return 'manaslu';
  if (r === 'Mustang') return 'mustang';
  if (/everest|gokyo|ama-dablam|island-peak|mera-peak|lobuche|cholatse/.test(slug)) return 'everest';
  if (/annapurna|ghorepani|mardi|jomsom|nar-phu|thorong|chulu|pisang|dhaulagiri|gurung/.test(slug)) return 'annapurna';
  if (/langtang|tamang|helambu|ganesh|ruby-valley|fikuri|naya-kang|paldor/.test(slug)) return 'langtang';
  if (/manaslu|tsum-valley/.test(slug)) return 'manaslu';
  if (/mustang/.test(slug)) return 'mustang';
  return 'remote';
}

const REGION_META = {
  everest: { label: 'Everest Khumbu', cls: 'region-everest' },
  annapurna: { label: 'Annapurna', cls: 'region-annapurna' },
  langtang: { label: 'Langtang & Ganesh', cls: 'region-langtang' },
  manaslu: { label: 'Manaslu Circuit', cls: 'region-manaslu' },
  mustang: { label: 'Mustang', cls: 'region-mustang' },
  remote: { label: 'Remote & Foothills', cls: 'region-remote' }
};

function mapDifficultyBucket(data) {
  const g = String(data.facts?.grade || '').toLowerCase();
  if (/strenuous|extreme|alpine|technical|expedition/.test(g) || data.maxElevationM >= 5600) return 'strenuous';
  if (/challenging|hard|demanding/.test(g) || data.maxElevationM >= 4900) return 'challenging';
  if (/easy/.test(g) && !/moderate/.test(g)) return 'easy-moderate';
  if (/moderate/.test(g)) return 'moderate';
  return data.maxElevationM >= 4800 ? 'challenging' : 'moderate';
}

function mapSeasonsAttr(data) {
  const s = String(data.facts?.['best season'] || 'Spring & Autumn').toLowerCase();
  const list = [];
  if (s.includes('spring') || s.includes('all')) list.push('spring');
  if (s.includes('autumn') || s.includes('fall') || s.includes('all')) list.push('autumn');
  if (s.includes('winter') || s.includes('december') || s.includes('all')) list.push('winter');
  if (s.includes('monsoon') || s.includes('summer') || s.includes('all')) list.push('summer');
  return list.length ? list.join(' ') : 'spring autumn';
}

function mapDurationBucket(days) {
  if (days <= 7) return 'short';
  if (days <= 12) return 'medium';
  return 'long';
}

// =========================================================================
// 1. Rebuild nepal-trekking-packages/index.html & nepal-trekking-packages.html
// =========================================================================
const activeTreks = activeEntries
  .filter(e => e.templateType === 'trek')
  .map(e => tripsBySlug.get(e.sourceSlug));

function formatSeasonSummary(raw = '') {
  const s = String(raw || '').toLowerCase();
  if (s.includes('all year') || s.includes('throughout') || s.includes('any')) return 'Year-Round';
  const list = [];
  if (s.includes('spring') || s.includes('mar')) list.push('Spring');
  if (s.includes('autumn') || s.includes('fall') || s.includes('sep')) list.push('Autumn');
  if (s.includes('winter') || s.includes('dec')) list.push('Winter');
  if (s.includes('monsoon') || s.includes('summer') || s.includes('jun')) list.push('Summer');
  if (!list.length) return 'Spring & Autumn';
  if (list.length === 1) return list[0];
  if (list.length === 4) return 'Year-Round';
  if (list.length === 3) {
    if (list.includes('Spring') && list.includes('Autumn') && list.includes('Winter')) return 'Sep – May';
    if (list.includes('Spring') && list.includes('Autumn') && list.includes('Summer')) return 'Mar – Nov';
    return `${list[0]} & ${list[1]}`;
  }
  return `${list[0]} & ${list[1]}`;
}

const KNOWN_REVIEWS = {
  'everest-base-camp-trek': 142,
  'annapurna-circuit-trek': 118,
  'annapurna-base-camp-trek': 98,
  'langtang-valley-trek': 84,
  'gokyo-lakes-and-cho-la-pass': 76,
  'everest-base-camp-with-cho-la-pass-trek': 76,
  'manaslu-circuit-trek': 64,
  'island-peak-climbing': 56,
  'langtang-gosaikunda-trek': 52,
  'mardi-himal-trek': 48,
  'mera-peak-climbing': 48,
  'pikey-peak-trek': 41,
  'lobuche-peak-climbing': 39,
  'dhaulagiri-circuit-trek': 34,
  'pisang-peak-climbing': 31,
  'naya-kang-peak-climb': 28,
  'chisapani-nagarkot-hike': 91,
  'namobuddha-hiking': 53,
  'sivapuri-hiking': 77,
  'everest-base-camp-trek-with-heli-return': 45,
  'kathmandu-pokhara-tour': 124,
  'everest-base-camp-helicopter-tour': 88,
  'safari-holiday': 82,
  'everest-heli-tour-with-breakfast': 72,
  'kathmandu-lumbini-tours': 67,
  'buddhist-pilgrimage-tour-of-nepal': 67,
  'upper-mustang-overland-jeep-tour': 44
};

function renderTrekCatalogCard(item, idx, prefix) {
  const { entry, data } = item;
  const regKey = mapTrekFilterRegion(entry);
  const regInfo = REGION_META[regKey];
  const diff = mapDifficultyBucket(data);
  const diffLabel = diff === 'easy-moderate' ? 'Easy – Moderate' : diff.charAt(0).toUpperCase() + diff.slice(1);
  const days = data.durationDays || 1;
  const durBucket = mapDurationBucket(days);
  const altM = data.maxElevationM || 1400;
  const priceUsd = data.pricing?.primaryPriceUsd || 0;
  const seasonsAttr = mapSeasonsAttr(data);
  const seasonText = formatSeasonSummary(data.facts?.['best season']);
  const href = `${prefix}${entry.targetDir}/`;
  const imgUrl = getHeroImg(data, prefix);
  const title = entry.serviceName;
  const desc = getShortDesc(data, 145);
  const searchMeta = `${title} ${entry.regionLabel} ${regInfo.label} ${diffLabel} ${seasonText} ${desc}`.toLowerCase();

  const dataAttrs = [
    `data-id="${escapeHtmlAttr(entry.sourceSlug)}"`,
    `data-title="${escapeHtmlAttr(title.toLowerCase())}"`,
    `data-region="${regKey}"`,
    `data-duration="${durBucket}"`,
    `data-days="${days}"`,
    `data-difficulty="${diff}"`,
    `data-price="${priceUsd}"`,
    `data-altitude="${altM}"`,
    `data-seasons="${seasonsAttr}"`,
    `data-popularity="${idx + 1}"`,
    `data-search="${escapeHtmlAttr(searchMeta)}"`
  ].join(' ');

  return renderPhotoPackageCard({
    cardClasses: 'trek-catalog-card pkg-photo-card',
    dataAttrs,
    image: imgUrl,
    alt: `${title} — Nepal Unique Treks`,
    duration: days,
    title,
    href,
    reviews: KNOWN_REVIEWS[entry.sourceSlug] || 0,
    price: priceUsd > 0 ? priceUsd : null,
    indent: '          '
  });
}

const regionCounts = { all: activeTreks.length, everest: 0, annapurna: 0, langtang: 0, manaslu: 0, mustang: 0, remote: 0 };
for (const it of activeTreks) regionCounts[mapTrekFilterRegion(it.entry)]++;

for (const [rel, prefix] of [['nepal-trekking-packages/index.html', '../'], ['nepal-trekking-packages.html', '']]) {
  const full = path.join(REPO_ROOT, rel);
  if (!fs.existsSync(full)) continue;
  let html = fs.readFileSync(full, 'utf8');

  const gridMarker = '<div class="packages-catalog-grid" id="treks-container">';
  const start = html.indexOf(gridMarker);
  const end = findBalancedEnd(html, start, 'div');
  const empIdx = html.indexOf('<div class="catalog-empty-state" id="catalog-empty-state">', start);
  if (start === -1 || end === -1 || empIdx === -1) {
    throw new Error(`Could not locate treks-container or catalog-empty-state in ${rel}`);
  }
  const emptyBlock = html.slice(empIdx, end);

  const cardsHtml = activeTreks.map((it, i) => renderTrekCatalogCard(it, i, prefix)).join('\n\n');
  html = html.slice(0, start) + `${gridMarker}\n${cardsHtml}\n\n          <!-- Empty State (Hidden by default, shown if 0 matches) -->\n          ${emptyBlock}` + html.slice(end);

  // Update pill counts
  for (const [key, count] of Object.entries(regionCounts)) {
    const pillRe = new RegExp(`(<button[^>]*data-region=["']${key}["'][^>]*>[\\s\\S]*?<span class=["']pill-count["']>)\\d+(</span>)`, 'i');
    html = html.replace(pillRe, `$1${count}$2`);
  }

  // Update 34 count copy -> 91
  html = html
    .replace(/\b34\+\s*Handcrafted/g, `${activeTreks.length} Handcrafted`)
    .replace(/\ball 34 official Nepal/gi, `all ${activeTreks.length} official Nepal`)
    .replace(/\bfilter 34 Nepal trekking/gi, `filter ${activeTreks.length} Nepal trekking`)
    .replace(/\bExplore 34 official Nepal/gi, `Explore ${activeTreks.length} official Nepal`)
    .replace(/\bfilter 34\+ official Nepal/gi, `filter ${activeTreks.length} official Nepal`)
    .replace(/\bExplore 34 handcrafted/gi, `Explore ${activeTreks.length} handcrafted`)
    .replace(/\bExplore All 34\+ Trek Packages/gi, `Explore All ${activeTreks.length} Trek Packages`)
    .replace(/Search 34\+ treks/gi, `Search ${activeTreks.length} treks`)
    .replace(/id="results-count">34</g, `id="results-count">${activeTreks.length}<`)
    .replace(/of 34 Himalayan Trekking Packages/g, `of ${activeTreks.length} Himalayan Trekking Packages`)
    .replace(/these 34 trekking/g, `these ${activeTreks.length} trekking`)
    .replace('<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>', '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>')
    .replace('-webkit-appearance: none;\r\n      appearance: none;', '-webkit-appearance: none !important;\r\n      -moz-appearance: none !important;\r\n      appearance: none !important;')
    .replace('-webkit-appearance: none;\n      appearance: none;', '-webkit-appearance: none !important;\n      -moz-appearance: none !important;\n      appearance: none !important;');

  fs.writeFileSync(full, html, 'utf8');
  console.log(`SYNCED ${rel} (${activeTreks.length} trek cards, counts=${JSON.stringify(regionCounts)})`);
}

// =========================================================================
// 2. Rebuild nepal-tour-packages/index.html & nepal-tour-packages.html
// =========================================================================
const activeTours = activeEntries
  .filter(e => e.templateType === 'tour')
  .map(e => tripsBySlug.get(e.sourceSlug));

function classifyTourCats(item) {
  const { entry, data } = item;
  const s = `${entry.sourceSlug} ${entry.serviceName} ${data.heroLead}`.toLowerCase();
  const cats = new Set();
  if (/golden|kathmandu.*pokhara.*chitwan|nepal tours package|nepal experience/.test(s)) cats.add('golden-triangle');
  if (/heli|luxury|honeymoon|christmas/.test(s)) cats.add('luxury-heli');
  if (/safari|chitwan|bardiya|wildlife/.test(s)) cats.add('wildlife');
  if (/sunrise|nagarkot|pokhara|mustang|ghandruk|sarangkot|scenic/.test(s)) cats.add('scenic');
  if (/heritage|culture|cultural|lumbini|vesak|buddhist|temple|village|sirubari|ghale|family|valley|holiday|tour/.test(s)) cats.add('culture');
  if (!cats.size) cats.add('culture');
  return [...cats].join(' ');
}

function renderTourCard(item, idx, prefix) {
  const { entry, data } = item;
  const days = data.durationDays || 1;
  const priceUsd = data.pricing?.primaryPriceUsd || 0;
  const cats = classifyTourCats(item);
  const href = `${prefix}${entry.targetDir}/`;
  const imgUrl = getHeroImg(data, prefix);
  const title = entry.serviceName;
  const desc = getShortDesc(data, 155);
  const grade = data.facts?.grade || 'Easy';
  const trans = data.facts?.transportation ? data.facts.transportation.split(/[.,]/)[0].trim() : 'Private Vehicle';
  const acc = data.facts?.accommodation ? data.facts.accommodation.split(/[.,]/)[0].trim() : 'Hotels & Resorts';
  const act = data.facts?.activity || 'Guided Tour';
  const searchStr = `${title} ${entry.regionLabel} ${cats} ${days} days ${act} ${acc} ${trans} ${grade} ${desc}`.toLowerCase();

  const dataAttrs = [
    `data-category="${escapeHtmlAttr(cats)}"`,
    `data-days="${days}"`,
    `data-price="${priceUsd}"`,
    `data-order="${idx + 1}"`,
    `data-search="${escapeHtmlAttr(searchStr)}"`
  ].join(' ');

  return renderPhotoPackageCard({
    cardClasses: 'tour-card pkg-photo-card',
    dataAttrs,
    image: imgUrl,
    alt: title,
    duration: days,
    title,
    href,
    reviews: KNOWN_REVIEWS[entry.sourceSlug] || 0,
    price: priceUsd > 0 ? priceUsd : null,
    indent: '          '
  });
}

for (const [rel, prefix] of [['nepal-tour-packages/index.html', '../'], ['nepal-tour-packages.html', '']]) {
  const full = path.join(REPO_ROOT, rel);
  if (!fs.existsSync(full)) continue;
  let html = fs.readFileSync(full, 'utf8');
  const marker = 'id="tour-cards-container"';
  const mIdx = html.indexOf(marker);
  const divStart = html.lastIndexOf('<div', mIdx);
  const divEnd = findBalancedEnd(html, divStart, 'div');
  const openTagEnd = html.indexOf('>', divStart) + 1;
  const cardsHtml = activeTours.map((it, i) => renderTourCard(it, i, prefix)).join('\n\n');
  html = html.slice(0, openTagEnd) + `\n\n${cardsHtml}\n\n        ` + html.slice(divEnd - 6);
  html = html
    .replace(/Explore 6 official Nepal tour packages/gi, `Explore ${activeTours.length} official Nepal tour packages`)
    .replace(/id="tour-active-count">6</g, `id="tour-active-count">${activeTours.length}<`)
    .replace(/of 6 Handcrafted Nepal Tour Packages/g, `of ${activeTours.length} Handcrafted Nepal Tour Packages`);
  fs.writeFileSync(full, html, 'utf8');
  console.log(`SYNCED ${rel} (${activeTours.length} tour cards)`);
}

// =========================================================================
// 3. Sync 12 Peak & Region Hub Card Grids + Table/Anchor Fixes
// =========================================================================
function renderHubExoticCard(item) {
  const { entry, data } = item;
  const days = data.durationDays || 1;
  const priceStr = formatPriceText(data);
  const href = `../${entry.targetDir}/`;
  const imgUrl = getHeroImg(data, '../');
  const title = entry.serviceName;
  const desc = getShortDesc(data, 125);
  return `          <div class="exotic-trek-card" style="background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.05); display: flex; flex-direction: column;">
            <div style="position: relative; height: 200px;"><img src="${escapeHtmlAttr(imgUrl)}" alt="${escapeHtmlAttr(title)}" style="width:100%; height:100%; object-fit:cover;" loading="lazy"><span style="position: absolute; top: 12px; right: 12px; background: var(--color-primary-navy); color: white; padding: 4px 10px; border-radius: 14px; font-weight: 700; font-size: 0.75rem;">${days} ${days === 1 ? 'DAY' : 'DAYS'}</span></div>
            <div style="padding: 20px; flex: 1; display: flex; flex-direction: column; justify-content: space-between;">
              <div><h3 style="font-size: 1.25rem; color: var(--color-primary-navy); margin-bottom: 6px; font-weight: 700;">${escapeHtmlText(title)}</h3><p style="color: var(--color-neutral-600); font-size: 0.88rem; line-height: 1.5; margin-bottom: 16px;">${escapeHtmlText(desc)}</p></div>
              <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--color-neutral-100); padding-top: 14px;">
                <div><span style="font-size: 0.72rem; color: var(--color-neutral-500); text-transform: uppercase;">${data.pricing?.primaryPriceUsd ? 'From' : 'Quote'}</span><strong style="display: block; font-size: 1.15rem; color: var(--color-primary-navy);">${escapeHtmlText(priceStr)}</strong></div>
                <a href="${escapeHtmlAttr(href)}" style="color: #087F52; font-weight: 700; font-size: 0.9rem; text-decoration: none;">Explore →</a>
              </div>
            </div>
          </div>`;
}

const HUB_SLUGS = {
  'peak-climbing-nepal/index.html': [
    'island-peak-climbing', 'mera-peak-climbing', 'lobuche-peak-climbing', 'pisang-peak-climbing',
    'chulu-west-peak-climbing', 'chulu-far-east-peak-climbing', 'paldor-peak-climbing', 'naya-kang-peak-climb',
    'mt-cholatse-peak', 'mardi-himal-peak-climbing', 'dhaulagiri-trek-and-dhampus-peak',
    'everest-base-camp-with-island-peak-climbing', 'everest-base-camp-with-lobuche-peak-climbing',
    'everest-high-pass-with-island-peak'
  ],
  'everest-region-treks/index.html': activeEntries
    .filter(e => e.regionLabel === 'Everest' || ['island-peak-climbing', 'mt-cholatse-peak'].includes(e.sourceSlug))
    .map(e => e.sourceSlug),
  'annapurna-region-treks/index.html': activeEntries
    .filter(e => e.regionLabel === 'Annapurna' || /annapurna|dhaulagiri|mardi|chulu|pisang|gurung/.test(e.sourceSlug))
    .map(e => e.sourceSlug),
  'langtang-region-treks/index.html': activeEntries
    .filter(e => e.regionLabel === 'Langtang' || ['naya-kang-peak-climb', 'paldor-peak-climbing', 'chisapani-helambu-trek', 'panch-pokhari-trek'].includes(e.sourceSlug))
    .map(e => e.sourceSlug),
  'manaslu-region-treks/index.html': activeEntries
    .filter(e => e.regionLabel === 'Manaslu')
    .map(e => e.sourceSlug),
  'mustang-region-treks/index.html': activeEntries
    .filter(e => e.regionLabel === 'Mustang')
    .map(e => e.sourceSlug),
  'dolpo-region-treks/index.html': ['upper-dolpo-trek', 'lower-dolpo-trek'],
  'kanchenjunga-region-treks/index.html': ['kanchenjunga-base-camp-trek', 'kanchenjunga-trek'].filter(s => tripsBySlug.has(s)),
  'makalu-region-treks/index.html': ['makalu-base-camp-trek'],
  'ganesh-himal-region-treks/index.html': [
    'ganesh-himal-view-trek', 'ganesh-himal-base-camp-trek', 'ganesh-himal-rupina-la-trek',
    'ganesh-himal-singla-pass-trek', 'ganesh-himal-ruby-valley-trek', 'ruby-valley-trekking', 'paldor-peak-climbing'
  ],
  'rolwaling-region-treks/index.html': ['rolwaling-trek', 'mt-cholatse-peak', 'panch-pokhari-trek'],
  'restricted-area-treks-nepal/index.html': [
    'manaslu-circuit-trek', 'tsum-valley-trek', 'manaslu-circuit-trek-with-tsum-valley',
    'upper-mustang-trek', 'upper-dolpo-trek', 'lower-dolpo-trek',
    'kanchenjunga-trek', 'nar-phu-valley-trek', 'nar-phu-valley-kang-la-pass-trek', 'mustang-damodar-kunda-trek'
  ]
};

for (const [rel, slugList] of Object.entries(HUB_SLUGS)) {
  const full = path.join(REPO_ROOT, rel);
  if (!fs.existsSync(full)) continue;
  let html = fs.readFileSync(full, 'utf8');
  const exIdx = html.indexOf('<div class="exotic-trek-card"');
  if (exIdx === -1) continue;
  const gridStart = html.lastIndexOf('<div', exIdx - 1);
  const gridEnd = findBalancedEnd(html, gridStart, 'div');
  const openTagEnd = html.indexOf('>', gridStart) + 1;

  const uniqueSlugs = [...new Set(slugList)].filter(s => tripsBySlug.has(s));
  const cardsHtml = uniqueSlugs.map(s => renderHubExoticCard(tripsBySlug.get(s))).join('\n');
  html = html.slice(0, openTagEnd) + `\n${cardsHtml}\n        </div>` + html.slice(gridEnd);

  // Fix stale links inside langtang-region-treks
  html = html
    .replace(/\.\.\/trek\/tamang-heritage-trail\//g, '../trek/tamang-heritage-trail-trek/')
    .replace(/\.\.\/trek\/helambu-circuit-trek\//g, '../trek/helambu-trek/');

  fs.writeFileSync(full, html, 'utf8');
  console.log(`SYNCED ${rel} (${uniqueSlugs.length} cards)`);
}

// =========================================================================
// 4. Sync index.html Carousels & Popular Treks Static Fallback Cards
// =========================================================================
{
  const full = path.join(REPO_ROOT, 'index.html');
  let html = fs.readFileSync(full, 'utf8');

  const cardUpdates = [
    // Popular Treks fallback cards (#treks-grid-container)
    { slug: 'everest-base-camp-trek', titleMatch: 'Everest Base Camp Trek' },
    { slug: 'annapurna-base-camp-trek', titleMatch: 'Annapurna Base Camp Trek' },
    { slug: 'manaslu-circuit-trek', titleMatch: 'Manaslu Circuit Trek' },
    { slug: 'mardi-himal-trek', titleMatch: 'Mardi Himal Ridge Trek' },
    { slug: 'everest-base-camp-cho-la-pass-gokyo-trek', titleMatch: 'Everest Base Camp with Cho La Pass' },
    { slug: 'langtang-valley-trek', titleMatch: 'Langtang Valley Trek' }
  ];

  // Rewrite #peak-carousel-container cards cleanly using real peak climbing packages
  const peakItems = [
    { slug: 'island-peak-climbing', reviews: 56 },
    { slug: 'mera-peak-climbing', reviews: 48 },
    { slug: 'lobuche-peak-climbing', reviews: 39 },
    { slug: 'naya-kang-peak-climb', reviews: 28 },
    { slug: 'pisang-peak-climbing', reviews: 31 }
  ].map(c => ({ ...c, ...tripsBySlug.get(c.slug) }));

  function renderCarouselCard(cfg) {
    const { entry, data, reviews } = cfg;
    const days = data.durationDays || 1;
    const imgUrl = getHeroImg(data, '');
    const href = `${entry.targetDir}/`;
    const priceUsd = data.pricing?.primaryPriceUsd ?? null;
    return renderPhotoPackageCard({
      cardClasses: 'exotic-trek-card peak-package-card pkg-photo-card',
      image: imgUrl,
      alt: entry.serviceName,
      duration: days,
      title: entry.serviceName,
      href,
      reviews,
      price: priceUsd,
      indent: '              '
    });
  }

  // Update #peak-carousel-container
  {
    const pIdx = html.indexOf('id="peak-carousel-container"');
    const pStart = html.lastIndexOf('<div', pIdx);
    const pEnd = findBalancedEnd(html, pStart, 'div');
    const pOpenEnd = html.indexOf('>', pStart) + 1;
    html = html.slice(0, pOpenEnd) + '\n' + peakItems.map(it => renderCarouselCard(it)).join('\n') + '\n            </div>' + html.slice(pEnd);
  }

  // Update #tour-carousel-container
  const tourCarouselItems = [
    { slug: 'kathmandu-pokhara-tour', reviews: 124 },
    { slug: 'safari-holiday', reviews: 82 },
    { slug: 'kathmandu-lumbini-tours', reviews: 67 },
    { slug: 'everest-base-camp-helicopter-tour', reviews: 88 },
    { slug: 'upper-mustang-overland-jeep-tour', reviews: 44 }
  ].map(c => ({ ...c, ...tripsBySlug.get(c.slug) }));

  {
    const tIdx = html.indexOf('id="tour-carousel-container"');
    const tStart = html.lastIndexOf('<div', tIdx);
    const tEnd = findBalancedEnd(html, tStart, 'div');
    const tOpenEnd = html.indexOf('>', tStart) + 1;
    html = html.slice(0, tOpenEnd) + '\n' + tourCarouselItems.map(it => renderCarouselCard(it)).join('\n') + '\n            </div>' + html.slice(tEnd);
  }

  // Update static fallback cards in #treks-grid-container to match js/trek-finder.js prices/days
  const tgStart = html.indexOf('id="treks-grid-container"');
  const tgEnd = findBalancedEnd(html, html.lastIndexOf('<div', tgStart), 'div');
  let tgSlice = html.slice(tgStart, tgEnd);
  const fallbackTreks = [
    { title: 'Everest Base Camp Trek', days: 15, price: 1395, reviews: 142, region: 'everest', slug: 'everest-base-camp-trek', image: 'images/treks/everest-base-camp/everest-base-camp-trekking-group-mountain-panorama-11.jpg', alt: 'Everest Base Camp Trek Panoramic View' },
    { title: 'Annapurna Base Camp Trek', days: 13, price: 1100, reviews: 98, region: 'annapurna', slug: 'annapurna-base-camp-trek', image: 'images/treks/annapurna-base-camp/annapurna-base-camp-annapurna-range-sunrise-03.jpg', alt: 'Annapurna Base Camp Sanctuary Sunrise Panorama' },
    { title: 'Manaslu Circuit Trek', days: 15, price: 1050, reviews: 64, region: 'manaslu', slug: 'manaslu-circuit-trek', image: 'images/treks/manaslu-circuit/manaslu-circuit-village-prayer-flags-13.jpg', alt: 'Manaslu Circuit Trek' },
    { title: 'Mardi Himal Trek', days: 10, price: 895, reviews: 48, region: 'annapurna', slug: 'mardi-himal-trek', image: 'images/treks/mardi-himal/mardi-himal-high-camp-sunrise-06.jpg', alt: 'Mardi Himal Trek' },
    { title: 'Gokyo Cho La Pass Trek', days: 15, price: 1500, reviews: 76, region: 'everest', slug: 'gokyo-lakes-and-cho-la-pass', image: 'images/treks/gokyo-lakes/gokyo-trek-turquoise-lake-panorama-13.jpg', alt: 'Gokyo Cho La Pass Trek' },
    { title: 'Langtang Valley Trek', days: 10, price: 295, reviews: 84, region: 'langtang', slug: 'langtang-valley-trek', image: 'images/treks/langtang-valley/langtang-trek-snowy-mountain-landscape-05.jpg', alt: 'Langtang Valley Trek' }
  ];
  const tgOpenEnd = tgSlice.indexOf('>') + 1;
  tgSlice = tgSlice.slice(0, tgOpenEnd) + '\n' + fallbackTreks.map(t => renderPhotoPackageCard({
    cardClasses: 'exotic-trek-card pkg-photo-card',
    dataAttrs: `data-region="${t.region}"`,
    image: t.image,
    alt: t.alt,
    duration: t.days,
    title: t.title,
    href: `trek/${t.slug}/`,
    reviews: t.reviews,
    price: t.price,
    indent: '            '
  })).join('\n\n') + '\n          </div>';
  html = html.slice(0, tgStart) + tgSlice + html.slice(tgEnd);

  // Update static fallback cards in #act-packages-grid to match js/activity-packages.js
  {
    const actIdx = html.indexOf('id="act-packages-grid"');
    if (actIdx !== -1) {
      const actStart = html.lastIndexOf('<div', actIdx);
      const actEnd = findBalancedEnd(html, actStart, 'div');
      const actOpenEnd = html.indexOf('>', actStart) + 1;
      const fallbackAct = [
        { title: 'Everest Base Camp Trek', days: 15, price: 1395, reviews: 142, slug: 'everest-base-camp-trek', image: 'images/treks/everest-base-camp/everest-base-camp-trekkers-team-circle-02.jpg' },
        { title: 'Annapurna Circuit Trek', days: 14, price: 1295, reviews: 118, slug: 'annapurna-circuit-trek', image: 'images/treks/annapurna-circuit/annapurna-circuit-tilicho-lake-trekking-group-tilicho-lake-11.jpg' },
        { title: 'Manaslu Circuit Trek', days: 15, price: 1050, reviews: 64, slug: 'manaslu-circuit-trek', image: 'images/treks/manaslu-circuit/manaslu-circuit-mountain-sunrise-04.jpg' }
      ];
      const actHtml = fallbackAct.map(a => renderPhotoPackageCard({
        cardClasses: 'act-package-card pkg-photo-card',
        image: a.image,
        alt: a.title,
        duration: a.days,
        title: a.title,
        href: `trek/${a.slug}/`,
        reviews: a.reviews,
        price: a.price,
        indent: '              '
      })).join('\n\n');
      html = html.slice(0, actOpenEnd) + '\n' + actHtml + '\n            </div>' + html.slice(actEnd);
    }
  }

  fs.writeFileSync(full, html, 'utf8');
  console.log('SYNCED index.html carousels & fallback cards');
}

// =========================================================================
// 5. Fix trekking-regions-nepal/index.html 38 legacy broken links
// =========================================================================
{
  const full = path.join(REPO_ROOT, 'trekking-regions-nepal/index.html');
  let html = fs.readFileSync(full, 'utf8');
  const remap = {
    '../trek/chisapani-nagarkot-trek/': '../trek/chisapani-nagarkot-hike/',
    '../trek/yala-peak-climbing/': '../trek/naya-kang-peak-climb/',
    '../trek/kanchenjunga-circuit-trek/': '../trek/kanchenjunga-base-camp-trek/',
    '../trek/annapurna-view-trek/': '../trek/annapurna-panorama-trekking/',
    '../trek/ebc-chola-pass-gokyo-trek/': '../trek/everest-base-camp-with-cho-la-pass-trek/',
    '../trek/everest-chola-and-renjo-la-pass-trek/': '../trek/everest-three-passes-trek/',
    '../trek/three-high-passes-with-island-peak-climb/': '../trek/everest-high-pass-with-island-peak/',
    '../trek/everest-base-camp-trek-with-island-peak-climb/': '../trek/everest-base-camp-with-island-peak-climbing/',
    '../trek/gokyo-lake-with-renjo-la-pass-trek/': '../trek/gokyo-renjo-la-pass-trek-15-days/',
    '../trek/gokyo-lake-trek-with-helicopter-return/': '../trek/everest-base-camp-trek-with-heli-return/',
    '../trek/tengboche-trek/': '../trek/everest-view-trek/',
    '../trek/gokyo-lakes-luxury-trek/': '../trek/everest-base-camp-luxury-trek/',
    '../trek/everest-base-camp-trek-heli-return/': '../trek/everest-base-camp-trek-with-heli-return/',
    '../trek/everest-base-camp-trek-16-days/': '../trek/everest-base-camp-trek/',
    '../trek/everest-base-camp-trek-without-flight/': '../trek/everest-base-camp-trek-by-road/',
    '../trek/short-annapurna-base-camp-trek/': '../trek/annapurna-base-camp-short-trek/',
    '../trek/north-annapurna-base-camp-trek/': '../trek/annapurna-base-camp-trek/',
    '../trek/annapurna-base-camp-heli-return/': '../trek/annapurna-base-camp-short-trek/',
    '../trek/classic-annapurna-circuit-trek/': '../trek/annapurna-circuit-trek/',
    '../trek/annapurna-circuit-with-tilicho-lake/': '../trek/annapurna-circuit-trek-with-tilicho-lake/',
    '../trek/ghorepani-poon-hill-with-mardi-himal-trek/': '../trek/mardi-himal-trek/',
    '../trek/abc-with-mardi-himal-trek/': '../trek/annapurna-base-camp-trek/',
    '../trek/annapurna-base-camp-trek-via-poon-hill/': '../trek/poon-hill-abc-trek/',
    '../trek/annapurna-luxury-trek/': '../trek/luxury-ghorepani-ghandruk-trek/',
    '../trek/annapurna-circuit-luxury-trek/': '../trek/annapurna-circuit-trek/',
    '../trek/manaslu-circuit-trek-12-days/': '../trek/short-manaslu-circuit-trek/',
    '../trek/gosaikunda-trek/': '../trek/langtang-gosaikunda-trek/',
    '../trek/tamang-heritage-trail-with-langtang-valley-trek/': '../trek/tamang-heritage-trail-trek/',
    '../trek/langtang-gosaikunda-helambu-trek/': '../trek/langtang-valley-ganjala-pass-helambu-trek/',
    '../tour/upper-mustang-jeep-tour/': '../tour/upper-mustang-overland-jeep-tour/',
    '../tour/upper-mustang-tiji-festival/': '../trek/mustang-tiji-festival-trek/',
    '../trek/kanchenjunga-trek-without-flight/': '../trek/kanchenjunga-base-camp-trek/',
    '../tour/one-day-kathmandu-city-tour/': '../tour/kathmandu-valley-day-tours/',
    '../tour/kailash-mansarovar-yatra/': '../nepal-tour-packages/',
    '../tour/cycling-tour-around-kathmandu-valley/': '../tour/kathmandu-valley-day-tours/',
    '../tour/jamacho-hike/': '../trek/sivapuri-hiking/',
    '../tour/rara-lake-jeep-tour/': '../trek/rara-lake-trek/',
    '../tour/7-day-rara-lake-jeep-tour/': '../trek/rara-lake-trek/'
  };
  for (const [oldHref, newHref] of Object.entries(remap)) {
    html = html.split(oldHref).join(newHref);
  }
  fs.writeFileSync(full, html, 'utf8');
  console.log('SYNCED trekking-regions-nepal/index.html legacy links');
}

// =========================================================================
// 6. Site-wide Mega-Menu & Header Dropdown Link Fix across non-batch HTML & Templates
//    (Batch pages will be rebuilt cleanly from templates right after)
// =========================================================================
const batchHtmlSet = new Set(activeEntries.map(e => e.targetHtmlPath.replace(/\\/g, '/')));
function safeWriteFileSync(filePath, content) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      fs.writeFileSync(filePath, content, 'utf8');
      return;
    } catch (err) {
      if (attempt === 4) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120 * attempt);
    }
  }
}

let menuFixCount = 0;
function walkFixHtml(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (['node_modules', 'dist', '.git', 'scratch', 'public', 'content', 'uploads', 'thumb', 'images', 'video', '.cursor'].includes(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      walkFixHtml(full);
    } else if (name.endsWith('.html')) {
      const rel = path.relative(REPO_ROOT, full).replace(/\\/g, '/');
      if (batchHtmlSet.has(rel)) continue;
      const orig = fs.readFileSync(full, 'utf8');
      let updated = orig
        .replace(/tour\/lumbini-birthplace-of-buddha-tour\/(" class="nav-dropdown-link"><span>Lumbini Buddhist Tour<\/span>\s*<span class="days-badge">)4 DAYS(<\/span>)/g, 'tour/kathmandu-lumbini-tours/$16 DAYS$2')
        .replace(/tour\/lumbini-birthplace-of-buddha-tour\//g, 'tour/kathmandu-lumbini-tours/')
        .replace(/(tour\/chitwan-national-park-safari\/" class="nav-dropdown-link"><span>Chitwan Jungle Safari<\/span>\s*<span class="days-badge">)3 DAYS(<\/span>)/g, '$17 DAYS$2');
      if (updated !== orig) {
        safeWriteFileSync(full, updated);
        menuFixCount++;
      }
    }
  }
}
walkFixHtml(REPO_ROOT);
console.log(`SYNCED header/mega-menu links across ${menuFixCount} non-batch HTML/template files`);

// =========================================================================
// 7. Fix legacy mega-menu links in bespoke trek/pikey-peak-trek/index.html
// =========================================================================
{
  const pikeyPath = path.join(REPO_ROOT, 'trek', 'pikey-peak-trek', 'index.html');
  if (fs.existsSync(pikeyPath)) {
    let html = fs.readFileSync(pikeyPath, 'utf8');
    const pikeyRemap = {
      '../../trek/tent-peak-climbing/': '../../peak-climbing-nepal/',
      '../../trek/everest-cho-la-pass-trek/': '../../trek/everest-base-camp-with-cho-la-pass-trek/',
      '../../trek/renjo-la-pass-trek/': '../../trek/gokyo-renjo-la-pass-trek-15-days/',
      '../../trek/everest-luxury-lodge-trek/': '../../trek/everest-base-camp-luxury-trek/',
      '../../trek/ebc-heli-trek/': '../../trek/everest-base-camp-trek-with-heli-return/',
      '../../trek/gokyo-renjo-la-luxury-trek/': '../../trek/gokyo-renjo-la-pass-trek-15-days/',
      '../../trek/abc-short-trek/': '../../trek/annapurna-base-camp-short-trek/',
      '../../trek/tilicho-lake-circuit-trek/': '../../trek/annapurna-circuit-trek-with-tilicho-lake/',
      '../../trek/nar-phu-annapurna-circuit/': '../../trek/nar-phu-valley-kang-la-pass-trek/',
      '../../trek/sikles-kapuche-lake-trek/': '../../annapurna-region-treks/',
      '../../trek/tamang-heritage-trail/': '../../trek/tamang-heritage-trail-trek/',
      '../../trek/helambu-cultural-trek/': '../../trek/helambu-trek/',
      '../../trek/khaptad-national-park-trek/': '../../trek/rara-lake-trek/'
    };
    for (const [oldH, newH] of Object.entries(pikeyRemap)) {
      html = html.split(oldH).join(newH);
    }
    safeWriteFileSync(pikeyPath, html);
    console.log('SYNCED trek/pikey-peak-trek/index.html legacy menu links');
  }
}

// =========================================================================
// 8. Ensure type="module" on hub scripts & strip dead missing footer tags
// =========================================================================
{
  const hubScriptTargets = [
    'index.html',
    'nepal-trekking-packages/index.html',
    'nepal-trekking-packages.html',
    'nepal-tour-packages/index.html',
    'nepal-tour-packages.html',
    'trekking-regions-nepal/index.html',
    ...Object.keys(HUB_SLUGS)
  ];
  let bundledScriptFixes = 0;
  for (const rel of hubScriptTargets) {
    const full = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const orig = fs.readFileSync(full, 'utf8');
    let updated = orig
      .replace(/<script\s+src="([^"]*\/?(?:js\/)?(?:header-scroll|mega-menu|hero-video|how-it-works-carousel|regions-hub)\.js[^"]*)"><\/script>/gi, '<script type="module" src="$1"></script>')
      .replace(/<link\b[^>]*href="\.\.\/footer\.css\?v=1"[^>]*>\s*/gi, '')
      .replace(/<script\b[^>]*src="\.\.\/js\/footer-interactions\.js"[^>]*><\/script>\s*/gi, '');
    if (updated !== orig) {
      safeWriteFileSync(full, updated);
      bundledScriptFixes++;
    }
  }
  console.log(`SYNCED Vite module script attributes across ${bundledScriptFixes} hub/landing pages`);
}
