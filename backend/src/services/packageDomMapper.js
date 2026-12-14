'use strict';

const FAQ_ENUM_ORDER = ['GENERAL', 'GEAR', 'HEALTH', 'BOOKING'];

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function normalizeLocalPath(src) {
  if (!src) return null;
  const s = String(src).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function extractHero($) {
  let heroP = $('p[itemprop="description"], #ebc-short-desc').first();
  if (!heroP.length) {
    heroP = $('h1').first().parent().find('p').first();
  }
  let heroMoreText = null;
  let heroSummary = '';
  if (heroP.length) {
    const $clone = heroP.clone();
    const $more = $clone.find('#ebc-more-text');
    if ($more.length) {
      heroMoreText = cleanText($more.text()) || null;
      $more.remove();
    }
    $clone.find('#ebc-toggle-btn, a').remove();
    heroSummary = cleanText($clone.text());
  }
  heroSummary = heroSummary.replace(/\s*(Learn more|See more)\s*→?\s*$/i, '').trim();

  const slots = ['HERO_MAIN', 'HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4'];
  const galleries = [];
  const heroTileCaptions = [];
  $('.trek-gallery-collage img').each((idx, el) => {
    if (idx >= slots.length) return;
    const rawSrc = $(el).attr('src') || $(el).attr('data-src');
    const localPath = normalizeLocalPath(rawSrc);
    if (!localPath) return;
    const capEl = $(el).closest('.trek-gallery-main, .trek-gallery-sub').find('.trek-gallery-tile-caption').first();
    const capSub = cleanText(capEl.find('small').first().text());
    const capTitleEl = capEl.clone();
    capTitleEl.find('small').remove();
    const capTitle = cleanText(capTitleEl.text());
    const fullCap = cleanText(capEl.text());
    heroTileCaptions.push({
      title: capTitle || '',
      sub: capSub || ''
    });
    galleries.push({
      slot: slots[idx],
      sortOrder: idx,
      src: localPath,
      altText: cleanText($(el).attr('alt')) || null,
      caption: cleanText($(el).attr('title')) || fullCap || null
    });
  });

  return { heroSummary: heroSummary || null, heroMoreText, heroTileCaptions, heroGallery: galleries };
}

function extractSidebar($) {
  const sidebar = $('.sidebar-booking-card').first();
  let startingPriceUsd = null;
  const sidebarText = cleanText(sidebar.text());
  const priceOnRequest = /price\s+on\s+request|custom\s+quote/i.test(sidebarText);

  let sidebarBadge = null;
  if (sidebar.length) {
    const firstDiv = sidebar.children('div').first();
    const badgeCandidate = cleanText(firstDiv.text());
    if (badgeCandidate && badgeCandidate.length <= 40 && !/[\$£€]|days\s+trip|discount|inquiry|enquire/i.test(badgeCandidate)) {
      sidebarBadge = badgeCandidate;
    }

    const heroPriceEl = sidebar.find('.hero-price-val, strong, span, div').filter((_i, el) => {
      return $(el).children().length === 0 && /^\$[\d,]+$/.test($(el).text().trim());
    }).first();
    const candidateText = heroPriceEl.length ? heroPriceEl.text() : sidebarText;
    const m = candidateText.match(/(?:USD|\$)\s*([\d,]+)/i);
    if (m) startingPriceUsd = parseFloat(m[1].replace(/,/g, ''));
  }
  if (!startingPriceUsd) {
    const m = $('body').text().match(/(?:USD|\$)\s*([\d,]+)/i);
    if (m) startingPriceUsd = parseFloat(m[1].replace(/,/g, ''));
  }

  const toggleEl = sidebar.find('.group-discount-toggle').first().clone();
  toggleEl.find('.gd-arrow, svg').remove();
  const groupDiscountLabel = cleanText(toggleEl.text()) || null;

  const sidebarTiers = [];
  sidebar.find('.group-discount-content > div').each((_i, el) => {
    const label = cleanText($(el).find('span').first().text());
    const price = cleanText($(el).find('strong').first().text());
    if (label && price) sidebarTiers.push({ label, price });
  });

  const sidebarBullets = [];
  sidebar.find('ul li').each((_i, el) => {
    const txt = cleanText($(el).text());
    if (txt) sidebarBullets.push(txt);
  });

  return {
    startingPriceUsd: startingPriceUsd || 995,
    priceOnRequest,
    sidebarBadge: sidebarBadge || 'BEST SELLER',
    groupDiscountLabel,
    sidebarTiers,
    sidebarBullets
  };
}

function extractTripFacts($) {
  const facts = [];
  $('.trip-fact-item').each((_i, el) => {
    const spans = $(el).find('span');
    const strong = cleanText($(el).find('strong, h4').first().text());
    const altEl = $(el).find('[data-altitude-m]').first();
    const altVal = altEl.attr('data-altitude-m') ? parseInt(altEl.attr('data-altitude-m'), 10) : null;

    if (spans.length === 0 && !strong) return;

    const category = cleanText(spans.eq(0).text());
    const value = strong || cleanText(spans.eq(1).text());
    const subtitle = spans.length >= 3 ? cleanText(spans.eq(2).text()) : (strong && spans.length >= 2 ? cleanText(spans.eq(1).text()) : '');
    const item = { category, value, subtitle };
    if (altVal) item.altitudeM = altVal;
    facts.push(item);
  });
  return facts;
}

function extractOverview($) {
  const overview = $('#section-overview');
  const highlights = [];
  let highlightsTitle = null;
  let highlightsSubtitle = null;

  // Pattern 0: .highlights-showcase / .highlight-luxury-card (modern Nepal Unique Treks template)
  const showcase = overview.find('.highlights-showcase').first();
  if (showcase.length) {
    highlightsTitle = cleanText(showcase.find('.highlights-showcase-title').first().text()) || null;
    highlightsSubtitle = cleanText(showcase.find('.highlights-showcase-subtitle').first().text()) || null;
    showcase.find('.highlight-luxury-card').each((_i, card) => {
      const $card = $(card);
      const title = cleanText($card.find('h3, h4, strong').first().text());
      const text = cleanText($card.find('p').first().text());
      if (title || text) highlights.push({ title, text });
    });
  }

  // Pattern A: Rule 6 inline SVG emerald-circle grid
  if (highlights.length === 0) {
    overview.find('polyline[points="20 6 9 17 4 12"]').each((_i, el) => {
      const row = $(el).closest('div').parent();
      const textSpan = row.find('span').filter((_j, s) => {
        const $s = $(s);
        return $s.find('svg').length === 0 && cleanText($s.text()).length > 8;
      }).first();
      const txt = cleanText(textSpan.text());
      if (txt && !highlights.includes(txt)) highlights.push(txt);
    });
  }

  // Pattern B: .rich-highlights-container cards
  if (highlights.length === 0) {
    overview.find('.rich-highlights-grid .rich-highlight-item .rich-highlight-content, .rich-highlights-container div[style*="grid-template-columns"] > div').each((_i, card) => {
      const heading = cleanText($(card).find('h3, h4').first().text());
      const desc = cleanText($(card).find('p').first().text());
      const combined = heading && desc ? `${heading}: ${desc}` : cleanText($(card).text());
      if (combined && combined.length > 8 && !highlights.includes(combined)) highlights.push(combined);
    });
  }

  // Pattern C: generic ul li / .highlight-item
  if (highlights.length === 0) {
    overview.find('ul li, .highlight-item span').each((_i, el) => {
      const txt = cleanText($(el).text());
      if (txt && txt.length > 8 && !highlights.includes(txt)) highlights.push(txt);
    });
  }

  // Why Book Cards
  const whyBookCards = [];
  const whyContainer = overview.find('.why-book-container').first();
  const whyBookHeading = whyContainer.length
    ? whyContainer.find('.why-book-title, h2, h3').first()
    : overview.find('h2, h3').filter((_i, el) => /why\s+book/i.test($(el).text())).first();
  const whyBookTitle = cleanText(whyBookHeading.text()) || null;
  const whyBookIntro = whyContainer.length
    ? (cleanText(whyContainer.children('p').first().text()) || null)
    : null;

  if (whyContainer.length && whyContainer.find('.why-book-card').length > 0) {
    whyContainer.find('.why-book-card').each((_i, card) => {
      const $c = $(card);
      const title = cleanText($c.find('.why-book-card-title, h3, h4, strong').first().text());
      const desc = cleanText($c.find('.why-book-card-text, p').first().text());
      if (title || desc) whyBookCards.push({ title, desc });
    });
  } else if (whyBookHeading.length) {
    const whyGrid = whyBookHeading.closest('div').find('div[style*="grid-template-columns"]').first();
    whyGrid.children('div').each((_i, card) => {
      const title = cleanText($(card).find('h3, h4, strong').first().text());
      const desc = cleanText($(card).find('p').first().text());
      if (title || desc) whyBookCards.push({ title, desc });
    });
  }

  // Narrative Paragraphs (.trip-overview-prose -> [data-rte-overview] -> direct <p> -> wrapped <div><p>)
  const proseWrap = overview.find('.trip-overview-prose').first();
  const rteWrap = overview.find('[data-rte-overview]').first();
  let overviewHtml = null;
  if (proseWrap.length) {
    let innerNode = proseWrap;
    while (innerNode.children().length === 1 && innerNode.children().first().is('div')) {
      innerNode = innerNode.children().first();
    }
    overviewHtml = (innerNode.html() || '').trim() || null;
  } else if (rteWrap.length) {
    overviewHtml = (rteWrap.html() || '').trim() || null;
  } else {
    const paragraphs = [];
    let pNodes = overview.children('p');
    if (!pNodes.length) {
      const wrappedDiv = overview.children('div').filter((_i, el) => {
        const $el = $(el);
        return $el.children('p').length > 0 && !$el.find('.trek-expert-cta-card, .rich-highlights-grid, .highlights-showcase, .why-book-container').length && !$el.find('polyline[points="20 6 9 17 4 12"]').length;
      }).first();
      if (wrappedDiv.length) {
        pNodes = wrappedDiv.children('p');
      }
    }
    pNodes.each((_i, p) => {
      const html = cleanText($(p).html());
      if (html && !/chat with us/i.test(html)) {
        paragraphs.push(`<p>${$(p).html().trim()}</p>`);
      }
    });
    overviewHtml = paragraphs.length ? paragraphs.join('\n') : null;
  }

  return {
    highlightsTitle,
    highlightsSubtitle,
    highlights,
    overviewHtml,
    whyBookTitle,
    whyBookIntro,
    whyBookCards
  };
}

function extractItineraryIntro($) {
  return cleanText($('#section-itinerary .abc-itin-intro, #section-itinerary .itinerary-header-bar p').first().text()) || null;
}

function extractItinerary($) {
  const days = [];
  $('#section-itinerary .itinerary-card').each((idx, el) => {
    const $card = $(el);
    const dayNumAttr = parseInt($card.attr('data-day') || '', 10);
    const dayNumber = Number.isFinite(dayNumAttr) && dayNumAttr > 0 ? dayNumAttr : idx + 1;

    const rawTitle = cleanText($card.find('h3, h4, .itinerary-title, .itinerary-day-title-new').first().text());
    const title = rawTitle.replace(/^Day\s+\d+\s*[:–—-]?\s*/i, '').trim() || rawTitle;
    const subtitle = cleanText($card.find('.itinerary-subtitle, .itinerary-day-subtitle-new').first().text()) || null;
    const altAttr = $card.find('[data-altitude-m]').first().attr('data-altitude-m');
    const altitudeM = altAttr ? parseInt(altAttr, 10) : null;
    const descHtml = ($card.find('.itinerary-description').first().html() || $card.find('p').not('.itinerary-day-subtitle-new, .itinerary-subtitle').first().html() || '').trim() || null;

    let routeSummary = null;
    let activityType = null;
    let durationHours = null;
    let distanceKm = null;
    let accommodation = null;
    let meals = null;

    const applyMetric = (rawLabel, rawValue) => {
      const label = String(rawLabel || '').toLowerCase();
      const value = cleanText(rawValue);
      if (!label || !value) return;
      if (label.includes('route')) routeSummary = value.slice(0, 255);
      else if (label.includes('activity') || label.includes('main')) activityType = value.slice(0, 180);
      else if (label.includes('time') || label.includes('duration') || label.includes('hours')) durationHours = value.slice(0, 80);
      else if (label.includes('distance')) distanceKm = value.slice(0, 80);
      else if (label.includes('stay') || label.includes('accommodation') || label.includes('transport')) accommodation = value.slice(0, 180);
      else if (label.includes('meal') || label.includes('food')) meals = value.slice(0, 180);
      else if (!accommodation && label.includes('admission')) accommodation = value.slice(0, 180);
    };

    $card.find('.itinerary-metric-item, .itinerary-meta-box-item').each((_j, item) => {
      const $item = $(item);
      const fullTxt = cleanText($item.text());
      const colonIdx = fullTxt.indexOf(':');
      const strong = $item.find('strong').first();
      if (colonIdx > 0 && (!strong.length || strong.text().trim().endsWith(':'))) {
        applyMetric(fullTxt.slice(0, colonIdx), fullTxt.slice(colonIdx + 1));
        return;
      }
      const spans = $item.find('span');
      const label = cleanText(spans.first().text());
      const value = cleanText(strong.length ? strong.text() : spans.last().text());
      applyMetric(label, value);
    });

    if (title) {
      days.push({
        dayNumber,
        title: title.slice(0, 255),
        subtitle: subtitle ? subtitle.slice(0, 255) : null,
        altitudeM: Number.isFinite(altitudeM) ? altitudeM : null,
        routeSummary,
        activityType,
        durationHours,
        distanceKm,
        accommodation,
        meals,
        descriptionHtml: descHtml
      });
    }
  });
  return days;
}

function extractIncludesExcludes($) {
  const includes = [];
  const excludes = [];
  const sec = $('#section-includes, #section-inclusions').first();

  const includesIntro = cleanText(sec.find('.abc-inc-intro').first().text()) || null;
  const incPanel = sec.find('.abc-inc-panel--included').first();
  const excPanel = sec.find('.abc-inc-panel--excluded').first();
  const includesSub = cleanText(incPanel.find('.abc-inc-panel-sub').first().text()) || null;
  const excludesSub = cleanText(excPanel.find('.abc-inc-panel-sub').first().text()) || null;

  const prot = sec.find('.abc-inc-protection').first();
  const protectionTitle = cleanText(prot.find('h3, h4, strong').first().text()) || null;
  const protectionBody = cleanText(prot.find('p').first().text()) || null;

  if (incPanel.length || excPanel.length) {
    incPanel.find('li.abc-inc-item').each((_i, el) => {
      const title = cleanText($(el).find('.abc-inc-item-title, strong').first().text());
      const text = cleanText($(el).find('.abc-inc-item-desc, p').first().text());
      if (title || text) includes.push({ title, text });
    });
    excPanel.find('li.abc-inc-item').each((_i, el) => {
      const title = cleanText($(el).find('.abc-inc-item-title, strong').first().text());
      const text = cleanText($(el).find('.abc-inc-item-desc, p').first().text());
      if (title || text) excludes.push({ title, text });
    });
  }

  if (includes.length === 0 && excludes.length === 0) {
    sec.find('.inc-exc-card').each((_i, el) => {
      const $c = $(el);
      const title = cleanText($c.find('.inc-exc-card-title, h4, h3, strong').first().text());
      const text = cleanText($c.find('.inc-exc-card-text, p').first().text());
      if (!title && !text) return;
      if ($c.hasClass('exclude-card')) excludes.push({ title, text });
      else includes.push({ title, text });
    });
  }

  return {
    includes,
    excludes,
    includesIntro,
    includesSub,
    excludesSub,
    protectionTitle,
    protectionBody
  };
}

function extractDatesAndPrices($, sidebarData) {
  const sec = $('#section-dates, #section-dates-prices').first();
  const sectionIntro = cleanText(sec.find('.dates-price-card-intro').first().text()) || cleanText(sec.find('p').first().text()) || null;

  const tiers = [];
  sec.find('.dates-tier-item').each((_i, el) => {
    const label = cleanText($(el).find('.dates-tier-label').text());
    const price = cleanText($(el).find('.dates-tier-price').text());
    const note = cleanText($(el).find('.dates-tier-pill').text());
    if (label) tiers.push({ label, price, note });
  });
  if (tiers.length === 0) {
    sec.find('h3').filter((_i, el) => /starting prices/i.test($(el).text())).parent().find('div[style*="grid-template-columns"] > div').each((_i, el) => {
      const spans = $(el).find('span');
      const strong = cleanText($(el).find('strong').first().text());
      const label = cleanText(spans.eq(0).text());
      const note = cleanText(spans.eq(1).text());
      if (label && strong) tiers.push({ label, price: strong, note });
    });
  }

  const tableRows = [];
  sec.find('table.dates-table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    if (tds.length >= 2) {
      tableRows.push({
        category: cleanText(tds.eq(0).text()),
        status: cleanText(tds.eq(1).text()),
        action: cleanText(tds.eq(2).text()) || 'Inquire'
      });
    }
  });

  const departures = [];
  sec.find('.departure-item-row').each((_i, el) => {
    const $row = $(el);
    const title = cleanText($row.find('.departure-title, h4').first().text());
    let day = cleanText($row.find('.calendar-day-num, .departure-day').first().text())
      || cleanText($row.find('.departure-date-badge > div:not(.calendar-ring-dots), .departure-date-badge > span').eq(0).text());
    let month = cleanText($row.find('.calendar-month-txt, .departure-month').first().text())
      || cleanText($row.find('.departure-date-badge > div:not(.calendar-ring-dots), .departure-date-badge > span').eq(1).text())
      || cleanText($row.attr('data-month') || '');
    if ((!day || !month) && title) {
      const mMatch = title.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})\b/i);
      if (mMatch) {
        if (!month) month = mMatch[1].toUpperCase().slice(0, 3);
        if (!day) day = mMatch[2].padStart(2, '0');
      }
    }
    const status = cleanText($row.find('.departure-status-pill, .departure-status-badge, span[class*="status"]').first().text()) || 'AVAILABLE';
    const priceMatch = cleanText($row.text()).match(/\$[\d,]+(?:\s*pp)?/i);
    if (title) {
      departures.push({
        month: month.toUpperCase().slice(0, 3),
        day,
        title,
        status,
        price: priceMatch ? priceMatch[0] : ''
      });
    }
  });

  // Fallback for table-based departures (e.g. #section-dates table in Chitwan Safari / tour pages)
  if (departures.length === 0) {
    sec.find('table:not(.dates-table) tbody tr').each((_i, tr) => {
      const tds = $(tr).find('td');
      if (tds.length < 4) return;
      const startDate = cleanText(tds.eq(0).text());
      const duration = cleanText(tds.eq(1).text());
      const status = cleanText(tds.eq(2).text()) || 'AVAILABLE';
      const price = cleanText(tds.eq(3).text());
      let day = '';
      let month = '';
      const dMatch = startDate.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i)
        || startDate.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})/i);
      if (dMatch) {
        if (/^\d/.test(dMatch[1])) {
          day = dMatch[1].padStart(2, '0');
          month = dMatch[2].toUpperCase().slice(0, 3);
        } else {
          month = dMatch[1].toUpperCase().slice(0, 3);
          day = dMatch[2].padStart(2, '0');
        }
      }
      if (startDate) {
        departures.push({ month, day, title: startDate, duration, status, price });
      }
    });
  }

  return {
    groupPricingJson: {
      intro: sectionIntro,
      tiers,
      tableRows,
      sidebarTiers: sidebarData.sidebarTiers || [],
      sidebarBullets: sidebarData.sidebarBullets || []
    },
    departureDatesJson: departures
  };
}

