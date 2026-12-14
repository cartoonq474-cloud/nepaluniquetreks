'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { sanitizeRichHtml } = require('../utils/sanitize');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const MAIN_PAGES_MANIFEST = [
  { slug: 'home', file: 'index.html', templateKey: 'home', title: 'Home Page' },
  { slug: 'about', file: 'about.html', templateKey: 'about', title: 'About Us' },
  { slug: 'contact', file: 'contact.html', templateKey: 'contact', title: 'Contact Us' },
  { slug: 'custom-plan', file: 'custom-plan.html', templateKey: 'custom-plan', title: 'Custom Trip Plan' },
  { slug: 'careers', file: 'careers.html', templateKey: 'careers', title: 'Careers' },
  { slug: 'team', file: 'team.html', templateKey: 'team', title: 'Our Team' },
  { slug: 'reviews', file: 'reviews.html', templateKey: 'reviews', title: 'Traveler Reviews' },
  { slug: 'equipment-checklist', file: 'equipment-checklist.html', templateKey: 'checklist', title: 'Equipment Checklist' },
  { slug: 'nepal-trekking-packages', file: 'nepal-trekking-packages.html', templateKey: 'catalog', title: 'Nepal Trekking Packages' },
  { slug: 'nepal-tour-packages', file: 'nepal-tour-packages.html', templateKey: 'catalog', title: 'Nepal Tour Packages' },
  { slug: 'bhutan-tour-packages', file: 'bhutan-tour-packages.html', templateKey: 'catalog', title: 'Bhutan Tour Packages' },
  { slug: 'tibet-tour-packages', file: 'tibet-tour-packages.html', templateKey: 'catalog', title: 'Tibet Tour Packages' },
  { slug: 'india-tour-packages', file: 'india-tour-packages.html', templateKey: 'catalog', title: 'India Tour Packages' },
  { slug: 'nepal-travel-guide', file: 'nepal-travel-guide.html', templateKey: 'guide', title: 'Nepal Travel Guide' },
  { slug: 'nepal-visa', file: 'nepal-visa.html', templateKey: 'guide', title: 'Nepal Visa Guide' },
  { slug: 'travel-insurance', file: 'travel-insurance.html', templateKey: 'guide', title: 'Travel Insurance' },
  { slug: 'recommended-medical-kit', file: 'recommended-medical-kit.html', templateKey: 'guide', title: 'Recommended Medical Kit' },
  { slug: 'blogs', file: 'blogs.html', templateKey: 'blog-index', title: 'Blogs Directory' },
  { slug: 'legal', file: 'legal/index.html', templateKey: 'legal', title: 'Legal Documents & Licenses' },
  { slug: 'privacy-policy', file: 'privacy-policy.html', templateKey: 'legal', title: 'Privacy Policy' },
  { slug: 'terms-and-conditions', file: 'terms-and-conditions.html', templateKey: 'legal', title: 'Terms & Conditions' },
  { slug: 'trekking-regions-nepal', file: 'trekking-regions-nepal/index.html', templateKey: 'regions-hub', title: 'Trekking Regions Hub' },
  { slug: 'peak-climbing-nepal', file: 'peak-climbing-nepal/index.html', templateKey: 'collection-hub', title: 'Peak Climbing Nepal' },
  { slug: 'restricted-area-treks-nepal', file: 'restricted-area-treks-nepal/index.html', templateKey: 'collection-hub', title: 'Restricted Area Treks' }
];

const MANIFEST_BY_SLUG = new Map(MAIN_PAGES_MANIFEST.map((p) => [p.slug, p]));

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const NON_PROSE_CONTAINER_SELECTOR = [
  'details',
  '.faq-item',
  '.faq-accordion-item',
  '.faq-reference-item',
  '.trek-faq-item',
  '.tour-faq-item',
  '.footer-cta-content',
  'nav',
  '#nut-chatbot-window'
].join(', ');

const SECTION_HEADER_WRAPPER_SELECTOR = [
  '.section-header-block',
  '.section-header',
  '.how-works-header',
  '.home-reviews-heading',
  '.home-specialists-heading',
  '.res-blogs-header-text',
  '.faq-reference-heading',
  'header',
  '.about-hero-section',
  '.about-cta-section'
].join(', ');

const CARD_SELECTOR = [
  'article',
  '.about-hero-stat-card',
  '.timeline-node',
  '.op-chain-card',
  '.pillar-bento-card',
  '.day-life-card',
  '.guide-preview-card',
  '.accred-card',
  '.region-hub-link',
  '.office-info-item',
  '.why-choose-card',
  '.why-pillar-card',
  '.pillar-card',
  '.step-card',
  '.milestone-card',
  '.dest-package-card',
  '.act-package-card',
  '.act-trust-item',
  '.exotic-trek-card',
  '.peak-package-card',
  '.destination-country-card',
  '.how-step-card',
  '.customer-card',
  '.platform-single-card',
  '.csr-impact-item',
  '.home-specialist-card',
  '.company-profile-service-card',
  '.company-profile-trust-item',
  '.res-blog-hero-card',
  '.res-blog-stack-card',
  '.team-card',
  '.trust-stat-box',
  '.guide-profile-card',
  '.standard-card',
  '.porter-pillar-card',
  '.day-timeline-card',
  '.accreditation-logo-item',
  '.job-card',
  '.careers-stat-card',
  '.careers-value-card',
  '.roadmap-step-card',
  '.benefit-card',
  '.charter-highlight-box',
  '.review-card-standalone',
  '.guide-leaderboard-card',
  '.contact-channel-card',
  '.contact-sidebar-widget',
  '.map-direction-step',
  '.about-value-card',
  '.safety-step-card',
  '.excellence-card',
  '.resource-card',
  '.legal-doc-card',
  '.legal-affil-card',
  '.legal-pillar-card',
  '.legal-office-row',
  '.bento-guide-card',
  '.permit-card',
  '.flight-step-card',
  '.ams-rule-item',
  '.etiquette-item',
  '.guide-callout',
  '.guide-metric-box',
  '.layer-card',
  '.baggage-card',
  '.checklist-group',
  '.thamel-tip-card',
  '.season-card',
  '.visa-stat-item',
  '.visa-method-card',
  '.visa-timeline-card',
  '.visa-info-card',
  '.insurance-compare-col',
  '.insurance-pillar-card',
  '.insurance-provider-card',
  '.insurance-hospital-card',
  '.insurance-timeline-item',
  '.med-card',
  '.triage-card',
  '.kit-column-card',
  '.thamel-pharmacy-card',
  '.trek-catalog-card',
  '.why-book-card',
  '.tour-stat-item',
  '.tour-card',
  '.tour-value-card',
  '.tour-dest-card',
  '.tour-season-card',
  '.tour-tip-card',
  '.blog-card',
  '.blog-team-card',
  '.templated-region-card',
  '.region-tool-card',
  '.category-filter-card',
  '.experience-card'
].join(', ');

