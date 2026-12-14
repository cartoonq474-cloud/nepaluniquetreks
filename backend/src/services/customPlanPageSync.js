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

function sanitizeHref(href) {
  const s = String(href || '').trim();
  if (!s) return '#';
  if (/^(https?:|mailto:|tel:|\/|\.\.\/|\.)/i.test(s)) return s;
  return '#';
}

function extractOptions($, selectSelector) {
  const opts = [];
  $(selectSelector)
    .find('option')
    .each((_i, el) => {
      const $o = $(el);
      opts.push({
        value: $o.attr('value') || cleanText($o.text()),
        label: cleanText($o.text()),
        selected: $o.attr('selected') !== undefined
      });
    });
  return opts;
}

function syncOptions($, selectSelector, options) {
  if (!Array.isArray(options) || !options.length) return;
  const $sel = $(selectSelector);
  if (!$sel.length) return;
  const html = options
    .filter((o) => o && (o.label || o.value))
    .map((o) => {
      const val = o.value || cleanText(o.label).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const selAttr = o.selected ? ' selected' : '';
      return `<option value="${escapeHtml(val)}"${selAttr}>${escapeHtml(o.label || val)}</option>`;
    })
    .join('\n                    ');
  $sel.html(`\n                    ${html}\n                  `);
}

/**
 * Extracts all editable sections of custom-plan.html into a structured JSON object.
 */
function extractCustomPlanPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  // 1. Hero
  const sHero = $('section.custom-plan-hero-section');

  // 2. Form Card
  const sFormCard = $('.custom-plan-form-card');
  const formHeaderWrap = sFormCard.children('div').first();
  const steps = sFormCard.find('.custom-plan-step-block');

  // Step 3 Notes & Submit
  const travInput = $('#custom-travelers');

  // 3. Sidebar: Why Custom Card + WhatsApp Direct Consultation
  const whyCard = $('.why-custom-card');
  const whyItems = [];
  whyCard.find('ul.why-custom-list > li.why-custom-item').each((_i, el) => {
    const $txt = $(el).find('.why-custom-text');
    const boldTitle = cleanText($txt.find('strong').first().text()).replace(/:$/, '');
    const $clone = $txt.clone();
    $clone.find('strong').first().remove();
    const desc = cleanText($clone.text());
    whyItems.push({ boldTitle, desc });
  });

  const waCard = $('.whatsapp-consult-card');
  const waBtn = waCard.find('a.whatsapp-consult-btn');

  return {
    hero: {
      pill: cleanText(sHero.find('.pill').first().text()),
      title: cleanText(sHero.find('h1.custom-plan-hero-title').text()),
      desc: cleanText(sHero.find('p.custom-plan-hero-desc').text())
    },
    formCard: {
      badge: cleanText(formHeaderWrap.find('.badge').first().text()),
      title: cleanText(formHeaderWrap.find('h2').first().text()),
      desc: cleanText(formHeaderWrap.find('p').first().text()),
      step1Heading: cleanText(steps.eq(0).find('.custom-plan-step-heading').text()),
      step2Heading: cleanText(steps.eq(1).find('.custom-plan-step-heading').text()),
      step3Heading: cleanText(steps.eq(2).find('.custom-plan-step-heading').text()),
      regionLabel: cleanText($('label[for="custom-region"]').text()),
      regions: extractOptions($, '#custom-region'),
      durationLabel: cleanText($('label[for="custom-duration"]').text()),
      durations: extractOptions($, '#custom-duration'),
      accLabel: cleanText($('label[for="custom-acc"]').text()),
      accommodations: extractOptions($, '#custom-acc'),
      heliLabel: cleanText($('label[for="custom-heli"]').text()),
      helicopters: extractOptions($, '#custom-heli'),
      paceLabel: cleanText($('label[for="custom-pace"]').text()),
      paces: extractOptions($, '#custom-pace'),
      travelersLabel: cleanText($('label[for="custom-travelers"]').text()),
      defaultTravelers: Number(travInput.attr('value') || 2),
      maxTravelers: Number(travInput.attr('max') || 25),
      notesLabel: cleanText($('label[for="cust-notes"]').text()),
      notesPlaceholder: $('#cust-notes').attr('placeholder') || '',
      submitLabel: cleanText($('#custom-plan-submit-btn span').first().text())
    },
    whyCard: {
      title: cleanText(whyCard.find('h3.why-custom-title').text()),
      items: whyItems
    },
    whatsappCard: {
      badge: cleanText(waCard.find('.badge').first().text()),
      title: cleanText(waCard.find('h4.whatsapp-consult-title').text()),
      desc: cleanText(waCard.find('p.whatsapp-consult-desc').text()),
      buttonLabel: cleanText(waBtn.find('span').last().text() || waBtn.text()),
      whatsappHref: waBtn.attr('href') || ''
    }
  };
}

/**
 * Applies structured Page sectionsJson & SEO fields back into custom-plan.html DOM.
 */