function extractPackingList($) {
  const sec = $('#section-packing');
  const intro = cleanText(sec.find('.abc-pack-intro, .packing-intro-text').first().text()) || null;
  const banner = sec.find('.packing-rental-banner').first();
  const bannerTitle = cleanText(banner.find('h3, h4, strong').first().text()) || null;
  const bannerDesc = cleanText(banner.find('p').first().text()) || null;
  const concludingNote = cleanText(sec.find('.packing-concluding-note p').first().text()) || null;

  const categories = [];
  sec.find('.abc-pack-cat-card, .packing-category-card').each((_i, card) => {
    const $c = $(card);
    const title = cleanText($c.find('.abc-pack-cat-heading, h3, .gear-section-title').first().text());
    const items = [];
    $c.find('.abc-pack-item, .gear-item-row').each((_j, row) => {
      const $r = $(row);
      const label = cleanText($r.find('.gear-item-label').first().text());
      const abcQty = cleanText($r.find('.abc-pack-qty').first().text());
      const abcDesc = cleanText($r.find('.abc-pack-item-spec').first().text());
      if (label && (abcQty || abcDesc)) {
        items.push({ label, desc: abcDesc || '', qty: abcQty || '' });
        return;
      }
      const $descClone = $r.find('.gear-item-desc').first().clone();
      const qty = cleanText($descClone.find('.gear-qty-tag').text());
      $descClone.find('.gear-qty-tag').remove();
      const desc = cleanText($descClone.text());
      if (label) items.push({ label, desc: desc || '', qty: qty || '' });
    });
    if (title || items.length > 0) {
      categories.push({ title: title || 'Checklist Category', items });
    }
  });

  return { intro, bannerTitle, bannerDesc, concludingNote, categories };
}

