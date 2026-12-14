'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const BASE_URL = 'https://www.nepaluniquetreks.com';

const DEFAULT_FILTER_ICON_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22L12 2l8 20H4z"/><path d="M9 22l3-7 3 7H9z" fill="currentColor"/></svg>';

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

function normalizeDestAssetPath(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function toDestAssetSrc(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  const cleaned = normalizeDestAssetPath(s);
  return cleaned ? `../${cleaned}` : '';
}

function extractBgUrlFromStyle(styleStr) {
  const m = String(styleStr || '').match(/url\(['"]?([^'")]+)['"]?\)/i);
  return m ? normalizeDestAssetPath(m[1]) : '';
}

function replaceBgUrlInStyle(styleStr, newImagePath) {
  if (!newImagePath) return styleStr || '';
  const src = toDestAssetSrc(newImagePath);
  const current = String(styleStr || '');
  if (/url\(['"]?[^'")]+['"]?\)/i.test(current)) {
    return current.replace(/url\(['"]?[^'")]+['"]?\)/i, `url('${src}')`);
  }
  return current;
}

/**
 * Extracts all sections of /{slug}/index.html (Everest Region Treks gold-standard hub layout)
 * into a structured JSON object for the Dashboard Visual Destination Builder.
 */
function extractDestinationSectionsFromHtml(rawHtml) {
  if (!rawHtml) return {};
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const main = $('main').first();

  // Head / SEO
  const seo = {
    metaTitle: cleanText($('title').first().text()),
    metaDescription: $('meta[name="description"]').first().attr('content') || '',
    keywords: $('meta[name="keywords"]').first().attr('content') || '',
    canonicalUrl: $('link[rel="canonical"]').first().attr('href') || '',
    ogTitle: $('meta[property="og:title"]').first().attr('content') || '',
    ogDescription: $('meta[property="og:description"]').first().attr('content') || '',
    ogImage: normalizeDestAssetPath($('meta[property="og:image"]').first().attr('content') || '')
  };

  // Hero Banner
  const sHero = main.find('.hero-section-responsive').first().length
    ? main.find('.hero-section-responsive').first()
    : main.children('section').eq(0);
  const heroPrimaryA = sHero.find('a.btn').first();
  const heroSecondaryBtn = sHero.find('button.open-inquiry-btn').first();
  const hero = {
    title: cleanText(sHero.find('h1').first().text()),
    subtitle: cleanText(sHero.find('p').first().text()),
    bgImageUrl: extractBgUrlFromStyle(sHero.attr('style')),
    primaryCtaText: cleanText(heroPrimaryA.text()) || 'Explore Treks ↓',
    primaryCtaHref: heroPrimaryA.attr('href') || '#best-treks',
    secondaryCtaText: cleanText(heroSecondaryBtn.text()) || 'Plan Your Trek'
  };

  // Section 1: Quick Filter Category Cards
  const sFilter = main.find('.filter-category-grid').first().closest('section');
  const filterCards = [];
  sFilter.find('.category-filter-card').each((_i, el) => {
    const $c = $(el);
    filterCards.push({
      title: cleanText($c.find('.category-filter-title').text()),
      desc: cleanText($c.find('.category-filter-desc').text()),
      href: $c.attr('href') || '#best-treks',
      iconSvg: ($c.find('.category-filter-icon').html() || '').trim() || DEFAULT_FILTER_ICON_SVG
    });
  });
  const filterSection = {
    heading: cleanText(sFilter.find('h2').first().text()),
    intro: cleanText(sFilter.find('p').first().text()),
    cards: filterCards
  };

  // Section 2: Best Treks Package Cards Grid
  const sTreks = main.find('#best-treks').first();
  const trekCards = [];
  const pkgPhotoCards = sTreks.find('.trek-catalog-card, .pkg-photo-card');
  if (pkgPhotoCards.length > 0) {
    pkgPhotoCards.each((_i, el) => {
      const $c = $(el);
      const img = $c.find('img.pkg-photo-img, img').first();
      const titleLink = $c.find('h3 a, .pkg-title-link').first();
      const title = cleanText($c.find('h3').first().text());
      const href = titleLink.attr('href') || $c.find('.pkg-btn-view, .pkg-photo-media-link').first().attr('href') || '#';
      const duration = cleanText($c.find('.pkg-meta-duration').first().text());
      const rating = cleanText($c.find('.pkg-rating-score').first().text()) || '5.0';
      const reviewCount = cleanText($c.find('.pkg-rating-count').first().text()).replace(/[()]/g, '');
      const priceLabel = cleanText($c.find('.pkg-price-label').first().text()) || 'Starting from';
      const priceEl = $c.find('.pkg-price-value').first();
      const price = cleanText(priceEl.text());
      const isQuote = priceEl.hasClass('pkg-price-value--quote') || /price on request/i.test(price);
      const ctaText = cleanText($c.find('.pkg-btn-view').first().text()) || 'VIEW TRIP';
      trekCards.push({
        title,
        duration,
        rating,
        reviewCount,
        priceLabel,
        price,
        isQuote,
        ctaText,
        imageUrl: normalizeDestAssetPath(img.attr('src')),
        imageAlt: img.attr('alt') || title,
        href
      });
    });
  } else {
    sTreks.find('.exotic-trek-card').each((_i, el) => {
      const $c = $(el);
      const img = $c.find('img').first();
      const badge = $c.find('.exotic-img-wrapper span').first();
      const badgeStyle = badge.attr('style') || '';
      const bgMatch = badgeStyle.match(/background:\s*([^;]+)/i);
      const priceEl = $c.find('strong').last();
      const linkEl = $c.find('a').last();
      trekCards.push({
        title: cleanText($c.find('h3').first().text()),
        desc: cleanText($c.find('p').first().text()),
        badgeText: cleanText(badge.text()),
        badgeColor: bgMatch ? bgMatch[1].trim() : 'var(--color-primary-navy)',
        price: cleanText(priceEl.text()),
        imageUrl: normalizeDestAssetPath(img.attr('src')),
        imageAlt: img.attr('alt') || cleanText($c.find('h3').first().text()),
        href: linkEl.attr('href') || '#'
      });
    });
  }
  const treksSection = {
    heading: cleanText(sTreks.find('h2').first().text()),
    subtitle: cleanText(sTreks.find('> .container > div').first().find('p').first().text()),
    cards: trekCards
  };

  // Section 3: Compare Treks & Interactive Map
  const sCompareMap = main.find('.compare-map-grid').first().closest('section');
  const cmCols = sCompareMap.find('.compare-map-grid').children('div');
  const compareCol = cmCols.eq(0);
  const compareRows = [];
  compareCol.find('.compare-table tbody tr').each((_i, tr) => {
    const tds = $(tr).find('td');
    compareRows.push({
      trek: cleanText(tds.eq(0).text()),
      experience: cleanText(tds.eq(1).text()),
      terrain: cleanText(tds.eq(2).text()),
      highlights: cleanText(tds.eq(3).text())
    });
  });
  const compareCta = compareCol.find('a.btn').first();

  const mapWrapper = sCompareMap.find('.map-card-wrapper').first();
  const mapLegend = [];
  mapWrapper.find('.map-visual-box').next('div').find('span').each((_i, sp) => {
    const style = $(sp).attr('style') || '';
    const bgM = style.match(/background:\s*([^;]+)/i);
    const colM = style.match(/(?:^|;)\s*color:\s*([^;]+)/i);
    mapLegend.push({
      label: cleanText($(sp).text()),
      bg: bgM ? bgM[1].trim() : '#eff6ff',
      color: colM ? colM[1].trim() : '#1d4ed8'
    });
  });
  const mapCta = mapWrapper.find('a.btn').first();
  const mapSvgEl = mapWrapper.find('.map-visual-box').first();
  const mapImgEl = mapSvgEl.find('img').first();

  const compareSection = {
    heading: cleanText(compareCol.find('h2').first().text()),
    subtitle: cleanText(compareCol.find('p').first().text()),
    rows: compareRows,
    ctaText: cleanText(compareCta.text()),
    ctaHref: compareCta.attr('href') || '../nepal-trekking-packages/'
  };

  const mapSection = {
    heading: cleanText(mapWrapper.find('h2').first().text()),
    subtitle: cleanText(mapWrapper.find('p').first().text()),
    imageUrl: mapImgEl.length ? normalizeDestAssetPath(mapImgEl.attr('src')) : '',
    svgHtml: mapImgEl.length ? '' : (mapSvgEl.html() || '').trim(),
    legend: mapLegend,
    ctaText: cleanText(mapCta.text()),
    ctaHref: mapCta.attr('href') || '../nepal-trekking-packages/'
  };

  // Section 4: Choose Your Trek by Experience
  const sExp = main.find('.experience-grid').first().closest('section');
  const expCards = [];
  sExp.find('.experience-card').each((_i, el) => {
    const $c = $(el);
    const img = $c.find('img').first();
    const a = $c.find('a').last();
    expCards.push({
      title: cleanText($c.find('h3').first().text()),
      desc: cleanText($c.find('p').first().text()),
      imageUrl: normalizeDestAssetPath(img.attr('src')),
      imageAlt: img.attr('alt') || cleanText($c.find('h3').first().text()),
      ctaText: cleanText(a.text()) || 'View Treks →',
      href: a.attr('href') || '#'
    });
  });
  const experienceSection = {
    heading: cleanText(sExp.find('h2').first().text()),
    subtitle: cleanText(sExp.find('p').first().text()),
    cards: expCards
  };

  // Section 5: 3-Column Regional Guide
  const sGuide = main.find('.three-col-guide-grid').first().closest('section');
  const guideCols = sGuide.find('.three-col-guide-grid').children('div');
  const whyCol = guideCols.eq(0);
  const seasonCol = guideCols.eq(1);
  const altCol = guideCols.eq(2);

  const whyItems = whyCol.find('ul li').map((_i, li) => cleanText($(li).text())).get();
  const seasons = [];
  seasonCol.find('.season-badge').each((_i, badge) => {
    const $badge = $(badge);
    const row = $badge.parent();
    const cls = $badge.attr('class') || '';
    const badgeType = cls.includes('badge-excellent')
      ? 'excellent'
      : (cls.includes('badge-rainy') ? 'rainy' : 'good');
    seasons.push({
      season: cleanText(row.find('strong').first().text()),
      desc: cleanText(row.find('span').first().text()),
      badgeText: cleanText($badge.text()),
      badgeType
    });
  });
  const seasonLink = seasonCol.find('a').last();
  const altItems = altCol.find('ul li').map((_i, li) => cleanText($(li).text().replace(/^[•\s]+/, ''))).get();
  const altLink = altCol.find('a').last();

  const guideSection = {
    whyTitle: cleanText(whyCol.find('h3').first().text()),
    whyItems,
    seasonTitle: cleanText(seasonCol.find('h3').first().text()),
    seasons,
    seasonCtaText: cleanText(seasonLink.text()),
    seasonCtaHref: seasonLink.attr('href') || '../nepal-travel-guide/',
    altitudeTitle: cleanText(altCol.find('h3').first().text()),
    altitudeItems: altItems,
    altitudeCtaText: cleanText(altLink.text()),
    altitudeCtaHref: altLink.attr('href') || '../nepal-travel-guide/'
  };

  // Section 6: 4-Column Travel Information Grid
  const sTravel = main.find('.four-col-travel-grid').first().closest('section');
  const travelCards = [];
  if (sTravel.length) {
    sTravel.find('.four-col-travel-grid').children('div').each((_i, el) => {
      const $c = $(el);
      const a = $c.find('a').last();
      travelCards.push({
        title: cleanText($c.find('h4').first().text()),
        bullets: $c.find('ul li').map((_j, li) => cleanText($(li).text())).get(),
        ctaText: cleanText(a.text()),
        href: a.attr('href') || '../nepal-travel-guide/'
      });
    });
  }

  // Section 7: Full-Width Feature Hero CTA Banner
  const sBanner = main.find('.cta-banner-grid').first().closest('section');
  const bannerCols = sBanner.find('.cta-banner-grid').children('div');
  const bannerLeft = bannerCols.eq(0);
  const bannerRight = bannerCols.eq(1);
  const bannerPillars = [];
  bannerRight.children('div').each((_i, el) => {
    bannerPillars.push({
      title: cleanText($(el).find('strong').first().text()),
      desc: cleanText($(el).find('span').first().text())
    });
  });
  const featureBanner = {
    bgImageUrl: extractBgUrlFromStyle(sBanner.attr('style')),
    eyebrow: cleanText(bannerLeft.find('span').first().text()),
    heading: cleanText(bannerLeft.find('h2').first().text()),
    body: cleanText(bannerLeft.find('p').first().text()),
    ctaText: cleanText(bannerLeft.find('button.open-inquiry-btn').first().text()),
    pillars: bannerPillars
  };

  // Section 8: FAQ Accordions & Ready to Plan
  const sFaq = main.find('.faq-planner-grid').first().closest('section');
  const faqCols = sFaq.find('.faq-planner-grid').children('div');
  const faqLeft = faqCols.eq(0);
  const faqRight = faqCols.eq(1);
  const faqs = [];
  const refItems = faqLeft.find('.faq-reference-item');
  if (refItems.length > 0) {
    refItems.each((_i, el) => {
      const $el = $(el);
      const $sum = $el.find('summary').first();
      const qSpan = $sum.children('span').not('.faq-reference-icon, .faq-reference-chevron').first();
      const qText = qSpan.length
        ? cleanText(qSpan.text())
        : cleanText($sum.text()).replace(/\s*[▼▲▾▴]\s*$/, '');
      const aText = cleanText($el.find('.faq-reference-answer').first().text());
      if (qText || aText) {
        faqs.push({ question: qText, answer: aText });
      }
    });
  } else {
    faqLeft.find('.faq-accordion-item').each((_i, el) => {
      faqs.push({
        question: cleanText($(el).find('.faq-accordion-summary').first().text()),
        answer: cleanText($(el).find('.faq-accordion-body').first().text())
      });
    });
  }
  const faqSection = {
    heading: cleanText(faqLeft.find('.faq-reference-heading h2, h2').first().text()) || 'Frequently Asked Questions',
    subtitle: cleanText(faqLeft.find('.faq-reference-heading p').first().text()),
    faqs,
    plannerHeading: cleanText(faqRight.find('h3').first().text()),
    plannerBody: cleanText(faqRight.find('p').first().text()),
    plannerCtaText: cleanText(faqRight.find('button.open-inquiry-btn').first().text())
  };

  // Section 9: Explore Other Trekking Regions Banner & Inquiry Modal
  const sOther = main.children('section').last();
  const otherRegions = [];
  sOther.find('a').each((_i, a) => {
    otherRegions.push({
      name: cleanText($(a).text()),
      href: $(a).attr('href') || '#'
    });
  });
  const otherRegionsSection = {
    heading: cleanText(sOther.find('h3').first().text()),
    links: otherRegions
  };

  const modal = $('#inquiry-modal');
  const inquiryModal = {
    title: cleanText(modal.find('#modal-trek-title').text()),
    subtitle: cleanText(modal.find('p').first().text())
  };

  return {
    _schemaVersion: 2,
    seo,
    hero,
    filterSection,
    treksSection,
    compareSection,
    mapSection,
    experienceSection,
    guideSection,
    travelInfoCards: travelCards,
    featureBanner,
    faqSection,
    otherRegionsSection,
    inquiryModal
  };
}

function extractDestinationSections(slug) {
  if (!slug) return {};
  const filePath = path.join(ROOT_DIR, slug, 'index.html');
  if (!fs.existsSync(filePath)) return {};
  return extractDestinationSectionsFromHtml(fs.readFileSync(filePath, 'utf8'));
}

function buildTravelInfoSectionHtml(cards) {
  return `
    <!-- SECTION 6: 4-Column Travel Information Grid -->
    <section class="section-padding" style="padding: 60px 0; background: var(--color-neutral-100);">
      <div class="container">
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px;" class="four-col-travel-grid">
          <style>
            @media (max-width: 992px) {
              .four-col-travel-grid { grid-template-columns: repeat(2, 1fr) !important; }
            }
            @media (max-width: 560px) {
              .four-col-travel-grid { grid-template-columns: 1fr !important; }
            }
          </style>
          ${cards.map((c) => `
          <div style="background: white; padding: 20px; border-radius: 10px; border: 1px solid var(--color-neutral-200);">
            <h4 style="font-size: 1.1rem; color: var(--color-primary-navy); font-weight: 700; margin-bottom: 10px;">${escapeHtml(c.title || '')}</h4>
            <ul style="padding-left: 16px; margin: 0 0 14px 0; font-size: 0.85rem; color: var(--color-neutral-600); line-height: 1.6;">
              ${(Array.isArray(c.bullets) ? c.bullets : []).map((b) => `<li>${escapeHtml(b)}</li>`).join('\n              ')}
            </ul>
            <a href="${escapeHtml(c.href || '../nepal-travel-guide/')}" style="color: #087F52; font-weight: 700; font-size: 0.82rem; text-decoration: none;">${escapeHtml(c.ctaText || 'Learn More →')}</a>
          </div>`).join('\n')}
        </div>
      </div>
    </section>`;
}

/**
 * Syncs structured Destination CMS data + sections into /{slug}/index.html
 * while preserving every CSS class, header/nav, SVG icon, and footer.
 */
function syncDestinationHtml(rawHtml, dest) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const s = (dest.permitInfoJson && typeof dest.permitInfoJson === 'object' && !Array.isArray(dest.permitInfoJson))
    ? dest.permitInfoJson
    : {};
  const main = $('main').first();

  // 0. Head / SEO & JSON-LD
  const seoData = s.seo || {};
  const metaTitle = (dest.seo && dest.seo.metaTitle) || seoData.metaTitle || dest.name;
  const metaDesc = (dest.seo && dest.seo.metaDescription) || seoData.metaDescription || dest.summary || '';
  const keywords = (dest.seo && dest.seo.keywords) || seoData.keywords || '';
  const canonical = (dest.seo && dest.seo.canonicalUrl) || seoData.canonicalUrl || `${BASE_URL}/${dest.slug}/`;
  const ogTitle = (dest.seo && dest.seo.ogTitle) || seoData.ogTitle || metaTitle;
  const ogDesc = (dest.seo && dest.seo.ogDescription) || seoData.ogDescription || metaDesc;
  const ogImg = seoData.ogImage || (s.hero && s.hero.bgImageUrl) || '';

  if (metaTitle) $('title').first().text(metaTitle);
  if (metaDesc !== undefined) $('meta[name="description"]').first().attr('content', metaDesc);
  if (keywords) {
    let kwEl = $('meta[name="keywords"]').first();
    if (!kwEl.length) $('head').append(`<meta name="keywords" content="${escapeHtml(keywords)}">`);
    else kwEl.attr('content', keywords);
  }
  if (canonical) $('link[rel="canonical"]').first().attr('href', canonical);
  if (ogTitle) {
    $('meta[property="og:title"]').first().attr('content', ogTitle);
    $('meta[name="twitter:title"]').first().attr('content', ogTitle);
  }
  if (ogDesc !== undefined) {
    $('meta[property="og:description"]').first().attr('content', ogDesc);
    $('meta[name="twitter:description"]').first().attr('content', ogDesc);
  }
  if (canonical) $('meta[property="og:url"]').first().attr('content', canonical);
  if (ogImg) {
    const imgSrc = toDestAssetSrc(ogImg);
    $('meta[property="og:image"]').first().attr('content', imgSrc);
    $('meta[name="twitter:image"]').first().attr('content', imgSrc);
  }

  // 1. Hero Banner
  const sHero = main.find('.hero-section-responsive').first().length
    ? main.find('.hero-section-responsive').first()
    : main.children('section').eq(0);
  if (s.hero) {
    if (s.hero.title || dest.name) sHero.find('h1').first().text(s.hero.title || dest.name);
    if (s.hero.subtitle || dest.summary) sHero.find('p').first().text(s.hero.subtitle || dest.summary);
    if (s.hero.bgImageUrl) {
      sHero.attr('style', replaceBgUrlInStyle(sHero.attr('style'), s.hero.bgImageUrl));
    }
    const primaryA = sHero.find('a.btn').first();
    if (primaryA.length) {
      if (s.hero.primaryCtaText) primaryA.text(s.hero.primaryCtaText);
      if (s.hero.primaryCtaHref) primaryA.attr('href', s.hero.primaryCtaHref);
    }
    const secBtn = sHero.find('button.open-inquiry-btn').first();
    if (secBtn.length && s.hero.secondaryCtaText) {
      secBtn.text(s.hero.secondaryCtaText);
    }
  } else if (dest.name) {
    sHero.find('h1').first().text(dest.name);
    if (dest.summary) sHero.find('p').first().text(dest.summary);
  }

  // 2. Section 1: Quick Filter Category Cards
  if (s.filterSection) {
    const sFilter = main.find('.filter-category-grid').first().closest('section');
    if (sFilter.length) {
      if (s.filterSection.heading) sFilter.find('h2').first().text(s.filterSection.heading);
      if (s.filterSection.intro !== undefined) sFilter.find('p').first().text(s.filterSection.intro);
      if (Array.isArray(s.filterSection.cards) && s.filterSection.cards.length > 0) {
        const grid = sFilter.find('.filter-category-grid').first();
        const tmpl = grid.find('.category-filter-card').first();
        const tmplHtml = tmpl.length ? $.html(tmpl) : '';
        if (tmplHtml) {
          grid.empty();
          s.filterSection.cards.forEach((card) => {
            const $c = cheerio.load(`<div class="_w">${tmplHtml}</div>`)('.category-filter-card').first();
            $c.attr('href', card.href || '#best-treks');
            $c.find('.category-filter-title').text(card.title || '');
            $c.find('.category-filter-desc').text(card.desc || '');
            if (card.iconSvg) $c.find('.category-filter-icon').html(card.iconSvg);
            grid.append('\n          ' + $.html($c));
          });
        }
      }
    }
  }

  // 3. Section 2: Best Treks Package Cards Grid
  if (s.treksSection) {
    const sTreks = main.find('#best-treks').first();
    if (sTreks.length) {
      if (s.treksSection.heading) sTreks.find('h2').first().text(s.treksSection.heading);
      if (s.treksSection.subtitle !== undefined) {
        sTreks.find('> .container > div').first().find('p').first().text(s.treksSection.subtitle);
      }
      if (Array.isArray(s.treksSection.cards) && s.treksSection.cards.length > 0) {
        const photoGrid = sTreks.find('.packages-catalog-grid').first();
        const firstPhotoCard = sTreks.find('.trek-catalog-card, .pkg-photo-card').first();
        if (photoGrid.length || firstPhotoCard.length) {
          const grid = photoGrid.length ? photoGrid : firstPhotoCard.parent();
          const defaultCardTmpl = `<article class="trek-catalog-card pkg-photo-card">
            <div class="pkg-photo-media">
              <a href="#" class="pkg-photo-media-link" aria-label="View Trek">
                <img loading="lazy" src="../images/hero-himalayas.jpg" alt="" class="pkg-photo-img">
              </a>
            </div>
            <div class="pkg-photo-body">
              <div class="pkg-meta-rating-row" aria-label="14 Days, rated 5.0 out of 5">
                <span class="pkg-meta-duration">14 Days</span>
                <span class="pkg-meta-dot" aria-hidden="true">&bull;</span>
                <span class="pkg-rating-inline"><span class="pkg-star-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span><span class="pkg-rating-score">5.0</span></span>
              </div>
              <h3 class="pkg-photo-title"><a href="#" class="pkg-title-link"></a></h3>
              <div class="pkg-photo-footer">
                <div class="pkg-price-wrap">
                  <span class="pkg-price-label">Starting from</span>
                  <strong class="pkg-price-value"></strong>
                </div>
                <div class="pkg-actions-wrap">
                  <a href="#" class="pkg-btn-view">VIEW TRIP</a>
                </div>
              </div>
            </div>
          </article>`;
          const tmplHtml = firstPhotoCard.length ? $.html(firstPhotoCard) : defaultCardTmpl;
          grid.empty();
          s.treksSection.cards.forEach((card) => {
            const $c = cheerio.load(`<div class="_w">${tmplHtml}</div>`)('.trek-catalog-card, .pkg-photo-card').first();
            const href = card.href || '#';
            const title = card.title || '';
            const duration = card.duration || '';
            const rating = card.rating || '5.0';
            const revClean = String(card.reviewCount || '').replace(/[()]/g, '').trim();
            const priceText = card.price || '';
            const isQuote = Boolean(card.isQuote) || /price on request/i.test(priceText);

            $c.find('.pkg-photo-media-link').attr('href', href).attr('aria-label', `View ${title}`);
            const img = $c.find('img.pkg-photo-img, img').first();
            if (card.imageUrl) img.attr('src', toDestAssetSrc(card.imageUrl));
            img.attr('alt', card.imageAlt || `${title} — Nepal Unique Treks`);

            $c.find('.pkg-meta-duration').text(duration);
            $c.find('.pkg-rating-score').text(rating);
            const ratingInline = $c.find('.pkg-rating-inline').first();
            ratingInline.find('.pkg-rating-count').remove();
            if (revClean) {
              ratingInline.append(` <span class="pkg-rating-count">(${escapeHtml(revClean)})</span>`);
            }
            $c.find('.pkg-meta-rating-row').attr(
              'aria-label',
              `${duration ? `${duration}, ` : ''}rated ${rating} out of 5${revClean ? ` from ${revClean} reviews` : ''}`
            );

            const titleLink = $c.find('h3.pkg-photo-title a, .pkg-title-link').first();
            if (titleLink.length) {
              titleLink.attr('href', href).text(title);
            } else {
              $c.find('h3').first().text(title);
            }

            $c.find('.pkg-price-label').text(card.priceLabel || (isQuote ? 'Custom quote' : 'Starting from'));
            const priceEl = $c.find('.pkg-price-value').first();
            priceEl.text(priceText || (isQuote ? 'Price on Request' : ''));
            if (isQuote) priceEl.addClass('pkg-price-value--quote');
            else priceEl.removeClass('pkg-price-value--quote');

            $c.find('.pkg-btn-view').attr('href', href).text(card.ctaText || 'VIEW TRIP');
            grid.append('\n          ' + $.html($c));
          });
        } else {
          const firstCard = sTreks.find('.exotic-trek-card').first();
          if (firstCard.length) {
            const grid = firstCard.parent();
            const tmplHtml = $.html(firstCard);
            grid.empty();
            s.treksSection.cards.forEach((card) => {
              const $c = cheerio.load(`<div class="_w">${tmplHtml}</div>`)('.exotic-trek-card').first();
              const img = $c.find('img').first();
              if (card.imageUrl) img.attr('src', toDestAssetSrc(card.imageUrl));
              img.attr('alt', card.imageAlt || card.title || '');
              const badge = $c.find('.exotic-img-wrapper span').first();
              if (badge.length) {
                badge.text(card.badgeText || '');
                if (card.badgeColor) {
                  const st = badge.attr('style') || '';
                  badge.attr('style', st.replace(/background:\s*[^;]+/i, `background: ${card.badgeColor}`));
                }
              }
              $c.find('h3').first().text(card.title || '');
              $c.find('p').first().text(card.desc || '');
              $c.find('strong').last().text(card.price || '');
              $c.find('a').last().attr('href', card.href || '#');
              grid.append('\n          ' + $.html($c));
            });
          }
        }
      }
    }
  }

  // 4. Section 3: Compare Treks & Map
  const sCompareMap = main.find('.compare-map-grid').first().closest('section');
  if (sCompareMap.length) {
    const cmCols = sCompareMap.find('.compare-map-grid').children('div');
    const compareCol = cmCols.eq(0);
    if (s.compareSection && compareCol.length) {
      if (s.compareSection.heading) compareCol.find('h2').first().text(s.compareSection.heading);
      if (s.compareSection.subtitle !== undefined) compareCol.find('p').first().text(s.compareSection.subtitle);
      const tbody = compareCol.find('.compare-table tbody').first();
      if (tbody.length && Array.isArray(s.compareSection.rows) && s.compareSection.rows.length > 0) {
        const tmplRow = tbody.find('tr').first();
        const tmplHtml = tmplRow.length ? $.html(tmplRow) : '<tr><td><strong></strong></td><td></td><td></td><td></td></tr>';
        tbody.empty();
        s.compareSection.rows.forEach((row) => {
          const $tr = cheerio.load(`<table><tbody>${tmplHtml}</tbody></table>`)('tr').first();
          const tds = $tr.find('td');
          tds.eq(0).html(`<strong>${escapeHtml(row.trek || '')}</strong>`);
          tds.eq(1).text(row.experience || '');
          tds.eq(2).text(row.terrain || '');
          tds.eq(3).text(row.highlights || '');
          tbody.append('\n                  ' + $.html($tr));
        });
      }
      const cBtn = compareCol.find('a.btn').first();
      if (cBtn.length) {
        if (s.compareSection.ctaText) cBtn.text(s.compareSection.ctaText);
        if (s.compareSection.ctaHref) cBtn.attr('href', s.compareSection.ctaHref);
      }
    }

    const mapWrapper = sCompareMap.find('.map-card-wrapper').first();
    if (s.mapSection && mapWrapper.length) {
      if (s.mapSection.heading) mapWrapper.find('h2').first().text(s.mapSection.heading);
      if (s.mapSection.subtitle !== undefined) mapWrapper.find('p').first().text(s.mapSection.subtitle);
      const mapBox = mapWrapper.find('.map-visual-box').first();
      if (mapBox.length) {
        if (s.mapSection.imageUrl) {
          mapBox.html(`<img src="${escapeHtml(toDestAssetSrc(s.mapSection.imageUrl))}" alt="${escapeHtml(s.mapSection.heading || dest.name)}" style="width:100%; height:auto; border-radius:8px; object-fit:cover;">`);
        } else if (s.mapSection.svgHtml && s.mapSection.svgHtml.includes('<svg')) {
          mapBox.html(s.mapSection.svgHtml);
        }
      }
      if (Array.isArray(s.mapSection.legend) && s.mapSection.legend.length > 0) {
        const legendWrap = mapWrapper.find('.map-visual-box').next('div');
        if (legendWrap.length) {
          legendWrap.html(
            s.mapSection.legend.map((l) => `<span style="font-size: 0.75rem; background: ${escapeHtml(l.bg || '#eff6ff')}; color: ${escapeHtml(l.color || '#1d4ed8')}; padding: 4px 10px; border-radius: 12px; font-weight: 700;">${escapeHtml(l.label || '')}</span>`).join('\n                ')
          );
        }
      }
      const mBtn = mapWrapper.find('a.btn').first();
      if (mBtn.length) {
        if (s.mapSection.ctaText) mBtn.text(s.mapSection.ctaText);
        if (s.mapSection.ctaHref) mBtn.attr('href', s.mapSection.ctaHref);
      }
    }
  }

  // 5. Section 4: Experience Cards
  if (s.experienceSection) {
    const sExp = main.find('.experience-grid').first().closest('section');
    if (sExp.length) {
      if (s.experienceSection.heading) sExp.find('h2').first().text(s.experienceSection.heading);
      if (s.experienceSection.subtitle !== undefined) sExp.find('p').first().text(s.experienceSection.subtitle);
      if (Array.isArray(s.experienceSection.cards) && s.experienceSection.cards.length > 0) {
        const grid = sExp.find('.experience-grid').first();
        const firstCard = grid.find('.experience-card').first();
        if (firstCard.length) {
          const tmplHtml = $.html(firstCard);
          grid.empty();
          s.experienceSection.cards.forEach((card) => {
            const $c = cheerio.load(`<div class="_w">${tmplHtml}</div>`)('.experience-card').first();
            const img = $c.find('img').first();
            if (card.imageUrl) img.attr('src', toDestAssetSrc(card.imageUrl));
            img.attr('alt', card.imageAlt || card.title || '');
            $c.find('h3').first().text(card.title || '');
            $c.find('p').first().text(card.desc || '');
            const a = $c.find('a').last();
            if (card.ctaText) a.text(card.ctaText);
            a.attr('href', card.href || '#');
            grid.append('\n          ' + $.html($c));
          });
        }
      }
    }
  }

  // 6. Section 5: 3-Column Regional Guide
  if (s.guideSection) {
    const sGuide = main.find('.three-col-guide-grid').first().closest('section');
    if (sGuide.length) {
      const cols = sGuide.find('.three-col-guide-grid').children('div');
      const whyCol = cols.eq(0);
      const seasonCol = cols.eq(1);
      const altCol = cols.eq(2);

      const updateHeadingPreserveSvg = ($h, text) => {
        if (!$h.length || !text) return;
        const svg = $h.find('svg').first();
        const svgHtml = svg.length ? $.html(svg) + '\n              ' : '';
        $h.html(`${svgHtml}${escapeHtml(text)}`);
      };

      if (whyCol.length) {
        updateHeadingPreserveSvg(whyCol.find('h3').first(), s.guideSection.whyTitle);
        if (Array.isArray(s.guideSection.whyItems)) {
          const ul = whyCol.find('ul').first();
          const firstLi = ul.find('li').first();
          const tmplLi = firstLi.length ? $.html(firstLi) : '';
          if (ul.length && tmplLi) {
            const checkIcon = firstLi.find('span').first().length ? $.html(firstLi.find('span').first()) : '';
            ul.empty();
            s.guideSection.whyItems.forEach((txt) => {
              const $li = cheerio.load(`<ul>${tmplLi}</ul>`)('li').first();
              $li.html(`${checkIcon} ${escapeHtml(txt)}`);
              ul.append('\n              ' + $.html($li));
            });
          }
        }
      }

      if (seasonCol.length) {
        updateHeadingPreserveSvg(seasonCol.find('h3').first(), s.guideSection.seasonTitle);
        if (Array.isArray(s.guideSection.seasons) && s.guideSection.seasons.length > 0) {
          const listWrap = seasonCol.find('.season-badge').first().closest('div').parent();
          const firstRow = listWrap.children('div').first();
          if (listWrap.length && firstRow.length) {
            const tmplRow = $.html(firstRow);
            listWrap.empty();
            s.guideSection.seasons.forEach((sc) => {
              const $r = cheerio.load(`<div class="_w">${tmplRow}</div>`)('._w > div').first();
              $r.find('strong').first().text(sc.season || '');
              $r.find('span').first().text(sc.desc || '');
              const badge = $r.find('.season-badge').first();
              const cls = sc.badgeType === 'excellent'
                ? 'badge-excellent'
                : (sc.badgeType === 'rainy' ? 'badge-rainy' : 'badge-good');
              badge.attr('class', `season-badge ${cls}`).text(sc.badgeText || '');
              listWrap.append('\n                ' + $.html($r));
            });
          }
        }
        const sLink = seasonCol.find('a').last();
        if (sLink.length) {
          if (s.guideSection.seasonCtaText) sLink.text(s.guideSection.seasonCtaText);
          if (s.guideSection.seasonCtaHref) sLink.attr('href', s.guideSection.seasonCtaHref);
        }
      }

      if (altCol.length) {
        updateHeadingPreserveSvg(altCol.find('h3').first(), s.guideSection.altitudeTitle);
        if (Array.isArray(s.guideSection.altitudeItems)) {
          const ul = altCol.find('ul').first();
          const firstLi = ul.find('li').first();
          if (ul.length && firstLi.length) {
            const tmplLi = $.html(firstLi);
            const dotSpan = firstLi.find('span').first().length ? $.html(firstLi.find('span').first()) : '<span>•</span>';
            ul.empty();
            s.guideSection.altitudeItems.forEach((txt) => {
              const $li = cheerio.load(`<ul>${tmplLi}</ul>`)('li').first();
              $li.html(`${dotSpan} ${escapeHtml(txt)}`);
              ul.append('\n                ' + $.html($li));
            });
          }
        }
        const aLink = altCol.find('a').last();
        if (aLink.length) {
          if (s.guideSection.altitudeCtaText) aLink.text(s.guideSection.altitudeCtaText);
          if (s.guideSection.altitudeCtaHref) aLink.attr('href', s.guideSection.altitudeCtaHref);
        }
      }
    }
  }

  // 7. Section 6: 4-Column Travel Information Grid
  if (Array.isArray(s.travelInfoCards) && s.travelInfoCards.length > 0) {
    const sTravel = main.find('.four-col-travel-grid').first().closest('section');
    if (sTravel.length) {
      const grid = sTravel.find('.four-col-travel-grid').first();
      const firstCard = grid.children('div').first();
      if (firstCard.length) {
        const tmplHtml = $.html(firstCard);
        grid.children('div').remove();
        s.travelInfoCards.forEach((card) => {
          const $c = cheerio.load(`<div class="_w">${tmplHtml}</div>`)('._w > div').first();
          $c.find('h4').first().text(card.title || '');
          $c.find('ul').first().html(
            (Array.isArray(card.bullets) ? card.bullets : []).map((b) => `<li>${escapeHtml(b)}</li>`).join('\n              ')
          );
          const a = $c.find('a').last();
          if (card.ctaText) a.text(card.ctaText);
          a.attr('href', card.href || '../nepal-travel-guide/');
          grid.append('\n          ' + $.html($c));
        });
      }
    } else {
      const sBanner = main.find('.cta-banner-grid').first().closest('section');
      if (sBanner.length) {
        sBanner.before(buildTravelInfoSectionHtml(s.travelInfoCards));
      }
    }
  }

  // 8. Section 7: Feature Hero CTA Banner
  if (s.featureBanner) {
    const sBanner = main.find('.cta-banner-grid').first().closest('section');
    if (sBanner.length) {
      if (s.featureBanner.bgImageUrl) {
        sBanner.attr('style', replaceBgUrlInStyle(sBanner.attr('style'), s.featureBanner.bgImageUrl));
      }
      const cols = sBanner.find('.cta-banner-grid').children('div');
      const left = cols.eq(0);
      const right = cols.eq(1);
      if (s.featureBanner.eyebrow) left.find('span').first().text(s.featureBanner.eyebrow);
      if (s.featureBanner.heading) left.find('h2').first().text(s.featureBanner.heading);
      if (s.featureBanner.body !== undefined) left.find('p').first().text(s.featureBanner.body);
      if (s.featureBanner.ctaText) left.find('button.open-inquiry-btn').first().text(s.featureBanner.ctaText);

      if (Array.isArray(s.featureBanner.pillars) && s.featureBanner.pillars.length > 0 && right.length) {
        const cards = right.children('div');
        const firstCard = cards.first();
        if (firstCard.length) {
          const tmplCard = $.html(firstCard);
          right.empty();
          s.featureBanner.pillars.forEach((p) => {
            const $c = cheerio.load(`<div class="_w">${tmplCard}</div>`)('._w > div').first();
            $c.find('strong').first().text(p.title || '');
            $c.find('span').first().text(p.desc || '');
            right.append('\n            ' + $.html($c));
          });
        }
      }
    }
  }

  // 9. Section 8: FAQ Accordions & Ready to Plan
  const faqsList = Array.isArray(dest.faqJson) && dest.faqJson.length > 0
    ? dest.faqJson
    : (s.faqSection && Array.isArray(s.faqSection.faqs) ? s.faqSection.faqs : null);

  const sFaq = main.find('.faq-planner-grid').first().closest('section');
  if (sFaq.length) {
    const cols = sFaq.find('.faq-planner-grid').children('div');
    const faqLeft = cols.eq(0);
    const faqRight = cols.eq(1);

    if (s.faqSection) {
      const h2El = faqLeft.find('.faq-reference-heading h2, h2').first();
      if (s.faqSection.heading && h2El.length) {
        if (h2El.closest('.faq-reference-heading').length && /Questions$/i.test(s.faqSection.heading.trim())) {
          const prefix = s.faqSection.heading.trim().replace(/\s*Questions$/i, '');
          h2El.html(`${escapeHtml(prefix)} <span>Questions</span>`);
        } else {
          h2El.text(s.faqSection.heading);
        }
      }
      const subEl = faqLeft.find('.faq-reference-heading p').first();
      if (subEl.length && s.faqSection.subtitle !== undefined) {
        subEl.text(s.faqSection.subtitle);
      }
    }
    if (Array.isArray(faqsList) && faqsList.length > 0) {
      const refList = faqLeft.find('.faq-reference-list').first();
      if (refList.length) {
        const firstRef = refList.find('.faq-reference-item').first();
        const tmplRef = firstRef.length
          ? $.html(firstRef)
          : '<details class="faq-reference-item"><summary><span class="faq-reference-icon" aria-hidden="true"></span><span></span><span class="faq-reference-chevron" aria-hidden="true">▼</span></summary><div class="faq-reference-answer"><p></p></div></details>';
        refList.empty();
        faqsList.forEach((f, idx) => {
          const $item = cheerio.load(`<div class="_w">${tmplRef}</div>`)('.faq-reference-item').first();
          if (idx === 0) $item.attr('open', '');
          else $item.removeAttr('open');
          const qSpan = $item.find('summary > span').not('.faq-reference-icon, .faq-reference-chevron').first();
          if (qSpan.length) qSpan.text(f.question || '');
          const ansBox = $item.find('.faq-reference-answer').first();
          if (ansBox.find('p').length) ansBox.find('p').first().text(f.answer || '');
          else ansBox.html(`<p>${escapeHtml(f.answer || '')}</p>`);
          refList.append('\n                ' + $.html($item));
        });
      } else {
        const firstFaq = faqLeft.find('.faq-accordion-item').first();
        const tmplFaq = firstFaq.length
          ? $.html(firstFaq)
          : '<details class="faq-accordion-item"><summary class="faq-accordion-summary"></summary><div class="faq-accordion-body"></div></details>';
        faqLeft.find('.faq-accordion-item').remove();
        faqsList.forEach((f) => {
          const $item = cheerio.load(`<div class="_w">${tmplFaq}</div>`)('.faq-accordion-item').first();
          $item.find('.faq-accordion-summary').first().text(f.question || '');
          $item.find('.faq-accordion-body').first().text(f.answer || '');
          faqLeft.append('\n            ' + $.html($item));
        });
      }
    }

    if (s.faqSection && faqRight.length) {
      if (s.faqSection.plannerHeading) faqRight.find('h3').first().text(s.faqSection.plannerHeading);
      if (s.faqSection.plannerBody !== undefined) faqRight.find('p').first().text(s.faqSection.plannerBody);
      if (s.faqSection.plannerCtaText) faqRight.find('button.open-inquiry-btn').first().text(s.faqSection.plannerCtaText);
    }
  }

  // 10. Section 9: Explore Other Regions & Inquiry Modal
  if (s.otherRegionsSection) {
    const sOther = main.children('section').last();
    if (sOther.length && !sOther.find('.faq-planner-grid').length) {
      if (s.otherRegionsSection.heading) sOther.find('h3').first().text(s.otherRegionsSection.heading);
      if (Array.isArray(s.otherRegionsSection.links) && s.otherRegionsSection.links.length > 0) {
        const listWrap = sOther.find('a').first().parent();
        const firstA = listWrap.find('a').first();
        if (listWrap.length && firstA.length) {
          const tmplA = $.html(firstA);
          listWrap.empty();
          s.otherRegionsSection.links.forEach((lnk) => {
            const $a = cheerio.load(`<div class="_w">${tmplA}</div>`)('a').first();
            $a.attr('href', lnk.href || '#');
            $a.text(lnk.name || '');
            listWrap.append('\n          ' + $.html($a));
          });
        }
      }
    }
  }

  if (s.inquiryModal) {
    const modal = $('#inquiry-modal');
    if (modal.length) {
      if (s.inquiryModal.title) modal.find('#modal-trek-title').text(s.inquiryModal.title);
      if (s.inquiryModal.subtitle !== undefined) modal.find('p').first().text(s.inquiryModal.subtitle);
    }
  }

  // 11. JSON-LD Structured Data sync (CollectionPage, ItemList, FAQPage)
  $('script[type="application/ld+json"]').each((_i, el) => {
    try {
      const rawJson = $(el).html() || '';
      const parsed = JSON.parse(rawJson);
      const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
      let touched = false;
      for (const node of graph) {
        if (node['@type'] === 'CollectionPage') {
          if (dest.name) node.name = `${dest.name} Treks & Expeditions`;
          if (metaDesc) node.description = metaDesc;
          if (canonical) {
            node.url = canonical;
            node['@id'] = `${canonical}#webpage`;
          }
          touched = true;
        }
        if (node['@type'] === 'ItemList' && s.treksSection && Array.isArray(s.treksSection.cards) && s.treksSection.cards.length > 0) {
          if (dest.name) node.name = `${dest.name} Trekking Packages`;
          node.numberOfItems = s.treksSection.cards.length;
          node.itemListElement = s.treksSection.cards.map((c, idx) => {
            const cleanHref = String(c.href || '').replace(/^(\.\.\/)+/, '').replace(/^\/+/, '');
            return {
              '@type': 'ListItem',
              position: idx + 1,
              name: c.title,
              url: /^https?:\/\//i.test(c.href || '') ? c.href : `${BASE_URL}/${cleanHref.replace(/\/$/, '')}`
            };
          });
          touched = true;
        }
        if (node['@type'] === 'FAQPage' && Array.isArray(faqsList) && faqsList.length > 0) {
          if (canonical) node['@id'] = `${canonical}#faq`;
          node.mainEntity = faqsList.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: cleanText(f.answer)
            }
          }));
          touched = true;
        }
      }
      if (touched) {
        $(el).text('\n  ' + JSON.stringify(parsed, null, 2) + '\n  ');
      }
    } catch (_err) {
      // ignore non-standard json-ld
    }
  });

  return $.html();
}

module.exports = {
  extractDestinationSectionsFromHtml,
  extractDestinationSections,
  syncDestinationHtml
};