function resolveEntityHtmlPath(entityType, slug, pkgType = 'TREK') {
  const cleanSlug = String(slug || '').replace(/^\/+|\/+$/g, '');
  if (!cleanSlug) return null;

  if (entityType === 'Page') {
    const manifestEntry = MANIFEST_BY_SLUG.get(cleanSlug);
    if (manifestEntry) {
      const p = path.join(ROOT_DIR, manifestEntry.file);
      if (fs.existsSync(p)) return p;
    }
    const candidates = [
      cleanSlug === 'home' ? path.join(ROOT_DIR, 'index.html') : path.join(ROOT_DIR, `${cleanSlug}.html`),
      path.join(ROOT_DIR, cleanSlug, 'index.html')
    ];
    return candidates.find((p) => fs.existsSync(p)) || null;
  }

  if (entityType === 'Destination') {
    const p = path.join(ROOT_DIR, cleanSlug, 'index.html');
    return fs.existsSync(p) ? p : null;
  }

  if (entityType === 'Package') {
    const folder = pkgType === 'TOUR' ? 'tour' : 'trek';
    const primary = path.join(ROOT_DIR, folder, cleanSlug, 'index.html');
    if (fs.existsSync(primary)) return primary;
    const alt = path.join(ROOT_DIR, folder === 'tour' ? 'trek' : 'tour', cleanSlug, 'index.html');
    return fs.existsSync(alt) ? alt : null;
  }

  if (entityType === 'BlogPost') {
    const p = path.join(ROOT_DIR, 'blog', cleanSlug, 'index.html');
    return fs.existsSync(p) ? p : null;
  }

  return null;
}

function resolveLiveUrl(entityType, slug, pkgType = 'TREK') {
  const cleanSlug = String(slug || '').replace(/^\/+|\/+$/g, '');
  if (entityType === 'Page') {
    if (cleanSlug === 'home') return '/';
    const manifestEntry = MANIFEST_BY_SLUG.get(cleanSlug);
    if (manifestEntry) {
      return manifestEntry.file.endsWith('/index.html')
        ? `/${cleanSlug}/`
        : `/${manifestEntry.file}`;
    }
    return fs.existsSync(path.join(ROOT_DIR, `${cleanSlug}.html`)) ? `/${cleanSlug}.html` : `/${cleanSlug}/`;
  }
  if (entityType === 'Destination') return `/${cleanSlug}/`;
  if (entityType === 'Package') return `/${pkgType === 'TOUR' ? 'tour' : 'trek'}/${cleanSlug}/`;
  if (entityType === 'BlogPost') return `/blog/${cleanSlug}/`;
  return '/';
}