function extractReadBeforeBook($) {
  const sec = $('#section-details');
  const title = cleanText(sec.find('.details-main-title, h2').first().text()) || null;
  const subtitles = sec.find('.details-subtitle-text');
  const subtitle = (subtitles.eq(0).length ? cleanText(subtitles.eq(0).text()) : cleanText(sec.find('.abc-guides-intro').first().text())) || null;
  const secondarySubtitle = subtitles.eq(1).length ? (subtitles.eq(1).html() || '').trim() : null;

  const items = [];
  sec.find('.detail-accordion-card').each((idx, card) => {
    const $c = $(card);
    const id = $c.attr('data-detail-id') || `topic-${idx + 1}`;
    const itemTitle = cleanText($c.find('.detail-accordion-title, h4').first().text());
    const contentHtml = ($c.find('.detail-accordion-content-inner').first().html() || '').trim();
    if (itemTitle) {
      items.push({ id, title: itemTitle, contentHtml });
    }
  });

  return { title, subtitle, secondarySubtitle, items };
}

function extractAltitudeDetails($, baseProfile) {
  const sec = $('#section-altitude-profile');
  const title = cleanText(sec.find('h2').first().text()) || null;
  const intro = cleanText(sec.find('> p, .details-title-wrapper + p').first().text()) || null;

  const overnightTable = [];
  sec.find('table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    if (tds.length >= 2) {
      overnightTable.push({
        day: cleanText(tds.eq(0).text()),
        stop: cleanText(tds.eq(1).text()),
        altitude: cleanText(tds.eq(2).text())
      });
    }
  });

  // Fallback: extract chart points from inline #trip-chart-data JSON (used by /trek/everest-base-camp-trek/)
  if (overnightTable.length === 0) {
    const chartRaw = $('#trip-chart-data').first().html();
    if (chartRaw) {
      try {
        const parsed = JSON.parse(chartRaw);
        if (parsed && Array.isArray(parsed.points)) {
          parsed.points.forEach((pt, idx) => {
            const altM = Number(pt.altitudeM || 0);
            overnightTable.push({
              day: cleanText(pt.day || `Day ${idx + 1}`),
              stop: cleanText(pt.spot || ''),
              altitude: altM ? `${altM.toLocaleString('en-US')} m` : ''
            });
          });
        }
      } catch (_err) {
        // Ignore malformed chart script
      }
    }
  }

  const higherPlaces = [];
  sec.find('.higher-place-card').each((_i, card) => {
    const $c = $(card);
    higherPlaces.push({
      tag: cleanText($c.find('.higher-place-tag').text()),
      altitude: cleanText($c.find('.higher-place-alt-badge').text()),
      title: cleanText($c.find('.higher-place-title').text()),
      desc: cleanText($c.find('.higher-place-desc').text()),
      featureTag: cleanText($c.find('.higher-place-feature-tag span').text())
    });
  });
  if (higherPlaces.length === 0) {
    sec.find('ul li').each((_i, li) => {
      const txt = cleanText($(li).text()).replace(/^[•\-–]\s*/, '');
      if (txt) higherPlaces.push({ title: txt, desc: '', altitude: '', tag: '', featureTag: '' });
    });
  }

  return {
    ...(baseProfile && typeof baseProfile === 'object' ? baseProfile : {}),
    sectionTitle: title,
    intro,
    overnightTable,
    higherPlaces
  };
}

