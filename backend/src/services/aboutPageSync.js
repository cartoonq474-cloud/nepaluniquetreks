'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function stripRelPrefix(src) {
  if (!src) return '';
  const s = String(src).trim();
  if (/^https?:\/\//i.test(s)) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function toAboutImgSrc(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return `../${stripRelPrefix(s)}`;
}

function getMainSections($) {
  return $('main > section');
}

function extractAboutPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const secs = getMainSections($);

  // 01. Hero (secs.eq(0))
  const sHero = secs.eq(0);
  const heroBgMatch = (sHero.attr('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/i);
  const heroMetrics = [];
  sHero.find('div[style*="justify-content: center"][style*="gap: 40px"] > div').each((_i, el) => {
    const divs = $(el).children('div');
    if (divs.length >= 2) {
      heroMetrics.push({ value: cleanText(divs.eq(0).text()), label: cleanText(divs.eq(1).text()) });
    }
  });
  const heroCtas = [];
  sHero.find('a.btn').each((_i, a) => {
    heroCtas.push({ label: cleanText($(a).text()), href: $(a).attr('href') || '#' });
  });

  // 02. Trust Snapshot Bar
  const trustBar = [];
  $('.trust-snapshot-bar .trust-grid > div').each((_i, el) => {
    trustBar.push({
      value: cleanText($(el).find('.trust-item-val').text()),
      label: cleanText($(el).find('.trust-item-lbl').text())
    });
  });

  // 03 & 04. Our Story (#our-story -> secs.eq(1))
  const sStory = $('#our-story').length ? $('#our-story') : secs.eq(1);
  const storyCols = sStory.find('.about-split-grid > div');
  const storyLeft = storyCols.eq(0);
  const storyRight = storyCols.eq(1);
  const storyParas = [];
  storyLeft.children('p').each((_i, p) => storyParas.push(cleanText($(p).text())));
  const storyCallout = storyLeft.children('div').first();
  const storyImg = storyRight.find('img').first();

  // 05. Timeline (secs.eq(2))
  const sTimeline = secs.eq(2);
  const timelineItems = [];
  sTimeline.find('.timeline-item').each((_i, el) => {
    const $c = $(el).find('.timeline-card');
    timelineItems.push({
      year: cleanText($c.find('.timeline-year').text()),
      title: cleanText($c.find('h4').text()),
      bodyHtml: ($c.find('p').first().html() || '').trim()
    });
  });

  // 06. Operational Chain (secs.eq(3))
  const sOp = secs.eq(3);
  const opSteps = [];
  sOp.find('.op-chain-card').each((_i, el) => {
    opSteps.push({
      step: cleanText($(el).find('.op-chain-step').text()),
      title: cleanText($(el).find('.op-chain-title').text()),
      desc: cleanText($(el).find('.op-chain-desc').text())
    });
  });
  const ntbBox = sOp.find('h4').first().closest('div[style*="border-radius: 14px"]');

  // 07. Meet Our Founder (secs.eq(4))
  const sFounder = secs.eq(4);
  const fWrap = sFounder.find('.founder-card-wrapper');
  const fStats = [];
  fWrap.find('.founder-content-col strong').each((_i, st) => {
    const val = cleanText($(st).text());
    const lbl = cleanText($(st).siblings('span').first().text());
    if (val) fStats.push({ value: val, label: lbl });
  });
  const fCta = fWrap.find('.founder-content-col a.btn').first();

  // 08. Licensed Sherpa Mountain Guides (#our-team -> secs.eq(5))
  const sGuides = $('#our-team').length ? $('#our-team') : secs.eq(5);
  const guideItems = [];
  sGuides.find('.about-team-grid > .card').each((_i, card) => {
    const $c = $(card);
    const metaDiv = $c.children('div').last();
    const rawHtml = metaDiv.html() || '';
    const extractField = (label) => {
      const m = rawHtml.match(new RegExp(`<strong>${label}:<\\/strong>\\s*([^<]+)`, 'i'));
      return m ? cleanText(m[1]) : '';
    };
    guideItems.push({
      avatarUrl: stripRelPrefix($c.find('img').attr('src') || ''),
      name: cleanText($c.find('h4').text()),
      role: cleanText($c.children('div').eq(0).text()),
      home: extractField('Home'),
      experience: extractField('Experience'),
      specialties: extractField('Specialties'),
      languages: extractField('Languages'),
      quote: cleanText($c.find('em').text()).replace(/^"|"$/g, '')
    });
  });
  const guidesCta = sGuides.find('a.btn').first();

  // 09 & 10. Field Team & Day in the Life (secs.eq(6))
  const sField = secs.eq(6);
  const fieldCols = sField.find('.about-split-grid > div');
  const fieldCards = [];
  fieldCols.eq(0).find('.about-sub-grid > div').each((_i, el) => {
    fieldCards.push({
      title: cleanText($(el).find('strong').text()),
      desc: cleanText($(el).find('span').text())
    });
  });
  const daySteps = [];
  fieldCols.eq(1).find('.day-life-item').each((_i, el) => {
    const txtEl = $(el).find('.day-text');
    const title = cleanText(txtEl.find('strong').text()).replace(/:$/, '');
    const clone = txtEl.clone();
    clone.find('strong').remove();
    daySteps.push({
      time: cleanText($(el).find('.day-time').text()),
      title,
      desc: cleanText(clone.text())
    });
  });

  // 11 & 12. Safety Framework (secs.eq(7))
  const sSafety = secs.eq(7);
  const safetyPhases = [];
  sSafety.find('.about-safety-grid > div').each((_i, el) => {
    const items = [];
    $(el).find('ul li').each((_j, li) => items.push(cleanText($(li).text())));
    safetyPhases.push({
      title: cleanText($(el).find('h4').text()),
      items
    });
  });
  const riskBox = sSafety.find('div[style*="background: #fffbe6"]').first();

  // 13 & 14. Porter Welfare & Sustainability (secs.eq(8))
  const sWelfare = secs.eq(8);
  const welCols = sWelfare.find('.about-split-grid > div');
  const welfareBullets = [];
  welCols.eq(0).find('ul li').each((_i, li) => {
    const $li = $(li);
    const label = cleanText($li.find('strong').text()).replace(/:$/, '');
    const clone = $li.clone();
    clone.find('strong').remove();
    welfareBullets.push({ label, text: cleanText(clone.text()) });
  });
  const sustPillars = [];
  welCols.eq(1).find('.about-sub-grid > div').each((_i, el) => {
    sustPillars.push({
      title: cleanText($(el).find('strong').text()),
      desc: cleanText($(el).find('span').text())
    });
  });

  // 15. Money Breakdown (secs.eq(9))
  const sMoney = secs.eq(9);
  const moneyItems = [];
  sMoney.find('.about-money-grid > div').each((_i, el) => {
    moneyItems.push({
      percent: cleanText($(el).children('div').first().text()),
      title: cleanText($(el).find('strong').text()),
      desc: cleanText($(el).find('span').text())
    });
  });

  // 16 & 17. Proof Wall (#proof-wall -> secs.eq(10))
  const sProof = $('#proof-wall').length ? $('#proof-wall') : secs.eq(10);
  const proofItems = [];
  sProof.find('.proof-card').each((_i, el) => {
    const $c = $(el);
    const btn = $c.find('.open-license-modal').first();
    proofItems.push({
      title: cleanText($c.find('h4').text()),
      authority: cleanText($c.children('div').eq(1).text()),
      desc: cleanText($c.find('p').text()),
      modalDesc: btn.attr('data-desc') || ''
    });
  });

  // 18 & 19. Office & Never Promise (secs.eq(11))
  const sOffice = secs.eq(11);
  const offCols = sOffice.find('.about-split-grid > div');
  const offBox = offCols.eq(0).find('div[style*="background: #f8fafc"]').first();
  const offParas = offBox.find('p');
  const promises = [];
  offCols.eq(1).find('div[style*="background: #fff1f2"]').each((_i, el) => {
    promises.push({
      title: cleanText($(el).find('strong').text()),
      desc: cleanText($(el).find('span').text())
    });
  });

  // 21 & 22. Stories & Journal (secs.eq(12))
  const sStories = secs.eq(12);
  const stCols = sStories.find('.about-split-grid > div');
  const cardStory = stCols.eq(0);
  const cardJournal = stCols.eq(1);

  // 23. Regions (secs.eq(13))
  const sRegions = secs.eq(13);
  const regionItems = [];
  sRegions.find('.about-regions-grid > a').each((_i, a) => {
    regionItems.push({
      label: cleanText($(a).text()),
      href: $(a).attr('href') || '#'
    });
  });

  // 24. FAQs (#faq -> secs.eq(14))
  const sFaq = $('#faq').length ? $('#faq') : secs.eq(14);
  const faqCategories = [];
  sFaq.find('.faq-category-btn').each((_i, btn) => {
    const key = $(btn).attr('data-faq-cat') || '';
    const label = cleanText($(btn).text());
    const items = [];
    sFaq.find(`#faq-cat-${key} .faq-accordion-item`).each((_j, item) => {
      items.push({
        question: cleanText($(item).find('.faq-question-title').text()),
        answer: cleanText($(item).find('.faq-accordion-body p').first().text())
      });
    });
    if (key) faqCategories.push({ key, label, items });
  });

  // 25 & 26. Bottom CTA (secs.eq(15))
  const sCta = secs.eq(15);

  return {
    hero: {
      pill: cleanText(sHero.find('.pill').first().text()),
      title: cleanText(sHero.find('h1').first().text()),
      subtitle: cleanText(sHero.find('p').first().text()),
      bgImageUrl: heroBgMatch ? stripRelPrefix(heroBgMatch[1]) : 'images/hero-himalayas.webp',
      metrics: heroMetrics,
      ctas: heroCtas
    },
    trustBar,
    story: {
      pill: cleanText(storyLeft.find('.pill').first().text()),
      title: cleanText(storyLeft.find('h2').first().text()),
      paragraphs: storyParas,
      calloutTitle: cleanText(storyCallout.find('strong').first().text()).replace(/:$/, ''),
      calloutText: cleanText(storyCallout.find('p').first().text()),
      imageUrl: stripRelPrefix(storyImg.attr('src') || ''),
      imageAlt: storyImg.attr('alt') || ''
    },
    timeline: {
      pill: cleanText(sTimeline.find('.pill').first().text()),
      title: cleanText(sTimeline.find('h2').first().text()),
      subtitle: cleanText(sTimeline.find('.text-center p').first().text()),
      items: timelineItems
    },
    operationalChain: {
      pill: cleanText(sOp.find('.pill').first().text()),
      title: cleanText(sOp.find('h2').first().text()),
      subtitle: cleanText(sOp.find('.text-center p').first().text()),
      steps: opSteps,
      ntbTitle: cleanText(ntbBox.find('h4').first().text()),
      ntbBody: cleanText(ntbBox.find('p').first().text())
    },
    founder: {
      pill: cleanText(sFounder.find('.pill').first().text()),
      title: cleanText(sFounder.find('h2').first().text()),
      imageUrl: stripRelPrefix(fWrap.find('.founder-img-col img').attr('src') || ''),
      name: cleanText(fWrap.find('.founder-badge-overlay > div').eq(0).text()),
      role: cleanText(fWrap.find('.founder-badge-overlay > div').eq(1).text()),
      kicker: cleanText(fWrap.find('.founder-content-col > span').first().text()),
      headline: cleanText(fWrap.find('.founder-content-col h3').first().text()),
      quote: cleanText(fWrap.find('.founder-quote-box').text()).replace(/^"|"$/g, ''),
      bio: cleanText(fWrap.find('.founder-content-col > p').first().text()),
      stats: fStats,
      ctaLabel: cleanText(fCta.text()),
      ctaHref: fCta.attr('href') || 'team/surya-lama.html'
    },
    guides: {
      pill: cleanText(sGuides.find('.pill').first().text()),
      title: cleanText(sGuides.find('h2').first().text()),
      subtitle: cleanText(sGuides.find('.text-center p').first().text()),
      items: guideItems,
      ctaLabel: cleanText(guidesCta.text()),
      ctaHref: guidesCta.attr('href') || '../team.html'
    },
    fieldAndDay: {
      fieldPill: cleanText(fieldCols.eq(0).find('.pill').first().text()),
      fieldTitle: cleanText(fieldCols.eq(0).find('h3').first().text()),
      fieldIntro: cleanText(fieldCols.eq(0).find('p').first().text()),
      fieldCards,
      dayPill: cleanText(fieldCols.eq(1).find('.pill').first().text()),
      dayTitle: cleanText(fieldCols.eq(1).find('h3').first().text()),
      daySteps
    },
    safety: {
      pill: cleanText(sSafety.find('.pill').first().text()),
      title: cleanText(sSafety.find('h2').first().text()),
      subtitle: cleanText(sSafety.find('.text-center p').first().text()),
      phases: safetyPhases,
      riskTitle: cleanText(riskBox.find('h4').first().text()),
      riskBody: cleanText(riskBox.find('p').first().text()).replace(/^"|"$/g, '')
    },
    welfareAndSustainability: {
      welfarePill: cleanText(welCols.eq(0).find('.pill').first().text()),
      welfareTitle: cleanText(welCols.eq(0).find('h3').first().text()),
      welfareIntro: cleanText(welCols.eq(0).find('p').first().text()),
      welfareBullets,
      sustPill: cleanText(welCols.eq(1).find('.pill').first().text()),
      sustTitle: cleanText(welCols.eq(1).find('h3').first().text()),
      sustPillars
    },
    moneyBreakdown: {
      pill: cleanText(sMoney.find('.pill').first().text()),
      title: cleanText(sMoney.find('h2').first().text()),
      subtitle: cleanText(sMoney.find('.text-center p').first().text()),
      items: moneyItems
    },
    proofWall: {
      pill: cleanText(sProof.find('.pill').first().text()),
      title: cleanText(sProof.find('h2').first().text()),
      subtitle: cleanText(sProof.find('.text-center p').first().text()),
      items: proofItems
    },
    officeAndPromises: {
      officePill: cleanText(offCols.eq(0).find('.pill').first().text()),
      officeTitle: cleanText(offCols.eq(0).find('h3').first().text()),
      officeIntro: cleanText(offCols.eq(0).children('p').first().text()),
      address: cleanText(offParas.eq(0).text()),
      hoursHtml: (offParas.eq(1).html() || '').trim(),
      hotline: cleanText(offParas.eq(2).text()),
      promisePill: cleanText(offCols.eq(1).find('.pill').first().text()),
      promiseTitle: cleanText(offCols.eq(1).find('h3').first().text()),
      promises
    },
    storiesAndJournal: {
      pill: cleanText(sStories.find('.pill').first().text()),
      title: cleanText(sStories.find('h2').first().text()),
      subtitle: cleanText(sStories.find('.text-center p').first().text()),
      storyAvatar: stripRelPrefix(cardStory.find('img').attr('src') || ''),
      storyName: cleanText(cardStory.find('strong').first().text()),
      storyMeta: cleanText(cardStory.find('span').first().text()),
      storyQuote: cleanText(cardStory.find('p').first().text()).replace(/^"|"$/g, ''),
      journalTitle: cleanText(cardJournal.find('strong').first().text()),
      journalMeta: cleanText(cardJournal.find('span').first().text()),
      journalBody: cleanText(cardJournal.find('p').first().text()).replace(/^"|"$/g, '')
    },
    regions: {
      pill: cleanText(sRegions.find('.pill').first().text()),
      title: cleanText(sRegions.find('h2').first().text()),
      subtitle: cleanText(sRegions.find('.text-center p').first().text()),
      items: regionItems
    },
    faqs: {
      subtitle: cleanText(sFaq.find('.faq-subtitle-text').first().text()),
      categories: faqCategories
    },
    bottomCta: {
      pill: cleanText(sCta.find('.pill').first().text()),
      title: cleanText(sCta.find('h2').first().text()),
      body: cleanText(sCta.find('p').first().text()),
      primaryLabel: cleanText(sCta.find('button.open-inquiry-btn').first().text()),
      whatsappLabel: cleanText(sCta.find('a[href*="wa.me"]').first().text()),
      whatsappUrl: sCta.find('a[href*="wa.me"]').first().attr('href') || 'https://wa.me/9779860843980'
    }
  };
}

function syncAboutPageDom(rawHtml, page) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const sec = page && page.sectionsJson && typeof page.sectionsJson === 'object' ? page.sectionsJson : {};

  const seo = (page && page.seo) || {};
  const metaTitle = seo.metaTitle || (page && page.title);
  if (metaTitle) {
    $('title').first().text(metaTitle);
    $('meta[property="og:title"]').first().attr('content', metaTitle);
    $('meta[name="twitter:title"]').first().attr('content', metaTitle);
  }
  if (seo.metaDescription) {
    $('meta[name="description"]').first().attr('content', seo.metaDescription);
    $('meta[property="og:description"]').first().attr('content', seo.metaDescription);
  }
  if (seo.canonicalUrl) $('link[rel="canonical"]').first().attr('href', seo.canonicalUrl);

  const secs = getMainSections($);

  // 01. Hero
  if (sec.hero) {
    const sHero = secs.eq(0);
    if (sec.hero.pill) sHero.find('.pill').first().text(sec.hero.pill);
    if (sec.hero.title) sHero.find('h1').first().text(sec.hero.title);
    else if (page && page.title) sHero.find('h1').first().text(page.title);
    if (sec.hero.subtitle) sHero.find('p').first().text(sec.hero.subtitle);
    if (Array.isArray(sec.hero.metrics)) {
      const mDivs = sHero.find('div[style*="justify-content: center"][style*="gap: 40px"] > div');
      sec.hero.metrics.forEach((m, i) => {
        const d = mDivs.eq(i);
        if (!d.length) return;
        d.children('div').eq(0).text(m.value || '');
        d.children('div').eq(1).text(m.label || '');
      });
    }
    if (Array.isArray(sec.hero.ctas)) {
      const btns = sHero.find('a.btn');
      sec.hero.ctas.forEach((c, i) => {
        const b = btns.eq(i);
        if (!b.length) return;
        if (c.label) b.text(c.label);
        if (c.href) b.attr('href', c.href);
      });
    }
  } else if (page && page.title) {
    $('h1').first().text(page.title);
  }

  // 02. Trust Bar
  if (Array.isArray(sec.trustBar) && sec.trustBar.length > 0) {
    const grid = $('.trust-snapshot-bar .trust-grid').first();
    const firstItem = grid.children('div').first();
    if (grid.length && firstItem.length) {
      const tmpl = $.html(firstItem);
      grid.empty();
      sec.trustBar.forEach((t) => {
        const $item = cheerio.load(`<div class="_w">${tmpl}</div>`)('._w > div').first();
        $item.find('.trust-item-val').text(t.value || '');
        $item.find('.trust-item-lbl').text(t.label || '');
        grid.append('\n' + $.html($item));
      });
    }
  }

  // 03 & 04. Story
  if (sec.story) {
    const sStory = $('#our-story').length ? $('#our-story') : secs.eq(1);
    const cols = sStory.find('.about-split-grid > div');
    const left = cols.eq(0);
    if (sec.story.pill) left.find('.pill').first().text(sec.story.pill);
    if (sec.story.title) left.find('h2').first().text(sec.story.title);
    if (Array.isArray(sec.story.paragraphs)) {
      const pEls = left.children('p');
      sec.story.paragraphs.forEach((txt, i) => {
        if (pEls.eq(i).length) pEls.eq(i).text(txt || '');
      });
    }
    const callout = left.children('div').first();
    if (sec.story.calloutTitle) callout.find('strong').first().text(`${sec.story.calloutTitle}:`);
    if (sec.story.calloutText) callout.find('p').first().text(sec.story.calloutText);
    const img = cols.eq(1).find('img').first();
    if (sec.story.imageUrl) img.attr('src', toAboutImgSrc(sec.story.imageUrl));
    if (sec.story.imageAlt) img.attr('alt', sec.story.imageAlt);
  }

  // 05. Timeline
  if (sec.timeline) {
    const sTimeline = secs.eq(2);
    if (sec.timeline.pill) sTimeline.find('.pill').first().text(sec.timeline.pill);
    if (sec.timeline.title) sTimeline.find('h2').first().text(sec.timeline.title);
    if (sec.timeline.subtitle) sTimeline.find('.text-center p').first().text(sec.timeline.subtitle);
    if (Array.isArray(sec.timeline.items) && sec.timeline.items.length > 0) {
      const wrap = sTimeline.find('.timeline-wrapper').first();
      const firstItem = wrap.find('.timeline-item').first();
      if (wrap.length && firstItem.length) {
        const tmpl = $.html(firstItem);
        wrap.empty();
        sec.timeline.items.forEach((it, idx) => {
          const $el = cheerio.load(`<div class="_w">${tmpl}</div>`)('.timeline-item').first();
          $el.removeClass('left right').addClass(idx % 2 === 0 ? 'left' : 'right');
          $el.find('.timeline-year').text(it.year || '');
          $el.find('h4').text(it.title || '');
          $el.find('p').first().html(it.bodyHtml || '');
          wrap.append('\n' + $.html($el));
        });
      }
    }
  }

  // 06. Operational Chain
  if (sec.operationalChain) {
    const sOp = secs.eq(3);
    if (sec.operationalChain.pill) sOp.find('.pill').first().text(sec.operationalChain.pill);
    if (sec.operationalChain.title) sOp.find('h2').first().text(sec.operationalChain.title);
    if (sec.operationalChain.subtitle) sOp.find('.text-center p').first().text(sec.operationalChain.subtitle);
    if (Array.isArray(sec.operationalChain.steps) && sec.operationalChain.steps.length > 0) {
      const grid = sOp.find('.op-chain-grid').first();
      const firstCard = grid.find('.op-chain-card').first();
      if (grid.length && firstCard.length) {
        const tmpl = $.html(firstCard);
        grid.empty();
        sec.operationalChain.steps.forEach((st) => {
          const $c = cheerio.load(`<div class="_w">${tmpl}</div>`)('.op-chain-card').first();
          $c.find('.op-chain-step').text(st.step || '');
          $c.find('.op-chain-title').text(st.title || '');
          $c.find('.op-chain-desc').text(st.desc || '');
          grid.append('\n' + $.html($c));
        });
      }
    }
    const ntbBox = sOp.find('h4').first().closest('div[style*="border-radius: 14px"]');
    if (sec.operationalChain.ntbTitle) ntbBox.find('h4').first().text(sec.operationalChain.ntbTitle);
    if (sec.operationalChain.ntbBody) ntbBox.find('p').first().text(sec.operationalChain.ntbBody);
  }

  // 07. Meet Our Founder
  if (sec.founder) {
    const sFounder = secs.eq(4);
    if (sec.founder.pill) sFounder.find('.pill').first().text(sec.founder.pill);
    if (sec.founder.title) sFounder.find('h2').first().text(sec.founder.title);
    const fWrap = sFounder.find('.founder-card-wrapper');
    if (sec.founder.imageUrl) fWrap.find('.founder-img-col img').attr('src', toAboutImgSrc(sec.founder.imageUrl));
    if (sec.founder.name) fWrap.find('.founder-badge-overlay > div').eq(0).text(sec.founder.name);
    if (sec.founder.role) fWrap.find('.founder-badge-overlay > div').eq(1).text(sec.founder.role);
    const fContent = fWrap.find('.founder-content-col');
    if (sec.founder.kicker) fContent.children('span').first().text(sec.founder.kicker);
    if (sec.founder.headline) fContent.find('h3').first().text(sec.founder.headline);
    if (sec.founder.quote) fContent.find('.founder-quote-box').text(`"${sec.founder.quote}"`);
    if (sec.founder.bio) fContent.children('p').first().text(sec.founder.bio);
    if (Array.isArray(sec.founder.stats)) {
      const stEls = fContent.find('strong');
      sec.founder.stats.forEach((st, i) => {
        const $s = stEls.eq(i);
        if (!$s.length) return;
        $s.text(st.value || '');
        $s.siblings('span').first().text(st.label || '');
      });
    }
    const fCta = fContent.find('a.btn').first();
    if (sec.founder.ctaLabel) fCta.text(sec.founder.ctaLabel);
    if (sec.founder.ctaHref) fCta.attr('href', sec.founder.ctaHref);
  }

  // 08. Guides
  if (sec.guides) {
    const sGuides = $('#our-team').length ? $('#our-team') : secs.eq(5);
    if (sec.guides.pill) sGuides.find('.pill').first().text(sec.guides.pill);
    if (sec.guides.title) sGuides.find('h2').first().text(sec.guides.title);
    if (sec.guides.subtitle) sGuides.find('.text-center p').first().text(sec.guides.subtitle);
    if (Array.isArray(sec.guides.items) && sec.guides.items.length > 0) {
      const grid = sGuides.find('.about-team-grid').first();
      const firstCard = grid.find('.card').first();
      if (grid.length && firstCard.length) {
        const tmpl = $.html(firstCard);
        grid.empty();
        sec.guides.items.forEach((g) => {
          const $c = cheerio.load(`<div class="_w">${tmpl}</div>`)('.card').first();
          if (g.avatarUrl) $c.find('img').attr('src', toAboutImgSrc(g.avatarUrl));
          if (g.name) $c.find('img').attr('alt', g.name);
          $c.find('h4').text(g.name || '');
          $c.children('div').eq(0).text(g.role || '');
          const metaLines = [
            g.home ? `<strong>Home:</strong> ${cheerio.load('')('<span>').text(g.home).html()}` : '',
            g.experience ? `<strong>Experience:</strong> ${cheerio.load('')('<span>').text(g.experience).html()}` : '',
            g.specialties ? `<strong>Specialties:</strong> ${cheerio.load('')('<span>').text(g.specialties).html()}` : '',
            g.languages ? `<strong>Languages:</strong> ${cheerio.load('')('<span>').text(g.languages).html()}` : '',
            g.quote ? `<em>"${cheerio.load('')('<span>').text(g.quote).html()}"</em>` : ''
          ].filter(Boolean).join('<br>');
          $c.children('div').last().html(metaLines);
          grid.append('\n' + $.html($c));
        });
      }
    }
    const gCta = sGuides.find('a.btn').first();
    if (sec.guides.ctaLabel) gCta.text(sec.guides.ctaLabel);
    if (sec.guides.ctaHref) gCta.attr('href', sec.guides.ctaHref);
  }

  // 09 & 10. Field Team & Day in Life
  if (sec.fieldAndDay) {
    const sField = secs.eq(6);
    const cols = sField.find('.about-split-grid > div');
    const c0 = cols.eq(0);
    if (sec.fieldAndDay.fieldPill) c0.find('.pill').first().text(sec.fieldAndDay.fieldPill);
    if (sec.fieldAndDay.fieldTitle) c0.find('h3').first().text(sec.fieldAndDay.fieldTitle);
    if (sec.fieldAndDay.fieldIntro) c0.find('p').first().text(sec.fieldAndDay.fieldIntro);
    if (Array.isArray(sec.fieldAndDay.fieldCards) && sec.fieldAndDay.fieldCards.length > 0) {
      const subGrid = c0.find('.about-sub-grid').first();
      const firstC = subGrid.children('div').first();
      if (subGrid.length && firstC.length) {
        const tmpl = $.html(firstC);
        subGrid.empty();
        sec.fieldAndDay.fieldCards.forEach((fc) => {
          const $el = cheerio.load(`<div class="_w">${tmpl}</div>`)('._w > div').first();
          $el.find('strong').text(fc.title || '');
          $el.find('span').text(fc.desc || '');
          subGrid.append('\n' + $.html($el));
        });
      }
    }
    const c1 = cols.eq(1);
    if (sec.fieldAndDay.dayPill) c1.find('.pill').first().text(sec.fieldAndDay.dayPill);
    if (sec.fieldAndDay.dayTitle) c1.find('h3').first().text(sec.fieldAndDay.dayTitle);
    if (Array.isArray(sec.fieldAndDay.daySteps) && sec.fieldAndDay.daySteps.length > 0) {
      const list = c1.find('.day-life-list').first();
      const firstS = list.find('.day-life-item').first();
      if (list.length && firstS.length) {
        const tmpl = $.html(firstS);
        list.empty();
        sec.fieldAndDay.daySteps.forEach((ds) => {
          const $el = cheerio.load(`<div class="_w">${tmpl}</div>`)('.day-life-item').first();
          $el.find('.day-time').text(ds.time || '');
          const tEsc = cheerio.load('')('<span>').text(ds.title || '').html();
          const dEsc = cheerio.load('')('<span>').text(ds.desc || '').html();
          $el.find('.day-text').html(`<strong>${tEsc}:</strong> ${dEsc}`);
          list.append('\n' + $.html($el));
        });
      }
    }
  }

  // 11 & 12. Safety
  if (sec.safety) {
    const sSafety = secs.eq(7);
    if (sec.safety.pill) sSafety.find('.pill').first().text(sec.safety.pill);
    if (sec.safety.title) sSafety.find('h2').first().text(sec.safety.title);
    if (sec.safety.subtitle) sSafety.find('.text-center p').first().text(sec.safety.subtitle);
    if (Array.isArray(sec.safety.phases)) {
      const phaseCards = sSafety.find('.about-safety-grid > div');
      sec.safety.phases.forEach((ph, idx) => {
        const $p = phaseCards.eq(idx);
        if (!$p.length) return;
        $p.find('h4').text(ph.title || '');
        if (Array.isArray(ph.items)) {
          const ul = $p.find('ul').first();
          ul.html(ph.items.map((it) => `<li>${cheerio.load('')('<span>').text(it).html()}</li>`).join('\n'));
        }
      });
    }
    const riskBox = sSafety.find('div[style*="background: #fffbe6"]').first();
    if (sec.safety.riskTitle) riskBox.find('h4').first().text(sec.safety.riskTitle);
    if (sec.safety.riskBody) riskBox.find('p').first().text(`"${sec.safety.riskBody}"`);
  }

  // 13 & 14. Porter Welfare & Sustainability
  if (sec.welfareAndSustainability) {
    const sW = secs.eq(8);
    const cols = sW.find('.about-split-grid > div');
    const c0 = cols.eq(0);
    if (sec.welfareAndSustainability.welfarePill) c0.find('.pill').first().text(sec.welfareAndSustainability.welfarePill);
    if (sec.welfareAndSustainability.welfareTitle) c0.find('h3').first().text(sec.welfareAndSustainability.welfareTitle);
    if (sec.welfareAndSustainability.welfareIntro) c0.find('p').first().text(sec.welfareAndSustainability.welfareIntro);
    if (Array.isArray(sec.welfareAndSustainability.welfareBullets)) {
      const ul = c0.find('ul').first();
      ul.html(sec.welfareAndSustainability.welfareBullets.map((b) => {
        const l = cheerio.load('')('<span>').text(b.label || '').html();
        const t = cheerio.load('')('<span>').text(b.text || '').html();
        return `<li><strong>${l}:</strong> ${t}</li>`;
      }).join('\n'));
    }
    const c1 = cols.eq(1);
    if (sec.welfareAndSustainability.sustPill) c1.find('.pill').first().text(sec.welfareAndSustainability.sustPill);
    if (sec.welfareAndSustainability.sustTitle) c1.find('h3').first().text(sec.welfareAndSustainability.sustTitle);
    if (Array.isArray(sec.welfareAndSustainability.sustPillars)) {
      const pCards = c1.find('.about-sub-grid > div');
      sec.welfareAndSustainability.sustPillars.forEach((sp, i) => {
        const $pc = pCards.eq(i);
        if (!$pc.length) return;
        const svg = $pc.find('strong svg');
        const svgHtml = svg.length ? $.html(svg) + ' ' : '';
        $pc.find('strong').html(`${svgHtml}${cheerio.load('')('<span>').text(sp.title || '').html()}`);
        $pc.find('span').text(sp.desc || '');
      });
    }
  }

  // 15. Money Breakdown
  if (sec.moneyBreakdown) {
    const sM = secs.eq(9);
    if (sec.moneyBreakdown.pill) sM.find('.pill').first().text(sec.moneyBreakdown.pill);
    if (sec.moneyBreakdown.title) sM.find('h2').first().text(sec.moneyBreakdown.title);
    if (sec.moneyBreakdown.subtitle) sM.find('.text-center p').first().text(sec.moneyBreakdown.subtitle);
    if (Array.isArray(sec.moneyBreakdown.items) && sec.moneyBreakdown.items.length > 0) {
      const grid = sM.find('.about-money-grid').first();
      const firstC = grid.children('div').first();
      if (grid.length && firstC.length) {
        const tmpl = $.html(firstC);
        grid.empty();
        sec.moneyBreakdown.items.forEach((mi) => {
          const $el = cheerio.load(`<div class="_w">${tmpl}</div>`)('._w > div').first();
          $el.children('div').first().text(mi.percent || '');
          $el.find('strong').text(mi.title || '');
          $el.find('span').text(mi.desc || '');
          grid.append('\n' + $.html($el));
        });
      }
    }
  }

  // 16 & 17. Proof Wall
  if (sec.proofWall) {
    const sP = $('#proof-wall').length ? $('#proof-wall') : secs.eq(10);
    if (sec.proofWall.pill) sP.find('.pill').first().text(sec.proofWall.pill);
    if (sec.proofWall.title) sP.find('h2').first().text(sec.proofWall.title);
    if (sec.proofWall.subtitle) sP.find('.text-center p').first().text(sec.proofWall.subtitle);
    if (Array.isArray(sec.proofWall.items)) {
      const cards = sP.find('.proof-card');
      sec.proofWall.items.forEach((pi, i) => {
        const $c = cards.eq(i);
        if (!$c.length) return;
        $c.find('h4').text(pi.title || '');
        $c.children('div').eq(1).text(pi.authority || '');
        $c.find('p').text(pi.desc || '');
        const btn = $c.find('.open-license-modal').first();
        if (btn.length) {
          btn.attr('data-title', pi.title || '');
          if (pi.modalDesc) btn.attr('data-desc', pi.modalDesc);
        }
      });
    }
  }

  // 18 & 19. Office & Never Promise
  if (sec.officeAndPromises) {
    const sO = secs.eq(11);
    const cols = sO.find('.about-split-grid > div');
    const c0 = cols.eq(0);
    if (sec.officeAndPromises.officePill) c0.find('.pill').first().text(sec.officeAndPromises.officePill);
    if (sec.officeAndPromises.officeTitle) c0.find('h3').first().text(sec.officeAndPromises.officeTitle);
    if (sec.officeAndPromises.officeIntro) c0.children('p').first().text(sec.officeAndPromises.officeIntro);
    const offBox = c0.find('div[style*="background: #f8fafc"]').first();
    const offParas = offBox.find('p');
    if (sec.officeAndPromises.address) offParas.eq(0).text(sec.officeAndPromises.address);
    if (sec.officeAndPromises.hoursHtml) offParas.eq(1).html(sec.officeAndPromises.hoursHtml);
    if (sec.officeAndPromises.hotline) offParas.eq(2).text(sec.officeAndPromises.hotline);

    const c1 = cols.eq(1);
    if (sec.officeAndPromises.promisePill) c1.find('.pill').first().text(sec.officeAndPromises.promisePill);
    if (sec.officeAndPromises.promiseTitle) c1.find('h3').first().text(sec.officeAndPromises.promiseTitle);
    if (Array.isArray(sec.officeAndPromises.promises)) {
      const pCards = c1.find('div[style*="background: #fff1f2"]');
      sec.officeAndPromises.promises.forEach((pr, i) => {
        const $pc = pCards.eq(i);
        if (!$pc.length) return;
        $pc.find('strong').text(pr.title || '');
        $pc.find('span').text(pr.desc || '');
      });
    }
  }

  // 21 & 22. Stories & Journal
  if (sec.storiesAndJournal) {
    const sSt = secs.eq(12);
    if (sec.storiesAndJournal.pill) sSt.find('.pill').first().text(sec.storiesAndJournal.pill);
    if (sec.storiesAndJournal.title) sSt.find('h2').first().text(sec.storiesAndJournal.title);
    if (sec.storiesAndJournal.subtitle) sSt.find('.text-center p').first().text(sec.storiesAndJournal.subtitle);
    const cols = sSt.find('.about-split-grid > div');
    const cs = cols.eq(0);
    if (sec.storiesAndJournal.storyAvatar) cs.find('img').attr('src', toAboutImgSrc(sec.storiesAndJournal.storyAvatar));
    if (sec.storiesAndJournal.storyName) cs.find('strong').first().text(sec.storiesAndJournal.storyName);
    if (sec.storiesAndJournal.storyMeta) cs.find('span').first().text(sec.storiesAndJournal.storyMeta);
    if (sec.storiesAndJournal.storyQuote) cs.find('p').first().text(`"${sec.storiesAndJournal.storyQuote}"`);
    const cj = cols.eq(1);
    if (sec.storiesAndJournal.journalTitle) cj.find('strong').first().text(sec.storiesAndJournal.journalTitle);
    if (sec.storiesAndJournal.journalMeta) cj.find('span').first().text(sec.storiesAndJournal.journalMeta);
    if (sec.storiesAndJournal.journalBody) cj.find('p').first().text(`"${sec.storiesAndJournal.journalBody}"`);
  }

  // 23. Regions
  if (sec.regions) {
    const sR = secs.eq(13);
    if (sec.regions.pill) sR.find('.pill').first().text(sec.regions.pill);
    if (sec.regions.title) sR.find('h2').first().text(sec.regions.title);
    if (sec.regions.subtitle) sR.find('.text-center p').first().text(sec.regions.subtitle);
    if (Array.isArray(sec.regions.items) && sec.regions.items.length > 0) {
      const grid = sR.find('.about-regions-grid').first();
      const firstA = grid.find('a.region-hub-card').first();
      if (grid.length && firstA.length) {
        const tmpl = $.html(firstA);
        grid.empty();
        sec.regions.items.forEach((ri) => {
          const $a = cheerio.load(`<div class="_w">${tmpl}</div>`)('a.region-hub-card').first();
          if (ri.href) $a.attr('href', ri.href);
          const svg = $a.find('svg');
          const svgHtml = svg.length ? $.html(svg) + '\n            ' : '';
          $a.html(`${svgHtml}${cheerio.load('')('<span>').text(ri.label || '').html()}`);
          grid.append('\n' + $.html($a));
        });
      }
    }
  }

  // 24. FAQs
  if (sec.faqs) {
    const sF = $('#faq').length ? $('#faq') : secs.eq(14);
    if (sec.faqs.subtitle) sF.find('.faq-subtitle-text').first().text(sec.faqs.subtitle);
    if (Array.isArray(sec.faqs.categories)) {
      sec.faqs.categories.forEach((cat) => {
        const panel = sF.find(`#faq-cat-${cat.key}`).first();
        if (!panel.length || !Array.isArray(cat.items)) return;
        const firstAcc = panel.find('.faq-accordion-item').first();
        if (!firstAcc.length) return;
        const tmpl = $.html(firstAcc);
        panel.empty();
        cat.items.forEach((item, idx) => {
          const $it = cheerio.load(`<div class="_w">${tmpl}</div>`)('.faq-accordion-item').first();
          $it.toggleClass('active', idx === 0);
          $it.find('.faq-question-title').text(item.question || '');
          $it.find('.faq-accordion-body p').first().text(item.answer || '');
          panel.append('\n' + $.html($it));
        });
      });
    }
  }

  // 25 & 26. Bottom CTA
  if (sec.bottomCta) {
    const sCta = secs.eq(15);
    if (sec.bottomCta.pill) sCta.find('.pill').first().text(sec.bottomCta.pill);
    if (sec.bottomCta.title) sCta.find('h2').first().text(sec.bottomCta.title);
    if (sec.bottomCta.body) sCta.find('p').first().text(sec.bottomCta.body);
    if (sec.bottomCta.primaryLabel) sCta.find('button.open-inquiry-btn').first().text(sec.bottomCta.primaryLabel);
    const waBtn = sCta.find('a[href*="wa.me"]').first();
    if (waBtn.length) {
      if (sec.bottomCta.whatsappUrl) waBtn.attr('href', sec.bottomCta.whatsappUrl);
      if (sec.bottomCta.whatsappLabel) {
        const svg = waBtn.find('svg');
        const svgHtml = svg.length ? $.html(svg) + '\n            ' : '';
        waBtn.html(`${svgHtml}${cheerio.load('')('<span>').text(sec.bottomCta.whatsappLabel).html()}`);
      }
    }
  }

  return $.html();
}

function loadAboutDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'about-us', 'index.html');
  if (!fs.existsSync(filePath)) return null;
  return extractAboutPageSections(fs.readFileSync(filePath, 'utf8'));
}

module.exports = {
  extractAboutPageSections,
  syncAboutPageDom,
  loadAboutDefaultsFromHtml
};
