'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const TICKER_CHECK_SVG = `<span class="check-icon-green"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><polyline points="20 6 9 17 4 12" /></svg></span>`;
const FAQ_BUBBLE_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>`;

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
  if (/^(https?:|mailto:|tel:|#|\/|\.\.\/|\.|javascript:)/i.test(s)) return s;
  if (/^[a-z0-9_-]+(\/|[a-z0-9_.-]*\.html)?$/i.test(s)) return s;
  return '#';
}

function normalizeRootMediaUrl(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function extractBgUrl(styleAttr) {
  const m = String(styleAttr || '').match(/url\(['"]?([^'")]+)['"]?\)/i);
  return m ? m[1] : '';
}

function replaceBgUrl(styleAttr, newUrl) {
  const cleanUrl = normalizeRootMediaUrl(newUrl);
  if (!cleanUrl) return styleAttr || '';
  if (/url\(/i.test(styleAttr || '')) {
    return String(styleAttr).replace(/url\(['"]?[^'")]+['"]?\)/i, `url('${cleanUrl}')`);
  }
  return `background-image: url('${cleanUrl}');`;
}

/**
 * Extracts all major sections of the flagship homepage (index.html).
 */
function extractHomePageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  // 1. Hero & Ticker
  const sHero = $('section.hero-container-light');
  const h1 = sHero.find('h1.hero-title').first();
  const h1Pill = cleanText(h1.find('.hero-pill-highlight').text());
  const h1Clone = h1.clone();
  h1Clone.find('.hero-pill-highlight').remove();
  const h1Main = cleanText(h1Clone.text());

  const subP = $('#hero-subheading-p');
  const tickerItems = [];
  sHero.find('.hero-ticker-track > .hero-feature-item-light').each((_i, el) => {
    if ($(el).attr('aria-hidden') === 'true') return;
    const textSpan = $(el).find('.hero-feature-left > span').last();
    tickerItems.push({
      label: cleanText(textSpan.text()),
      tooltip: $(el).find('.info-icon').attr('title') || ''
    });
  });

  // 2. Summit Milestones (#summit-milestones)
  const sMilestones = $('#summit-milestones');
  const milestoneCards = [];
  sMilestones.find('.milestones-grid > a.milestone-card').each((_i, a) => {
    const $a = $(a);
    milestoneCards.push({
      href: $a.attr('href') || '#',
      imageUrl: $a.find('img.milestone-img').attr('src') || '',
      altitude: cleanText($a.find('.milestone-alt-pill').text()),
      tag: cleanText($a.find('.milestone-tag').text()),
      title: cleanText($a.find('.milestone-title').text()),
      subtitle: cleanText($a.find('.milestone-sub > span').first().text())
    });
  });

  // 3. Regions (#regions)
  const sRegions = $('#regions');
  const regionCards = [];
  sRegions.find('.dest-regions-grid > .dest-package-card').each((_i, el) => {
    const $c = $(el);
    regionCards.push({
      badge: cleanText($c.find('.dest-card-badge').text()),
      title: cleanText($c.find('.dest-card-title').text()),
      subregion: cleanText($c.find('.dest-card-subregion').text()),
      summary: cleanText($c.find('.dest-hover-summary').text()),
      imageUrl: $c.find('img.dest-card-img').attr('src') || '',
      href: $c.find('a.btn-explore-dest').attr('href') || '#',
      ctaLabel: cleanText($c.find('a.btn-explore-dest').text())
    });
  });

  // 4. Showcase Section Headers (Activity, Popular, Peak, Tours)
  const sAct = $('#activity-packages');
  const sPop = $('#popular-treks');
  const sPeak = $('#peak-climbing');
  const sTour = $('#tour-packages');

  // 5. How It Works (#how-it-works)
  const sHow = $('#how-it-works');
  const howSteps = [];
  sHow.find('.how-works-cards-track > .how-step-card').each((_i, el) => {
    const $s = $(el);
    howSteps.push({
      badge: cleanText($s.find('.how-step-badge').text()),
      title: cleanText($s.find('.how-step-title').text()),
      desc: cleanText($s.find('.how-step-desc').text())
    });
  });

  // 6. Reviews Header (#reviews-section)
  const sRev = $('#reviews-section');
  const platformSummary = sRev.find('.platform-summary-banner .platform-rating-info');
  const ratingSpans = platformSummary.children('span');

  // 7. Experience Gallery (#trekking-gallery)
  const sGal = $('#trekking-gallery');
  const galleryCards = [];
  sGal.find('.trekking-gallery-track .gallery-card').each((_i, el) => {
    const $c = $(el);
    galleryCards.push({
      imageUrl: extractBgUrl($c.attr('style')),
      badge: cleanText($c.find('.gallery-card-badge').text()),
      title: cleanText($c.find('.gallery-card-title').text()),
      desc: cleanText($c.find('.gallery-card-desc').text())
    });
  });

  // 8. Why Igloo Himalaya Treks (#trust-safety)
  const sWhy = $('#trust-safety');
  const whyCards = [];
  sWhy.find('.why-igloo-card-grid > .why-igloo-card').each((_i, el) => {
    const $c = $(el);
    whyCards.push({
      title: cleanText($c.find('.why-igloo-card-title').text()),
      desc: cleanText($c.find('.why-igloo-card-desc').text())
    });
  });

  // 9. Founder Message (#founder-message)
  const sFnd = $('#founder-message');
  const founderParas = sFnd.find('.founder-right-col p.founder-letter-text');

  // 10. Team Specialists (#team-specialists)
  const sTeam = $('#team-specialists');
  const teamCards = [];
  sTeam.find('.team-cards-grid > .team-card').each((_i, el) => {
    const $c = $(el);
    teamCards.push({
      imageUrl: extractBgUrl($c.attr('style')),
      bio: cleanText($c.find('.team-card-bio').text()),
      name: cleanText($c.find('.team-name-role h4').text()),
      role: cleanText($c.find('.team-name-role span').text()),
      profileHref: $c.find('.team-social-links a').first().attr('href') || '#'
    });
  });
  const sSup = sTeam.find('.team-support-pill-card');

  // 11. Resources & Newsletter
  const sRes = $('#resources-section');
  const resBtn = $('#resources-view-all-btn');
  const sNews = $('#newsletter-cta');

  // 12. Categorized FAQs (#faq)
  const sFaq = $('#faq');
  const faqTitleEl = sFaq.find('h2.faq-title-main').clone();
  const faqHighlight = cleanText(faqTitleEl.find('span').text());
  faqTitleEl.find('span').remove();
  const faqPrefix = cleanText(faqTitleEl.text());
  const faqCategories = [];
  sFaq.find('.faq-pill-nav > .faq-category-btn').each((_i, btn) => {
    const key = $(btn).attr('data-faq-cat') || `cat-${_i + 1}`;
    const label = cleanText($(btn).text());
    const items = [];
    sFaq.find(`#faq-cat-${key} .faq-accordion-item`).each((_j, it) => {
      items.push({
        question: cleanText($(it).find('.faq-question-title').text()),
        answer: cleanText($(it).find('.faq-accordion-body p').text())
      });
    });
    faqCategories.push({ key, label, items });
  });

  // 13. Bottom Adventure CTA & Associated Logos
  const sCta = $('section.cta-banner-section');
  const sAssoc = $('section.associated-section');
  const assocLogos = [];
  sAssoc.find('.associated-grid > a.associated-card').each((_i, a) => {
    const $a = $(a);
    const $img = $a.find('img').first();
    assocLogos.push({
      title: $a.attr('title') || cleanText($img.attr('alt')),
      href: $a.attr('href') || '#',
      imageUrl: $img.attr('src') || '',
      alt: $img.attr('alt') || ''
    });
  });

  return {
    hero: {
      posterUrl: $('#hero-bg-video-1').attr('poster') || 'images/hero-himalayas.webp',
      ratingText: cleanText(sHero.find('.gr-rating-title strong').text() || '4.9'),
      pillHighlight: h1Pill,
      titleMain: h1Main,
      introText: cleanText(subP.children('span').first().text()),
      extraText: cleanText($('#hero-extra-text').text()),
      learnMoreLabel: cleanText($('#hero-btn-label').text() || 'Learn more'),
      trustedLabel: cleanText(sHero.find('.proof-cta-pill > span').first().text()),
      ctaButtonLabel: cleanText(sHero.find('.btn-cta-green').first().text()),
      tickerItems
    },
    milestones: {
      pill: cleanText(sMilestones.find('.pill').first().text()),
      title: cleanText(sMilestones.find('h2.section-title').first().text()),
      desc: cleanText(sMilestones.find('p.section-desc').first().text()),
      cards: milestoneCards
    },
    regions: {
      pill: cleanText(sRegions.find('.pill').first().text()),
      title: cleanText(sRegions.find('h2.section-title').first().text()),
      desc: cleanText(sRegions.find('p.section-desc').first().text()),
      cards: regionCards
    },
    showcases: {
      activityTitleHtml: cleanText(sAct.find('h2.act-title-main').html()),
      activitySubtitle: cleanText(sAct.find('p.act-subtitle-text').text()),
      popularTitle: cleanText(sPop.find('h2.section-title').text()),
      popularDesc: cleanText(sPop.find('p.section-desc').text()),
      peakPill: cleanText(sPeak.find('.pill').first().text()),
      peakTitleHtml: cleanText(sPeak.find('h2.section-title').html()),
      peakDesc: cleanText(sPeak.find('p.section-desc').text()),
      tourPill: cleanText(sTour.find('.pill').first().text()),
      tourTitleHtml: cleanText(sTour.find('h2.section-title').html()),
      tourDesc: cleanText(sTour.find('p.section-desc').text())
    },
    howItWorks: {
      pill: cleanText(sHow.find('.how-works-subtitle-pill').text()),
      titleHtml: cleanText(sHow.find('h2.how-works-title').html()),
      desc: cleanText(sHow.find('p.how-works-desc').text()),
      steps: howSteps
    },
    reviews: {
      pill: cleanText(sRev.find('.pill').first().text()),
      title: cleanText(sRev.find('h2.section-title').first().text()),
      desc: cleanText(sRev.find('p.section-desc').first().text()),
      platformScore: cleanText(ratingSpans.eq(1).text()),
      platformCountText: cleanText(ratingSpans.eq(2).text())
    },
    gallery: {
      pill: cleanText(sGal.find('.pill').first().text()),
      title: cleanText(sGal.find('h2.section-title').first().text()),
      desc: cleanText(sGal.find('p.section-desc').first().text()),
      cards: galleryCards
    },
    whyUs: {
      title: cleanText(sWhy.find('h2.why-igloo-main-title').text()),
      desc: cleanText(sWhy.find('p.why-igloo-description').text()),
      cards: whyCards
    },
    founder: {
      pill: cleanText(sFnd.find('.pill').first().text()),
      titleHtml: cleanText(sFnd.find('h2.section-title').html()),
      subDesc: cleanText(sFnd.find('.founder-left-col p.section-desc').text()),
      avatarUrl: sFnd.find('img.founder-avatar-img').attr('src') || '',
      name: cleanText(sFnd.find('.founder-signature-text').text()),
      role: cleanText(sFnd.find('.founder-role-title').text()),
      promiseText: cleanText(sFnd.find('.founder-letter-promise em').text()),
      greeting: cleanText(sFnd.find('.founder-letter-greeting').text()),
      para1Html: cleanText(founderParas.eq(0).html()),
      midHeading: cleanText(sFnd.find('.founder-letter-heading').text()),
      para2Html: cleanText(founderParas.eq(1).html()),
      closingQuote: cleanText(sFnd.find('.founder-letter-closing').text()),
      ctaLabel: cleanText(sFnd.find('.founder-right-col a span').first().text()),
      ctaHref: sFnd.find('.founder-right-col a').first().attr('href') || ''
    },
    team: {
      titleHtml: cleanText(sTeam.find('h2.team-title-main').html()),
      subtitle: cleanText(sTeam.find('p.team-subtitle-text').text()),
      cards: teamCards,
      allTeamLabel: cleanText(sTeam.find('a[href="team.html"] span').first().text()),
      supportAvatar: sSup.find('img.support-avatar-img').attr('src') || '',
      supportName: cleanText(sSup.find('.support-pill-left > div:last-child span').eq(0).text()),
      supportSubtitle: cleanText(sSup.find('.support-pill-left > div:last-child span').eq(1).text()),
      supportBtnLabel: cleanText(sSup.find('.btn-support-green').text())
    },
    resources: {
      badge: cleanText(sRes.find('.resources-badge-pill').text()),
      titleHtml: cleanText(sRes.find('h2.resources-title-main').html()),
      viewAllLabel: cleanText(resBtn.text()),
      viewAllHref: resBtn.attr('href') || 'blog/'
    },
    newsletter: {
      title: cleanText(sNews.find('h2.newsletter-title').text()),
      desc: cleanText(sNews.find('p.newsletter-desc').text()),
      placeholder: $('#newsletter-email-input').attr('placeholder') || 'Enter e-mail address',
      buttonLabel: cleanText(sNews.find('.newsletter-btn').text()),
      screenImageUrl: sNews.find('img.laptop-screen-img').attr('src') || ''
    },
    faqs: {
      titlePrefix: faqPrefix || 'Frequently Asked',
      titleHighlight: faqHighlight || 'Questions',
      subtitle: cleanText(sFaq.find('p.faq-subtitle-text').text()),
      categories: faqCategories
    },
    bottomCta: {
      title: cleanText(sCta.find('.cta-banner-title').text()),
      desc: cleanText(sCta.find('.cta-banner-desc').text()),
      buttonLabel: cleanText(sCta.find('.btn-cta-pill-green span').first().text())
    },
    associated: {
      title: cleanText(sAssoc.find('h2.associated-title').text()),
      logos: assocLogos
    },
    seoKeywords: $('meta[name="keywords"]').attr('content') || ''
  };
}