function extractWeatherDetails($, baseProfile) {
  const sec = $('#section-weather');
  const title = cleanText(sec.find('h2').first().text()) || null;
  const intro = cleanText(sec.find('> div > p, > p').first().text()) || null;

  const seasonCards = [];
  sec.find('.alt-stat-card').each((_i, card) => {
    const $c = $(card);
    seasonCards.push({
      tag: cleanText($c.find('.alt-stat-tag').text()),
      season: cleanText($c.find('.alt-stat-value').text()),
      rangeDesc: cleanText($c.find('.alt-stat-label').text())
    });
  });
  if (seasonCards.length === 0) {
    sec.find('h3').filter((_i, h) => /seasonal weather/i.test($(h).text())).parent().find('div[style*="grid-template-columns"] > div').each((_i, card) => {
      const heading = cleanText($(card).find('h4, strong, span').eq(0).text());
      const months = cleanText($(card).find('span').eq(1).text());
      const body = cleanText($(card).find('p').first().text());
      if (heading) {
        seasonCards.push({
          tag: months || '',
          season: heading,
          rangeDesc: body
        });
      }
    });
  }

  const seasonalTable = [];
  sec.find('table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    if (tds.length >= 3) {
      seasonalTable.push({
        season: cleanText(tds.eq(0).text()),
        months: cleanText(tds.eq(1).text()),
        expect: cleanText(tds.eq(2).text())
      });
    }
  });

  let routeChangeTitle = null;
  let routeChangeText = null;
  let bestSeasonTitle = null;
  let bestSeasonText = null;
  sec.find('h4').each((_i, h) => {
    const heading = cleanText($(h).text());
    const card = $(h).closest('div[style*="border"], .higher-place-card');
    const body = cleanText(card.find('p').first().text());
    if (/how weather changes/i.test(heading)) {
      routeChangeTitle = heading;
      routeChangeText = body;
    } else if (/which season/i.test(heading)) {
      bestSeasonTitle = heading;
      bestSeasonText = body;
    }
  });

  let chartWeatherTitle = null;
  let chartBaseDailyData = null;
  let chartMonthData = null;
  const chartScript = $('#trip-chart-data').first();
  if (chartScript.length) {
    try {
      const chartPayload = JSON.parse(chartScript.html() || '{}');
      if (chartPayload && typeof chartPayload === 'object') {
        if (chartPayload.weatherTitle) chartWeatherTitle = cleanText(chartPayload.weatherTitle);
        if (Array.isArray(chartPayload.weatherPoints) && chartPayload.weatherPoints.length > 0) {
          chartBaseDailyData = chartPayload.weatherPoints.map((p, idx) => ({
            label: cleanText(p.label) || `Day ${idx + 1}`,
            min: Number.isFinite(Number(p.min)) ? Number(p.min) : 0,
            max: Number.isFinite(Number(p.max)) ? Number(p.max) : 15
          }));
        }
        if (Array.isArray(chartPayload.monthData) && chartPayload.monthData.length === 12) {
          chartMonthData = chartPayload.monthData.map((m) => ({
            name: cleanText(m.name || m.month) || 'Month',
            min: Number.isFinite(Number(m.min)) ? Number(m.min) : 0,
            max: Number.isFinite(Number(m.max)) ? Number(m.max) : 15
          }));
        }
      }
    } catch (_err) {
      // Ignore malformed inline chart JSON
    }
  }

  return {
    ...(baseProfile && typeof baseProfile === 'object' ? baseProfile : {}),
    sectionTitle: title,
    weatherTitle: chartWeatherTitle || (baseProfile && baseProfile.weatherTitle) || null,
    intro,
    ...(chartBaseDailyData ? { baseDailyData: chartBaseDailyData } : {}),
    ...(chartMonthData ? { monthData: chartMonthData } : {}),
    seasonCards,
    seasonalTable,
    routeChangeTitle,
    routeChangeText,
    bestSeasonTitle,
    bestSeasonText
  };
}