function syncCustomPlanPageDom(rawHtml, page) {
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
  }
  if (seo.canonicalUrl) {
    $('link[rel="canonical"]').first().attr('href', seo.canonicalUrl);
    $('meta[property="og:url"]').first().attr('content', seo.canonicalUrl);
  }

  // 1. Hero
  if (sec.hero) {
    const sHero = $('section.custom-plan-hero-section');
    if (sec.hero.pill) sHero.find('.pill').first().text(sec.hero.pill);
    if (sec.hero.title) sHero.find('h1.custom-plan-hero-title').text(sec.hero.title);
    else if (page && page.title) sHero.find('h1.custom-plan-hero-title').text(page.title);
    if (sec.hero.desc) sHero.find('p.custom-plan-hero-desc').text(sec.hero.desc);
  }

  // 2. Form Card
  if (sec.formCard) {
    const f = sec.formCard;
    const sFormCard = $('.custom-plan-form-card');
    const formHeaderWrap = sFormCard.children('div').first();
    if (f.badge) formHeaderWrap.find('.badge').first().text(f.badge);
    if (f.title) formHeaderWrap.find('h2').first().text(f.title);
    if (f.desc) formHeaderWrap.find('p').first().text(f.desc);

    const steps = sFormCard.find('.custom-plan-step-block');
    if (f.step1Heading) steps.eq(0).find('.custom-plan-step-heading').text(f.step1Heading);
    if (f.step2Heading) steps.eq(1).find('.custom-plan-step-heading').text(f.step2Heading);
    if (f.step3Heading) steps.eq(2).find('.custom-plan-step-heading').text(f.step3Heading);

    if (f.regionLabel) $('label[for="custom-region"]').text(f.regionLabel);
    syncOptions($, '#custom-region', f.regions);

    if (f.durationLabel) $('label[for="custom-duration"]').text(f.durationLabel);
    syncOptions($, '#custom-duration', f.durations);

    if (f.accLabel) $('label[for="custom-acc"]').text(f.accLabel);
    syncOptions($, '#custom-acc', f.accommodations);

    if (f.heliLabel) $('label[for="custom-heli"]').text(f.heliLabel);
    syncOptions($, '#custom-heli', f.helicopters);

    if (f.paceLabel) $('label[for="custom-pace"]').text(f.paceLabel);
    syncOptions($, '#custom-pace', f.paces);

    if (f.travelersLabel) $('label[for="custom-travelers"]').text(f.travelersLabel);
    if (f.defaultTravelers) $('#custom-travelers').attr('value', String(f.defaultTravelers));
    if (f.maxTravelers) $('#custom-travelers').attr('max', String(f.maxTravelers));

    if (f.notesLabel) $('label[for="cust-notes"]').text(f.notesLabel);
    if (f.notesPlaceholder) $('#cust-notes').attr('placeholder', f.notesPlaceholder);
    if (f.submitLabel) $('#custom-plan-submit-btn span').first().text(f.submitLabel);
  }

  // 3. Why Custom Sidebar Card
  if (sec.whyCard) {
    const whyCard = $('.why-custom-card');
    if (sec.whyCard.title) whyCard.find('h3.why-custom-title').text(sec.whyCard.title);
    if (Array.isArray(sec.whyCard.items)) {
      const existingLis = whyCard.find('ul.why-custom-list > li.why-custom-item');
      sec.whyCard.items.forEach((it, idx) => {
        const $li = existingLis.eq(idx);
        if (!$li.length) return;
        const bold = it.boldTitle ? `<strong>${escapeHtml(it.boldTitle)}:</strong> ` : '';
        $li.find('.why-custom-text').html(`${bold}${escapeHtml(it.desc || '')}`);
      });
    }
  }

  // 4. WhatsApp Direct Consultation Card
  if (sec.whatsappCard) {
    const waCard = $('.whatsapp-consult-card');
    if (sec.whatsappCard.badge) waCard.find('.badge').first().text(sec.whatsappCard.badge);
    if (sec.whatsappCard.title) waCard.find('h4.whatsapp-consult-title').text(sec.whatsappCard.title);
    if (sec.whatsappCard.desc) waCard.find('p.whatsapp-consult-desc').text(sec.whatsappCard.desc);
    const waBtn = waCard.find('a.whatsapp-consult-btn');
    if (waBtn.length) {
      if (sec.whatsappCard.whatsappHref) waBtn.attr('href', sanitizeHref(sec.whatsappCard.whatsappHref));
      if (sec.whatsappCard.buttonLabel) waBtn.find('span').last().text(sec.whatsappCard.buttonLabel);
    }
  }

  return $.html();
}

function loadCustomPlanDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'custom-plan.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractCustomPlanPageSections(rawHtml);
}

module.exports = {
  extractCustomPlanPageSections,
  syncCustomPlanPageDom,
  loadCustomPlanDefaultsFromHtml
};