/**
 * Applies structured Home sectionsJson & SEO back into index.html DOM.
 */
function syncHomePageDom(rawHtml, page) {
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
    $('meta[name="twitter:description"]').first().attr('content', metaDescription);
  }
  if (seo.canonicalUrl) {
    $('link[rel="canonical"]').first().attr('href', seo.canonicalUrl);
    $('meta[property="og:url"]').first().attr('content', seo.canonicalUrl);
    $('meta[name="twitter:url"]').first().attr('content', seo.canonicalUrl);
  }
  if (sec.seoKeywords) {
    $('meta[name="keywords"]').first().attr('content', sec.seoKeywords);
  }

  // 1. Hero & Ticker
  if (sec.hero) {
    const h = sec.hero;
    const sHero = $('section.hero-container-light');
    if (h.posterUrl) {
      $('#hero-bg-video-1').attr('poster', normalizeRootMediaUrl(h.posterUrl));
    }
    if (h.ratingText) sHero.find('.gr-rating-title strong').text(h.ratingText);
    if (h.pillHighlight || h.titleMain) {
      sHero.find('h1.hero-title').html(
        `<span class="hero-pill-highlight">${escapeHtml(h.pillHighlight || '')}</span> ${escapeHtml(h.titleMain || '')}`
      );
    }
    if (h.introText) $('#hero-subheading-p').children('span').first().text(h.introText);
    if (h.extraText) $('#hero-extra-text').text(h.extraText);
    if (h.learnMoreLabel) $('#hero-btn-label').text(h.learnMoreLabel);
    if (h.trustedLabel) sHero.find('.proof-cta-pill > span').first().text(h.trustedLabel);
    if (h.ctaButtonLabel) sHero.find('.btn-cta-green').first().text(h.ctaButtonLabel);

    if (Array.isArray(h.tickerItems) && h.tickerItems.length) {
      const renderSet = (isDup) =>
        h.tickerItems
          .filter((it) => it && it.label)
          .map((it) => `
              <div class="hero-feature-item-light"${isDup ? ' aria-hidden="true"' : ''}>
                <div class="hero-feature-left">${TICKER_CHECK_SVG} <span>${escapeHtml(it.label)}</span></div>
                <span class="info-icon" title="${escapeHtml(it.tooltip || '')}">ⓘ</span>
              </div>`)
          .join('\n');
      sHero.find('.hero-ticker-track').html(`${renderSet(false)}\n${renderSet(true)}`);
    }
  }

  // 2. Summit Milestones
  if (sec.milestones) {
    const m = sec.milestones;
    const sMil = $('#summit-milestones');
    if (m.pill) sMil.find('.pill').first().text(m.pill);
    if (m.title) sMil.find('h2.section-title').first().text(m.title);
    if (m.desc) sMil.find('p.section-desc').first().text(m.desc);
    if (Array.isArray(m.cards)) {
      const existing = sMil.find('.milestones-grid > a.milestone-card');
      m.cards.forEach((c, idx) => {
        const $a = existing.eq(idx);
        if (!$a.length) return;
        if (c.href) $a.attr('href', sanitizeHref(c.href));
        if (c.imageUrl) $a.find('img.milestone-img').attr('src', normalizeRootMediaUrl(c.imageUrl));
        if (c.altitude) {
          const svg = $.html($a.find('.milestone-alt-pill svg').first());
          $a.find('.milestone-alt-pill').html(`${svg}\n                  ${escapeHtml(c.altitude)}`);
        }
        if (c.tag) $a.find('.milestone-tag').text(c.tag);
        if (c.title) $a.find('.milestone-title').text(c.title);
        if (c.subtitle) $a.find('.milestone-sub > span').first().text(c.subtitle);
      });
    }
  }

  // 3. Regions
  if (sec.regions) {
    const rg = sec.regions;
    const sReg = $('#regions');
    if (rg.pill) sReg.find('.pill').first().text(rg.pill);
    if (rg.title) sReg.find('h2.section-title').first().text(rg.title);
    if (rg.desc) sReg.find('p.section-desc').first().text(rg.desc);
    if (Array.isArray(rg.cards)) {
      const existing = sReg.find('.dest-regions-grid > .dest-package-card');
      rg.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.badge) $c.find('.dest-card-badge').text(c.badge);
        if (c.title) $c.find('.dest-card-title').text(c.title);
        if (c.subregion) $c.find('.dest-card-subregion').text(c.subregion);
        if (c.summary) $c.find('.dest-hover-summary').text(c.summary);
        if (c.imageUrl) $c.find('img.dest-card-img').attr('src', normalizeRootMediaUrl(c.imageUrl));
        if (c.href) $c.find('a.btn-explore-dest').attr('href', sanitizeHref(c.href));
        if (c.ctaLabel) $c.find('a.btn-explore-dest').text(c.ctaLabel);
      });
    }
  }

  // 4. Showcase Headers
  if (sec.showcases) {
    const sw = sec.showcases;
    if (sw.activityTitleHtml) $('#activity-packages h2.act-title-main').html(sw.activityTitleHtml);
    if (sw.activitySubtitle) $('#activity-packages p.act-subtitle-text').text(sw.activitySubtitle);
    if (sw.popularTitle) $('#popular-treks h2.section-title').text(sw.popularTitle);
    if (sw.popularDesc) $('#popular-treks p.section-desc').text(sw.popularDesc);
    if (sw.peakPill) $('#peak-climbing .pill').first().text(sw.peakPill);
    if (sw.peakTitleHtml) $('#peak-climbing h2.section-title').html(sw.peakTitleHtml);
    if (sw.peakDesc) $('#peak-climbing p.section-desc').text(sw.peakDesc);
    if (sw.tourPill) $('#tour-packages .pill').first().text(sw.tourPill);
    if (sw.tourTitleHtml) $('#tour-packages h2.section-title').html(sw.tourTitleHtml);
    if (sw.tourDesc) $('#tour-packages p.section-desc').text(sw.tourDesc);
  }

  // 5. How It Works
  if (sec.howItWorks) {
    const hw = sec.howItWorks;
    const sHow = $('#how-it-works');
    if (hw.pill) {
      const svg = $.html(sHow.find('.how-works-subtitle-pill svg').first());
      sHow.find('.how-works-subtitle-pill').html(`${svg}\n              ${escapeHtml(hw.pill)}`);
    }
    if (hw.titleHtml) sHow.find('h2.how-works-title').html(hw.titleHtml);
    if (hw.desc) sHow.find('p.how-works-desc').text(hw.desc);
    if (Array.isArray(hw.steps)) {
      const existing = sHow.find('.how-works-cards-track > .how-step-card');
      hw.steps.forEach((st, idx) => {
        const $s = existing.eq(idx);
        if (!$s.length) return;
        if (st.badge) $s.find('.how-step-badge').text(st.badge);
        if (st.title) $s.find('.how-step-title').text(st.title);
        if (st.desc) $s.find('.how-step-desc').text(st.desc);
      });
    }
  }

  // 6. Reviews Header
  if (sec.reviews) {
    const rv = sec.reviews;
    const sRev = $('#reviews-section');
    if (rv.pill) sRev.find('.pill').first().text(rv.pill);
    if (rv.title) sRev.find('h2.section-title').first().text(rv.title);
    if (rv.desc) sRev.find('p.section-desc').first().text(rv.desc);
    const platSpans = sRev.find('.platform-summary-banner .platform-rating-info').children('span');
    if (rv.platformScore) platSpans.eq(1).text(rv.platformScore);
    if (rv.platformCountText) platSpans.eq(2).text(rv.platformCountText);
  }

  // 7. Gallery
  if (sec.gallery) {
    const gl = sec.gallery;
    const sGal = $('#trekking-gallery');
    if (gl.pill) sGal.find('.pill').first().text(gl.pill);
    if (gl.title) sGal.find('h2.section-title').first().text(gl.title);
    if (gl.desc) sGal.find('p.section-desc').first().text(gl.desc);
    if (Array.isArray(gl.cards)) {
      const existing = sGal.find('.trekking-gallery-track .gallery-card');
      gl.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.imageUrl) $c.attr('style', replaceBgUrl($c.attr('style'), c.imageUrl));
        if (c.badge) $c.find('.gallery-card-badge').text(c.badge);
        if (c.title) $c.find('.gallery-card-title').text(c.title);
        if (c.desc) $c.find('.gallery-card-desc').text(c.desc);
      });
    }
  }

  // 8. Why Igloo
  if (sec.whyUs) {
    const wu = sec.whyUs;
    const sWhy = $('#trust-safety');
    if (wu.title) sWhy.find('h2.why-igloo-main-title').text(wu.title);
    if (wu.desc) sWhy.find('p.why-igloo-description').text(wu.desc);
    if (Array.isArray(wu.cards)) {
      const existing = sWhy.find('.why-igloo-card-grid > .why-igloo-card');
      wu.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.title) $c.find('.why-igloo-card-title').text(c.title);
        if (c.desc) $c.find('.why-igloo-card-desc').text(c.desc);
      });
    }
  }

  // 9. Founder Message
  if (sec.founder) {
    const fn = sec.founder;
    const sFnd = $('#founder-message');
    if (fn.pill) sFnd.find('.pill').first().text(fn.pill);
    if (fn.titleHtml) sFnd.find('h2.section-title').html(fn.titleHtml);
    if (fn.subDesc) sFnd.find('.founder-left-col p.section-desc').text(fn.subDesc);
    if (fn.avatarUrl) sFnd.find('img.founder-avatar-img').attr('src', normalizeRootMediaUrl(fn.avatarUrl));
    if (fn.name) sFnd.find('.founder-signature-text').text(fn.name);
    if (fn.role) sFnd.find('.founder-role-title').text(fn.role);
    if (fn.promiseText) sFnd.find('.founder-letter-promise em').text(fn.promiseText);
    if (fn.greeting) sFnd.find('.founder-letter-greeting').text(fn.greeting);
    const paras = sFnd.find('.founder-right-col p.founder-letter-text');
    if (fn.para1Html !== undefined) paras.eq(0).html(fn.para1Html);
    if (fn.midHeading) sFnd.find('.founder-letter-heading').text(fn.midHeading);
    if (fn.para2Html !== undefined) paras.eq(1).html(fn.para2Html);
    if (fn.closingQuote) sFnd.find('.founder-letter-closing').text(fn.closingQuote);
    if (fn.ctaLabel) sFnd.find('.founder-right-col a span').first().text(fn.ctaLabel);
    if (fn.ctaHref) sFnd.find('.founder-right-col a').first().attr('href', sanitizeHref(fn.ctaHref));
  }

  // 10. Team Specialists & Support Pill
  if (sec.team) {
    const tm = sec.team;
    const sTeam = $('#team-specialists');
    if (tm.titleHtml) sTeam.find('h2.team-title-main').html(tm.titleHtml);
    if (tm.subtitle) sTeam.find('p.team-subtitle-text').text(tm.subtitle);
    if (Array.isArray(tm.cards)) {
      const existing = sTeam.find('.team-cards-grid > .team-card');
      tm.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.imageUrl) $c.attr('style', replaceBgUrl($c.attr('style'), c.imageUrl));
        if (c.bio) $c.find('.team-card-bio').text(c.bio);
        if (c.name) $c.find('.team-name-role h4').text(c.name);
        if (c.role) $c.find('.team-name-role span').text(c.role);
        if (c.profileHref) $c.find('.team-social-links a').first().attr('href', sanitizeHref(c.profileHref));
      });
    }
    if (tm.allTeamLabel) sTeam.find('a[href="team.html"] span').first().text(tm.allTeamLabel);
    const sSup = sTeam.find('.team-support-pill-card');
    if (tm.supportAvatar) sSup.find('img.support-avatar-img').attr('src', normalizeRootMediaUrl(tm.supportAvatar));
    const supSpans = sSup.find('.support-pill-left > div:last-child span');
    if (tm.supportName) supSpans.eq(0).text(tm.supportName);
    if (tm.supportSubtitle) supSpans.eq(1).text(tm.supportSubtitle);
    if (tm.supportBtnLabel) sSup.find('.btn-support-green').text(tm.supportBtnLabel);
  }

  // 11. Resources & Newsletter
  if (sec.resources) {
    const rs = sec.resources;
    const sRes = $('#resources-section');
    if (rs.badge) sRes.find('.resources-badge-pill').text(rs.badge);
    if (rs.titleHtml) sRes.find('h2.resources-title-main').html(rs.titleHtml);
    if (rs.viewAllHref) $('#resources-view-all-btn').attr('href', sanitizeHref(rs.viewAllHref));
    if (rs.viewAllLabel) {
      const svg = $.html($('#resources-view-all-btn svg').first());
      $('#resources-view-all-btn').html(`${escapeHtml(rs.viewAllLabel)}${svg ? ` ${svg}` : ''}`);
    }
  }
  if (sec.newsletter) {
    const nw = sec.newsletter;
    const sNews = $('#newsletter-cta');
    if (nw.title) sNews.find('h2.newsletter-title').text(nw.title);
    if (nw.desc) sNews.find('p.newsletter-desc').text(nw.desc);
    if (nw.placeholder) $('#newsletter-email-input').attr('placeholder', nw.placeholder);
    if (nw.buttonLabel) sNews.find('.newsletter-btn').text(nw.buttonLabel);
    if (nw.screenImageUrl) sNews.find('img.laptop-screen-img').attr('src', normalizeRootMediaUrl(nw.screenImageUrl));
  }

  // 12. Categorized FAQs (#faq)
  if (sec.faqs) {
    const sFaq = $('#faq');
    if (sec.faqs.titlePrefix || sec.faqs.titleHighlight) {
      sFaq.find('h2.faq-title-main').html(
        `${escapeHtml(sec.faqs.titlePrefix || 'Frequently Asked')} <span>${escapeHtml(sec.faqs.titleHighlight || 'Questions')}</span>`
      );
    }
    if (sec.faqs.subtitle) sFaq.find('p.faq-subtitle-text').text(sec.faqs.subtitle);
    if (Array.isArray(sec.faqs.categories) && sec.faqs.categories.length) {
      const navHtml = sec.faqs.categories
        .map((cat, idx) => {
          const safeKey = String(cat.key || `cat-${idx + 1}`).replace(/[^a-z0-9_-]/gi, '');
          return `<button class="faq-category-btn${idx === 0 ? ' active' : ''}" data-faq-cat="${escapeHtml(safeKey)}">${escapeHtml(cat.label || safeKey)}</button>`;
        })
        .join('\n              ');
      sFaq.find('.faq-pill-nav').html(navHtml);

      const panelsHtml = sec.faqs.categories
        .map((cat, cIdx) => {
          const safeKey = String(cat.key || `cat-${cIdx + 1}`).replace(/[^a-z0-9_-]/gi, '');
          const itemsHtml = (Array.isArray(cat.items) ? cat.items : [])
            .filter((it) => it && it.question)
            .map((it, iIdx) => `
              <div class="faq-accordion-item${cIdx === 0 && iIdx === 0 ? ' active' : ''}">
                <div class="faq-accordion-header">
                  <div class="faq-header-left">
                    <div class="faq-icon-bubble">${FAQ_BUBBLE_SVG}</div>
                    <h3 class="faq-question-title">${escapeHtml(it.question)}</h3>
                  </div>
                  <span class="faq-chevron">▼</span>
                </div>
                <div class="faq-accordion-body">
                  <p>${escapeHtml(it.answer || '')}</p>
                </div>
              </div>`)
            .join('\n');
          return `
            <div id="faq-cat-${escapeHtml(safeKey)}" class="faq-category-panel${cIdx === 0 ? ' active' : ''}">
              ${itemsHtml}
            </div>`;
        })
        .join('\n');
      sFaq.find('.faq-frame-container').html(panelsHtml);
    }
  }

  // 13. Bottom CTA & Associated Logos
  if (sec.bottomCta) {
    const bc = sec.bottomCta;
    const sCta = $('section.cta-banner-section');
    if (bc.title) sCta.find('.cta-banner-title').text(bc.title);
    if (bc.desc) sCta.find('.cta-banner-desc').text(bc.desc);
    if (bc.buttonLabel) sCta.find('.btn-cta-pill-green span').first().text(bc.buttonLabel);
  }
  if (sec.associated) {
    const as = sec.associated;
    const sAssoc = $('section.associated-section');
    if (as.title) sAssoc.find('h2.associated-title').text(as.title);
    if (Array.isArray(as.logos)) {
      const existing = sAssoc.find('.associated-grid > a.associated-card');
      as.logos.forEach((lg, idx) => {
        const $a = existing.eq(idx);
        if (!$a.length) return;
        if (lg.title) $a.attr('title', lg.title);
        if (lg.href) $a.attr('href', sanitizeHref(lg.href));
        if (lg.imageUrl) $a.find('img').attr('src', normalizeRootMediaUrl(lg.imageUrl));
        if (lg.alt) $a.find('img').attr('alt', lg.alt);
      });
    }
  }

  return $.html();
}

function loadHomeDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'index.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractHomePageSections(rawHtml);
}

module.exports = {
  extractHomePageSections,
  syncHomePageDom,
  loadHomeDefaultsFromHtml
};