function extractRouteMap($) {
  const sec = $('#section-map');
  if (!sec.length) return null;
  const img = sec.find('img#trek-route-map-img, img').first();
  const src = normalizeLocalPath(img.attr('src'));
  return {
    title: cleanText(sec.find('h2').first().text()) || null,
    subtitle: cleanText(sec.find('> p').first().text()) || null,
    imageUrl: src,
    altText: cleanText(img.attr('alt')) || null
  };
}

function extractBookingAndCta($) {
  const secBooking = $('#section-booking');
  const bookingBanner = secBooking.length
    ? {
        title: cleanText(secBooking.find('h2').first().text()) || null,
        body: cleanText(secBooking.find('p').first().text()) || null
      }
    : null;
  const bookingTrustItems = secBooking.length
    ? secBooking.find('.exp-booking-cta-trust-item').map((_i, el) => cleanText($(el).text())).get().filter(Boolean)
    : [];

  const ctaBanner = $('#section-faqs .faq-bottom-cta-banner, #section-faqs div[style*="linear-gradient"]').last();
  const bottomCta = ctaBanner.length
    ? {
        badge: cleanText(ctaBanner.find('span').first().text()) || null,
        title: cleanText(ctaBanner.find('h2, h3').first().text()) || null,
        body: cleanText(ctaBanner.find('p').first().text()) || null
      }
    : null;

  return { bookingBanner, bookingTrustItems, bottomCta };
}

