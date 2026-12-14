import fs from 'fs';
import path from 'path';
import {
  REPO_ROOT,
  cleanSourceCopy,
  encodeAssetPath,
  escapeHtmlAttr,
  escapeHtmlText,
  loadGearProfiles,
  loadTripManifest,
  parseTripFilterArgs
} from './lib/trip-utils.mjs';
import { buildPackingSectionHtml } from './lib/packing-template.mjs';
import { buildDetailsSectionHtml } from './lib/details-template.mjs';
import { renderIncludesSection } from './lib/includes-template.mjs';
import {
  deriveSixHighlightCards,
  getHighlightsShowcaseHeading,
  renderHighlightsShowcaseHtml
} from './lib/highlights-showcase.mjs';

function smartTruncate(str = '', maxLen = 36) {
  const s = cleanSourceCopy(str);
  if (s.length <= maxLen) return s;
  const sub = s
    .slice(0, maxLen)
    .replace(/\s+\S*$/, '')
    .replace(/\s+(?:and|or|to|via|with|from|in|at|of|for)$/i, '')
    .trim();
  return sub || s.slice(0, maxLen).trim();
}

function cleanFactsMap(trip) {
  const f = {};
  for (const [k, v] of Object.entries(trip.facts || {})) {
    let val = cleanSourceCopy(v);
    if (k === 'max elevation' && /^\d[\d,]*$/.test(val)) {
      val = `${Number(val.replace(/,/g, '')).toLocaleString()} m`;
    }
    f[k] = val;
  }
  return f;
}