function collectSectionNodes($) {
  const nodes = [];
  const seenEls = new Set();

  const pushEl = (el) => {
    if (!el || seenEls.has(el)) return;
    const $el = $(el);
    const id = $el.attr('id') || '';
    if (id === 'nut-chatbot-window' || $el.hasClass('modal-overlay') || $el.hasClass('nut-chatbot')) return;
    seenEls.add(el);
    nodes.push(el);
  };

  const hasDetailSections = $('.trek-detail-section').length > 0;

  $('section, main > .privacy-card, main > .terms-card').each((_i, el) => {
    const $el = $(el);
    const id = $el.attr('id') || '';
    if (id === 'nut-chatbot-window' || $el.closest('#nut-chatbot-root').length > 0) return;
    if ($el.closest('footer').length > 0 || $el.closest('header').length > 0) return;

    // On trek/tour detail pages or multi-section guide wrappers, skip outer layout wrapper <section>
    const nestedSectionCount = $el.find('section').filter((_j, ns) => $(ns).attr('id') !== 'nut-chatbot-window').length;
    const isBlogMainSection = $el.hasClass('blog-post-main-section');
    const isBlogShareCard = $el.hasClass('blog-share-card');
    if (el.tagName === 'section' && !$el.hasClass('trek-detail-section') && !isBlogMainSection && (nestedSectionCount >= 2 || $el.find('.trek-detail-section').length > 0)) {
      return;
    }

    // Include top-level sections, .trek-detail-section, blog inner sections, or depth-1 sections with an explicit id (e.g. #seasons, #ams, #faqs)
    const parentSecs = $el.parents('section').length;
    if (el.tagName === 'section' && parentSecs > 0 && !$el.hasClass('trek-detail-section') && !isBlogShareCard && !(parentSecs === 1 && id)) {
      return;
    }

    pushEl(el);
  });

  // Assign deterministic unique keys
  const usedKeys = new Set();
  return nodes.map((el, idx) => {
    const $el = $(el);
    const rawId = ($el.attr('id') || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
    let key = rawId || `sec-${idx + 1}`;
    if (usedKeys.has(key)) {
      key = `${key}-${idx + 1}`;
    }
    usedKeys.add(key);
    return { el, key, index: idx, domId: $el.attr('id') || '' };
  });
}

function hasAncestorWithin($el, $scope, selector) {
  if (!$el || !$el.length || !$scope || !$scope.length) return false;
  return $el.parentsUntil($scope).filter(selector).length > 0;
}

function hasCardAncestorWithin($el, $scope, cardElSet) {
  if (!$el || !$el.length || !$scope || !$scope.length || !cardElSet || !cardElSet.size) return false;
  return $el.parentsUntil($scope).toArray().some((p) => cardElSet.has(p));
}

function isInNonProse($el, $sec, cardElSet) {
  if (hasCardAncestorWithin($el, $sec, cardElSet)) return true;
  return hasAncestorWithin($el, $sec, NON_PROSE_CONTAINER_SELECTOR);
}

function getEyebrowEl($, $sec, cardElSet) {
  return $sec
    .find('.eyebrow, [class*="eyebrow"], [class*="kicker"], .section-tag, .section-pill, .founder-lead-pill, .hero-pill-highlight, .about-hero-badge, .contact-hero-badge, .blog-hero-eyebrow, .guide-hero-badge, .careers-hero-badge, .company-profile-cursive-tag, [class*="hero-badge"], [class*="section-badge"]')
    .filter((_i, el) => {
      const $el = $(el);
      if ($el.find('h1, h2').length > 0) return false;
      if (hasAncestorWithin($el, $sec, 'h1, h2')) return false;
      return !isInNonProse($el, $sec, cardElSet);
    })
    .first();
}

function getHeadingEl($, $sec) {
  const $h = $sec.find('h1, h2').first();
  if ($h.length) return $h;
  return $sec.find('.accreditations-heading, .section-title').first();
}

function getHeadingAccentInfo($, $heading) {
  if (!$heading || !$heading.length) {
    return { hasAccent: false, accentText: '', accentClass: '', hasBrBefore: false };
  }
  const headingText = cleanText($heading.text());
  const $span = $heading.find('span.brand-accent, span.highlight, span').last();
  if (!$span.length) {
    return { hasAccent: false, accentText: '', accentClass: '', hasBrBefore: false };
  }
  const accentText = cleanText($span.text());
  if (!accentText || accentText === headingText) {
    return { hasAccent: false, accentText: '', accentClass: '', hasBrBefore: false };
  }
  return {
    hasAccent: true,
    accentText,
    accentClass: $span.attr('class') || '',
    hasBrBefore: /<br\s*\/?>\s*<span/i.test($heading.html() || '')
  };
}

function getSubHeadingEls($, $sec, cardElSet) {
  return $sec
    .find('h3, h4')
    .filter((_i, el) => {
      const $el = $(el);
      if (hasAncestorWithin($el, $sec, 'h1, h2')) return false;
      if ($el.closest('.founder-spotlight-frame').length > 0 && hasAncestorWithin($el, $sec, '.founder-spotlight-frame')) return false;
      if (isInNonProse($el, $sec, cardElSet)) return false;
      return cleanText($el.text()).length > 0;
    })
    .slice(0, 40);
}

function getSubSectionHeadingEl($, $sec, cardElSet) {
  return getSubHeadingEls($, $sec, cardElSet)
    .filter((_i, el) => el.tagName === 'h3')
    .first();
}

function getQuoteEl($, $sec) {
  return $sec.find('.founder-quote-banner, .founder-quote-box').first();
}

function getFounderBadgeEl($, $sec) {
  return $sec.find('.founder-badge-chip').first();
}

function isHeroSubheading($p) {
  return $p && $p.length > 0 && $p.attr('id') === 'hero-subheading-p' && $p.children('span').length > 0;
}

function extractSubheadingText($p) {
  if (!$p || !$p.length) return '';
  if (isHeroSubheading($p)) {
    return cleanText($p.children('span').first().text());
  }
  return cleanText($p.text());
}

function getSubheadingEl($, $sec, cardElSet) {
  const candidates = $sec.find('p').filter((_i, el) => {
    const $p = $(el);
    if (isInNonProse($p, $sec, cardElSet)) return false;
    if (cardElSet && cardElSet.has(el)) return false;
    const t = extractSubheadingText($p);
    return t.length >= 6;
  });
  if (!candidates.length) return $();
  const $first = candidates.first();
  if ($first.attr('id') === 'hero-subheading-p') return $first;
  // Narrative blocks with multiple sibling <p> (e.g. .founder-narrative) are body paragraphs, not section subtitles.
  if (
    $first.closest('.founder-narrative, .founder-dedicated-letter-col, .founder-story-p, .blog-article-prose').length > 0 ||
    ($first.parent().children('p').length > 1 && $first.closest(SECTION_HEADER_WRAPPER_SELECTOR).length === 0)
  ) {
    return $();
  }
  return $first;
}

function getBodyParagraphEls($, $sec, cardElSet) {
  const $sub = getSubheadingEl($, $sec, cardElSet);
  const subNode = $sub.length ? $sub[0] : null;
  return $sec
    .find('p')
    .filter((_i, el) => {
      if (subNode && el === subNode) return false;
      const $p = $(el);
      if (cardElSet && cardElSet.has(el)) return false;
      if (isInNonProse($p, $sec, cardElSet)) return false;
      return cleanText($p.text()).length >= 2;
    })
    .slice(0, 80);
}

function getCtaEls($, $sec, cardElSet) {
  return $sec
    .find('a.btn, a[class*="btn"], a[class*="cta"], a[class*="primary"], a[class*="secondary"], a.view-all-link, a[class*="view-all"], button[class*="cta"], button.open-inquiry-btn, .hero-actions a, .company-profile-actions a, .about-cta-actions a, .footer-cta-actions a, .why-cta-banner a')
    .filter((_i, el) => {
      const $el = $(el);
      if ($el.attr('id') === 'hero-learn-more-btn') return false;
      if (cardElSet && cardElSet.has(el)) return false;
      if (isInNonProse($el, $sec, cardElSet)) return false;
      return cleanText($el.text()).length > 0;
    })
    .slice(0, 24);
}

function extractCtaLabel($, $c) {
  const $spans = $c.children('span');
  if ($spans.length === 2 && /^[↗→←↓↑\u2190-\u2199]$/.test(cleanText($spans.eq(1).text()))) {
    return cleanText($spans.eq(0).text());
  }
  if ($c.find('svg').length > 0 && $spans.length === 1) {
    return cleanText($spans.first().text());
  }
  return cleanText($c.text());
}

function getImageEls($, $sec) {
  return $sec.find('img').slice(0, 150);
}

function getFaqCategories($, $sec) {
  const cats = [];
  $sec.find('.faq-reference-tabs [data-faq-filter]').each((_i, btn) => {
    const key = ($(btn).attr('data-faq-filter') || '').trim();
    const label = cleanText($(btn).text());
    if (key && key !== 'all' && label) {
      cats.push({ key, label });
    }
  });
  return cats;
}

function extractFaqQuestionText($, $q) {
  if (!$q || !$q.length) return '';
  const $clone = $q.clone();
  $clone.find('.faq-reference-chevron, .faq-chevron, .faq-reference-icon, .blog-faq-num, .blog-faq-icon, svg').remove();
  return cleanText($clone.text());
}

function getFaqItems($, $sec) {
  const items = [];
  const faqNodes = $sec.find('details, .faq-accordion-item, .trek-faq-item, .tour-faq-item');
  faqNodes.slice(0, 30).each((idx, node) => {
    const $node = $(node);
    const category = ($node.attr('data-faq-cat') || '').trim();
    if (node.tagName === 'details') {
      const $sum = $node.find('summary').first();
      const $ans = $node.children().not('summary').first();
      items.push({
        index: idx,
        node,
        $q: $sum,
        $a: $ans,
        category,
        question: extractFaqQuestionText($, $sum),
        answer: cleanText($ans.text())
      });
    } else {
      const $q = $node.find('.faq-question, .faq-accordion-header, button, h3, h4').first();
      const $a = $node.find('.faq-answer, .faq-accordion-body, p').first();
      items.push({
        index: idx,
        node,
        $q,
        $a,
        category,
        question: extractFaqQuestionText($, $q),
        answer: cleanText($a.text())
      });
    }
  });
  return items;
}

function extractMultilineText($, $el) {
  if (!$el || !$el.length) return '';
  const html = ($el.html() || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n');
  const $tmp = cheerio.load(`<div>${html}</div>`, { decodeEntities: false })('div');
  return $tmp
    .text()
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function formatOfficeDetailHtml(rawText) {
  const lines = String(rawText || '').split('\n').map((l) => l.trim()).filter(Boolean);
  return lines
    .map((line) => {
      let out = escapeHtml(line);
      out = out.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, (m) => `<a href="mailto:${m}">${m}</a>`);
      out = out.replace(/(\+\d[\d\s-]{6,}\d)/g, (m) => `<a href="tel:${m.replace(/[\s-]+/g, '')}">${m}</a>`);
      return out;
    })
    .join('<br>\n              ');
}

function getCardItems($, $sec, $secImgs = null) {
  const items = [];
  const allImgs = $secImgs ? $secImgs.toArray() : $sec.find('img').toArray();
  const parentSet = new Set();
  let uniformAddable = true;

  $sec
    .find(CARD_SELECTOR)
    .filter((_i, el) => {
      const $el = $(el);
      if (hasAncestorWithin($el, $sec, CARD_SELECTOR)) return false;
      if (el.tagName === 'article' && $el.hasClass('blog-article-prose')) return false;
      return true;
    })
    .slice(0, 150)
    .each((idx, el) => {
      const $c = $(el);
      let $badge = $();
      let $subtitle = $();
      let $title = $();
      let $body = $();
      let $meta = $();
      let $link = $();
      let $img = $();
      let $bulletsList = $();
      let bullets = [];
      let isMultilineBody = false;
      let groupLabel = '';

      if ($c.hasClass('about-hero-stat-card')) {
        $title = $c.find('.about-hero-stat-val').first();
        $subtitle = $c.find('.about-hero-stat-lbl').first();
        $body = $c.find('.about-hero-stat-sub').first();
        groupLabel = 'Hero Metric';
        uniformAddable = false;
      } else if ($c.hasClass('trust-stat-box') || $c.hasClass('careers-stat-card') || $c.hasClass('guide-metric-box') || $c.hasClass('visa-stat-item') || $c.hasClass('tour-stat-item')) {
        $title = $c.find('.trust-stat-number, .careers-stat-value, .metric-val, .visa-stat-num, .tour-stat-num, strong, h3, h4').first();
        $subtitle = $c.find('.trust-stat-label, .careers-stat-label, .metric-lbl, .visa-stat-lbl, .tour-stat-lbl, span, p').filter((_i, s) => s !== $title[0]).first();
        groupLabel = 'Metric';
      } else if ($c.hasClass('timeline-node')) {
        $badge = $c.find('.timeline-year-tag').first();
        $title = $c.find('.timeline-box-title').first();
        $body = $c.find('.timeline-box-desc').first();
        groupLabel = 'Timeline Milestone';
      } else if ($c.hasClass('op-chain-card')) {
        $badge = $c.find('.op-chain-step-badge').first();
        $title = $c.find('.op-chain-title').first();
        $body = $c.find('.op-chain-desc').first();
        groupLabel = 'Safety Step';
      } else if ($c.hasClass('pillar-bento-card')) {
        $title = $c.find('.pillar-title').first();
        $body = $c.find('.pillar-desc').first();
        $bulletsList = $c.find('.pillar-checklist').first();
        $bulletsList.find('.pillar-checklist-item').each((_bIdx, li) => {
          const $li = $(li);
          const $textSpan = $li.children('span').not('.pillar-check-icon').first();
          const txt = cleanText(($textSpan.length ? $textSpan : $li).text());
          if (txt) bullets.push(txt);
        });
        groupLabel = 'Core Pillar';
        uniformAddable = false;
      } else if ($c.hasClass('day-life-card')) {
        $badge = $c.find('.day-life-time').first();
        $subtitle = $c.find('.day-life-period').first();
        $title = $c.find('.day-life-title').first();
        $body = $c.find('.day-life-text').first();
        groupLabel = 'Trail Schedule';
      } else if ($c.hasClass('guide-preview-card')) {
        $badge = $c.find('.guide-preview-tag').first();
        $title = $c.find('.guide-preview-name').first();
        $subtitle = $c.find('.guide-preview-role').first();
        $body = $c.find('.guide-preview-desc').first();
        $meta = $c.find('.guide-preview-stats').first();
        $img = $c.find('img').first();
        groupLabel = 'Guide Profile';
      } else if ($c.hasClass('accred-card')) {
        $title = $c.find('.accred-title').first();
        $subtitle = $c.find('.accred-reg').first();
        $body = $c.find('.accred-desc').first();
        $img = $c.find('img').first();
        groupLabel = $body.length ? 'Official Accreditation' : 'Verified Document';
        uniformAddable = false;
      } else if ($c.hasClass('region-hub-link')) {
        $title = $c.children('span').not('.region-hub-icon, .region-hub-arrow').first();
        $link = $c;
        groupLabel = 'Region Link';
      } else if ($c.hasClass('office-info-item')) {
        $title = $c.find('.office-info-title').first();
        $body = $c.find('.office-info-detail').first();
        isMultilineBody = true;
        groupLabel = 'Office Contact';
        uniformAddable = false;
      } else {
        $title = $c.find('h3, h4, h5, .milestone-title, .dest-card-title, [class*="-title"], [class*="-name"], strong').first();
        $badge = $c.find('[class*="-badge"], [class*="-tag"], [class*="-pill"], [class*="-step"], [class*="-year"], [class*="-time"], [class*="-num"], [class*="-rating"]')
          .filter((_i, b) => b !== $title[0] && $(b).find('h1,h2,h3,h4').length === 0)
          .first();
        $subtitle = $c.find('[class*="-role"], [class*="-subtitle"], [class*="-sub"], [class*="-label"], [class*="-lbl"], [class*="-period"], [class*="-location"], small')
          .filter((_i, s) => s !== $title[0] && s !== $badge[0] && $(s).closest($title).length === 0)
          .first();
        $body = $c.find('p, .dest-hover-summary, [class*="-desc"], [class*="-summary"], [class*="-excerpt"]')
          .filter((_i, b) => b !== $title[0] && b !== $subtitle[0] && b !== $badge[0])
          .first();
        if (!$body.length && $title.length && $title.is('strong')) {
          $body = $c.find('span').filter((_i, s) => s !== $title[0] && s !== $subtitle[0] && s !== $badge[0] && cleanText($(s).text()).length > 0 && $(s).find('svg').length === 0).first();
        }
        $meta = $c.find('[class*="-meta"], [class*="-stats"], [class*="-price"], [class*="-duration"]')
          .filter((_i, m) => m !== $title[0] && m !== $body[0] && m !== $subtitle[0] && m !== $badge[0])
          .first();
        $bulletsList = $c.find('ul, ol').first();
        if ($bulletsList.length) {
          $bulletsList.children('li').each((_bIdx, li) => {
            const txt = cleanText($(li).text());
            if (txt) bullets.push(txt);
          });
        }
        $link = $c.is('a') ? $c : $c.find('a').first();
        $img = $c.find('img').first();
        uniformAddable = false;
      }

      if (!$title.length && !$body.length && !$img.length && !$subtitle.length && !$badge.length && !bullets.length) return;
      if (el.parentNode) parentSet.add(el.parentNode);

      const imageIndex = $img.length ? allImgs.indexOf($img[0]) : -1;
      items.push({
        index: items.length,
        el,
        $badge,
        $subtitle,
        $title,
        $body,
        $meta,
        $link,
        $img,
        $bulletsList,
        isMultilineBody,
        groupLabel,
        badge: $badge.length ? cleanText($badge.text()) : '',
        hasBadge: $badge.length > 0,
        subtitle: $subtitle.length ? cleanText($subtitle.text()) : '',
        hasSubtitle: $subtitle.length > 0,
        title: $title.length ? cleanText($title.text()) : '',
        hasTitle: $title.length > 0,
        body: isMultilineBody ? extractMultilineText($, $body) : ($body.length ? cleanText($body.text()) : ''),
        hasBody: $body.length > 0,
        meta: $meta.length ? cleanText($meta.text()) : '',
        hasMeta: $meta.length > 0,
        bullets,
        hasBullets: $bulletsList.length > 0,
        href: $link.length ? ($link.attr('href') || '') : '',
        hasHref: $link.length > 0,
        imageSrc: $img.length ? ($img.attr('src') || '') : '',
        imageAlt: $img.length ? ($img.attr('alt') || '') : '',
        hasImage: $img.length > 0,
        imageIndex
      });
    });

  items.canAddRemove = Boolean(uniformAddable && items.length > 0 && parentSet.size === 1);
  return items;
}

function getStandaloneListEls($, $sec, cardElSet) {
  return $sec
    .find('ul, ol')
    .filter((_i, el) => {
      const $el = $(el);
      if (isInNonProse($el, $sec, cardElSet)) return false;
      if (hasAncestorWithin($el, $sec, 'ul, ol')) return false;
      if ($el.hasClass('nav-menu') || String($el.attr('role') || '').includes('tablist')) return false;
      return $el.children('li').length > 0;
    })
    .slice(0, 20);
}

function getTableEls($, $sec, cardElSet) {
  return $sec
    .find('table')
    .filter((_i, el) => !isInNonProse($(el), $sec, cardElSet))
    .slice(0, 10);
}

function setListItemText($, $li, nextText) {
  const $children = $li.children('span');
  if ($children.length >= 2 && $children.first().find('svg').length > 0) {
    $children.not(':has(svg)').last().text(nextText);
    return;
  }
  const $nonIconSpan = $children.not('[class*="icon"], [class*="dot"], [class*="num"]').last();
  if ($children.length && $nonIconSpan.length && cleanText($li.clone().children().remove().end().text()) === '') {
    $nonIconSpan.text(nextText);
    return;
  }
  $li.text(nextText);
}

function extractSectionsFromHtml(rawHtml, savedOverrides = {}) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const nodes = collectSectionNodes($);

  return nodes.map(({ el, key, index, domId }) => {
    const $sec = $(el);
    const ov = savedOverrides && typeof savedOverrides === 'object' ? (savedOverrides[key] || {}) : {};

    const $imgs = getImageEls($, $sec);
    const cards = getCardItems($, $sec, $imgs);
    const cardElSet = new Set(cards.map((c) => c.el));

    const $eyebrow = getEyebrowEl($, $sec, cardElSet);
    const $heading = getHeadingEl($, $sec);
    const headingAccentInfo = getHeadingAccentInfo($, $heading);
    const $subHeadings = getSubHeadingEls($, $sec, cardElSet);
    const $subSectionHeading = getSubSectionHeadingEl($, $sec, cardElSet);
    const $quote = getQuoteEl($, $sec);
    const $founderBadge = getFounderBadgeEl($, $sec);
    const $sub = getSubheadingEl($, $sec, cardElSet);
    const $paras = getBodyParagraphEls($, $sec, cardElSet);
    const $ctas = getCtaEls($, $sec, cardElSet);
    const faqs = getFaqItems($, $sec);
    const faqCategories = getFaqCategories($, $sec);
    const $lists = getStandaloneListEls($, $sec, cardElSet);
    const $tables = getTableEls($, $sec, cardElSet);

    const headingText = cleanText($heading.text());
    const label = headingText || ($sec.attr('aria-label') || '') || `Section ${index + 1}`;
    const styleStr = String($sec.attr('style') || '');
    const isDomHidden = $sec.attr('data-cms-hidden') === 'true' || /display\s*:\s*none/i.test(styleStr);

    const subHeadings = [];
    $subHeadings.each((shIdx, shEl) => {
      subHeadings.push({
        index: shIdx,
        tag: shEl.tagName,
        text: (Array.isArray(ov.subHeadings) && ov.subHeadings[shIdx] !== undefined)
          ? ov.subHeadings[shIdx]
          : cleanText($(shEl).text())
      });
    });

    const paragraphs = [];
    $paras.each((pIdx, pEl) => {
      paragraphs.push({
        index: pIdx,
        text: (Array.isArray(ov.paragraphs) && ov.paragraphs[pIdx] !== undefined)
          ? ov.paragraphs[pIdx]
          : cleanText($(pEl).text())
      });
    });

    const lists = [];
    $lists.each((lIdx, lEl) => {
      const $l = $(lEl);
      const ovList = Array.isArray(ov.lists) && ov.lists[lIdx] ? ov.lists[lIdx] : null;
      const domItems = $l.children('li').map((_liIdx, li) => cleanText($(li).text())).get();
      lists.push({
        index: lIdx,
        tag: lEl.tagName,
        items: ovList && Array.isArray(ovList.items) ? ovList.items : domItems
      });
    });

    const tables = [];
    $tables.each((tIdx, tEl) => {
      const $t = $(tEl);
      const ovTbl = Array.isArray(ov.tables) && ov.tables[tIdx] ? ov.tables[tIdx] : null;
      const domHeaders = $t.find('thead th').map((_hIdx, th) => cleanText($(th).text())).get();
      const domRows = [];
      const $bodyRows = $t.find('tbody tr').length ? $t.find('tbody tr') : $t.find('tr').slice(domHeaders.length ? 0 : 1);
      $bodyRows.each((_rIdx, tr) => {
        const cells = $(tr).children('td, th').map((_cIdx, cell) => cleanText($(cell).text())).get();
        if (cells.length) domRows.push(cells);
      });
      tables.push({
        index: tIdx,
        headers: ovTbl && Array.isArray(ovTbl.headers) ? ovTbl.headers : domHeaders,
        rows: ovTbl && Array.isArray(ovTbl.rows) ? ovTbl.rows : domRows
      });
    });

    const ctas = [];
    $ctas.each((cIdx, cEl) => {
      const $c = $(cEl);
      const ovCta = Array.isArray(ov.ctas) && ov.ctas[cIdx] ? ov.ctas[cIdx] : null;
      const isButton = cEl.tagName === 'button';
      const hasInquiryTitle = isButton && $c.attr('data-trek-title') !== undefined;
      ctas.push({
        index: cIdx,
        isButton,
        hasInquiryTitle,
        text: ovCta && ovCta.text !== undefined ? ovCta.text : extractCtaLabel($, $c),
        href: ovCta && ovCta.href !== undefined ? ovCta.href : ($c.is('a') ? ($c.attr('href') || '') : ''),
        inquiryTitle: ovCta && ovCta.inquiryTitle !== undefined ? ovCta.inquiryTitle : ($c.attr('data-trek-title') || '')
      });
    });

    const images = [];
    $imgs.each((iIdx, iEl) => {
      const $im = $(iEl);
      const ovImg = Array.isArray(ov.images) && ov.images[iIdx] ? ov.images[iIdx] : null;
      images.push({
        index: iIdx,
        src: ovImg && ovImg.src !== undefined ? ovImg.src : ($im.attr('src') || $im.attr('data-src') || ''),
        alt: ovImg && ovImg.alt !== undefined ? ovImg.alt : ($im.attr('alt') || '')
      });
    });

    const faqCount = Array.isArray(ov.faqs) ? ov.faqs.length : faqs.length;
    const mergedFaqs = [];
    for (let fIdx = 0; fIdx < faqCount; fIdx += 1) {
      const f = faqs[fIdx] || {};
      const ovFaq = Array.isArray(ov.faqs) && ov.faqs[fIdx] ? ov.faqs[fIdx] : null;
      mergedFaqs.push({
        index: fIdx,
        category: ovFaq && ovFaq.category !== undefined ? ovFaq.category : (f.category || ''),
        question: ovFaq && ovFaq.question !== undefined ? ovFaq.question : (f.question || ''),
        answer: ovFaq && ovFaq.answer !== undefined ? ovFaq.answer : (f.answer || '')
      });
    }

    const cardCount = Array.isArray(ov.cards) && cards.canAddRemove ? ov.cards.length : cards.length;
    const baseTemplateCard = cards[0] || {};
    const mergedCards = [];
    for (let cIdx = 0; cIdx < cardCount; cIdx += 1) {
      const c = cards[cIdx] || baseTemplateCard;
      const isExtraOverrideCard = !cards[cIdx];
      const ovCard = Array.isArray(ov.cards) && ov.cards[cIdx] ? ov.cards[cIdx] : null;
      mergedCards.push({
        index: cIdx,
        groupLabel: c.groupLabel || '',
        isMultilineBody: Boolean(c.isMultilineBody),
        hasTitle: c.hasTitle !== false,
        hasBadge: Boolean(c.hasBadge),
        hasSubtitle: Boolean(c.hasSubtitle),
        hasBody: Boolean(c.hasBody),
        hasMeta: Boolean(c.hasMeta),
        hasBullets: Boolean(c.hasBullets),
        hasHref: Boolean(c.hasHref),
        hasImage: Boolean(c.hasImage),
        imageIndex: isExtraOverrideCard ? -1 : (c.imageIndex ?? -1),
        badge: ovCard && ovCard.badge !== undefined ? ovCard.badge : (isExtraOverrideCard ? '' : (c.badge || '')),
        subtitle: ovCard && ovCard.subtitle !== undefined ? ovCard.subtitle : (isExtraOverrideCard ? '' : (c.subtitle || '')),
        title: ovCard && ovCard.title !== undefined ? ovCard.title : (isExtraOverrideCard ? '' : (c.title || '')),
        body: ovCard && ovCard.body !== undefined ? ovCard.body : (isExtraOverrideCard ? '' : (c.body || '')),
        meta: ovCard && ovCard.meta !== undefined ? ovCard.meta : (isExtraOverrideCard ? '' : (c.meta || '')),
        bullets: ovCard && Array.isArray(ovCard.bullets) ? ovCard.bullets : (isExtraOverrideCard ? [] : (c.bullets || [])),
        href: ovCard && ovCard.href !== undefined ? ovCard.href : (isExtraOverrideCard ? '' : (c.href || '')),
        imageSrc: ovCard && ovCard.imageSrc !== undefined ? ovCard.imageSrc : (isExtraOverrideCard ? '' : (c.imageSrc || '')),
        imageAlt: ovCard && ovCard.imageAlt !== undefined ? ovCard.imageAlt : (isExtraOverrideCard ? '' : (c.imageAlt || ''))
      });
    }

    const founderBadge = $founderBadge.length
      ? {
          name: (ov.founderBadge && ov.founderBadge.name !== undefined)
            ? ov.founderBadge.name
            : cleanText($founderBadge.find('.founder-badge-name').text()),
          title: (ov.founderBadge && ov.founderBadge.title !== undefined)
            ? ov.founderBadge.title
            : cleanText($founderBadge.find('.founder-badge-title').text()),
          meta: (ov.founderBadge && ov.founderBadge.meta !== undefined)
            ? ov.founderBadge.meta
            : cleanText($founderBadge.find('.founder-badge-meta').text())
        }
      : null;

    return {
      key,
      index,
      tag: el.tagName,
      domId,
      label: label.slice(0, 90),
      hasOverride: Boolean(savedOverrides && savedOverrides[key] && Object.keys(savedOverrides[key]).length > 0),
      hidden: ov.hidden !== undefined ? Boolean(ov.hidden) : isDomHidden,
      eyebrow: ov.eyebrow !== undefined ? ov.eyebrow : cleanText($eyebrow.text()),
      hasEyebrow: $eyebrow.length > 0,
      heading: ov.heading !== undefined ? ov.heading : headingText,
      headingTag: $heading.length ? $heading[0].tagName : null,
      hasHeading: $heading.length > 0,
      hasHeadingAccent: headingAccentInfo.hasAccent,
      headingAccent: ov.headingAccent !== undefined ? ov.headingAccent : headingAccentInfo.accentText,
      subSectionHeading: ov.subSectionHeading !== undefined ? ov.subSectionHeading : cleanText($subSectionHeading.text()),
      hasSubSectionHeading: $subSectionHeading.length > 0,
      subHeadings,
      subheading: ov.subheading !== undefined ? ov.subheading : extractSubheadingText($sub),
      hasSubheading: $sub.length > 0,
      hasQuote: $quote.length > 0,
      quote: ov.quote !== undefined ? ov.quote : cleanText($quote.text()).replace(/^[""\u201C]|[""\u201D]$/g, ''),
      founderBadge,
      paragraphs,
      lists,
      tables,
      ctas,
      images,
      faqs: mergedFaqs,
      faqCategories,
      canAddFaqs: faqs.length > 0,
      cards: mergedCards,
      canAddCards: cards.canAddRemove,
      customHtml: ov.customHtml || '',
      currentInnerHtml: ($sec.html() || '').trim()
    };
  });
}

function setNodeTextPreservingInner($node, newText) {
  if (!$node || !$node.length) return;
  const textStr = String(newText ?? '');
  if (cleanText($node.text()) === cleanText(textStr)) return;
  $node.text(textStr);
}

function applyHeadingWithAccent($, $heading, newHeading, newAccent) {
  if (!$heading || !$heading.length) return;
  const targetHeading = String(newHeading ?? '');
  const info = getHeadingAccentInfo($, $heading);
  const origPlain = cleanText($heading.text());
  const targetAccent = newAccent !== undefined ? String(newAccent) : info.accentText;

  if (cleanText(targetHeading) === origPlain && cleanText(targetAccent) === cleanText(info.accentText)) {
    return;
  }

  if (info.hasAccent && cleanText(targetAccent)) {
    const cleanAcc = cleanText(targetAccent);
    const idx = targetHeading.lastIndexOf(cleanAcc);
    if (idx !== -1) {
      const before = targetHeading.slice(0, idx);
      const after = targetHeading.slice(idx + cleanAcc.length);
      const classAttr = info.accentClass ? ` class="${escapeHtml(info.accentClass)}"` : '';
      const brHtml = info.hasBrBefore ? '<br>' : '';
      $heading.html(
        `${escapeHtml(before)}${brHtml}<span${classAttr}>${escapeHtml(cleanAcc)}</span>${escapeHtml(after)}`
      );
      return;
    }
  }

  $heading.text(targetHeading);
}

function applyCtaPatch($c, cta) {
  if (cta.text !== undefined) {
    const $spans = $c.children('span');
    if ($spans.length === 2 && /^[↗→←↓↑\u2190-\u2199]$/.test(cleanText($spans.eq(1).text()))) {
      const cleaned = String(cta.text).replace(/\s*[↗→←↓↑\u2190-\u2199]\s*$/, '');
      $spans.eq(0).text(cleaned);
    } else if ($spans.length === 1) {
      $spans.first().text(String(cta.text));
    } else {
      $c.text(String(cta.text));
    }
  }
  if (cta.href !== undefined && $c.is('a')) {
    $c.attr('href', String(cta.href));
  }
  if (cta.inquiryTitle !== undefined && $c.is('button')) {
    $c.attr('data-trek-title', String(cta.inquiryTitle));
  }
}

function applyFaqPatch($, target, faqPatch) {
  if (!target || !faqPatch) return;
  if (faqPatch.category !== undefined && target.node) {
    if (faqPatch.category) $(target.node).attr('data-faq-cat', String(faqPatch.category));
    else $(target.node).removeAttr('data-faq-cat');
  }
  if (faqPatch.question !== undefined && target.$q.length) {
    const $textSpan = target.$q
      .children('span')
      .not('.faq-reference-icon, .faq-reference-chevron, .faq-chevron, .blog-faq-num, .blog-faq-icon')
      .first();
    if ($textSpan.length) {
      $textSpan.text(String(faqPatch.question));
    } else if (target.$q.find('span').length >= 2) {
      target.$q.find('span').eq(1).text(String(faqPatch.question));
    } else {
      target.$q.text(String(faqPatch.question));
    }
  }
  if (faqPatch.answer !== undefined && target.$a.length) {
    const $p = target.$a.find('p').first();
    if ($p.length) $p.text(String(faqPatch.answer));
    else target.$a.text(String(faqPatch.answer));
  }
}

function applyCardPatch($, target, cardPatch) {
  if (!target || !cardPatch) return;
  if (cardPatch.badge !== undefined && target.$badge && target.$badge.length) {
    target.$badge.text(String(cardPatch.badge));
  }
  if (cardPatch.subtitle !== undefined && target.$subtitle && target.$subtitle.length) {
    target.$subtitle.text(String(cardPatch.subtitle));
  }
  if (cardPatch.title !== undefined && target.$title && target.$title.length) {
    target.$title.text(String(cardPatch.title));
  }
  if (cardPatch.body !== undefined && target.$body && target.$body.length) {
    if (target.isMultilineBody) {
      target.$body.html(formatOfficeDetailHtml(cardPatch.body));
    } else {
      target.$body.text(String(cardPatch.body));
    }
  }
  if (cardPatch.meta !== undefined && target.$meta && target.$meta.length) {
    const rawMeta = String(cardPatch.meta);
    const colonIdx = rawMeta.indexOf(':');
    if (colonIdx > 0 && colonIdx < 32 && target.$meta.find('strong').length) {
      const lbl = rawMeta.slice(0, colonIdx + 1).trim();
      const val = rawMeta.slice(colonIdx + 1).trim();
      target.$meta.html(`<strong>${escapeHtml(lbl)}</strong> ${escapeHtml(val)}`);
    } else {
      target.$meta.text(rawMeta);
    }
  }
  if (Array.isArray(cardPatch.bullets) && target.$bulletsList && target.$bulletsList.length) {
    const $pillarItems = target.$bulletsList.find('.pillar-checklist-item');
    if ($pillarItems.length) {
      const $firstLi = $pillarItems.first();
      const iconHtml = $firstLi.find('.pillar-check-icon').length
        ? $.html($firstLi.find('.pillar-check-icon').first())
        : '<span class="pillar-check-icon">&#10003;</span>';
      const liClass = $firstLi.attr('class') || 'pillar-checklist-item';
      target.$bulletsList.html(
        cardPatch.bullets
          .map((b) => String(b || '').trim())
          .filter(Boolean)
          .map((b) => `<li class="${escapeHtml(liClass)}">${iconHtml}<span>${escapeHtml(b)}</span></li>`)
          .join('\n')
      );
    } else {
      const cleanBullets = cardPatch.bullets.map((b) => String(b || '').trim()).filter(Boolean);
      let $lis = target.$bulletsList.children('li');
      const tmplHtml = $lis.length ? $.html($lis.last()) : '<li></li>';
      if (cleanBullets.length > $lis.length) {
        for (let i = $lis.length; i < cleanBullets.length; i += 1) {
          target.$bulletsList.append('\n' + tmplHtml);
        }
        $lis = target.$bulletsList.children('li');
      } else if (cleanBullets.length < $lis.length) {
        for (let i = cleanBullets.length; i < $lis.length; i += 1) {
          $lis.eq(i).remove();
        }
        $lis = target.$bulletsList.children('li');
      }
      cleanBullets.forEach((b, bIdx) => {
        setListItemText($, $lis.eq(bIdx), b);
      });
    }
  }
  if (cardPatch.href !== undefined && target.$link && target.$link.length && String(cardPatch.href).trim()) {
    target.$link.attr('href', String(cardPatch.href).trim());
  }
  if (cardPatch.imageSrc !== undefined && target.$img && target.$img.length && String(cardPatch.imageSrc).trim()) {
    target.$img.attr('src', String(cardPatch.imageSrc).trim());
  }
  if (cardPatch.imageAlt !== undefined && target.$img && target.$img.length) {
    target.$img.attr('alt', String(cardPatch.imageAlt));
  }
}

function applySectionsToHtml(rawHtml, sectionOverrides = {}) {
  if (!sectionOverrides || typeof sectionOverrides !== 'object' || Object.keys(sectionOverrides).length === 0) {
    return rawHtml;
  }

  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const nodes = collectSectionNodes($);

  for (const { el, key } of nodes) {
    const ov = sectionOverrides[key];
    if (!ov || typeof ov !== 'object') continue;
    const $sec = $(el);
    const $imgs = getImageEls($, $sec);
    const cards = getCardItems($, $sec, $imgs);
    const cardElSet = new Set(cards.map((c) => c.el));

    if (ov.hidden === true) {
      $sec.attr('data-cms-hidden', 'true');
      const existingStyle = ($sec.attr('style') || '').replace(/display\s*:\s*[^;]+;?/gi, '').trim();
      $sec.attr('style', `${existingStyle ? `${existingStyle}; ` : ''}display: none !important;`);
    } else if (ov.hidden === false) {
      $sec.removeAttr('data-cms-hidden');
      const cleaned = ($sec.attr('style') || '').replace(/display\s*:\s*none\s*(!important)?;?/gi, '').trim();
      if (cleaned) $sec.attr('style', cleaned);
      else $sec.removeAttr('style');
    }

    if (typeof ov.customHtml === 'string' && ov.customHtml.trim().length > 0) {
      $sec.html(sanitizeRichHtml(ov.customHtml));
      continue;
    }

    if (ov.eyebrow !== undefined) {
      const $eyebrow = getEyebrowEl($, $sec, cardElSet);
      if ($eyebrow.length) setNodeTextPreservingInner($eyebrow, ov.eyebrow);
    }

    if (ov.heading !== undefined || ov.headingAccent !== undefined) {
      const $heading = getHeadingEl($, $sec);
      if ($heading.length) {
        const nextHeading = ov.heading !== undefined ? ov.heading : cleanText($heading.text());
        applyHeadingWithAccent($, $heading, nextHeading, ov.headingAccent);
      }
    }

    if (Array.isArray(ov.subHeadings)) {
      const $subHeads = getSubHeadingEls($, $sec, cardElSet);
      ov.subHeadings.forEach((txt, idx) => {
        if (txt !== undefined && $subHeads.eq(idx).length) {
          setNodeTextPreservingInner($subHeads.eq(idx), txt);
        }
      });
    } else if (ov.subSectionHeading !== undefined) {
      const $subH = getSubSectionHeadingEl($, $sec, cardElSet);
      if ($subH.length) setNodeTextPreservingInner($subH, ov.subSectionHeading);
    }

    if (ov.subheading !== undefined) {
      const $sub = getSubheadingEl($, $sec, cardElSet);
      if ($sub.length) {
        if (isHeroSubheading($sub)) {
          $sub.children('span').first().text(String(ov.subheading));
        } else {
          $sub.text(String(ov.subheading));
        }
      }
    }

    if (ov.quote !== undefined) {
      const $q = getQuoteEl($, $sec);
      if ($q.length) {
        const cleanQ = String(ov.quote).replace(/^[""\u201C]|[""\u201D]$/g, '').trim();
        $q.text(`\u201C${cleanQ}\u201D`);
      }
    }

    if (ov.founderBadge && typeof ov.founderBadge === 'object') {
      const $fb = getFounderBadgeEl($, $sec);
      if ($fb.length) {
        if (ov.founderBadge.name !== undefined) $fb.find('.founder-badge-name').text(String(ov.founderBadge.name));
        if (ov.founderBadge.title !== undefined) $fb.find('.founder-badge-title').text(String(ov.founderBadge.title));
        if (ov.founderBadge.meta !== undefined) $fb.find('.founder-badge-meta').text(String(ov.founderBadge.meta));
      }
    }

    if (Array.isArray(ov.paragraphs)) {
      const $paras = getBodyParagraphEls($, $sec, cardElSet);
      ov.paragraphs.forEach((txt, idx) => {
        if (txt !== undefined && $paras.eq(idx).length) {
          $paras.eq(idx).text(String(txt));
        }
      });
    }

    if (Array.isArray(ov.lists)) {
      const $lists = getStandaloneListEls($, $sec, cardElSet);
      ov.lists.forEach((listPatch, idx) => {
        const $l = $lists.eq(idx);
        if (!$l.length || !listPatch || !Array.isArray(listPatch.items)) return;
        const cleanItems = listPatch.items.map((x) => String(x ?? '').trim()).filter(Boolean);
        let $lis = $l.children('li');
        const tmplHtml = $lis.length ? $.html($lis.last()) : '<li></li>';
        if (cleanItems.length > $lis.length) {
          for (let i = $lis.length; i < cleanItems.length; i += 1) {
            $l.append('\n' + tmplHtml);
          }
          $lis = $l.children('li');
        } else if (cleanItems.length < $lis.length) {
          for (let i = cleanItems.length; i < $lis.length; i += 1) {
            $lis.eq(i).remove();
          }
          $lis = $l.children('li');
        }
        cleanItems.forEach((txt, liIdx) => {
          setListItemText($, $lis.eq(liIdx), txt);
        });
      });
    }

    if (Array.isArray(ov.tables)) {
      const $tables = getTableEls($, $sec, cardElSet);
      ov.tables.forEach((tblPatch, idx) => {
        const $t = $tables.eq(idx);
        if (!$t.length || !tblPatch) return;
        if (Array.isArray(tblPatch.headers)) {
          const $ths = $t.find('thead th');
          tblPatch.headers.forEach((hTxt, hIdx) => {
            if (hTxt !== undefined && $ths.eq(hIdx).length) {
              $ths.eq(hIdx).text(String(hTxt));
            }
          });
        }
        if (Array.isArray(tblPatch.rows)) {
          const $tbody = $t.find('tbody').length ? $t.find('tbody').first() : $t;
          let $trs = $t.find('tbody').length ? $tbody.children('tr') : $t.find('tr').slice($t.find('thead th').length ? 0 : 1);
          const tmplRowHtml = $trs.length ? $.html($trs.last()) : '';
          if (tmplRowHtml && tblPatch.rows.length > $trs.length) {
            for (let i = $trs.length; i < tblPatch.rows.length; i += 1) {
              $tbody.append('\n' + tmplRowHtml);
            }
            $trs = $t.find('tbody').length ? $tbody.children('tr') : $t.find('tr').slice($t.find('thead th').length ? 0 : 1);
          } else if (tblPatch.rows.length < $trs.length) {
            for (let i = tblPatch.rows.length; i < $trs.length; i += 1) {
              $trs.eq(i).remove();
            }
            $trs = $t.find('tbody').length ? $tbody.children('tr') : $t.find('tr').slice($t.find('thead th').length ? 0 : 1);
          }
          tblPatch.rows.forEach((rowCells, rIdx) => {
            if (!Array.isArray(rowCells) || !$trs.eq(rIdx).length) return;
            const $cells = $trs.eq(rIdx).children('td, th');
            rowCells.forEach((cTxt, cIdx) => {
              if (cTxt !== undefined && $cells.eq(cIdx).length) {
                $cells.eq(cIdx).text(String(cTxt));
              }
            });
          });
        }
      });
    }

    if (Array.isArray(ov.ctas)) {
      const $ctas = getCtaEls($, $sec, cardElSet);
      ov.ctas.forEach((cta, idx) => {
        const $c = $ctas.eq(idx);
        if (!$c.length || !cta) return;
        applyCtaPatch($c, cta);
      });
    }

    if (Array.isArray(ov.images)) {
      const $imgs = getImageEls($, $sec);
      ov.images.forEach((imgPatch, idx) => {
        const $im = $imgs.eq(idx);
        if (!$im.length || !imgPatch) return;
        if (imgPatch.src !== undefined && String(imgPatch.src).trim()) {
          $im.attr('src', String(imgPatch.src).trim());
        }
        if (imgPatch.alt !== undefined) {
          $im.attr('alt', String(imgPatch.alt));
        }
      });
    }

    if (Array.isArray(ov.faqs)) {
      let faqs = getFaqItems($, $sec);
      if (faqs.length > 0) {
        const lastFaq = faqs[faqs.length - 1];
        const $faqParent = $(lastFaq.node).parent();
        const tmplHtml = $.html(lastFaq.node);

        if (ov.faqs.length > faqs.length) {
          for (let i = faqs.length; i < ov.faqs.length; i += 1) {
            const $clone = cheerio.load(`<div class="_w">${tmplHtml}</div>`, { decodeEntities: false })('._w').children().first();
            $clone.removeAttr('open');
            $faqParent.append('\n' + $.html($clone));
          }
          faqs = getFaqItems($, $sec);
        } else if (ov.faqs.length < faqs.length) {
          for (let i = ov.faqs.length; i < faqs.length; i += 1) {
            $(faqs[i].node).remove();
          }
          faqs = getFaqItems($, $sec);
        }

        ov.faqs.forEach((faqPatch, idx) => {
          applyFaqPatch($, faqs[idx], faqPatch);
        });
      }
    }

    if (Array.isArray(ov.cards)) {
      let cards = getCardItems($, $sec);
      if (cards.canAddRemove && ov.cards.length !== cards.length) {
        const lastCard = cards[cards.length - 1];
        const $cardParent = $(lastCard.el).parent();
        const tmplHtml = $.html(lastCard.el);

        if (ov.cards.length > cards.length) {
          for (let i = cards.length; i < ov.cards.length; i += 1) {
            const $clone = cheerio.load(`<div class="_w">${tmplHtml}</div>`, { decodeEntities: false })('._w').children().first();
            if ($clone.hasClass('timeline-node')) {
              $clone.removeClass('left right').addClass(i % 2 === 0 ? 'left' : 'right');
            }
            $cardParent.append('\n' + $.html($clone));
          }
          cards = getCardItems($, $sec);
        } else if (ov.cards.length < cards.length) {
          for (let i = ov.cards.length; i < cards.length; i += 1) {
            $(cards[i].el).remove();
          }
          cards = getCardItems($, $sec);
        }
      }

      ov.cards.forEach((cardPatch, idx) => {
        applyCardPatch($, cards[idx], cardPatch);
      });
    }
  }

  return $.html();
}

function applyGlobalChromeOverrides(rawHtml, chrome = {}) {
  if (!chrome || typeof chrome !== 'object') return rawHtml;
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  if (chrome.footerCtaEyebrow) $('.footer-cta-eyebrow').first().text(String(chrome.footerCtaEyebrow));
  if (chrome.footerCtaHeading) $('.footer-cta-heading').first().text(String(chrome.footerCtaHeading));
  if (chrome.footerCtaSubcopy) $('.footer-cta-subcopy').first().text(String(chrome.footerCtaSubcopy));
  if (chrome.footerBrandDesc) $('.footer-brand-desc').first().text(String(chrome.footerBrandDesc));
  return $.html();
}

module.exports = {
  ROOT_DIR,
  MAIN_PAGES_MANIFEST,
  MANIFEST_BY_SLUG,
  resolveEntityHtmlPath,
  resolveLiveUrl,
  extractSectionsFromHtml,
  applySectionsToHtml,
  applyGlobalChromeOverrides
};