function extractSectionHeadings($) {
  return {
    overviewTitle: cleanText($('#section-overview h2').first().text()) || null,
    itineraryTitle: cleanText($('#section-itinerary h2').first().text()) || null,
    includesTitle: cleanText($('#section-includes h2, #section-inclusions h2').first().text()) || null,
    datesTitle: cleanText($('#section-dates h2').first().text()) || null,
    packingTitle: cleanText($('#section-packing h2').first().text()) || null,
    reviewsTitle: cleanText($('#section-reviews h2').first().text()) || null,
    faqsTitle: cleanText($('#section-faqs h2').first().text()) || null,
    ymlTitle: cleanText($('.you-might-like-section .yml-title, .you-might-like-section h2').first().text()) || null
  };
}

function extractPageReviews($) {
  const reviews = [];
  $('#section-reviews .customer-review-card').each((_i, el) => {
    const $c = $(el);
    const name = cleanText($c.find('.reviewer-name').first().text());
    const country = cleanText($c.find('.reviewer-country').first().text());
    const date = cleanText($c.find('.review-date-txt').first().text());
    const badge = cleanText($c.find('.verified-badge').first().text());
    const title = cleanText($c.find('.review-heading-title, .review-card-title, h3, h4').first().text());
    const tripTitle = cleanText($c.find('.book-trek-link, .review-meta-subline a').first().text());
    const body = cleanText($c.find('.review-text-content, .review-body-text p').first().text());
    const guideName = cleanText($c.find('.guided-by-tag strong').first().text());
    const votesRaw = parseInt(cleanText($c.find('.vote-count').first().text()) || $c.find('.helpful-vote-btn').attr('data-votes') || '0', 10);
    if (name || title || body) {
      reviews.push({
        name,
        country,
        date,
        badge: badge || '✓ Verified Expedition',
        title,
        tripTitle,
        body,
        guideName,
        votes: Number.isFinite(votesRaw) ? votesRaw : 0
      });
    }
  });
  return reviews;
}