function rewriteInternalLinksAndHighlights(overviewHtml, trip, manifest) {
  let html = String(overviewHtml || '');
  const bySlug = new Map(manifest.packages.map(p => [p.sourceSlug, p]));

  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/trip\/([a-z0-9-]+)\/?/gi, (m, slug) => {
    const target = bySlug.get(slug.toLowerCase());
    if (target && !target.deferred) return `../../${target.targetDir}/`;
    return '../../nepal-tour-packages/';
  });
  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/region\/([a-z0-9-]+)\/?/gi, (m, rSlug) => {
    if (rSlug.includes('everest')) return '../../everest-region-treks/';
    if (rSlug.includes('annapurna')) return '../../annapurna-region-treks/';
    if (rSlug.includes('langtang')) return '../../langtang-region-treks/';
    if (rSlug.includes('manaslu')) return '../../manaslu-region-treks/';
    if (rSlug.includes('mustang')) return '../../mustang-region-treks/';
    if (rSlug.includes('dolpo')) return '../../dolpo-region-treks/';
    if (rSlug.includes('kanchenjunga')) return '../../kanchenjunga-region-treks/';
    if (rSlug.includes('peak')) return '../../peak-climbing-nepal/';
    return '../../nepal-trekking-packages/';
  });
  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/activity\/([a-z0-9-]+)\/?/gi, '../../nepal-trekking-packages/');
  html = html.replace(/href="https?:\/\/(?:www\.)?nepaluniquetreks\.com\/?"/gi, 'href="../../index.html"');

  // Always strip inline Highlights heading + list from overview prose so it never duplicates the top cards
  let extractedHighlights = Array.isArray(trip.highlights) ? trip.highlights.map(cleanSourceCopy).filter(Boolean) : [];
  const hlRe = /<h[1-4][^>]*>(?:(?!(?:<\/h[1-4]>)).)*Highlights(?:(?!(?:<\/h[1-4]>)).)*<\/h[1-4]>\s*(?:<p>[\s\S]*?<\/p>\s*)*(<ul[\s\S]*?<\/ul>)/gi;
  for (const m of [...html.matchAll(hlRe)]) {
    if (extractedHighlights.length < 3) {
      const items = [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
        .map(x => cleanSourceCopy(x[1].replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"')))
        .filter(Boolean);
      if (items.length >= 3) {
        extractedHighlights = items.slice(0, 8);
      }
    }
    html = html.replace(m[0], '').trim();
  }

  return { cleanedOverviewHtml: cleanSourceCopy(html), extractedHighlights };
}

function cleanAssetUrl(relPath) {
  return `../../${encodeAssetPath(relPath)}`;
}

function deriveHighlights(trip, extractedHighlights = []) {
  const sourceHl = extractedHighlights.length >= 3 ? extractedHighlights : (trip.highlights || []);
  if (sourceHl.length >= 3) {
    return sourceHl.slice(0, 6).map(raw => {
      const txt = cleanSourceCopy(raw);
      const sepMatch = txt.match(/:\s+|\s+[–—]\s+/);
      if (sepMatch && sepMatch.index > 5 && sepMatch.index < 54) {
        const prefix = txt.slice(0, sepMatch.index).trim();
        const openParens = (prefix.match(/\(/g) || []).length;
        const closeParens = (prefix.match(/\)/g) || []).length;
        const remainder = txt.slice(sepMatch.index + sepMatch[0].length).trim();
        if (openParens === closeParens && remainder.length > 8) {
          return { title: prefix, desc: remainder };
        }
      }
      return { title: '', desc: txt };
    });
  }
  const f = cleanFactsMap(trip);
  const actTitle = f.activity
    ? f.activity.replace(/\b([a-z])/g, (_, ch) => ch.toUpperCase()).replace(/\b(And|Or|Of|In|To)\b/g, w => w.toLowerCase())
    : (trip.templateType === 'tour' ? 'Sightseeing & Cultural Discovery' : 'Guided Exploration');
  const daysNum = Number(trip.durationDays) || 1;
  const durationTitle = `${daysNum} ${daysNum === 1 ? 'Day' : 'Days'} ${trip.templateType === 'tour' ? 'Guided Program' : 'Himalayan Itinerary'}`;
  const fallbackCards = [
    {
      title: durationTitle,
      desc: cleanSourceCopy(`${trip.title} featuring max altitude ${f['max elevation'] || `${trip.maxElevationM} m`} across the ${trip.regionLabel} corridor.`)
    },
    {
      title: actTitle,
      desc: cleanSourceCopy(`Led by certified English-speaking Nepal Unique Treks local specialists (${f['treks type'] || 'Guided Package'}).`)
    },
    {
      title: 'Accommodation & Transport',
      desc: cleanSourceCopy(`Accommodation: ${f.accommodation || 'Hotel & Lodge'} • Transport: ${f.transportation || 'Private Tourist Vehicle'}.`)
    },
    {
      title: 'Best Time & Seasonality',
      desc: cleanSourceCopy(`Best Season: ${f['best season'] || 'Spring & Autumn'} • Difficulty Grade: ${f.grade || 'Easy to Moderate'}.`)
    }
  ];
  if (trip.templateType === 'tour') {
    const seen = new Set();
    const dayStops = [];
    for (const d of trip.itinerary || []) {
      if (/arrival|welcome|departure|return journey|final departure|drive back to|fly back to|leisure day/i.test(d.title)) continue;
      const rawLead = d.title.split(/[:\u2013\u2014|(]|\s+via\s+|\s+-\s+/i)[0];
      const baseTitle = smartTruncate(rawLead, 58);
      const key = baseTitle.toLowerCase();
      if (!baseTitle || seen.has(key)) continue;
      seen.add(key);
      dayStops.push({
        title: baseTitle,
        desc: cleanSourceCopy(d.description || d.title)
      });
      if (dayStops.length >= 4) break;
    }
    for (const fb of fallbackCards) {
      if (dayStops.length >= 4) break;
      if (!seen.has(fb.title.toLowerCase())) {
        seen.add(fb.title.toLowerCase());
        dayStops.push(fb);
      }
    }
    return dayStops;
  }
  return fallbackCards;
}

function buildHeroHtml(trip) {
  const imgs = (trip.galleryImages || []).slice(0, 5);
  while (imgs.length < 5 && imgs.length > 0) imgs.push(imgs[0]);

  const imgSrc = i => cleanAssetUrl(imgs[i] || 'images/logo.png');

  return `    <section style="padding: 30px 0 10px 0; background: var(--color-neutral-50);">
      <div class="container">
        <h1 class="trek-hero-title" style="font-size: 2.8rem; margin-top: 6px; margin-bottom: 8px; color: var(--color-primary-navy);">${escapeHtmlText(trip.title)}</h1>
        <p style="font-size: 1.15rem; color: var(--color-neutral-600); line-height: 1.7; margin-top: 12px; margin-bottom: 0;">
          ${escapeHtmlText(trip.heroLead)}
          ${trip.heroMore ? `<span id="ebc-more-text" style="display: none;"> ${escapeHtmlText(trip.heroMore)}</span>
          <button id="ebc-toggle-btn" style="background: none; border: none; color: #087F52; font-weight: 700; font-size: 1.05rem; cursor: pointer; padding: 0; margin-left: 6px; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;">
            Learn more <span style="font-size: 1.1rem; margin-left: 2px;">→</span>
          </button>` : ''}
        </p>
        ${trip.heroMore ? `<script>
          document.addEventListener('DOMContentLoaded', () => {
            const toggleBtn = document.getElementById('ebc-toggle-btn');
            const moreText = document.getElementById('ebc-more-text');
            if (toggleBtn && moreText) {
              toggleBtn.addEventListener('click', () => {
                const isHidden = moreText.style.display === 'none';
                moreText.style.display = isHidden ? 'inline' : 'none';
                toggleBtn.innerHTML = isHidden ? 'Learn less <span style="font-size: 1.1rem; margin-left: 2px;">↑</span>' : 'Learn more <span style="font-size: 1.1rem; margin-left: 2px;">→</span>';
              });
            }
          });
        </script>` : ''}
      </div>
    </section>

${renderCollageHtml(trip)}`;
}

function buildGalleryPhotosMeta(trip) {
  const isTour = trip.templateType === 'tour';
  const region = trip.regionLabel || (isTour ? 'Nepal' : 'Nepal Himalayas');
  const altStr = trip.maxElevationM ? `${Number(trip.maxElevationM).toLocaleString()}m` : '';
  const imgs = (trip.galleryImages || []).slice(0, 6);
  const cats = isTour
    ? [
        { key: 'highlights', label: 'Highlights & Views' },
        { key: 'heritage', label: 'Heritage & Culture' },
        { key: 'scenery', label: 'Scenery & Journeys' }
      ]
    : [
        { key: 'peaks', label: 'Peaks & Panoramas' },
        { key: 'trails', label: 'Trails & Landscapes' },
        { key: 'experience', label: 'Camp & Culture' }
      ];

  const templates = isTour
    ? [
        { title: `${trip.title} — Panoramic Highlight`, badge: 'Featured', catIdx: 0, caption: `Signature scenic viewpoint and iconic highlight along the ${trip.title} route in ${region}.` },
        { title: 'Cultural Heritage & Architecture', badge: region, catIdx: 1, caption: `Timeless cultural landmarks, historic squares, and local traditions encountered during ${trip.title}.` },
        { title: 'Guided Journey & Local Experience', badge: 'Guided Tour', catIdx: 2, caption: `Relaxed guided exploration with local specialists showcasing the finest vistas and hidden corners of ${region}.` },
        { title: 'Golden Light Over the Himalayas', badge: altStr || 'Scenic View', catIdx: 0, caption: `Crisp morning and evening light sweeping across the valleys and mountain horizons on ${trip.title}.` },
        { title: 'Living Traditions & Village Life', badge: 'Culture', catIdx: 1, caption: `Authentic encounters with local artisans, monasteries, and welcoming Nepalese communities.` },
        { title: 'Curated Stops & Memorable Vistas', badge: 'Panorama', catIdx: 2, caption: `Carefully paced sightseeing stops and photography viewpoints curated throughout your Nepal journey.` }
      ]
    : [
        { title: `${trip.title} — Panoramic Vista`, badge: altStr || 'Featured', catIdx: 0, caption: `Sweeping Himalayan panorama along the ${trip.title} corridor in the ${region} region.` },
        { title: 'High-Altitude Trail & Valley Approach', badge: region, catIdx: 1, caption: `Well-paced mountain walking trail winding through terraced valleys, alpine forests, and dramatic ridges.` },
        { title: 'Mountain Lodges & Local Hospitality', badge: 'Trail Life', catIdx: 2, caption: `Authentic Himalayan teahouse hospitality and guided trekking support along the ${region} route.` },
        { title: 'Alpenglow & Himalayan Horizons', badge: 'Sunrise View', catIdx: 0, caption: `Clear golden light illuminating towering snow peaks and glacier walls above the valley floor.` },
        { title: 'Scenic Ridges & Prayer-Flag Passes', badge: 'Alpine Trail', catIdx: 1, caption: `Iconic trail viewpoints adorned with prayer flags overlooking sweeping glacial basins and mountain valleys.` },
        { title: 'Expedition Moments Along the Route', badge: 'Highlight', catIdx: 2, caption: `Unforgettable moments with our licensed local Sherpa guides on the ${trip.title} journey.` }
      ];

  return {
    cats,
    photos: imgs.map((relPath, i) => {
      const tpl = templates[i % templates.length];
      const cat = cats[tpl.catIdx];
      return {
        index: i,
        src: `../../${relPath}`,
        alt: `${trip.title} — ${tpl.title}`,
        title: tpl.title,
        shortTitle: i === 0 ? `${trip.title} Panorama` : tpl.title,
        location: region,
        altitude: i === 0 ? altStr : '',
        badge: tpl.badge,
        category: cat.key,
        categoryLabel: cat.label,
        caption: tpl.caption
      };
    })
  };
}

function buildMediaModalHtml(trip) {
  const { cats, photos } = buildGalleryPhotosMeta(trip);
  const total = photos.length;
  const first = photos[0] || { title: trip.title, location: 'Nepal', altitude: '', categoryLabel: 'Highlights' };

  const filterBtnsHtml = [
    `          <button type="button" class="tpg-filter-pill active" data-tpg-filter="all" aria-pressed="true">All Photos <span>${total}</span></button>`,
    ...cats.map(cat => {
      const cnt = photos.filter(p => p.category === cat.key).length;
      if (!cnt) return '';
      return `          <button type="button" class="tpg-filter-pill" data-tpg-filter="${cat.key}" aria-pressed="false">${escapeHtmlText(cat.label)} <span>${cnt}</span></button>`;
    }).filter(Boolean)
  ].join('\n');

  const cardsHtml = photos.map(p => `          <figure class="tpg-card" role="button" tabindex="0"
            data-category="${p.category}" data-category-label="${escapeHtmlAttr(p.categoryLabel)}"
            data-title="${escapeHtmlAttr(p.title)}"
            data-location="${escapeHtmlAttr(p.location)}" data-altitude="${escapeHtmlAttr(p.altitude)}"
            data-caption="${escapeHtmlAttr(p.caption)}">
            <span class="tpg-card-badge">${escapeHtmlText(p.badge)}</span>
            <img src="${escapeHtmlAttr(p.src)}" alt="${escapeHtmlAttr(p.alt)}" loading="lazy">
            <figcaption class="tpg-card-caption">
              <div>
                <p class="tpg-card-title">${escapeHtmlText(p.title)}</p>
                <span class="tpg-card-loc">${escapeHtmlText(p.location)} • ${escapeHtmlText(p.categoryLabel)}</span>
              </div>
              <span class="tpg-card-zoom-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></span>
            </figcaption>
          </figure>`).join('\n\n');

  const firstMeta = first.altitude ? `${first.location} • ${first.altitude}` : first.location;

  return `<div id="media-modal" class="tpg-modal" data-view="grid" role="dialog" aria-modal="true" aria-labelledby="tpg-modal-title" aria-hidden="true">
    <!-- Mode A: Editorial Photo Grid Overview -->
    <div class="tpg-grid-shell">
      <div class="tpg-grid-header">
        <div class="tpg-grid-header-top">
          <div>
            <div class="tpg-eyebrow">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              ${escapeHtmlText(trip.title)}
            </div>
            <div class="tpg-heading-row">
              <h2 id="tpg-modal-title" class="tpg-title">Trip Photo Gallery</h2>
              <span class="tpg-count-pill" data-tpg-grid-count>${total} photos</span>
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
${filterBtnsHtml}
        </div>
      </div>

      <div class="tpg-grid-body">
        <div class="tpg-grid" data-tpg-grid>
${cardsHtml}
        </div>
      </div>
    </div>

    <!-- Mode B: Fullscreen Cinema Lightbox -->
    <div class="tpg-lightbox-shell">
      <div class="tpg-lb-topbar">
        <button type="button" class="tpg-lb-back-btn" data-tpg-back-grid>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span>All Photos</span>
        </button>

        <div class="tpg-lb-status">
          <span class="tpg-lb-counter" data-tpg-counter>1 / ${total}</span>
          <span class="tpg-lb-cat-pill" data-tpg-lb-category>${escapeHtmlText(first.categoryLabel)}</span>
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
            <h3 class="tpg-lb-title" data-tpg-lb-title>${escapeHtmlText(first.title)}</h3>
            <span class="tpg-lb-meta" data-tpg-lb-meta>${escapeHtmlText(firstMeta)}</span>
          </div>
          <p class="tpg-lb-caption" data-tpg-lb-caption></p>
        </div>
        <div class="tpg-filmstrip" data-tpg-filmstrip role="list" aria-label="Gallery thumbnails"></div>
      </div>
    </div>
  </div>`;
}

function renderCollageHtml(trip) {
  const { photos } = buildGalleryPhotosMeta(trip);
  const total = photos.length;
  const tileClasses = [
    'trek-gallery-main',
    'trek-gallery-sub',
    'trek-gallery-sub trek-gallery-sub-top-right',
    'trek-gallery-sub',
    'trek-gallery-sub trek-gallery-sub-bottom-right'
  ];

  const tilesHtml = tileClasses.map((cls, i) => {
    const p = photos[i] || photos[0];
    const iconSize = i === 0 ? 15 : 14;
    const loadingAttr = i === 0 ? '' : ' loading="lazy"';
    const subMeta = p.altitude ? `${p.location} • ${p.altitude}` : p.location;
    return `        <div class="${cls}" role="button" tabindex="0" data-gallery-index="${i}" aria-label="Open photo: ${escapeHtmlAttr(p.title)}">
          <img src="${escapeHtmlAttr(p.src)}" alt="${escapeHtmlAttr(p.alt)}"${loadingAttr}>
          <div class="trek-gallery-tile-overlay" aria-hidden="true">
            <span class="trek-gallery-tile-caption">
              ${escapeHtmlText(p.shortTitle)}
              <small>${escapeHtmlText(subMeta)}</small>
            </span>
            <span class="trek-gallery-tile-expand">
              <svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            </span>
          </div>
        </div>`;
  }).join('\n');

  return `    <!-- 5-Photo Hero Collage -->
    <div class="container" style="margin-bottom: 24px;">
      <div class="trek-gallery-collage" aria-label="${escapeHtmlAttr(trip.title)} Photo Collage">
${tilesHtml}

        <!-- Always-visible "See all photos" trigger (works on desktop and mobile) -->
        <button type="button" class="trek-gallery-see-all-btn" aria-haspopup="dialog" aria-controls="media-modal">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <span>See all photos</span>
          <span class="trek-gallery-see-all-count">${total}</span>
        </button>
      </div>
    </div>`;
}

const FACTS_ICONS = {
  heading: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg>',
  star: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  clock: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  mountain: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="M4.14 15.08c2.62-1.57 5.24-1.43 7.86.42 2.74 1.94 5.49 2 8.23.19"/></svg>',
  pulse: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
  sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  route: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>',
  compass: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  bed: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>',
  utensils: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  travel: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.3c.4-.2.6-.6.5-1.1z"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  home: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  users: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  guide: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  permit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m3 15 2 2 4-4"/></svg>',
  calendar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  peak: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>'
};

function getTourExtraFacts(trip, f) {
  const hay = `${trip.sourceSlug || ''} ${trip.title || ''} ${trip.regionLabel || ''}`.toLowerCase();

  let tourStyle = f['treks type'] ? smartTruncate(f['treks type'], 30) : '';
  if (!tourStyle || /^tour$/i.test(tourStyle)) {
    if (hay.includes('heli') || hay.includes('helicopter')) tourStyle = 'Helicopter Sightseeing';
    else if (hay.includes('safari') || hay.includes('bardiya') || hay.includes('chitwan')) tourStyle = 'Wildlife Safari Tour';
    else if (hay.includes('jeep') || hay.includes('overland')) tourStyle = 'Overland 4WD Tour';
    else if (hay.includes('homestay') || hay.includes('village')) tourStyle = 'Village Homestay Tour';
    else if (hay.includes('honeymoon')) tourStyle = 'Private Romantic Tour';
    else if (hay.includes('luxury')) tourStyle = 'Luxury Private Tour';
    else if (hay.includes('buddhist') || hay.includes('vesak') || hay.includes('lumbini')) tourStyle = 'Spiritual Heritage Tour';
    else tourStyle = 'Private Cultural Tour';
  }

  let tourRegion = trip.regionLabel && !/^nepal$/i.test(trip.regionLabel) ? trip.regionLabel : '';
  if (!tourRegion) {
    if (hay.includes('mustang')) tourRegion = 'Upper Mustang';
    else if (hay.includes('everest')) tourRegion = 'Everest Region';
    else if (hay.includes('bardiya')) tourRegion = 'Bardiya National Park';
    else if (hay.includes('chitwan') && hay.includes('pokhara')) tourRegion = 'KTM, Pokhara & Chitwan';
    else if (hay.includes('chitwan') || hay.includes('safari')) tourRegion = 'Chitwan National Park';
    else if (hay.includes('lumbini') && hay.includes('pokhara')) tourRegion = 'KTM, Pokhara & Lumbini';
    else if (hay.includes('lumbini') || hay.includes('vesak')) tourRegion = 'Kathmandu & Lumbini';
    else if (hay.includes('pokhara') && hay.includes('kathmandu')) tourRegion = 'Kathmandu & Pokhara';
    else if (hay.includes('pokhara')) tourRegion = 'Pokhara Valley';
    else if (hay.includes('nagarkot') || hay.includes('kathmandu')) tourRegion = 'Kathmandu Valley';
    else tourRegion = 'Nepal Heritage Circuit';
  }

  let destination = 'Nepal';
  let destinationSub = 'Curated cultural & nature route';
  let startEnd = 'Kathmandu';
  let startEndSub = 'Airport pick-up & drop';
  let permitsVal = 'Monument & Park Access';
  let permitsSub = 'Coordinated site entry';
  if (hay.includes('tibet') || hay.includes('lhasa')) {
    destination = 'Tibet & Nepal';
    destinationSub = 'Trans-Himalayan cultural corridor';
    startEnd = 'Lhasa / Kathmandu';
    startEndSub = 'Airport & border transfers';
    tourRegion = 'Tibet & Nepal';
    permitsVal = 'Tibet Travel Permit';
    permitsSub = 'Permit & China group visa support';
  } else if (hay.includes('mustang')) {
    permitsVal = 'RAP & ACAP Permits';
    permitsSub = 'Restricted area permits handled';
  } else if (hay.includes('everest') && hay.includes('heli')) {
    permitsVal = 'Sagarmatha Entry Permit';
    permitsSub = 'Park & heli permits arranged';
  } else if (hay.includes('safari') || hay.includes('chitwan') || hay.includes('bardiya')) {
    permitsVal = 'National Park Entry';
    permitsSub = 'Jungle & park permits included';
  } else if (hay.includes('annapurna') || hay.includes('ghandruk') || hay.includes('ghale') || hay.includes('sirubari')) {
    permitsVal = 'ACAP & Site Permits';
    permitsSub = 'Conservation & village entry';
  }

  return { tourStyle, tourRegion, destination, destinationSub, startEnd, startEndSub, permitsVal, permitsSub };
}

function getDifficultySub(diff, isTour) {
  const d = String(diff || '').toLowerCase();
  if (d.includes('easy')) return isTour ? 'Relaxed sightseeing pace' : 'Beginner-friendly trail';
  if (d.includes('strenuous') || d.includes('challenging') || d.includes('hard') || d.includes('demanding')) return 'High altitude & steady climbs';
  return isTour ? 'Comfortable guided pace' : 'Balanced trail & scenic pace';
}

function spotlightTile(label, valueHtml, sub, iconSvg) {
  return `          <div class="abc-spotlight-tile">
            <div class="abc-spotlight-icon" aria-hidden="true">
              ${iconSvg}
            </div>
            <div class="abc-fact-body">
              <span class="abc-fact-label">${escapeHtmlText(label)}</span>
              <span class="abc-spotlight-value">${valueHtml}</span>
              <span class="abc-fact-sub">${escapeHtmlText(sub)}</span>
            </div>
          </div>`;
}

function specTile(label, value, sub, iconSvg) {
  return `          <div class="abc-fact-tile">
            <div class="abc-fact-icon" aria-hidden="true">
              ${iconSvg}
            </div>
            <div class="abc-fact-body">
              <span class="abc-fact-label">${escapeHtmlText(label)}</span>
              <span class="abc-fact-value">${escapeHtmlText(value)}</span>
              ${sub ? `<span class="abc-fact-sub">${escapeHtmlText(sub)}</span>` : ''}
            </div>
          </div>`;
}

function buildFactsGrid(trip) {
  const f = cleanFactsMap(trip);
  const isTour = trip.templateType === 'tour';
  const firstDaySpot = trip.itinerary?.[0]?.title?.split(/[–:\-(]/)[0]?.trim() || 'Kathmandu';
  const lastDaySpot = trip.itinerary?.[trip.itinerary.length - 1]?.title?.split(/[–:\-(]/)[0]?.trim() || 'Kathmandu';
  const trekStartPoint = trip.itinerary?.[1]?.title?.split(/\bto\b/i)?.[1]?.split(/[–(\[]/)[0]?.trim() || firstDaySpot;

  const rawDur = String(trip.durationDisplay || '').trim();
  const durationVal = (!rawDur || /not listed/i.test(rawDur)) ? '1 Day' : rawDur.replace(/^0+(\d)/, '$1');
  const durationSub = /^1\s*day/i.test(durationVal) ? 'Guided full-day program' : 'Kathmandu to departure';
  const difficultyVal = f.grade || (isTour ? 'Easy' : 'Moderate');
  const altVal = f['max elevation'] || `${trip.maxElevationM.toLocaleString()} m`;
  const altHtml = `<span data-altitude-m="${trip.maxElevationM}">${escapeHtmlText(altVal)}</span>`;
  const seasonVal = f['best season'] || (isTour ? 'Year-Round' : 'Spring & Autumn');
  const seasonSub = /year/i.test(seasonVal) ? 'All seasons welcome' : 'Mar–May & Sep–Nov';
  const tourExtra = isTour ? getTourExtraFacts(trip, f) : null;

  const spotlightItems = [
    spotlightTile('Duration', escapeHtmlText(durationVal), durationSub, FACTS_ICONS.clock),
    spotlightTile('Max Altitude', altHtml, isTour ? 'Highest tour elevation' : 'Highest trail elevation', FACTS_ICONS.mountain),
    spotlightTile(isTour ? 'Tour Difficulty' : 'Trekking Difficulty', escapeHtmlText(difficultyVal), getDifficultySub(difficultyVal, isTour), FACTS_ICONS.pulse),
    spotlightTile('Best Season', escapeHtmlText(seasonVal), seasonSub, FACTS_ICONS.sun)
  ];

  const specItems = isTour
    ? [
        specTile('Destination', tourExtra.destination, tourExtra.destinationSub, FACTS_ICONS.pin),
        specTile('Activity', f.activity || 'Sightseeing & Tour', 'Guided experiences', FACTS_ICONS.compass),
        specTile('Tour Style', tourExtra.tourStyle, 'Private & customizable pace', FACTS_ICONS.home),
        specTile('Tour Region', tourExtra.tourRegion, 'Curated regional itinerary', FACTS_ICONS.globe),
        specTile('Accommodation', f.accommodation || 'Boutique & Star Hotels', 'Comfortable city stays', FACTS_ICONS.bed),
        specTile('Transport', f.transportation || 'Private Tourist Vehicle', 'Door-to-door transfers', FACTS_ICONS.travel),
        specTile('Meals', 'Breakfast & Package Meals', 'Selected local dining', FACTS_ICONS.utensils),
        specTile('Group Size', '1–12 Travelers', 'Private departures available', FACTS_ICONS.users),
        specTile('Guide Support', 'Licensed Local Guide', 'English-speaking specialist', FACTS_ICONS.guide),
        specTile('Start / End Point', tourExtra.startEnd, tourExtra.startEndSub, FACTS_ICONS.route),
        specTile('Departure Style', 'Private & Small Group', 'Daily flexible start dates', FACTS_ICONS.calendar),
        specTile('Permits & Entry', tourExtra.permitsVal, tourExtra.permitsSub, FACTS_ICONS.permit)
      ]
    : [
        specTile('Destination', 'Nepal', 'Himalayan trekking corridor', FACTS_ICONS.pin),
        specTile('Activity', f.activity || 'Trekking', 'Guided alpine route', FACTS_ICONS.compass),
        specTile('Accommodation', f.accommodation || 'Hotel, Lodge & Teahouse', 'City hotels & mountain lodges', FACTS_ICONS.bed),
        specTile('Transport', f.transportation || 'Private Vehicle / Flight', 'All ground transfers included', FACTS_ICONS.travel),
        specTile('Meals', 'B.L.D. during trek', 'Trek meals + city breakfasts', FACTS_ICONS.utensils),
        specTile('Trek Type', f['treks type'] || 'Teahouse Trek', 'Lodge-to-lodge support', FACTS_ICONS.home),
        specTile('Trek Region', trip.regionLabel || 'Nepal Himalayas', 'Conservation area route', FACTS_ICONS.globe),
        specTile('Route Start Point', smartTruncate(trekStartPoint, 36), 'Trailhead entry point', FACTS_ICONS.route),
        specTile('Package Start Point', 'Kathmandu', 'Airport arrival welcome', FACTS_ICONS.pin),
        specTile('Package End Point', /departure|kathmandu/i.test(lastDaySpot) ? 'Kathmandu' : smartTruncate(lastDaySpot, 36), 'Departure transfer included', FACTS_ICONS.pin),
        specTile('Group Size', '1–12 Trekkers', 'Private departures available', FACTS_ICONS.users),
        specTile('Crew Support', 'English Guide + Porter', 'Licensed guide, 1:2 porter', FACTS_ICONS.guide)
      ];

  return `<div class="container" style="margin-bottom: 24px;">
      <div class="abc-facts-card">
        <div class="abc-facts-header">
          <div class="abc-facts-heading-group">
            <div class="abc-facts-heading-icon" aria-hidden="true">
              ${FACTS_ICONS.heading}
            </div>
            <h2 class="abc-facts-title">Key Trip Facts</h2>
            <p class="abc-facts-subtitle">&bull; ${escapeHtmlText(trip.title)}</p>
          </div>
        </div>

        <!-- Tier 1: 4 Primary Headline Metrics -->
        <div class="abc-facts-spotlight">
${spotlightItems.join('\n')}
        </div>

        <!-- Tier 2: 12 Structured Operational & Experience Details (4x3 Compact Grid) -->
        <div class="abc-facts-grid">
${specItems.join('\n')}
        </div>
      </div>
    </div>`;
}

const WHY_BOOK_ICONS = {
  guides: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
  calendar: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>',
  shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
  briefing: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
  phone: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>',
  car: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"></path><circle cx="7" cy="17" r="2"></circle><circle cx="15" cy="17" r="2"></circle></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46L16 2.14a1 1 0 0 0-1 0L3.62 9.24a1 1 0 0 0-.5.85v8.5a1 1 0 0 0 1 1h16.76a1 1 0 0 0 1-1v-14a1 1 0 0 0-.5-.85zM6.5 12h11M6.5 16h11"></path></svg>',
  bag: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>',
  card: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" ry="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>',
  life: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="4"></circle><line x1="4.93" y1="4.93" x2="9.17" y2="9.17"></line><line x1="19.07" y1="4.93" x2="14.83" y2="9.17"></line><line x1="14.83" y1="14.83" x2="19.07" y2="19.07"></line><line x1="9.17" y1="14.83" x2="4.93" y2="19.07"></line></svg>'
};

function getRegionGuideCardCopy(trip) {
  const haystack = `${trip.sourceSlug || ''} ${trip.regionLabel || ''} ${trip.sourceCategory || ''}`.toLowerCase();
  if (trip.templateType === 'tour') {
    return {
      title: 'NATHM-certified cultural & tour guides you can trust',
      text: 'Specialists like Aman Ghimire and Menuka Gurung bring living Newari architecture, Buddhist & Hindu heritage, and regional nature insights to life—tailoring temple visits, photography stops, and scenic viewpoints around your group pace.'
    };
  }
  if (haystack.includes('everest') || haystack.includes('khumbu') || haystack.includes('gokyo') || haystack.includes('pikey')) {
    return {
      title: 'Veteran Khumbu guides who return season after season',
      text: 'Senior leaders such as Buddhi Lama (Rumba) and Partap Gurung have guided Khumbu routes since 2004. They track pulse-oximetry daily, know welcoming local teahouses along the trail, and adjust your pacing early when altitude demands it.'
    };
  }
  if (haystack.includes('annapurna') || haystack.includes('mardi') || haystack.includes('poon') || haystack.includes('khopra') || haystack.includes('tilicho') || haystack.includes('dhaulagiri')) {
    return {
      title: 'Annapurna trail leaders with deep local roots',
      text: 'Experienced guides such as Partap Gurung and Samyam Rumba lead every Annapurna sanctuary, ridge, and high-pass route—selecting dependable Gurung and Thakali teahouses, monitoring mountain weather, and pacing each ascent safely.'
    };
  }
  if (haystack.includes('manaslu') || haystack.includes('tsum') || haystack.includes('mustang')) {
    return {
      title: 'Local specialists led by founder Dil Gurung (since 2014)',
      text: 'Born in the Himalayan foothills and guiding since 2004, Dil Gurung oversees restricted-area permits, trusted village homestays, and remote route logistics so your cross-valley trek runs smoothly without middlemen.'
    };
  }
  if (haystack.includes('langtang') || haystack.includes('helambu') || haystack.includes('gosaikunda') || haystack.includes('tamang')) {
    return {
      title: 'Guides raised on Tamang Heritage & Langtang trails',
      text: 'Guides like Aman Ghimire and Samyam Rumba pair alpine safety with warm hospitality through Langtang Valley, alpine lakes, and mountain monasteries—keeping daily walking hours steady and enjoyable.'
    };
  }
  return {
    title: 'Senior Himalayan guides & certified climbing leaders',
    text: 'Nepal Unique Treks crews—led by founder Dil Gurung, Buddhi Lama (Rumba), Partap Gurung, and Samyam Rumba—bring decades of multi-region mountain, glacier, and remote-trail expertise directly to your itinerary.'
  };
}

function buildWhyBookHtml(trip) {
  const isTour = trip.templateType === 'tour';
  const titleText = /^(the|a|an|luxury|family|honeymoon)\b/i.test(trip.title || '')
    ? trip.title
    : `the ${trip.title}`;
  const guideCard = getRegionGuideCardCopy(trip);

  const cards = isTour
    ? [
        { icon: WHY_BOOK_ICONS.guides, title: guideCard.title, text: guideCard.text },
        {
          icon: WHY_BOOK_ICONS.calendar,
          title: 'Guaranteed departures with no minimum group size',
          text: 'Every scheduled tour date runs as planned—even for a single traveler or private family. We never cancel or merge your booking because minimum headcount was not met.'
        },
        {
          icon: WHY_BOOK_ICONS.briefing,
          title: 'In-person welcome briefing in Thamel, Kathmandu',
          text: 'Meet founder Dil Gurung or Sales Operations Manager Arjun Gurung at our Thamel office before your tour begins to walk through daily pickup times, hotel confirmations, and custom preferences.'
        },
        {
          icon: WHY_BOOK_ICONS.phone,
          title: 'Direct WhatsApp & human support on +977 9851023285',
          text: 'You message our Kathmandu coordinators directly—never an automated bot. From flight changes to restaurant tips, our local office responds promptly before and throughout your holiday.'
        },
        {
          icon: WHY_BOOK_ICONS.car,
          title: 'Private airport transfers & comfortable AC vehicles',
          text: 'A Nepal Unique Treks driver greets you with a name card at Tribhuvan International Airport and handles every hotel transfer and inter-city drive in well-maintained private vehicles.'
        },
        {
          icon: WHY_BOOK_ICONS.shield,
          title: 'Founded in 2014 — Government licensed & direct operation',
          text: 'Registered with TAAN and the Nepal Tourism Board, we arrange boutique hotels, heritage site passes, and domestic flights directly in Nepal without foreign agency markups.'
        },
        {
          icon: WHY_BOOK_ICONS.card,
          title: 'Clear itemized pricing & flexible customization',
          text: 'Review transparent inclusions, exclusions, and private upgrade options upfront. Email info@nepaluniquetreks.com anytime to adjust pacing, hotels, or scenic flight add-ons.'
        },
        {
          icon: WHY_BOOK_ICONS.life,
          title: '24/7 local assistance throughout your journey in Nepal',
          text: 'Should domestic flight schedules shift or travel plans change unexpectedly, our Thamel team coordinates alternative transfers, lodge bookings, or route adjustments within the hour.'
        }
      ]
    : [
        { icon: WHY_BOOK_ICONS.guides, title: guideCard.title, text: guideCard.text },
        {
          icon: WHY_BOOK_ICONS.calendar,
          title: 'Guaranteed departures — solo private or fixed small group',
          text: 'Every date on our calendar runs with no minimum group size required. Whether you book a private expedition for one or join a small group, we never cancel your departure date.'
        },
        {
          icon: WHY_BOOK_ICONS.shield,
          title: 'Founded in 2014 — licensed direct local operator',
          text: 'Led from Thamel, Kathmandu by founder Dil Gurung and Manager Arjun Gurung, we organize every permit, domestic flight, teahouse booking, and insured porter crew directly in Nepal.'
        },
        {
          icon: WHY_BOOK_ICONS.briefing,
          title: 'Face-to-face pre-trek briefing at our Thamel office',
          text: 'Sit down with your lead guide in Thamel before departing to inspect gear, check permit paperwork, review daily altitude profiles, and ask any final trail questions.'
        },
        {
          icon: WHY_BOOK_ICONS.phone,
          title: 'Direct WhatsApp & 24/7 human coordination (+977 9851023285)',
          text: 'Reach real coordinators in Kathmandu directly before arrival, while your trail guide carries local mobile connectivity for seamless daily lodge and weather check-ins.'
        },
        {
          icon: WHY_BOOK_ICONS.car,
          title: 'Private airport pickup & drop-off included',
          text: 'A driver holding a Nepal Unique Treks placard meets you at Tribhuvan International Airport and transfers you comfortably to your Kathmandu hotel on arrival and departure.'
        },
        {
          icon: WHY_BOOK_ICONS.gear,
          title: 'Sleeping bag & down jacket support in Kathmandu',
          text: 'Save luggage weight on international flights—four-season sleeping bags and warm down jackets can be arranged cleanly during your Thamel briefing before hitting the trail.'
        },
        {
          icon: WHY_BOOK_ICONS.bag,
          title: 'Complimentary waterproof duffle bag & fair porter welfare',
          text: 'Trekkers booking with a porter receive a weather-resistant Nepal Unique Treks duffle bag on loan, keeping packs organized around humane 20 kg porter weight limits.'
        },
        {
          icon: WHY_BOOK_ICONS.card,
          title: 'Transparent terms & straightforward pre-trip document handling',
          text: 'Send passport copies, insurance policies, and inbound flight updates directly to info@nepaluniquetreks.com or WhatsApp—with written itinerary confirmation and zero hidden trail fees.'
        },
        {
          icon: WHY_BOOK_ICONS.life,
          title: 'Same-hour mountain contingency & rescue coordination',
          text: 'If weather delays flights or a team member needs rapid medical evaluation, our Kathmandu desk responds day or night to arrange re-routing, lodge support, or helicopter evacuation.'
        }
      ];

  const cardsHtml = cards.map(c => `
                <div class="why-book-card">
                  <div class="why-book-icon-box">
                    ${c.icon}
                  </div>
                  <div class="why-book-card-content">
                    <h3 class="why-book-card-title">${escapeHtmlText(c.title)}</h3>
                    <p class="why-book-card-text">${escapeHtmlText(c.text)}</p>
                  </div>
                </div>`).join('');

  return `
            <div class="why-book-container">
              <div class="why-book-title-wrapper">
                <h2 class="why-book-title">Why Book ${escapeHtmlText(titleText)} with Nepal Unique Treks?</h2>
              </div>
              <p style="color: var(--color-neutral-600); font-size: 1.05rem; margin-bottom: 24px; line-height: 1.6; max-width: 850px;">
                Registered in Kathmandu since 2014 and recognized by TAAN &amp; the Nepal Tourism Board, Nepal Unique Treks operates every departure directly with experienced local guides, ethical crew care, and 24/7 Thamel ground support.
              </p>
              <div class="why-book-grid">${cardsHtml}
              </div>
            </div>`;
}

function buildOverviewHtml(trip, manifest) {
  const { cleanedOverviewHtml, extractedHighlights } = rewriteInternalLinksAndHighlights(trip.overviewHtml, trip, manifest);
  const cards = deriveSixHighlightCards(trip, extractedHighlights);
  const { title, subtitle } = getHighlightsShowcaseHeading(trip);
  const highlightsShowcaseHtml = renderHighlightsShowcaseHtml({ title, subtitle, cards, indent: '            ' });

  return `<section id="section-overview" class="trek-detail-section">
            <h2 class="trek-section-title">${trip.templateType === 'tour' ? 'Tour Overview' : 'Trek Overview'}</h2>
            <div class="trip-overview-prose">
              ${cleanedOverviewHtml || `<p>${escapeHtmlText(cleanSourceCopy(trip.heroLead))}</p>`}
            </div>

${highlightsShowcaseHtml}
${buildWhyBookHtml(trip)}
          </section>`;
}

function buildItineraryHtml(trip) {
  const days = trip.itinerary || [];
  const DAY_PIN_SVG = '<svg class="abc-itin-day-pin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const CLOCK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  const ROUTE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';
  const HOME_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
  const MEALS_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>';

  // Identify peak/highest-altitude day on multi-day treks
  let peakIdx = -1;
  if (trip.templateType !== 'tour' && days.length >= 3) {
    let maxAlt = 0;
    const day1Alt = Number(days[0]?.altitudeM || 0);
    days.forEach((d, idx) => {
      const alt = Number(d.altitudeM || 0);
      if (alt > maxAlt) {
        maxAlt = alt;
        peakIdx = idx;
      } else if (alt === maxAlt && maxAlt >= 2500 && /base camp|summit|pass|peak|lake|viewpoint|sanctuary/i.test(d.title || '')) {
        peakIdx = idx;
      }
    });
    if (maxAlt < 2500 || maxAlt <= day1Alt) peakIdx = -1;
  }

  const dayCards = days.map((d, idx) => {
    const altHtml = d.altitudeM
      ? `Approx. <span data-altitude-m="${d.altitudeM}">${d.altitudeM.toLocaleString()} m / ${Math.round(d.altitudeM * 3.28084).toLocaleString()} ft</span>`
      : escapeHtmlText(trip.regionLabel);
    const metrics = [];
    if (d.walkingTime) metrics.push(`<div class="itinerary-metric-item">${CLOCK_SVG}<span><strong>Duration:</strong> ${escapeHtmlText(d.walkingTime)}</span></div>`);
    if (d.distanceKm) metrics.push(`<div class="itinerary-metric-item">${ROUTE_SVG}<span><strong>Distance:</strong> ${escapeHtmlText(d.distanceKm)}</span></div>`);
    if (d.accommodation) metrics.push(`<div class="itinerary-metric-item">${HOME_SVG}<span><strong>Accommodation:</strong> ${escapeHtmlText(d.accommodation)}</span></div>`);
    const isPeak = idx === peakIdx;
    const cardClasses = ['itinerary-card', idx === 0 ? 'active' : '', isPeak ? 'abc-itin-card--peak' : ''].filter(Boolean).join(' ');

    return `<div id="itin-day-${d.day}" class="${cardClasses}">
                <div class="itinerary-header">
                  <div class="itinerary-header-left">
                    <h4 class="itinerary-day-title-new"><span class="day-label">${DAY_PIN_SVG}Day ${d.day}</span> ${escapeHtmlText(d.title)}</h4>
                    <p class="itinerary-day-subtitle-new">${altHtml}</p>
                  </div>
                  <div class="itinerary-header-right">
                    <div class="itinerary-toggle-btn-new" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </div>
                  </div>
                </div>
                <div class="itinerary-content"${idx === 0 ? ' style="max-height: 2000px;"' : ''}>
                  <div class="itinerary-content-inner">
                    ${metrics.length ? `<div class="itinerary-metrics-list">${metrics.join('')}</div>` : ''}
                    ${d.meals ? `<div class="itinerary-meta-box"><div class="itinerary-meta-box-item">${MEALS_SVG}<span>Meals: ${escapeHtmlText(d.meals)}</span></div></div>` : ''}
                    <div class="itinerary-description">
                      <p>${escapeHtmlText(d.description)}</p>
                    </div>
                  </div>
                </div>
              </div>`;
  }).join('\n              ');

  return `<section id="section-itinerary" class="trek-detail-section">
            <div class="abc-itin-header">
              <div>
                <h2 class="trek-section-title" style="margin: 0;">${escapeHtmlText(trip.title)} Itinerary: Day by Day</h2>
                <div class="abc-itin-title-accent" aria-hidden="true"></div>
              </div>
            </div>
            <p class="abc-itin-intro">
              ${escapeHtmlText(trip.durationDisplay)} program for ${escapeHtmlText(trip.title)}. Daily timings and sequences remain flexible according to weather, flight operations, and group pace.
            </p>
            <div class="abc-itin-controls">
              <button type="button" id="toggle-all-itinerary" class="abc-itin-expand-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                <span>Expand All</span>
              </button>
            </div>
            <div class="itinerary-timeline">
              ${dayCards}
            </div>
          </section>`;
}

function sanitizePkgItems(items = [], trip) {
  const isLowlandTour = trip.templateType === 'tour' && Number(trip.maxElevationM || 0) < 3000;
  return items.map(raw => {
    let item = cleanSourceCopy(raw);
    if (!item || /^regular package service\s+(?:includes|excludes)$/i.test(item)) return '';
    if (isLowlandTour) {
      if (/down jacket|sleeping bag|duffel|trekking poles|trekking map|trekking t-shirt/i.test(item)) {
        item = 'Guided excursions, entrance permits, and essential tour logistics per itinerary';
      } else if (/during the mountain|mountain guide|trekking guide|1 assistant guide|TIMS card|from the mountain|extra porter|\bporter\b/i.test(item)) {
        item = item
          .replace(/during the mountain/gi, 'during the tour')
          .replace(/early return from the mountain(?:\s*\(due to any reason\s*\))?\s*th[ae]n the scheduled? itinerary/gi, 'early return from the scheduled tour itinerary')
          .replace(/from the mountain/gi, 'from the scheduled tour')
          .replace(/\(trekking guide\)/gi, '(cultural & safari guide),')
          .replace(/\ban\s+experienced guide about tourism,?\s*culture,?\s*religion,?\s*mountain,?\s*trekkers,?\s*/gi, 'experienced in local culture, heritage, and wildlife, ')
          .replace(/experienced guide about tourism,?\s*culture,?\s*religion,?\s*mountain,?\s*trekkers,?\s*/gi, 'experienced in local culture, heritage, and wildlife, ')
          .replace(/1 assistant guide \(Sherpa\) porter to carry luggage\s*\(2 trekkers\s*:\s*1 porter\s*\)\s*including/gi, 'and dedicated support team including')
          .replace(/All kind of necessary paperwork\s*TIMS card,?\s*national park permit/gi, 'All necessary paperwork and national park & monument entrance permits')
          .replace(/\bTIMS card,?\s*/gi, '')
          .replace(/,?\s*extra porter\b/gi, '')
          .replace(/(?:mountain|local) guide,?\s*and porter,?\s*driver,?\s*hotel staff/gi, 'local guide, driver, and hotel staff')
          .replace(/mountain guide,?\s*and porter,?\s*driver/gi, 'local guide, and driver')
          .replace(/local guide,?\s*and porter,?\s*driver/gi, 'local guide, and driver')
          .replace(/\bSupport staff\s*\/\s*porter\b/gi, 'Local support staff')
          .replace(/,?\s*\bporter\b/gi, '')
          .replace(/mountain guide/gi, 'local guide');
      }
    }
    return cleanSourceCopy(item);
  }).filter((v, i, arr) => v && arr.indexOf(v) === i);
}

function buildIncludesHtml(trip) {
  const rawPkgs = trip.packagesCost?.length
    ? trip.packagesCost
    : [{
        key: 'regular',
        title: 'Regular Package',
        priceText: trip.pricing?.primaryPriceUsd ? `USD $${trip.pricing.primaryPriceUsd.toLocaleString()}` : 'Price on Request',
        includes: [
          'Airport arrival and departure transfers by private tourist vehicle',
          `Accommodation (${cleanSourceCopy(trip.facts?.accommodation || 'Hotels & lodges')}) as outlined in itinerary`,
          'Licensed English-speaking guide and essential logistical support',
          'Necessary local permits and applicable government taxes'
        ],
        excludes: [
          'International airfare and Nepal entry visa fees',
          trip.templateType === 'tour' ? 'Comprehensive personal travel insurance' : 'Comprehensive travel and high-altitude rescue insurance',
          'Personal equipment, snacks, drinks, and crew tips'
        ]
      }];
  const defaultExcludes = trip.templateType === 'tour'
    ? [
        'International airfare and Nepal entry visa fees',
        'Comprehensive personal travel and medical insurance',
        'Meals not specified in the itinerary, drinks, and bar bills',
        'Personal expenses, souvenirs, and customary tips for guide and driver'
      ]
    : [
        'International airfare and Nepal entry visa fees',
        'Comprehensive travel and high-altitude emergency evacuation insurance',
        'Personal trekking equipment, beverages, snacks, hot showers, Wi-Fi, and battery charging',
        'Customary tips and gratuities for guide and support crew'
      ];

  const pkgs = rawPkgs.map(p => {
    const cleanInc = sanitizePkgItems(p.includes, trip);
    const cleanExc = sanitizePkgItems(p.excludes, trip);
    return {
      ...p,
      title: cleanSourceCopy(p.title || 'Regular Package').replace(/\bPackage\s+Package\b/gi, 'Package'),
      includes: cleanInc,
      excludes: cleanExc.length ? cleanExc : defaultExcludes
    };
  });

  const slugTitle = `${trip.sourceSlug || ''} ${trip.title || ''}`;
  return renderIncludesSection({
    title: trip.title,
    templateType: trip.templateType || 'trek',
    isLuxury: /luxury/i.test(slugTitle),
    isHeli: /\bheli(?:copter)?\b/i.test(slugTitle),
    packages: pkgs,
    hasBookingSection: trip.templateType !== 'tour'
  });
}

function buildDatesHtml(trip) {
  const priceDisplay = trip.pricing?.primaryPriceUsd
    ? `$${trip.pricing.primaryPriceUsd.toLocaleString()} pp`
    : 'Price on Request';

  if (trip.templateType === 'tour' && trip.sourceSlug !== 'bhutan-tour-packages' && trip.slug !== 'bhutan-tour-packages') {
    const depRows = trip.liveAvailability?.length
      ? trip.liveAvailability.slice(0, 5)
      : [
          { startDate: '15 Oct 2026', month: 'OCT', year: '2026', status: 'Guaranteed' },
          { startDate: '05 Nov 2026', month: 'NOV', year: '2026', status: 'Available' },
          { startDate: '10 Mar 2027', month: 'MAR', year: '2027', status: 'Available' }
        ];
    return `<section id="section-dates" class="trek-detail-section" style="margin-bottom: 36px;">
              <h2 class="trek-section-title" style="font-size: 1.8rem; color: #1F6B93; margin-bottom: 16px;">Dates & Availability</h2>
              <div style="background: #FFFFFF; border: 1px solid #DDE6DF; border-radius: 16px; overflow: hidden;">
                <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.92rem;">
                  <thead>
                    <tr style="background: #F7FAF7; border-bottom: 1px solid #DDE6DF; color: #4B5951;">
                      <th style="padding: 14px 20px;">Start Date</th>
                      <th style="padding: 14px 20px;">Duration</th>
                      <th style="padding: 14px 20px;">Status</th>
                      <th style="padding: 14px 20px;">Price</th>
                      <th style="padding: 14px 20px; text-align: right;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${depRows.map(r => `<tr style="border-bottom: 1px solid #EFF3EF;">
                      <td style="padding: 14px 20px; font-weight: 700; color: #1B2921;">${escapeHtmlText(r.startDate)}</td>
                      <td style="padding: 14px 20px; color: #65736B;">${escapeHtmlText(trip.durationDisplay)}</td>
                      <td style="padding: 14px 20px;"><span style="background: #F0F7F1; color: #066A45; font-weight: 800; font-size: 0.78rem; padding: 4px 10px; border-radius: 50px;">${escapeHtmlText(r.status)}</span></td>
                      <td style="padding: 14px 20px; font-weight: 800; color: #1B2921;">${escapeHtmlText(priceDisplay)}</td>
                      <td style="padding: 14px 20px; text-align: right;"><button type="button" class="btn btn-primary open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)} (${escapeHtmlAttr(r.startDate)})" style="padding: 6px 14px; font-size: 0.82rem;">Inquire</button></td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </section>`;
  }

  const rows = trip.liveAvailability?.length
    ? trip.liveAvailability.slice(0, 6)
    : [
        { month: 'OCT', startDate: 'Oct 10, 2026', status: 'AVAILABLE' },
        { month: 'NOV', startDate: 'Nov 04, 2026', status: 'AVAILABLE' },
        { month: 'MAR', startDate: 'Mar 15, 2027', status: 'AVAILABLE' },
        { month: 'APR', startDate: 'Apr 08, 2027', status: 'AVAILABLE' }
      ];
  const months = [...new Set(rows.map(r => r.month))];

  return `<section id="section-dates" class="trek-detail-section">
            <div class="dates-section-header">
              <h2 class="trek-section-title" style="margin-bottom: 0;">Booking Dates & Availability</h2>
              <div class="dates-mode-toggle">
                <button type="button" class="dates-mode-btn active" data-mode="group">Group Joining</button>
                <button type="button" class="dates-mode-btn" data-mode="private">Private Date</button>
              </div>
            </div>
            <div class="dates-card-container">
              <div id="dates-group-view" class="dates-view-pane active">
                <div class="dates-group-topbar">
                  <span class="dates-year-badge">2026–2027</span>
                  <div class="dates-month-tabs">
                    ${months.map((m, i) => `<button type="button" class="dates-month-tab${i === 0 ? ' active' : ''}" data-month="${escapeHtmlAttr(m)}">${escapeHtmlText(m)}</button>`).join('')}
                  </div>
                </div>
                <div class="dates-departure-list">
                  ${rows.map((r, i) => `<div class="departure-item-row" data-month="${escapeHtmlAttr(r.month)}"${r.month !== months[0] ? ' style="display: none;"' : ''}>
                    <div class="departure-date-badge">
                      <div class="calendar-day-num">${String(i + 1).padStart(2, '0')}</div>
                      <div class="calendar-month-txt">${escapeHtmlText(r.month)}</div>
                    </div>
                    <div class="departure-info">
                      <div class="departure-title">${escapeHtmlText(r.startDate)} • ${escapeHtmlText(trip.durationDisplay)}</div>
                      <span class="departure-status-pill">${escapeHtmlText(r.status.toUpperCase())}</span>
                    </div>
                    <div class="departure-action">
                      <div class="departure-price"><span class="price-val">${escapeHtmlText(priceDisplay)}</span></div>
                      <button type="button" class="btn-book-now open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)} (${escapeHtmlAttr(r.startDate)})">Book Now</button>
                    </div>
                  </div>`).join('')}
                </div>
              </div>
              <div id="dates-private-view" class="dates-view-pane" style="display: none;">
                <div class="private-dates-header">
                  <div>
                    <h3 class="private-dates-title">Choose Your Private Departure</h3>
                    <p class="private-dates-desc">Select your preferred start date for this ${escapeHtmlText(trip.durationDisplay)} ${escapeHtmlText(trip.title)} itinerary.</p>
                  </div>
                </div>
                <div class="dual-calendar-card">
                  <div id="dual-calendar-mount" class="dual-calendar-mount" data-duration="${trip.durationDays}"></div>
                </div>
                <div class="private-dates-action-bar">
                  <span id="private-selected-date-text" class="private-selected-prompt">Select a start date from the calendar.</span>
                  <button type="button" id="btn-select-private-date" class="btn-select-dates open-inquiry-btn" data-base-title="${escapeHtmlAttr(trip.title)}" data-trek-title="${escapeHtmlAttr(trip.title)} Private" disabled>Select dates ↗</button>
                </div>
              </div>
            </div>
          </section>`;
}

function buildPackingHtml(trip, gearProfiles) {
  return buildPackingSectionHtml(trip, gearProfiles);
}

function buildDetailsHtml(trip, manifest) {
  return buildDetailsSectionHtml(trip, manifest);
}

function buildMapHtml(trip) {
  const mapQuery = encodeURIComponent(`${trip.title} ${trip.regionLabel} Nepal`);
  if (trip.mapImage) {
    return `<section id="section-map" class="trek-detail-section">
            <div class="details-title-wrapper" style="margin-bottom: 24px;">
              <h2 class="details-main-title">${escapeHtmlText(trip.title)} Route Map</h2>
              <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
            </div>
            <div class="route-map-image-frame" style="margin-bottom: 35px;">
              <img src="${cleanAssetUrl(trip.mapImage)}" alt="${escapeHtmlAttr(trip.title)} Route Map" loading="lazy">
            </div>
          </section>`;
  }

  const keyStops = (trip.itinerary || [])
    .filter((d, i, arr) => i === 0 || i === arr.length - 1 || i === Math.floor(arr.length / 2) || arr.length <= 6)
    .slice(0, 6);

  return `<section id="section-map" class="trek-detail-section">
            <div class="details-title-wrapper" style="margin-bottom: 24px;">
              <h2 class="details-main-title">${escapeHtmlText(trip.title)} Route & Area Overview</h2>
              <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
            </div>
            <div class="route-corridor-card">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;">
                <div>
                  <strong style="font-size: 1.08rem; color: #1B2921; display: block;">${escapeHtmlText(trip.regionLabel)} Corridor • ${escapeHtmlText(trip.durationDisplay)}</strong>
                  <span style="font-size: 0.9rem; color: #535655;">Max Elevation: ${trip.maxElevationM.toLocaleString()} m • Start/End: Kathmandu</span>
                </div>
                <a href="https://www.google.com/maps/search/?api=1&query=${mapQuery}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="white-space: nowrap;">Open Area on Google Maps ↗</a>
              </div>
              ${keyStops.length ? `<div class="route-corridor-stops">${keyStops.map(s => `<div class="route-corridor-stop"><span class="route-corridor-day">Day ${s.day}</span><span class="route-corridor-name">${escapeHtmlText(smartTruncate(s.title, 48))}</span></div>`).join('')}</div>` : ''}
            </div>
          </section>`;
}

const FAQ_CATEGORIES = [
  {
    key: 'general',
    label: 'General Information',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>'
  },
  {
    key: 'permits',
    label: 'Permits and Logistics',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>'
  },
  {
    key: 'accommodation',
    label: 'Accommodation and Food',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>'
  },
  {
    key: 'health',
    label: 'Health and Safety',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>'
  },
  {
    key: 'payments',
    label: 'Payments & Extra Costs',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>'
  },
  {
    key: 'cultural',
    label: 'Cultural Insights',
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>'
  }
];

function classifyFaqCategory(question = '', answer = '') {
  const q = `${question}`.toLowerCase();

  if (/\b(cost|price|pricing|fee|fees|budget|cash|atm|card|tip|tipping|deposit|refund|currency|usd|npr|extra expense|extra cost|how much)\b/.test(q)) {
    return 'payments';
  }
  if (/\b(sickness|ams|acclimat|symptom|oxygen|safety|insurance|evacuat|rescue|medical|doctor|illness|altitude sickness)\b/.test(q)) {
    return 'health';
  }
  if (/\b(accommodation|teahouse|tea house|lodge|lodges|hotel|hotels|tent|camping|campsite|food|meal|meals|breakfast|dinner|lunch|dal bhat|vegetarian|vegan|water|wi-?fi|charging|charge|shower|toilet|room)\b/.test(q)) {
    return 'accommodation';
  }
  if (/\b(permit|permits|tims|visa|flight|flights|lukla|ramechhap|drive|jeep|transport|vehicle|pickup|baggage|luggage|porter|weight|gear|packing|guide|restricted|by road|heli|helicopter)\b/.test(q)) {
    return 'permits';
  }
  if (/\b(cultur|custom|etiquette|monastery|monasteries|temple|festival|mani rimdu|tiji|sherpa|tamang|gurung|thakali|dress|cloth|photo|religion|heritage|tradition)\b/.test(q)) {
    return 'cultural';
  }
  if (/\b(fitness|training|prepare|preparation|weather|temperature|cold|snow)\b/.test(q)) {
    return 'health';
  }
  if (/\b(how many days|how long|difficult|difficulty|best time|best season|beginner|highest point|altitude|elevation|why choose|suitable|what is the)\b/.test(q)) {
    return 'general';
  }
  return 'general';
}

function buildSupplementaryCategoryFaqs(trip) {
  const f = trip.facts || {};
  const isTour = trip.templateType === 'tour';
  const duration = trip.durationDisplay || 'the scheduled days';
  const maxAlt = f['max elevation'] || `${Number(trip.maxElevationM || 1400).toLocaleString()} m`;
  const grade = f.grade || (isTour ? 'Easy to Moderate' : 'Moderate');
  const season = f['best season'] || (isTour ? 'Year-round (best Spring & Autumn)' : 'Spring (March–May) & Autumn (September–November)');
  const accommodation = f.accommodation || (isTour ? 'Hand-picked Tourist & Boutique Hotels' : 'Mountain Teahouses & Kathmandu Hotel');
  const transport = f.transportation || (isTour ? 'Private AC Vehicle / Domestic Transfers' : 'Private Ground Transport &/or Domestic Flights');
  const region = trip.regionLabel || 'Nepal';
  const isEverest = `${trip.sourceSlug || ''} ${region}`.toLowerCase().includes('everest');
  const priceText = trip.pricing?.primaryPriceUsd
    ? `Starting rate is US$${trip.pricing.primaryPriceUsd.toLocaleString()} per person (${trip.pricing.priceSource || 'standard package'}).`
    : 'Rates depend on group size, hotel tier, and season; use Book Now or Make an Enquiry for an itemized quote.';

  return {
    general: [
      {
        question: `How long does ${trip.title} take?`,
        answer: `This package spans ${duration}, following our balanced day-by-day itinerary with private airport welcome and farewell in Kathmandu.`
      },
      {
        question: `What is the difficulty grade and maximum altitude of ${trip.title}?`,
        answer: `The trip grade is ${grade}, reaching a maximum scheduled altitude of approximately ${maxAlt}.`
      },
      {
        question: `When is the best season for ${trip.title}?`,
        answer: `The ideal operating window is ${season}, when mountain visibility and daytime travel conditions are typically most stable.`
      },
      {
        question: `Can solo travelers or private groups book ${trip.title}?`,
        answer: `Yes. Every scheduled date runs with no minimum group size—solo travelers can book a private departure or request to join a small group guided by Nepal Unique Treks.`
      }
    ],
    permits: isTour
      ? [
          {
            question: 'Are heritage entry permits, park fees, and visas covered?',
            answer: 'Nepal tourist visas are issued on arrival at Tribhuvan International Airport or online prior to travel. Required conservation or UNESCO monument fee arrangements are detailed in the Includes & Excludes section above.'
          },
          {
            question: 'What transportation is used during the tour?',
            answer: `Transfers and sightseeing use ${transport} driven by experienced local drivers, alongside licensed cultural guides arranged directly by our Thamel team.`
          },
          {
            question: 'Are private airport pickup and pre-tour briefing included?',
            answer: 'Yes. A Nepal Unique Treks representative meets your inbound flight with a name sign, transfers you to your Kathmandu hotel, and reviews daily schedules during your welcome briefing.'
          }
        ]
      : [
          {
            question: `What trekking permits are required for ${region}?`,
            answer: `Nepal Unique Treks arranges all required national park, conservation area, TIMS, or restricted-area permits in Kathmandu ahead of departure; passport photos and travel details are checked during your Thamel briefing.`
          },
          {
            question: 'How is luggage handled and what should go in my daypack?',
            answer: isEverest
              ? `Keep essential layers, water, snacks, sunscreen, passport, and valuables in your personal daypack while porters or flights carry your main duffel within standard domestic allowance (typically 10 kg duffel + 5 kg hand carry on mountain flights).`
              : `Your porter carries up to 20 kg (shared fairly between two trekkers on teahouse treks) inside a loaned waterproof duffel bag, while you carry water, warm layers, camera, and personal medication in a light daypack.`
          },
          {
            question: 'How do ground transport and domestic flight transfers work?',
            answer: `Scheduled travel uses ${transport}. In the event of mountain weather shifts or road delays, our Kathmandu operations desk coordinates rebooking or routing alternatives promptly.`
          }
        ],
    accommodation: isTour
      ? [
          {
            question: 'What style of hotels and lodges are used on this tour?',
            answer: `Stays utilize ${accommodation}, chosen for comfort, central locations, hot showers, and warm hospitality, with luxury 4- and 5-star upgrades available on request.`
          },
          {
            question: 'What meals and dietary options are available?',
            answer: 'Daily breakfast at hotels (plus full-board safari meals where specified) are included, and guides recommend hygienic local Nepali, Himalayan, vegetarian, vegan, and international dining venues for lunch and dinner.'
          },
          {
            question: 'Is clean drinking water, Wi-Fi, and charging reliable?',
            answer: 'Filtered or bottled water, reliable hotel Wi-Fi, and standard power sockets are readily accessible across Kathmandu, Pokhara, Lumbini, and wildlife lodges.'
          }
        ]
      : [
          {
            question: 'What type of teahouse or lodge accommodation should I expect?',
            answer: `You stay in ${accommodation}, typically heated central dining halls paired with cozy twin-share rooms. Our Thamel office can also arrange four-season sleeping bags and down jackets before departure.`
          },
          {
            question: 'What food and dietary choices are served along the trail?',
            answer: 'Menus feature fresh Dal Bhat, soups, noodles, pancakes, potatoes, and seasonal greens. Vegetarian and vegan diets are widely supported—let our team know allergies or dietary requirements in advance.'
          },
          {
            question: 'Will Wi-Fi, device charging, and drinking water be available?',
            answer: 'Boiled or filtered safe water (pair with purification tablets or bottle filters), battery charging, Wi-Fi cards, and hot showers are available along most trail stops for a small local lodge fee.'
          }
        ],
    health: isTour
      ? [
          {
            question: 'Is special physical training required for this tour?',
            answer: `The pace is ${grade} and family-friendly, involving relaxed temple courtyard walks and scenic viewpoint steps rather than strenuous high-altitude trekking.`
          },
          {
            question: 'Do I need travel insurance and what medical care is accessible?',
            answer: 'Comprehensive travel insurance covering medical care and flight delays is strongly recommended. Reliable clinics and pharmacies are close at hand across major valley cities.'
          },
          {
            question: 'How is safe food and water hygiene maintained?',
            answer: 'We select clean restaurants and hotels, advise drinking only sealed, boiled, or filtered water, and our licensed guides monitor comfort and health throughout every travel day.'
          }
        ]
      : [
          {
            question: 'How does Nepal Unique Treks manage altitude acclimatization?',
            answer: `Our ${duration} schedule follows a gradual ascent profile with paced walking hours ("Bistari, Bistari") and daily guide health check-ins—and if altitude is above 3,000m, guides monitor symptoms and pulse-oximetry proactively.`
          },
          {
            question: 'What should my travel insurance cover for this trek?',
            answer: `Policies must explicitly cover trekking up to ${maxAlt} alongside emergency medical treatment and helicopter evacuation. Share your policy number with our Thamel office before departure.`
          },
          {
            question: 'How should I prepare physically before arriving in Nepal?',
            answer: 'Consistent cardio workouts (stair climbing, brisk hiking with a light daypack, cycling, or jogging 3–4 times per week for 6–8 weeks prior) noticeably increase trail enjoyment.'
          }
        ],
    payments: [
      {
        question: `How much does ${trip.title} cost and what is included?`,
        answer: `${priceText} Full inclusions, excluded personal costs, and multi-tier group discounts are listed transparently under Includes & Excludes and Dates & Availability.`
      },
      {
        question: 'How much deposit confirms a booking and how is the balance paid?',
        answer: 'A 20% advance deposit secures guide assignment, hotels, flights, and permit processing, with the remaining balance settled upon arrival in Kathmandu via cash (USD/NPR) or card.'
      },
      {
        question: 'How should I budget for daily personal expenses and crew tipping?',
        answer: isTour
          ? 'Keep Nepali Rupees in smaller notes for temple donations, lunches not listed in the package, souvenirs, and customary guide/driver appreciation at trip completion.'
          : 'Budget roughly USD $15–25 per trail day in Nepali Rupees for hot showers, device charging, trail Wi-Fi, boiled drinking water, and snacks, plus customary end-of-trek tipping for guides and porters.'
      }
    ],
    cultural: [
      {
        question: `What local customs and temple or trail etiquette should I follow in ${region}?`,
        answer: 'Walk clockwise around Buddhist stupas, mani stone walls, and prayer wheels; remove shoes before entering shrines or temples; wear modest clothing inside sacred sites; and always ask warmly before photographing villagers.'
      },
      {
        question: 'Can I book and travel with a local licensed Nepali guide?',
        answer: 'Yes—founded in Kathmandu in 2014, Nepal Unique Treks works exclusively with insured, government-licensed local guides and porters from Nepal who share authentic regional culture, language, and mountain heritage.'
      }
    ]
  };
}

function buildFaqsHtml(trip) {
  const buckets = new Map(FAQ_CATEGORIES.map(c => [c.key, []]));
  const seenQuestions = new Set();

  const addQuestion = (catKey, qObj) => {
    const qText = cleanSourceCopy(qObj?.question || '');
    const aText = cleanSourceCopy(qObj?.answer || '');
    if (!qText || !aText) return;
    const norm = qText.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seenQuestions.has(norm)) return;
    seenQuestions.add(norm);
    const list = buckets.get(catKey) || buckets.get('general');
    list.push({ question: qText, answer: aText });
  };

  // 1. Place scraped liveFaqs into best matching category first
  for (const rawFaq of trip.liveFaqs || []) {
    const catKey = classifyFaqCategory(rawFaq.question, rawFaq.answer);
    addQuestion(catKey, rawFaq);
  }

  // 2. Top up each category with curated package-specific FAQs so no filter pill is empty
  const fallbacks = buildSupplementaryCategoryFaqs(trip);
  for (const cat of FAQ_CATEGORIES) {
    const bucket = buckets.get(cat.key);
    const candidates = fallbacks[cat.key] || [];
    for (const cand of candidates) {
      if (bucket.length >= 3) break;
      addQuestion(cat.key, cand);
    }
  }

  const sidebarBtnsHtml = FAQ_CATEGORIES.map((cat, idx) => `
                  <button type="button" class="faq-category-btn${idx === 0 ? ' active' : ''}" data-category="${cat.key}">
                    <span class="faq-cat-icon">${cat.icon}</span>
                    <span>${escapeHtmlText(cat.label)}</span>
                  </button>`).join('');

  const panelsHtml = FAQ_CATEGORIES.map((cat, idx) => {
    const items = buckets.get(cat.key) || [];
    const itemsHtml = items.map(q => `
                  <div class="faq-item">
                    <div class="faq-item-question">
                      <h3 class="faq-question-title">${escapeHtmlText(q.question)}</h3>
                      <span class="faq-toggle-circle">&#8744;</span>
                    </div>
                    <div class="faq-item-answer">${escapeHtmlText(q.answer)}</div>
                  </div>`).join('');

    return `
                <div class="faq-category-content${idx === 0 ? ' active' : ''}" id="faq-cat-${cat.key}" style="display: ${idx === 0 ? 'block' : 'none'};">${itemsHtml}
                </div>`;
  }).join('');

  return `<section id="section-faqs" class="trek-detail-section">
            <h2 class="faq-section-accent-title">
              <span class="faq-accent-bar"></span>
              Frequently Asked Questions for ${escapeHtmlText(trip.title)}
            </h2>
            <div class="faq-layout-container">
              <div class="faq-sidebar-card">
                <div class="faq-category-nav">${sidebarBtnsHtml}
                </div>
              </div>
              <div class="faq-main-panel">
                <div class="faq-panel-header">
                  <div class="faq-active-category-title" id="faq-current-category-title">${escapeHtmlText(FAQ_CATEGORIES[0].label)}</div>
                  <button type="button" class="faq-expand-all-btn" id="faq-expand-all-btn">Expand All</button>
                </div>${panelsHtml}
              </div>
            </div>
          </section>`;
}

function formatSidebarDuration(raw) {
  const s = String(raw || '').trim();
  if (!s || /not listed/i.test(s)) return '1 day trip';
  if (/days?\s+(trip|expedition)/i.test(s)) return s;
  const m = s.match(/^0*(\d+)\s*days?$/i);
  if (m) {
    const n = Number(m[1]);
    return `${n} ${n === 1 ? 'day' : 'days'} trip`;
  }
  return s;
}

function getSidebarRibbonLabel(trip) {
  const hay = `${trip.sourceSlug || ''} ${trip.title || ''}`.toLowerCase();
  const isTour = trip.templateType === 'tour';
  if (hay.includes('luxury')) {
    if (isTour && (hay.includes('heli') || hay.includes('helicopter'))) return 'LUXURY HELI TOUR';
    return isTour ? 'LUXURY TOUR' : 'LUXURY EXPEDITION';
  }
  if (isTour && (hay.includes('heli') || hay.includes('helicopter'))) return 'HELI TOUR';
  if (!isTour && (hay.includes('peak') || hay.includes('climbing') || hay.includes('expedition'))) return 'PEAK EXPEDITION';
  return 'BEST SELLER';
}

// Shared Expedition Booking CTA (#section-booking) — styled by `.exp-booking-cta*` rules in index.css
function buildBookingCtaHtml(trip) {
  const isTour = trip.templateType === 'tour';
  const noun = isTour ? 'tour' : 'trek';
  const suitability = isTour ? 'travel style or schedule' : 'fitness or schedule';
  const guideTrust = isTour ? 'Licensed Local Nepal Tour Guides' : 'Certified High-Altitude Sherpa Guides';
  const tripName = String(trip.title || '').trim();
  const heading = /^The\s+/i.test(tripName) ? `Book ${tripName}` : `Book the ${tripName}`;
  const daysNum = Number(trip.durationDays) || 0;
  const durPhrase = daysNum ? `${daysNum}-day itinerary` : 'itinerary';
  const inquiryTitle = daysNum ? `${tripName} (${daysNum} ${daysNum === 1 ? 'Day' : 'Days'})` : tripName;
  const waText = encodeURIComponent(`Hello Nepal Unique Treks, I am inquiring about the ${tripName}`);
  const checkSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const trustItem = (label) => `<span class="exp-booking-cta-trust-item">
                    ${checkSvg}
                    ${label}
                  </span>`;

  return `<!-- Section: Booking CTA -->
          <section id="section-booking" class="trek-detail-section">
            <div class="exp-booking-cta">
              <div class="exp-booking-cta-inner">
                <h2 class="exp-booking-cta-title">${escapeHtmlText(heading)}</h2>
                <p class="exp-booking-cta-desc">
                  Send us your preferred travel dates, number of travellers and any questions about the ${noun}. We&rsquo;ll check availability and confirm the price and arrangements for your group. If you are unsure whether the ${durPhrase} suits your ${suitability}, tell us what you have in mind so we can help you plan.
                </p>

                <div class="exp-booking-cta-actions">
                  <button type="button" class="exp-booking-cta-btn exp-booking-cta-btn--enquire open-inquiry-btn" data-trek-title="${escapeHtmlAttr(inquiryTitle)}">
                    Enquire Now
                  </button>
                  <a href="https://wa.me/9779851023285?text=${waText}" target="_blank" rel="noopener noreferrer" class="exp-booking-cta-btn exp-booking-cta-btn--whatsapp">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display: block; flex-shrink: 0;"><path d="M12 3C6.9 3 2.8 6.8 2.8 11.5c0 1.8.6 3.5 1.7 4.9L3.2 21l4.8-1.3c1.2.5 2.6.8 4 .8 5.1 0 9.2-3.8 9.2-8.5S17.1 3 12 3z"/></svg>
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>

                <div class="exp-booking-cta-divider" aria-hidden="true"></div>

                <div class="exp-booking-cta-trust">
                  ${trustItem('100% Guaranteed Departures')}
                  ${trustItem('2&ndash;4 Hr Response Time')}
                  ${trustItem(guideTrust)}
                </div>
              </div>
            </div>
          </section>`;
}

function buildBookingSidebarHtml(trip) {
  const p = trip.pricing || {};
  const isPor = p.priceOnRequest || !p.primaryPriceUsd;
  const isTour = trip.templateType === 'tour';
  const durationLabel = formatSidebarDuration(trip.durationDisplay);
  const ribbonLabel = getSidebarRibbonLabel(trip);
  const leadBullet = isTour ? 'Tour Leading by well trained Team' : 'Trek Leading by well trained Team';

  const priceBlock = isPor
    ? `<!-- Pricing Header -->
              <span style="font-size: 0.75rem; font-weight: 800; color: #4B5951; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 4px;">CUSTOM QUOTE</span>
              <div style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 16px; flex-wrap: wrap;">
                <span style="font-size: 1.75rem; font-weight: 800; color: #1B2921; line-height: 1.15;">Price on Request</span>
                <a href="#section-itinerary" style="font-size: 0.92rem; color: #4B5951; font-weight: 600; text-decoration: underline;">${escapeHtmlText(durationLabel)}</a>
              </div>`
    : `<!-- Pricing Header -->
              <span style="font-size: 0.75rem; font-weight: 800; color: #4B5951; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 4px;">FROM</span>
              <div style="display: flex; align-items: baseline; gap: 6px; margin-bottom: 16px; flex-wrap: wrap;">
                <span style="font-size: 2.5rem; font-weight: 800; color: #1B2921; line-height: 1;">$${p.primaryPriceUsd.toLocaleString()}</span>
                <span style="font-size: 0.92rem; color: #65736B; font-weight: 500;">/ person</span>
                <a href="#section-itinerary" style="font-size: 0.92rem; color: #4B5951; font-weight: 600; text-decoration: underline; margin-left: 4px;">${escapeHtmlText(durationLabel)}</a>
              </div>`;

  let tierRows = [];
  if (isPor) {
    tierRows = [
      { label: '2 - 4 Persons', value: '5% Group Discount' },
      { label: '5 - 8 Persons', value: '10% Group Discount' },
      { label: '9+ Persons', value: '15% Off (Best Deal)', best: true }
    ];
  } else if (p.groupTiers?.length > 1) {
    tierRows = p.groupTiers.map((t, i) => {
      const isLast = i === p.groupTiers.length - 1;
      const val = `$${t.priceUsd.toLocaleString()} / person${isLast ? ' (Best Deal)' : ''}`;
      return { label: t.label, value: val, best: isLast };
    });
  } else {
    const base = p.primaryPriceUsd;
    tierRows = [
      { label: '2 - 4 Persons', value: `$${Math.round(base * 0.95).toLocaleString()} / person` },
      { label: '5 - 8 Persons', value: `$${Math.round(base * 0.9).toLocaleString()} / person` },
      { label: '9+ Persons', value: `$${Math.round(base * 0.85).toLocaleString()} / person (Best Deal)`, best: true }
    ];
  }

  const groupRowsHtml = tierRows.map((row, idx) => {
    const isLast = idx === tierRows.length - 1;
    const rowStyle = isLast
      ? 'display: flex; justify-content: space-between; padding: 4px 0;'
      : 'display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #DDE6DF;';
    const valColor = row.best ? '#066A45' : '#1B2921';
    return `                <div style="${rowStyle}">
                  <span style="color: #65736B;">${escapeHtmlText(row.label)}</span>
                  <strong style="color: ${valColor};">${escapeHtmlText(row.value)}</strong>
                </div>`;
  }).join('\n');

  return `<div class="sidebar-booking-card">
              <!-- Top Right Ribbon Badge -->
              <div style="position: absolute; top: 18px; right: 0; background: #087F52; color: #FFFFFF; font-size: 0.72rem; font-weight: 800; padding: 5px 14px; border-radius: 4px 0 0 4px; text-transform: uppercase; letter-spacing: 0.05em; box-shadow: 0 2px 6px rgba(8, 127, 82, 0.3);">
                ${escapeHtmlText(ribbonLabel)}
              </div>

              ${priceBlock}

              <!-- Group Discount Accordion Toggle -->
              <div class="group-discount-toggle" onclick="const table = this.nextElementSibling; const arrow = this.querySelector('.gd-arrow'); if (table.style.display === 'none') { table.style.display = 'block'; arrow.style.transform = 'rotate(180deg)'; } else { table.style.display = 'none'; arrow.style.transform = 'rotate(0deg)'; }" style="border-top: 1px dashed #C7D3CB; border-bottom: 1px dashed #C7D3CB; padding: 10px 0; margin-bottom: 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; user-select: none;">
                <span style="font-size: 0.78rem; font-weight: 800; color: #1B2921; text-transform: uppercase; letter-spacing: 0.04em;">WE OFFER GROUP DISCOUNT</span>
                <span class="gd-arrow" style="font-size: 0.85rem; color: #1B2921; transition: transform 0.2s ease;">▼</span>
              </div>

              <!-- Group Discount Table (Hidden by default, expandable) -->
              <div class="group-discount-content" style="display: none; margin-bottom: 18px; background: #F7FAF7; border-radius: 10px; padding: 12px; font-size: 0.85rem; border: 1px solid #DDE6DF;">
${groupRowsHtml}
              </div>

              <!-- Action Buttons -->
              <button type="button" class="btn open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)}" style="width: 100%; padding: 14px; background: #087F52; color: #FFFFFF; border: none; border-radius: 50px; font-size: 1.05rem; font-weight: 800; cursor: pointer; margin-bottom: 12px; box-shadow: 0 4px 14px rgba(8, 127, 82, 0.25); transition: background 0.2s;">
                Book Now
              </button>
              <button type="button" class="btn open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)}" style="width: 100%; padding: 12px; background: #FFFFFF; color: #1B2921; border: 1px solid #C7D3CB; border-radius: 50px; font-size: 0.98rem; font-weight: 700; cursor: pointer; margin-bottom: 22px;">
                Make an Enquiry
              </button>

              <!-- 5 Bullet Features with Emerald Sparkles -->
              <ul style="list-style: none; padding: 0; margin: 0 0 20px 0; display: flex; flex-direction: column; gap: 11px;">
                <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>${leadBullet}</span>
                </li>
                <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>Hassle-Free &amp; Instant Booking</span>
                </li>
                <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>100% Customers Satisfaction</span>
                </li>
                <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>Reasonable Price &amp; Best Service</span>
                </li>
                <li style="display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: #34463C;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#087F52" style="flex-shrink: 0;" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>No Hidden Cost &amp; Secure Payment</span>
                </li>
              </ul>

              <!-- Bottom Instant Help Footer Section -->
              <div style="border-top: 1px dashed #C7D3CB; padding-top: 18px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                  <span style="font-size: 0.72rem; font-weight: 800; color: #65736B; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 2px;">INSTANT HELP</span>
                  <strong style="font-size: 1.05rem; font-weight: 800; color: #1B2921;">Call or WhatsApp</strong>
                </div>

                <!-- Phone & WhatsApp Round Buttons -->
                <div style="display: flex; align-items: center; gap: 10px;">
                  <!-- Phone Call Button -->
                  <a href="tel:+9779851023285" aria-label="Call Us" class="sidebar-contact-btn sidebar-contact-btn--call">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                  </a>

                  <!-- WhatsApp Button -->
                  <a href="https://wa.me/9779851023285" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Us" class="sidebar-contact-btn sidebar-contact-btn--whatsapp">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7 8.5 7 9.71C7 10.93 7.89 12.1 8 12.27C8.14 12.44 9.76 14.94 12.25 16C12.84 16.27 13.3 16.42 13.66 16.53C14.25 16.72 14.79 16.69 15.22 16.63C15.7 16.56 16.68 16.03 16.89 15.45C17.1 14.87 17.1 14.38 17.04 14.27C16.97 14.17 16.81 14.11 16.56 14C16.31 13.86 15.09 13.26 14.87 13.18C14.64 13.1 14.5 13.06 14.31 13.3C14.15 13.55 13.67 14.11 13.53 14.27C13.38 14.44 13.24 14.46 13 14.34C12.74 14.21 11.94 13.95 11 13.11C10.26 12.45 9.77 11.64 9.62 11.39C9.5 11.15 9.61 11 9.73 10.89C9.84 10.78 10 10.6 10.1 10.45C10.23 10.31 10.27 10.2 10.35 10.04C10.43 9.87 10.39 9.73 10.33 9.61C10.27 9.5 9.77 8.26 9.56 7.77C9.36 7.29 9.16 7.35 9 7.34C8.86 7.34 8.7 7.33 8.53 7.33Z"/>
                    </svg>
                  </a>
                </div>
              </div>
          </div>`;
}

let _tripJsonCache = null;
function getTripBySlug(slug) {
  if (!_tripJsonCache) _tripJsonCache = new Map();
  if (_tripJsonCache.has(slug)) return _tripJsonCache.get(slug);
  const p = path.join(REPO_ROOT, 'content', 'trips', `${slug}.json`);
  const data = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  _tripJsonCache.set(slug, data);
  return data;
}

function buildYmlHtml(trip, manifest) {
  const candidates = manifest.packages
    .filter(p => !p.deferred && p.sourceSlug !== trip.sourceSlug && p.targetDir !== trip.targetDir)
    .sort((a, b) => {
      const scoreA =
        (a.templateType === trip.templateType ? 4 : 0) +
        (a.regionLabel === trip.regionLabel ? 2 : 0) +
        (a.sourceCategory === trip.sourceCategory ? 1 : 0);
      const scoreB =
        (b.templateType === trip.templateType ? 4 : 0) +
        (b.regionLabel === trip.regionLabel ? 2 : 0) +
        (b.sourceCategory === trip.sourceCategory ? 1 : 0);
      return scoreB - scoreA;
    });

  // Pick 3 recommended siblings preferring distinct hero thumbnails
  const siblings = [];
  const usedImgs = new Set();
  for (const cand of candidates) {
    if (siblings.length >= 3) break;
    const sibData = getTripBySlug(cand.sourceSlug);
    const heroImg = sibData?.galleryImages?.[0] || 'images/banners/hero-himalayan-panorama.jpg';
    if (!usedImgs.has(heroImg)) {
      usedImgs.add(heroImg);
      siblings.push({ entry: cand, heroImg });
    }
  }
  for (const cand of candidates) {
    if (siblings.length >= 3) break;
    if (siblings.some(x => x.entry.sourceSlug === cand.sourceSlug)) continue;
    const sibData = getTripBySlug(cand.sourceSlug);
    const heroImg = sibData?.galleryImages?.[0] || 'images/banners/hero-himalayan-panorama.jpg';
    siblings.push({ entry: cand, heroImg });
  }

  const cards = siblings.map(({ entry: s, heroImg }) => `<a href="../../${s.targetDir}/" class="yml-card">
          <div class="yml-card-image">
            <img src="${cleanAssetUrl(heroImg)}" alt="${escapeHtmlAttr(s.serviceName)}" loading="lazy" width="600" height="400">
            <div class="yml-card-overlay"></div>
            <span class="yml-card-badge">${escapeHtmlText(s.regionLabel)}</span>
          </div>
          <div class="yml-card-body">
            <h3 class="yml-card-title">${escapeHtmlText(s.serviceName)}</h3>
            <div class="yml-card-footer">
              <div class="yml-card-price">
                <span class="yml-price-label">${escapeHtmlText(s.csvDurationRaw)}</span>
                <span class="yml-price-value">${s.csvPriceUsd ? `US$ <strong>${s.csvPriceUsd.toLocaleString()}</strong>` : 'Price on Request'}</span>
              </div>
              <span class="yml-view-trip-btn">View Trip →</span>
            </div>
          </div>
        </a>`).join('\n        ');

  return `<section class="you-might-like-section">
      <div class="container">
        <div class="yml-header">
          <div class="yml-title-row">
            <span class="yml-accent-bar"></span>
            <h2 class="yml-title">You might also like</h2>
          </div>
        </div>
        <div class="yml-cards-grid">${cards}</div>
      </div>
    </section>`;
}

const VERIFIED_CUSTOMER_REVIEWS = [
  {
    region: 'everest',
    isTour: false,
    initials: 'MH',
    avatarBg: 'linear-gradient(135deg, #10271F, #22845F)',
    reviewer: 'Mark & Sarah Henderson',
    country: 'United Kingdom',
    date: 'October 2025',
    title: 'Kala Patthar sunrise at 5,545m was pure magic — unmatched safety & warmth',
    trekLabel: 'Everest Base Camp (14 Days)',
    trekPath: 'trek/everest-base-camp-trek/',
    body: 'From our first email inquiry to standing on the rocky summit of Kala Patthar watching sunrise paint the south face of Everest golden, Nepal Unique Treks was extraordinary. Buddhi took our blood oxygen and pulse twice daily, paced our steps so we never felt breathless, and secured warm teahouse rooms in Dingboche. Best trip of our lives!',
    photos: [
      { src: 'images/treks/everest-base-camp/everest-base-camp-trekkers-team-circle-02.jpg', alt: 'Trekkers standing together at Gorakshep' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-trekking-group-mountain-panorama-11.jpg', alt: 'Everest Base Camp mountain panorama' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-yak-mountain-view-15.jpg', alt: 'Yak caravan near Tengboche' }
    ],
    guideName: 'Buddhi Lama (Rumba)',
    guideImg: 'images/team/team-buddhi-lama.jpg',
    votes: 48
  },
  {
    region: 'everest',
    isTour: false,
    initials: 'MA',
    avatarBg: 'linear-gradient(135deg, #047857, #10B981)',
    reviewer: 'Michael & Jessica Adams',
    country: 'United States',
    date: 'October 2025',
    title: 'The cobalt blue of the 3rd Gokyo Lake and crossing Cho La Glacier',
    trekLabel: 'Gokyo Lakes & Cho La Pass (19 Days)',
    trekPath: 'trek/everest-base-camp-with-cho-la-pass-trek/',
    body: 'Combining Gokyo Lakes with Cho La Pass and EBC was the most physically demanding thing we have ever done, but Buddhi made it feel safe and achievable. Crossing the icy boulder fields of Cho La required sure-footed ropes and steady encouragement, and our entire crew delivered top-tier care every day.',
    photos: [
      { src: 'images/treks/everest-cho-la-pass/everest-cho-la-pass-ama-dablam-mountain-view-08.jpg', alt: 'Ama Dablam view near Cho La Pass' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-trekkers-team-circle-02.jpg', alt: 'Group near Gokyo Lake Lodge' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-trekking-group-mountain-panorama-11.jpg', alt: 'Khumbu peaks from Gokyo Ri' }
    ],
    guideName: 'Buddhi Lama (Rumba)',
    guideImg: 'images/team/team-buddhi-lama.jpg',
    votes: 38
  },
  {
    region: 'everest',
    isTour: false,
    initials: 'EL',
    avatarBg: 'linear-gradient(135deg, #1E1B4B, #4338CA)',
    reviewer: 'Erik Lindqvist',
    country: 'Sweden',
    date: 'November 2025',
    title: 'Renjo La, Cho La, and Kongma La — 19 days of pure Himalayan majesty',
    trekLabel: 'Everest Three Passes Trek (19 Days)',
    trekPath: 'trek/everest-three-passes-trek/',
    body: 'The Three Passes is the ultimate circuit of the Khumbu. It requires stamina, careful acclimatization, and a guide who knows every glacier moraine and weather window. Partap led with calm authority across Renjo La at sunrise toward the emerald Gokyo Lakes—unforgettable from start to finish.',
    photos: [
      { src: 'images/treks/everest-base-camp/everest-base-camp-trekking-group-mountain-panorama-11.jpg', alt: 'Kongma La Pass panorama' },
      { src: 'images/treks/everest-cho-la-pass/everest-cho-la-pass-ama-dablam-mountain-view-08.jpg', alt: 'High pass overlooking Ama Dablam' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-yak-mountain-view-15.jpg', alt: 'High altitude yak trail' }
    ],
    guideName: 'Partap Gurung',
    guideImg: 'images/team/team-partap-gurung.jpg',
    votes: 44
  },
  {
    region: 'annapurna',
    isTour: false,
    initials: 'DM',
    avatarBg: 'linear-gradient(135deg, #1E3A8A, #3B82F6)',
    reviewer: 'David Miller',
    country: 'Australia',
    date: 'November 2025',
    title: "Thorong La Pass (5,416m) in fresh snow — Partap's calm leadership was flawless",
    trekLabel: 'Annapurna Circuit Trek (14 Days)',
    trekPath: 'trek/annapurna-circuit-trek/',
    body: 'Trekking solo can feel intimidating, yet Partap treated me like family from day one. When fresh snow arrived before Thorong Phedi, he coordinated with lodge owners, fitted microspikes early, and kept the summit crossing smooth and safe. Tilicho Lake looked like a sapphire framed by winter peaks.',
    photos: [
      { src: 'images/treks/annapurna-circuit/annapurna-circuit-tilicho-lake-trekking-group-tilicho-lake-11.jpg', alt: 'Tilicho Lake reflection view' },
      { src: 'images/treks/annapurna-circuit/annapurna-circuit-tilicho-lake-trekking-group-manang-gate-15.jpg', alt: 'Manang village stone gate' },
      { src: 'images/treks/annapurna-circuit/annapurna-circuit-mountain-panaroma-03.jpg', alt: 'Annapurna massif panorama' }
    ],
    guideName: 'Partap Gurung',
    guideImg: 'images/team/team-partap-gurung.jpg',
    votes: 35
  },
  {
    region: 'annapurna',
    isTour: false,
    initials: 'CB',
    avatarBg: 'linear-gradient(135deg, #065F46, #10B981)',
    reviewer: 'Chloe & Liam Bennett',
    country: 'Canada',
    date: 'April 2025',
    title: 'Surrounded 360-degrees by Himalayan giants at Annapurna Base Camp',
    trekLabel: 'Annapurna Base Camp Trek (12 Days)',
    trekPath: 'trek/annapurna-base-camp-trek/',
    body: 'Our guide Samyam Rumba was deeply knowledgeable about Himalayan flora, Gurung heritage, and high-altitude care. Standing inside the natural amphitheater of ABC at 4,130m with Machhapuchhre glowing at sunset brought complete peace, and our entire crew worked with genuine kindness.',
    photos: [
      { src: 'images/treks/annapurna-base-camp/annapurna-base-camp-annapurna-range-sunrise-03.jpg', alt: 'Annapurna Range at sunrise' },
      { src: 'images/treks/mardi-himal/mardi-himal-machhapuchhre-snowy-panorama-15.jpg', alt: 'Machhapuchhre Fishtail snowy crest' },
      { src: 'images/treks/mardi-himal/mardi-himal-annapurna-range-sunrise-clouds-22.jpg', alt: 'Sunrise clouds over Annapurna foothills' }
    ],
    guideName: 'Samyam Rumba',
    guideImg: 'images/team/team-samyam-rumba.jpg',
    votes: 29
  },
  {
    region: 'annapurna',
    isTour: false,
    initials: 'AP',
    avatarBg: 'linear-gradient(135deg, #831843, #EC4899)',
    reviewer: 'Ananya Patel & Family',
    country: 'India',
    date: 'December 2025',
    title: 'Magical golden dawn over Dhaulagiri from Ghorepani Poon Hill',
    trekLabel: 'Ghorepani Poon Hill Trek (4 Days)',
    trekPath: 'trek/ghorepani-poon-hill-trek/',
    body: 'We hiked with family across the stone steps of Ulleri and forest trails to Ghorepani. Samyam kept every pace comfortable, arranged warm freshly cooked meals each evening, and brought us up to Poon Hill in time for first light illuminating Dhaulagiri and Annapurna South.',
    photos: [
      { src: 'images/treks/annapurna-circuit/annapurna-circuit-mountain-panaroma-03.jpg', alt: 'Dhaulagiri and Annapurna ridge' },
      { src: 'images/treks/mardi-himal/mardi-himal-annapurna-range-sunrise-clouds-22.jpg', alt: 'Dawn clouds along Annapurna range' },
      { src: 'images/treks/mardi-himal/mardi-himal-trekking-backpacks-mountain-view-12.jpg', alt: 'Family trek rest on scenic ridge' }
    ],
    guideName: 'Samyam Rumba',
    guideImg: 'images/team/team-samyam-rumba.jpg',
    votes: 27
  },
  {
    region: 'manaslu',
    isTour: false,
    initials: 'ER',
    avatarBg: 'linear-gradient(135deg, #7C2D12, #D97706)',
    reviewer: 'Elena Rostova & Jan',
    country: 'Germany',
    date: 'October 2025',
    title: 'Unspoiled Buddhist monasteries and crossing Larkya La without crowds',
    trekLabel: 'Manaslu Circuit Trek (14 Days)',
    trekPath: 'trek/manaslu-circuit-trek/',
    body: 'If you want wild Nepal off busy highways, Manaslu is the pinnacle. Having Dil Gurung lead logistics made everything seamless—from restricted-area permits and Samagaon acclimatization walks to crossing Larkya La at 5,106m. Every teahouse along the Budi Gandaki felt welcoming.',
    photos: [
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-village-prayer-flags-13.jpg', alt: 'Manaslu valley prayer flags' },
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-mountain-sunrise-04.jpg', alt: 'Sunrise on Manaslu peaks' },
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-suspension-bridge-mountain-view-03.jpg', alt: 'Suspension bridge over Budi Gandaki' }
    ],
    guideName: 'Dil Gurung',
    guideImg: 'images/team/team-dil-gurung.jpg',
    votes: 41
  },
  {
    region: 'manaslu',
    isTour: false,
    initials: 'JH',
    avatarBg: 'linear-gradient(135deg, #10271F, #1F6B93)',
    reviewer: 'Jonh H',
    country: 'Verified Guest',
    date: 'April 2026',
    title: 'Memorable trekking to Tsum Valley & Manaslu',
    trekLabel: 'Manaslu Tsum Valley Trek',
    trekPath: 'trek/manaslu-tsum-valley-trek/',
    body: 'My first trip to Nepal could not have been smoother. From airport arrival in Kathmandu to walking into remote villages across Tsum Valley and Manaslu, the entire team kept schedules transparent, lodges comfortable, and mountain days joyful.',
    photos: [
      { src: 'images/blog-live/larke-pass-journal.jpg', alt: 'High trail toward Larkya La Pass' },
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-village-prayer-flags-13.jpg', alt: 'Manaslu prayer flags and chortens' },
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-mountain-sunrise-04.jpg', alt: 'Morning light across Manaslu range' }
    ],
    guideName: 'Dil Gurung',
    guideImg: 'images/team/team-dil-gurung.jpg',
    votes: 32
  },
  {
    region: 'langtang',
    isTour: false,
    initials: 'HT',
    avatarBg: 'linear-gradient(135deg, #4C1D95, #8B5CF6)',
    reviewer: 'Hiroshi Tanaka',
    country: 'Japan',
    date: 'October 2025',
    title: 'Summiting Kyanjin Ri (4,773m) and warm Tamang hospitality',
    trekLabel: 'Langtang Valley Trek (8 Days)',
    trekPath: 'trek/langtang-valley-trek/',
    body: 'Langtang feels intimate and close to Kathmandu yet delivers towering glaciers. Aman Ghimire patiently shared local Tamang culture, timed our Kyanjin Ri hike for crystal visibility of Langtang Lirung, and made every tea stop relaxed and memorable.',
    photos: [
      { src: 'images/treks/langtang-valley/langtang-trek-snowy-mountain-landscape-05.jpg', alt: 'Langtang snowy peaks landscape' },
      { src: 'images/treks/langtang-valley/langtang-trek-trekkers-mountain-view-01.jpg', alt: 'Trekkers admiring Langtang range' },
      { src: 'images/treks/langtang-valley/langtang-trek-trekking-community-group-photo-07.jpg', alt: 'Community moment in Langtang Valley' }
    ],
    guideName: 'Aman Ghimire',
    guideImg: 'images/team/team-aman-ghimire.jpg',
    votes: 24
  },
  {
    region: 'mustang',
    isTour: false,
    initials: 'AT',
    avatarBg: 'linear-gradient(135deg, #78350F, #B45309)',
    reviewer: 'Dr. Aris Thorne',
    country: 'Switzerland',
    date: 'May 2025',
    title: 'Stepping back into the ancient walled citadel of Lo Manthang',
    trekLabel: 'Upper Mustang Trek (14 Days)',
    trekPath: 'trek/upper-mustang-trek/',
    body: 'Upper Mustang feels like an untouched trans-Himalayan kingdom. Dil Gurung handled every restricted permit effortlessly. Walking into walled Lo Manthang, visiting red-walled gompas, and gazing over wind-sculpted Kali Gandaki cliffs was surreal.',
    photos: [
      { src: 'images/treks/upper-mustang/upper-mustang-lo-manthang-walled-city-01.jpg', alt: 'Lo Manthang ancient walled city' },
      { src: 'images/treks/annapurna-circuit/annapurna-circuit-mountain-panaroma-03.jpg', alt: 'Trans-Himalayan canyon horizon' },
      { src: 'images/treks/manaslu-circuit/manaslu-circuit-village-prayer-flags-13.jpg', alt: 'Himalayan chortens and flags' }
    ],
    guideName: 'Dil Gurung',
    guideImg: 'images/team/team-dil-gurung.jpg',
    votes: 31
  },
  {
    region: 'climbing',
    isTour: false,
    initials: 'JT',
    avatarBg: 'linear-gradient(135deg, #831843, #BE185D)',
    reviewer: 'Capt. James Thornhill',
    country: 'United Kingdom',
    date: 'November 2025',
    title: 'Summit day at 6,476m overlooking five 8,000-meter giants',
    trekLabel: 'Mera Peak Climbing (18 Days)',
    trekPath: 'trek/mera-peak-climbing/',
    body: 'High-altitude peak climbing demands complete confidence in fixed-rope safety and crampon technique. Partap verified every harness check, paced the glacier ascent calmly, and led us onto Mera summit at sunrise facing Everest, Lhotse, Makalu, Cho Oyu, and Kanchenjunga.',
    photos: [
      { src: 'images/treks/mera-peak/mera-peak-climbers-summit-banner-05.jpg', alt: 'Mera Peak climbers summit view' },
      { src: 'images/treks/everest-cho-la-pass/everest-cho-la-pass-ama-dablam-mountain-view-08.jpg', alt: 'Ama Dablam and high peaks' },
      { src: 'images/treks/everest-base-camp/everest-base-camp-yak-mountain-view-15.jpg', alt: 'High glacial approach trail' }
    ],
    guideName: 'Partap Gurung',
    guideImg: 'images/team/team-partap-gurung.jpg',
    votes: 52
  },
  {
    region: 'tour',
    isTour: true,
    initials: 'MA',
    avatarBg: 'linear-gradient(135deg, #0F766E, #22845F)',
    reviewer: 'Ms Anamika',
    country: 'Verified Guest',
    date: 'January 2026',
    title: 'Best guide team, cultural sightseeing & scenic Himalayan sunrise views',
    trekLabel: 'Nepal Tours Package',
    trekPath: 'tour/nepal-tours-package/',
    body: 'Every transfer, boutique hotel, UNESCO Durbar Square tour, and sunrise viewpoint worked like clockwork. Our guide explained centuries of Newari architecture with warmth and ensured every family member enjoyed both cultural depth and mountain vistas without rushing.',
    photos: [
      { src: 'images/packages/tours/nepal-tours-package-basantapur.jpg', alt: 'Basantapur Durbar Square heritage courtyard' },
      { src: 'images/packages/tours/annapurna-sunrise-view-tour-sarangkot-view.jpg', alt: 'Sarangkot Himalayan sunrise panorama' },
      { src: 'images/packages/tours/safari-holiday.jpg', alt: 'Chitwan National Park jungle experience' }
    ],
    guideName: 'Arjun Gurung',
    guideImg: 'images/team/team-arjun-gurung.jpg',
    votes: 28
  },
  {
    region: 'tour',
    isTour: true,
    initials: 'CL',
    avatarBg: 'linear-gradient(135deg, #1F6B93, #0EA5E9)',
    reviewer: 'Claire & Nathan Brooks',
    country: 'Australia',
    date: 'October 2025',
    title: 'Seamless Kathmandu temples, Pokhara lakeside calm & Himalayan flight views',
    trekLabel: 'Everest Helicopter & Nepal Highlights',
    trekPath: 'tour/everest-base-camp-helicopter-tour/',
    body: 'With tight vacation days, Nepal Unique Treks customized an unforgettable combination of Kathmandu heritage monuments, Phewa Lake evenings in Pokhara, and crystal-clear Himalayan views. Airport pickups, licensed cultural guides, and morning timing were spot-on.',
    photos: [
      { src: 'images/packages/tours/everest-base-camp-helicopter-tour.jpg', alt: 'Everest region aerial panorama' },
      { src: 'images/packages/tours/buddhist-pilgrimage-tour-in-nepal.jpg', alt: 'Ancient Buddhist stupa sanctuary' },
      { src: 'images/packages/tours/nepal-tours-package-basantapur.jpg', alt: 'Traditional woodcarvings in Kathmandu' }
    ],
    guideName: 'Menuka Gurung',
    guideImg: 'images/team/team-menuka-gurung.jpg',
    votes: 26
  }
];

const PLATFORM_REVIEW_ITEMS = [
  {
    platform: 'google',
    regionTag: 'general',
    badgeClass: 'blue-bg',
    initials: 'JH',
    author: 'Jonh H',
    date: '7 Apr 2026',
    title: 'Memorable trekking to Tsum Valley & Manaslu',
    body: 'Fantastic first trip to Nepal with Nepal Unique Treks. From permit coordination to daily lodge stays, every single day ran seamlessly.'
  },
  {
    platform: 'google',
    regionTag: 'everest',
    badgeClass: 'green-bg',
    initials: 'MH',
    author: 'Mark Henderson',
    date: '18 Oct 2025',
    title: 'Kala Patthar Sunrise & Safe Pacing',
    body: 'Buddhi monitored our oxygen levels twice a day and picked the clearest morning for Kala Patthar. Truly attentive local guiding.'
  },
  {
    platform: 'google',
    regionTag: 'non-everest',
    badgeClass: 'green-bg',
    initials: 'AP',
    author: 'Ananya Patel',
    date: '12 Dec 2025',
    title: 'Magical Golden Dawn in the Annapurnas',
    body: 'Thoughtful pacing across mountain villages, warm freshly cooked meals each evening, and clear Himalayan sunrise views.'
  },
  {
    platform: 'tripadvisor',
    regionTag: 'general',
    badgeClass: 'yellow-bg',
    initials: 'JN',
    author: 'Jack Nelson',
    date: '23 Mar 2025',
    title: 'Manaslu Circuit Trek: A Lifetime Experience',
    body: 'Unforgettable Himalayan scenery combined with deep respect for village traditions and tea-house hospitality along the entire circuit.'
  },
  {
    platform: 'tripadvisor',
    regionTag: 'general',
    badgeClass: 'purple-bg',
    initials: 'DM',
    author: 'David Miller',
    date: '14 Nov 2025',
    title: 'Thorong La Pass Perfection',
    body: 'Partap Gurung handled early snow before Thorong Phedi calmly with microspikes and warm encouragement right to the pass crest.'
  },
  {
    platform: 'trustpilot',
    regionTag: 'general',
    badgeClass: 'green-bg',
    initials: 'MA',
    author: 'Ms Anamika',
    date: '15 Jan 2026',
    title: 'Best Guide, Porter & Scenic Views',
    body: 'Grateful to the entire guide and porter team for thoughtful pacing, warm meals, and seamless logistics from start to finish.'
  },
  {
    platform: 'trustpilot',
    regionTag: 'general',
    badgeClass: 'blue-bg',
    initials: 'HT',
    author: 'Hoàng Tuấn',
    date: '10 Dec 2022',
    title: 'Amazing Trekking (ACT)',
    body: 'A wonderful Annapurna Circuit journey with friends—friendly porters, punctual transfers, and dramatic sunrise horizons every morning.'
  },
  {
    platform: 'facebook',
    regionTag: 'general',
    badgeClass: 'purple-bg',
    initials: 'W',
    author: 'Wolsong',
    date: '5 Feb 2019',
    title: 'Lifetime Experience in Annapurna',
    body: 'Annapurna Circuit and Poon Hill trips arranged by Nepal Unique Treks left lasting friendships and smooth memories.'
  },
  {
    platform: 'facebook',
    regionTag: 'general',
    badgeClass: 'yellow-bg',
    initials: 'ER',
    author: 'Elena Rostova',
    date: '26 Oct 2025',
    title: 'Genuine Local Experts in Nepal',
    body: 'Zero stress on logistics and total authenticity across mountain monasteries—we are already planning our return trek to Dolpo.'
  }
];

function isEverestEligibleTrip(trip, key) {
  return (
    key === 'everest' ||
    key === 'climbing' ||
    ['Everest', 'Peak Climbing', 'Himalayan Expedition', 'Off The Beaten Trails'].includes(trip.regionLabel)
  );
}

function inferTripReviewKey(trip) {
  if (trip.templateType === 'tour') return 'tour';
  const haystack = `${trip.sourceSlug || ''} ${trip.regionLabel || ''} ${trip.sourceCategory || ''}`.toLowerCase();
  if (haystack.includes('everest') || haystack.includes('khumbu') || haystack.includes('gokyo') || haystack.includes('pikey')) return 'everest';
  if (haystack.includes('annapurna') || haystack.includes('mardi') || haystack.includes('poon') || haystack.includes('khopra') || haystack.includes('tilicho') || haystack.includes('dhaulagiri')) return 'annapurna';
  if (haystack.includes('manaslu') || haystack.includes('tsum')) return 'manaslu';
  if (haystack.includes('langtang') || haystack.includes('helambu') || haystack.includes('gosaikunda') || haystack.includes('tamang')) return 'langtang';
  if (haystack.includes('mustang')) return 'mustang';
  if (haystack.includes('peak') || haystack.includes('climbing') || haystack.includes('mera') || haystack.includes('island') || haystack.includes('lobuche') || haystack.includes('expedition')) return 'climbing';
  return 'annapurna';
}

function selectCustomerReviewsForTrip(trip, manifest) {
  const key = inferTripReviewKey(trip);
  const allowEverest = isEverestEligibleTrip(trip, key);
  const activeTargets = new Set(manifest.packages.filter(p => !p.deferred).map(p => `${p.targetDir}/`));
  const pool = VERIFIED_CUSTOMER_REVIEWS.filter(r => allowEverest || r.region !== 'everest');
  const sorted = [...pool].sort((a, b) => {
    const sa = (a.region === key ? 4 : 0) + (a.isTour === (trip.templateType === 'tour') ? 2 : 0);
    const sb = (b.region === key ? 4 : 0) + (b.isTour === (trip.templateType === 'tour') ? 2 : 0);
    return sb - sa;
  });
  return sorted.slice(0, 4).map(r => ({
    ...r,
    resolvedHref: activeTargets.has(r.trekPath) ? `../../${r.trekPath}` : '../../reviews.html'
  }));
}

function selectPlatformReviewsForTrip(trip) {
  const key = inferTripReviewKey(trip);
  const allowEverest = isEverestEligibleTrip(trip, key);
  return PLATFORM_REVIEW_ITEMS.filter(item =>
    item.regionTag === 'general' || (allowEverest ? item.regionTag === 'everest' : item.regionTag === 'non-everest')
  );
}

function buildReviewsSectionHtml(trip, manifest) {
  const gallery = (Array.isArray(trip.galleryImages) ? trip.galleryImages : []).filter(Boolean);
  const regionalPosters = [
    gallery[0] || 'images/banners/hero-everest-tea-house-trek.jpg',
    gallery[1] || 'images/banners/hero-annapurna-range.jpg',
    gallery[2] || 'images/packages/treks/langtang-and-ganesh/langtang-valley-trek.jpg',
    'images/blog-live/larke-pass-journal.jpg',
    'images/banners/winter-treks-banner.jpg'
  ];

  const videoStories = [
    {
      trekker: 'Mark & Sarah Henderson',
      trek: trip.title || 'Everest Base Camp Trek',
      date: 'Oct 2025',
      poster: regionalPosters[0],
      video: 'video/Clip Video First.mp4',
      guideImg: 'images/team/team-buddhi-lama.jpg',
      guideName: 'Buddhi Lama (Rumba)'
    },
    {
      trekker: 'David Miller',
      trek: 'Annapurna Circuit & Tilicho',
      date: 'Nov 2025',
      poster: regionalPosters[1],
      video: 'video/Clip Video Second.mp4',
      guideImg: 'images/team/team-partap-gurung.jpg',
      guideName: 'Partap Gurung'
    },
    {
      trekker: 'Hiroshi Tanaka',
      trek: 'Langtang Valley & Kyanjin Ri',
      date: 'Oct 2025',
      poster: regionalPosters[2],
      video: 'video/Clip Video Third.mp4',
      guideImg: 'images/team/team-aman-ghimire.jpg',
      guideName: 'Aman Ghimire'
    },
    {
      trekker: 'Elena Rostova & Jan',
      trek: 'Manaslu Circuit & Larkya La',
      date: 'Oct 2025',
      poster: regionalPosters[3],
      video: 'video/Clip Video Fourth.mp4',
      guideImg: 'images/team/team-dil-gurung.jpg',
      guideName: 'Dil Gurung'
    },
    {
      trekker: 'Chloe & Liam Bennett',
      trek: 'Himalayan Journeys Nepal',
      date: 'Apr 2025',
      poster: regionalPosters[4],
      video: 'video/Clip Video Fifth.mp4',
      guideImg: 'images/team/team-samyam-rumba.jpg',
      guideName: 'Samyam Rumba'
    }
  ];

  const videoCardsHtml = videoStories.map(v => `
              <article class="video-review-card" data-trekker="${escapeHtmlAttr(v.trekker)}" data-trek="${escapeHtmlAttr(v.trek)}" data-video-url="${cleanAssetUrl(v.video)}">
                <img src="${cleanAssetUrl(v.poster)}" alt="${escapeHtmlAttr(v.trek)} video story" class="video-card-bg" loading="lazy">
                <div class="video-card-badge-top">
                  <span class="video-rating-pill">&#9733; 5.0</span>
                  <span class="video-date-pill">${escapeHtmlText(v.date)}</span>
                </div>
                <button type="button" class="video-play-btn" aria-label="Play ${escapeHtmlAttr(v.trekker)} video story">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#22845F" style="margin-left: 2px;">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </button>
                <div class="video-card-user-info">
                  <div class="video-user-avatar">
                    <img src="${cleanAssetUrl(v.guideImg)}" alt="${escapeHtmlAttr(v.guideName)}" loading="lazy">
                    <span class="verified-check">&#10003;</span>
                  </div>
                  <div>
                    <div class="video-user-name">${escapeHtmlText(v.trekker)}</div>
                    <div class="video-user-trek">${escapeHtmlText(v.trek)}</div>
                  </div>
                </div>
              </article>`).join('');

  const customerReviews = selectCustomerReviewsForTrip(trip, manifest);
  const customerCardsHtml = customerReviews.map(r => `
              <article class="customer-review-card">
                <div class="customer-review-header">
                  <div class="reviewer-profile">
                    <div class="reviewer-avatar" style="background: ${r.avatarBg}; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.95rem;">${escapeHtmlText(r.initials)}</div>
                    <div>
                      <div class="reviewer-name-row">
                        <span class="reviewer-name">${escapeHtmlText(r.reviewer)}</span>
                        <span class="reviewer-country">${escapeHtmlText(r.country)}</span>
                      </div>
                      <div class="review-date-txt">${escapeHtmlText(r.date)}</div>
                    </div>
                  </div>
                  <span class="verified-badge">&#10003; Verified Expedition</span>
                </div>

                <div class="review-rating-row">
                  <span class="stars-gold" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                  <h3 class="review-heading-title">${escapeHtmlText(r.title)}</h3>
                </div>

                <div class="review-meta-subline">
                  Trip: <a href="${r.resolvedHref}" class="book-trek-link">${escapeHtmlText(r.trekLabel)}</a>
                </div>

                <div class="review-body-text">
                  <p class="review-text-content">${escapeHtmlText(r.body)}</p>
                  <button type="button" class="review-see-more-btn">See more</button>
                </div>

                <div class="review-photos-grid">
                  ${r.photos.map(ph => `<img src="${cleanAssetUrl(ph.src)}" alt="${escapeHtmlAttr(ph.alt)}" class="review-photo-thumb" loading="lazy">`).join('')}
                </div>

                <div class="customer-review-footer">
                  <div class="guided-by-tag">
                    <img src="${cleanAssetUrl(r.guideImg)}" alt="${escapeHtmlAttr(r.guideName)}" class="guide-avatar-sm" loading="lazy">
                    <span>Guided by <strong>${escapeHtmlText(r.guideName)}</strong></span>
                  </div>
                  <button type="button" class="helpful-vote-btn" data-votes="${r.votes}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
                    Helpful (<span class="vote-count">${r.votes}</span>)
                  </button>
                </div>
              </article>`).join('');

  const platformCardsHtml = selectPlatformReviewsForTrip(trip).map(p => `
                <article class="platform-review-card platform-review-item" data-platform="${escapeHtmlAttr(p.platform)}">
                  <div>
                    <div class="card-stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                    <h3 class="card-review-title">${escapeHtmlText(p.title)}</h3>
                    <p class="card-review-desc">${escapeHtmlText(p.body)}</p>
                  </div>
                  <div class="card-reviewer-meta">
                    <span class="reviewer-initial-badge ${p.badgeClass}">${escapeHtmlText(p.initials)}</span>
                    <div>
                      <div class="reviewer-name">${escapeHtmlText(p.author)} <span class="check-mark" aria-hidden="true">&#10003;</span></div>
                      <div class="review-date">${escapeHtmlText(p.date)}</div>
                    </div>
                  </div>
                </article>`).join('');

  const modalPoster = cleanAssetUrl(regionalPosters[0]);
  const modalVideo = cleanAssetUrl('video/Clip Video First.mp4');

  return `<section id="section-reviews" class="trek-detail-section">
            <div class="details-title-wrapper" style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px; margin-bottom: 24px;">
              <div>
                <h2 class="details-main-title">Traveler Reviews &amp; Stories</h2>
                <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
              </div>
              <a href="../../reviews.html" style="font-size: 0.92rem; font-weight: 700; color: #22845F; text-decoration: none;">All Verified Reviews &#8594;</a>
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
              <div class="customer-reviews-stack">${customerCardsHtml}
              </div>
            </div>

            <!-- Pane 3: Platform Reviews -->
            <div id="pane-platform-reviews" class="review-pane-content" style="display: none;">
              <div class="platform-sub-tabs-wrapper">
                <div class="platform-sub-tabs">
                  <button type="button" class="platform-sub-tab active" data-platform="all">All Platforms</button>
                  <button type="button" class="platform-sub-tab" data-platform="google">
                    <img src="../../images/google-logo.svg" alt="" width="18" height="18">
                    Google Reviews
                  </button>
                  <button type="button" class="platform-sub-tab" data-platform="tripadvisor">TripAdvisor</button>
                  <button type="button" class="platform-sub-tab" data-platform="trustpilot">Trustpilot</button>
                  <button type="button" class="platform-sub-tab" data-platform="facebook">Facebook</button>
                </div>
              </div>

              <div class="platform-summary-card">
                <div class="summary-left">
                  <span class="stars-gold" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                  <span class="summary-score">4.9 / 5</span>
                  <span class="summary-count">Across TripAdvisor, Google Reviews &amp; Trustpilot</span>
                </div>
                <a href="../../reviews.html" class="btn-leave-review" style="text-decoration: none; display: inline-flex; align-items: center;">Explore All Stories &#8594;</a>
              </div>

              <div class="platform-cards-carousel">${platformCardsHtml}
              </div>
            </div>

            <!-- Video & Photo Lightbox Modal -->
            <div id="video-review-modal" class="video-modal-overlay">
              <div class="video-modal-card">
                <button type="button" id="video-modal-close" class="video-modal-close-btn" aria-label="Close modal">&times;</button>
                <div class="video-modal-header">
                  <h3 id="video-modal-title" style="color: var(--color-primary-navy); margin-bottom: 4px;">Video Review</h3>
                  <span id="video-modal-sub" style="color: var(--color-copper-orange); font-weight: 600; font-size: 0.9rem;">Nepal Unique Treks Experience</span>
                </div>
                <div class="video-modal-player-wrapper">
                  <video id="video-modal-player" controls playsinline preload="metadata" poster="${modalPoster}" style="width: 100%; height: 100%; border-radius: 12px; object-fit: cover;">
                    <source src="${modalVideo}" type="video/mp4">
                    Your browser does not support HTML5 video.
                  </video>
                </div>
              </div>
            </div>
          </section>`;
}

function buildPage(entry, trip, templateHtml, gearProfiles, manifest) {
  const canonicalUrl = `https://namastehikingtrek.com/${entry.targetDir}/`;
  const ogImg = `https://namastehikingtrek.com/${encodeAssetPath(trip.galleryImages?.[0] || 'images/logo.png')}`;
  const chartJson = JSON.stringify({
    key: trip.sourceSlug,
    name: trip.chartSeries.name,
    weatherTitle: trip.chartSeries.weatherTitle,
    points: trip.chartSeries.points,
    weatherPoints: trip.chartSeries.weatherPoints,
    ...(Array.isArray(trip.chartSeries.monthData) && trip.chartSeries.monthData.length === 12
      ? { monthData: trip.chartSeries.monthData }
      : {})
  });

  const mobileFloatCta = trip.pricing?.primaryPriceUsd
    ? `<a href="#booking-inquiry" class="mobile-book-cta open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)}">Book This Trip — From $${trip.pricing.primaryPriceUsd.toLocaleString()}</a>`
    : `<a href="#booking-inquiry" class="mobile-book-cta open-inquiry-btn" data-trek-title="${escapeHtmlAttr(trip.title)}">Request Quote — ${escapeHtmlText(trip.title)}</a>`;

  const inquiryModalHtml = `<div id="inquiry-modal" class="modal-overlay">
      <div class="modal-card">
        <button class="modal-close" id="modal-close-btn">&times;</button>
        <h3 style="font-size: 1.5rem; margin-bottom: 6px;">Inquire About ${escapeHtmlText(trip.title)}</h3>
        <p style="font-size: 0.9rem; color: var(--color-neutral-600); margin-bottom: 20px;">Fill out this quick form and our lead Himalayan guide will respond within 4 hours.</p>
        <form id="inquiry-form">
          <div class="form-group"><label class="form-label" for="inq-name">Full Name *</label><input type="text" id="inq-name" class="form-input" required></div>
          <div class="form-group"><label class="form-label" for="inq-email">Email Address *</label><input type="email" id="inq-email" class="form-input" required></div>
          <div class="form-group" style="margin-bottom: 20px;"><label class="form-label" for="inq-notes">Preferred Start Date & Questions</label><textarea id="inq-notes" class="form-textarea" rows="3"></textarea></div>
          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px;">Submit Booking Inquiry</button>
        </form>
      </div>
    </div>`;

  const includeAltitude = entry.templateType !== 'tour' || Boolean(trip.showAltitudeProfile);
  const safeChartJson = chartJson.replace(/</g, '\\u003c');
  const altitudeNavItemHtml = includeAltitude
    ? `            <button class="trek-sub-nav-btn" data-tab="altitude">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>Altitude Profile
            </button>\n`
    : '';
  const altitudeSectionHtml = includeAltitude
    ? `<section id="section-altitude-profile" class="trek-detail-section">
            <div class="details-title-wrapper" style="margin-bottom: 24px;">
              <h2 class="details-main-title">Altitude Profile of ${escapeHtmlText(trip.title)}</h2>
              <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
            </div>
            <div style="background: white; padding: 24px; border-radius: var(--radius-md); border: 1px solid var(--color-neutral-100); box-shadow: var(--shadow-sm); margin-bottom: 30px;">
              <div id="altitude-chart-wrapper" data-trek-key="${escapeHtmlAttr(trip.sourceSlug)}"></div>
            </div>
          </section>`
    : '';
  const altitudeScriptsHtml = includeAltitude
    ? `  <script id="trip-chart-data" type="application/json">${safeChartJson}</script>\n  <script type="module" src="../../js/altitude-visualizer.js"></script>\n`
    : '';

  const showWeather = trip.templateType !== 'tour' || Boolean(trip.includeWeather);
  const weatherSectionHtml = showWeather
    ? `<section id="section-weather" class="trek-detail-section">
            <div class="details-title-wrapper" style="margin-bottom: 24px;">
              <h2 class="details-main-title">Weather on ${escapeHtmlText(trip.title)}</h2>
              <div style="width: 48px; height: 4px; background: var(--color-copper-orange); border-radius: 2px; margin-top: 8px;"></div>
            </div>
            <div style="background: white; padding: 24px; border-radius: var(--radius-md); border: 1px solid var(--color-neutral-100); box-shadow: var(--shadow-sm); margin-bottom: 30px;">
              <div id="weather-chart-wrapper" data-trek-key="${escapeHtmlAttr(trip.sourceSlug)}"></div>
            </div>
          </section>`
    : '';
  const weatherNavBtnHtml = showWeather
    ? `            <button class="trek-sub-nav-btn" data-tab="weather">
              <svg class="icon-svg icon-sm icon-margin-right" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>Weather
            </button>\n`
    : '';
  const weatherScriptsHtml = showWeather
    ? `${includeAltitude ? '' : `  <script id="trip-chart-data" type="application/json">${safeChartJson}</script>\n`}  <script type="module" src="../../js/weather-visualizer.js"></script>\n`
    : '';

  const replacements = {
    '{{SEO_TITLE}}': escapeHtmlText(trip.seoTitle),
    '{{META_DESCRIPTION}}': escapeHtmlAttr(trip.metaDescription),
    '{{CANONICAL_URL}}': escapeHtmlAttr(canonicalUrl),
    '{{OG_IMAGE}}': escapeHtmlAttr(ogImg),
    '{{TREK_KEY}}': escapeHtmlAttr(trip.sourceSlug),
    '{{HERO_SECTION}}': buildHeroHtml(trip),
    '{{FACTS_GRID}}': buildFactsGrid(trip),
    '{{OVERVIEW_SECTION}}': buildOverviewHtml(trip, manifest),
    '{{ITINERARY_SECTION}}': buildItineraryHtml(trip),
    '{{INCLUDES_SECTION}}': buildIncludesHtml(trip),
    '{{DATES_SECTION}}': buildDatesHtml(trip),
    '{{PACKING_SECTION}}': buildPackingHtml(trip, gearProfiles),
    '{{DETAILS_SECTION}}': buildDetailsHtml(trip, manifest),
    '{{ALTITUDE_NAV_ITEM}}': altitudeNavItemHtml,
    '{{ALTITUDE_SECTION}}': altitudeSectionHtml,
    '{{ALTITUDE_SCRIPTS}}': altitudeScriptsHtml,
    '{{WEATHER_NAV_BTN}}': weatherNavBtnHtml,
    '{{WEATHER_SECTION}}': weatherSectionHtml,
    '{{WEATHER_SCRIPTS}}': weatherScriptsHtml,
    '{{MAP_SECTION}}': buildMapHtml(trip),
    '{{BOOKING_SECTION}}': buildBookingCtaHtml(trip),
    '{{REVIEWS_SECTION}}': buildReviewsSectionHtml(trip, manifest),
    '{{FAQS_SECTION}}': buildFaqsHtml(trip),
    '{{BOOKING_SIDEBAR}}': buildBookingSidebarHtml(trip),
    '{{MEDIA_MODAL}}': buildMediaModalHtml(trip),
    '{{INQUIRY_MODAL}}': inquiryModalHtml,
    '{{YML_SECTION}}': buildYmlHtml(trip, manifest),
    '{{TRIP_CHART_JSON}}': safeChartJson,
    '{{MOBILE_FLOAT_CTA}}': mobileFloatCta
  };

  let out = templateHtml;
  for (const [token, val] of Object.entries(replacements)) {
    out = out.split(token).join(val);
  }
  return out;
}

const manifest = loadTripManifest();
const gearProfiles = loadGearProfiles();
const targets = parseTripFilterArgs();
if (!targets || !targets.length) {
  console.error('Usage: node scripts/build-trips.mjs --only <slug1,slug2> | --batch <N> | --all');
  process.exit(1);
}

const trekTemplate = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'trek-package.html'), 'utf8');
const tourTemplate = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'tour-package.html'), 'utf8');

for (const entry of targets) {
  const jsonPath = path.join(REPO_ROOT, 'content', 'trips', `${entry.sourceSlug}.json`);
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Missing extracted trip data: ${jsonPath}. Run fetch-trip.mjs first.`);
  }
  const trip = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const tpl = entry.templateType === 'tour' ? tourTemplate : trekTemplate;
  const html = buildPage(entry, trip, tpl, gearProfiles, manifest);

  const outFile = path.join(REPO_ROOT, entry.targetHtmlPath);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
  console.log(`BUILT ${entry.targetHtmlPath} (${entry.templateType}, ${(html.length / 1024).toFixed(1)} KB)`);
}