function readFaqQuestionText($, $item) {
  const $qEl = $item.find('summary, .faq-item-question, .faq-question').first();
  if (!$qEl.length) return '';
  const $heading = $qEl.find('.faq-question-title, h3, h4').first();
  if ($heading.length) return cleanText($heading.text());
  const $span = $qEl.find('span').not('.faq-toggle-circle').first();
  if ($span.length) return cleanText($span.text());
  const $clone = $qEl.clone();
  $clone.find('.faq-toggle-circle').remove();
  return cleanText($clone.text());
}

function extractFaqs($) {
  const categoryMeta = [];
  const domKeyToEnum = new Map();

  $('#section-faqs .faq-category-btn').each((idx, btn) => {
    const domKey = $(btn).attr('data-category') || `cat_${idx}`;
    const labelEl = $(btn).find('.faq-cat-label').length ? $(btn).find('.faq-cat-label') : $(btn);
    const label = cleanText(labelEl.text());
    const enumKey = FAQ_ENUM_ORDER[idx] || 'GENERAL';
    domKeyToEnum.set(domKey, enumKey);
    categoryMeta.push({ enumKey, domKey, label });
  });

  const faqs = [];
  const faqGroups = [];
  let sortOrder = 0;

  if ($('#section-faqs .faq-category-content').length > 0) {
    $('#section-faqs .faq-category-content').each((catIdx, pane) => {
      const idAttr = ($(pane).attr('id') || '').replace(/^faq-cat-/, '');
      const catAttr = $(pane).attr('data-category') || idAttr;
      const metaObj = categoryMeta.find((m) => m.domKey === catAttr) || categoryMeta[catIdx] || null;
      const enumKey = domKeyToEnum.get(catAttr) || FAQ_ENUM_ORDER[catIdx] || 'GENERAL';
      const groupItems = [];

      $(pane).find('.faq-item, details').each((_j, item) => {
        const $item = $(item);
        const qText = readFaqQuestionText($, $item);
        const $aEl = $item.find('.faq-item-answer, .faq-answer, p').first();
        const ansHtml = ($aEl.html() || '').trim();
        if (qText && ansHtml) {
          const cleanAns = ansHtml.startsWith('<') ? ansHtml : `<p>${ansHtml}</p>`;
          groupItems.push({ question: qText, answerHtml: cleanAns });
          faqs.push({
            category: enumKey,
            question: qText,
            answerHtml: cleanAns,
            sortOrder: sortOrder++
          });
        }
      });

      faqGroups.push({
        key: (metaObj && metaObj.domKey) || catAttr || `cat_${catIdx}`,
        label: (metaObj && metaObj.label) || `Category ${catIdx + 1}`,
        enumKey,
        items: groupItems
      });
    });
  } else {
    const groupItems = [];
    $('#section-faqs .faq-item, #section-faqs details').each((_i, item) => {
      const $item = $(item);
      const qText = readFaqQuestionText($, $item);
      const $aEl = $item.find('.faq-item-answer, .faq-answer, p').first();
      const ansHtml = ($aEl.html() || '').trim();
      if (qText && ansHtml) {
        const cleanAns = ansHtml.startsWith('<') ? ansHtml : `<p>${ansHtml}</p>`;
        groupItems.push({ question: qText, answerHtml: cleanAns });
        faqs.push({
          category: 'GENERAL',
          question: qText,
          answerHtml: cleanAns,
          sortOrder: sortOrder++
        });
      }
    });
    if (groupItems.length > 0) {
      faqGroups.push({ key: 'general', label: 'General Information', enumKey: 'GENERAL', items: groupItems });
    }
  }

  return { faqs, faqCategories: categoryMeta, faqGroups };
}

function extractRecommendations($) {
  const slugs = [];
  $('.you-might-like-section a.yml-card, .you-might-like-section article.tour-card a[href]').each((_i, el) => {
    const href = $(el).attr('href') || '';
    const cleaned = href.replace(/[?#].*$/, '').replace(/\/+$/, '');
    const parts = cleaned.split('/').filter(Boolean);
    const slug = parts[parts.length - 1];
    if (slug && !slugs.includes(slug)) slugs.push(slug);
  });
  return slugs.slice(0, 4);
}

module.exports = {
  FAQ_ENUM_ORDER,
  cleanText,
  normalizeLocalPath,
  extractSectionHeadings,
  extractHero,
  extractSidebar,
  extractTripFacts,
  extractOverview,
  extractItineraryIntro,
  extractItinerary,
  extractIncludesExcludes,
  extractDatesAndPrices,
  extractPackingList,
  extractReadBeforeBook,
  extractAltitudeDetails,
  extractWeatherDetails,
  extractRouteMap,
  extractBookingAndCta,
  extractPageReviews,
  extractFaqs,
  extractRecommendations
};
