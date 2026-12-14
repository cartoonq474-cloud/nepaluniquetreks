'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const CHAT_BUBBLE_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>`;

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

function stripTags(html) {
  const $ = cheerio.load(`<div>${html || ''}</div>`, { decodeEntities: true });
  return cleanText($('div').text());
}

function sanitizeHref(href) {
  const s = String(href || '').trim();
  if (!s) return '#';
  if (/^(https?:|mailto:|tel:|\/|\.\.\/|\.)/i.test(s)) return s;
  return '#';
}

function extractSvgHtml($, $el) {
  const svg = $el.find('svg').first();
  if (!svg.length) return '';
  return $.html(svg);
}

/**
 * Extracts all editable sections of contact-us/index.html into a structured JSON object.
 */
function extractContactPageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  // 1. Contact Hero
  const sHero = $('section.contact-hero');
  const heroBadgeText = cleanText(sHero.find('.contact-hero-badge').text());
  const heroPills = [];
  sHero.find('.contact-hero-pills > a.contact-hero-pill').each((_i, el) => {
    const $a = $(el);
    heroPills.push({
      label: cleanText($a.find('span').last().text() || $a.text()),
      href: $a.attr('href') || '#',
      isWhatsapp: $a.hasClass('pill-whatsapp')
    });
  });

  // 2. Consultation Form Card Header & Submit Actions
  const sFormCard = $('.contact-form-card');
  const formKicker = cleanText(sFormCard.find('.contact-form-kicker').text());
  const formTitle = cleanText(sFormCard.find('.contact-form-title').text());
  const formDescHtml = cleanText(sFormCard.find('.contact-form-desc').html());
  const submitLabel = cleanText(sFormCard.find('#c-submit-btn .btn-text').text());
  const submitSubtext = cleanText(sFormCard.find('.inq-btn-subtext span').text());
  const waAltEl = sFormCard.find('a.inq-whatsapp-alt');
  const formAutoresponse = sFormCard.find('input[name="_autoresponse"]').attr('value') || '';

  // 3. Contact Info Cards Stack (.contact-cards-stack)
  const cards = $('.contact-cards-stack > .contact-info-card');

  // Card 1: Headquarters
  const cOffice = cards.eq(0);
  const officeP = cOffice.find('.contact-info-body > p').first();
  const officeRawLines = (officeP.html() || '')
    .split(/<br\s*\/?>/i)
    .map((frag) => stripTags(frag))
    .filter(Boolean);
  const officeBadges = [];
  cOffice.find('.contact-badge-strip .contact-mini-badge').each((_i, el) => {
    officeBadges.push(cleanText($(el).text()));
  });
  const officeMapLink = cOffice.find('.contact-info-body a').first();

  // Card 2: Phone & Direct Lines
  const cLines = cards.eq(1);
  const lineParas = cLines.find('.contact-info-body > p');
  const directPhoneLink = lineParas.eq(0).find('a').first();
  const waLineLink = lineParas.eq(1).find('a').first();
  const emailLinks = lineParas.eq(2).find('a');
  const hoursDiv = cLines.find('.contact-info-body > div').last();
  const hoursParts = (hoursDiv.html() || '').split(/<br\s*\/?>/i);
  const workingHours = stripTags(hoursParts[0] || '').replace(/^Office Working Hours:\s*/i, '');
  const emergencyNote = stripTags(hoursParts[1] || hoursDiv.find('span').last().text() || '');

  // Card 3: Reviews & Official Socials
  const cSocial = cards.eq(2);
  const socialLinks = [];
  cSocial.find('.contact-social-grid > a.contact-social-btn').each((_i, el) => {
    const $a = $(el);
    socialLinks.push({
      label: cleanText($a.find('span').last().text() || $a.text()),
      href: $a.attr('href') || '#'
    });
  });

  // 4. Interactive Map Section
  const sMap = $('section.contact-map-section');
  const mapHeader = sMap.find('.contact-map-header');
  const mapFloat = sMap.find('.contact-map-floating-card');
  const mapDirectionsLink = mapFloat.find('a').first();

  // 5. Categorized FAQs
  const sFaq = $('section#faq.faq-section');
  const faqTitleEl = sFaq.find('h2.faq-title-main').clone();
  const faqHighlight = cleanText(faqTitleEl.find('span').text());
  faqTitleEl.find('span').remove();
  const faqTitlePrefix = cleanText(faqTitleEl.text());

  const faqCategories = [];
  sFaq.find('.faq-pill-nav > .faq-category-btn').each((_i, btn) => {
    const key = $(btn).attr('data-faq-cat') || `cat-${_i + 1}`;
    const label = cleanText($(btn).text());
    const items = [];
    sFaq.find(`#faq-cat-${key} .faq-accordion-item`).each((_j, item) => {
      items.push({
        question: cleanText($(item).find('.faq-question-title').text()),
        answerHtml: cleanText($(item).find('.faq-accordion-body p').html() || $(item).find('.faq-accordion-body').text())
      });
    });
    faqCategories.push({ key, label, items });
  });

  return {
    hero: {
      badge: heroBadgeText,
      title: cleanText(sHero.find('h1.contact-hero-title').text()),
      subtitle: cleanText(sHero.find('p.contact-hero-subtitle').text()),
      pills: heroPills
    },
    formCard: {
      kicker: formKicker,
      title: formTitle,
      descHtml: formDescHtml,
      submitLabel,
      submitSubtext,
      whatsappLabel: cleanText(waAltEl.find('span').last().text() || waAltEl.text()),
      whatsappHref: waAltEl.attr('href') || '',
      autoresponse: formAutoresponse
    },
    officeCard: {
      title: cleanText(cOffice.find('.contact-info-title').text()),
      companyName: officeRawLines[0] || 'Nepal Unique Treks & Expeditions Pvt. Ltd.',
      streetAddress: officeRawLines[1] || '',
      cityPostal: officeRawLines[2] || '',
      badges: officeBadges,
      mapsLabel: cleanText(officeMapLink.find('span').last().text() || officeMapLink.text()),
      mapsUrl: officeMapLink.attr('href') || ''
    },
    directLinesCard: {
      title: cleanText(cLines.find('.contact-info-title').text()),
      phoneLabel: cleanText(lineParas.eq(0).find('span').first().text()),
      phoneDisplay: cleanText(directPhoneLink.text()),
      phoneHref: directPhoneLink.attr('href') || '',
      whatsappLabel: cleanText(lineParas.eq(1).find('span').first().text()),
      whatsappDisplay: cleanText(waLineLink.text()),
      whatsappHref: waLineLink.attr('href') || '',
      emailLabel: cleanText(lineParas.eq(2).find('span').first().text()),
      primaryEmail: cleanText(emailLinks.eq(0).text()),
      secondaryEmail: cleanText(emailLinks.eq(1).text()),
      workingHours,
      emergencyNote
    },
    socialsCard: {
      title: cleanText(cSocial.find('.contact-info-title').text()),
      intro: cleanText(cSocial.find('.contact-info-body > p').first().text()),
      links: socialLinks
    },
    mapSection: {
      eyebrow: cleanText(mapHeader.find('span').first().text()),
      title: cleanText(mapHeader.find('h2').first().text()),
      subtitle: cleanText(mapHeader.find('p').first().text()),
      embedUrl: sMap.find('iframe.contact-map-iframe').attr('src') || '',
      cardStatus: cleanText(mapFloat.find('strong').first().text()),
      cardAddress: cleanText(mapFloat.find('p').first().text()),
      directionsLabel: cleanText(mapDirectionsLink.find('span').last().text() || mapDirectionsLink.text()),
      directionsUrl: mapDirectionsLink.attr('href') || ''
    },
    faqs: {
      titlePrefix: faqTitlePrefix || 'Frequently Asked',
      titleHighlight: faqHighlight || 'Questions',
      subtitle: cleanText(sFaq.find('p.faq-subtitle-text').text()),
      categories: faqCategories
    }
  };
}

function updateContactJsonLd($, data, seo) {
  const jsonLdScript = $('script[type="application/ld+json"]').first();
  if (!jsonLdScript.length) return;
  let parsed;
  try {
    parsed = JSON.parse(jsonLdScript.html() || '{}');
  } catch (_err) {
    return;
  }
  const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [];
  for (const node of graph) {
    if (node['@type'] === 'TravelAgency') {
      if (data.directLinesCard && data.directLinesCard.phoneDisplay) {
        node.telephone = data.directLinesCard.phoneDisplay.replace(/\s+/g, '');
      }
      if (data.directLinesCard && data.directLinesCard.primaryEmail) {
        node.email = data.directLinesCard.primaryEmail;
      }
      if (data.officeCard && data.officeCard.streetAddress) {
        node.address = node.address || {};
        node.address.streetAddress = data.officeCard.streetAddress;
      }
      if (data.socialsCard && Array.isArray(data.socialsCard.links) && data.socialsCard.links.length) {
        const urls = data.socialsCard.links
          .map((l) => String(l.href || '').trim())
          .filter((u) => /^https?:\/\//i.test(u));
        if (urls.length) node.sameAs = urls;
      }
    } else if (node['@type'] === 'ContactPage') {
      if (seo && seo.metaTitle) node.name = seo.metaTitle;
      if (seo && seo.metaDescription) node.description = seo.metaDescription;
    } else if (node['@type'] === 'FAQPage' && data.faqs && Array.isArray(data.faqs.categories)) {
      const mainEntity = [];
      for (const cat of data.faqs.categories) {
        for (const item of Array.isArray(cat.items) ? cat.items : []) {
          if (!item.question) continue;
          mainEntity.push({
            '@type': 'Question',
            name: cleanText(item.question),
            acceptedAnswer: {
              '@type': 'Answer',
              text: stripTags(item.answerHtml || item.answer || '')
            }
          });
        }
      }
      if (mainEntity.length) node.mainEntity = mainEntity;
    }
  }
  jsonLdScript.html(`\n  ${JSON.stringify(parsed, null, 2).replace(/\n/g, '\n  ')}\n  `);
}

/**
 * Applies structured Page sectionsJson & SEO fields back into contact-us/index.html DOM.
 */
function syncContactPageDom(rawHtml, page) {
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
    const sHero = $('section.contact-hero');
    const badgeEl = sHero.find('.contact-hero-badge');
    if (sec.hero.badge && badgeEl.length) {
      const svg = extractSvgHtml($, badgeEl);
      badgeEl.html(`${svg ? `${svg}\n          ` : ''}${escapeHtml(sec.hero.badge)}`);
    }
    if (sec.hero.title) sHero.find('h1.contact-hero-title').text(sec.hero.title);
    else if (page && page.title) sHero.find('h1.contact-hero-title').text(page.title);
    if (sec.hero.subtitle) sHero.find('p.contact-hero-subtitle').text(sec.hero.subtitle);
    if (Array.isArray(sec.hero.pills)) {
      const existingPills = sHero.find('.contact-hero-pills > a.contact-hero-pill');
      sec.hero.pills.forEach((pill, i) => {
        const $p = existingPills.eq(i);
        if (!$p.length) return;
        if (pill.href) $p.attr('href', sanitizeHref(pill.href));
        if (pill.label) $p.find('span').last().text(pill.label);
      });
    }
  }

  // 2. Consultation Form Card
  if (sec.formCard) {
    const sFormCard = $('.contact-form-card');
    if (sec.formCard.kicker) sFormCard.find('.contact-form-kicker').text(sec.formCard.kicker);
    if (sec.formCard.title) sFormCard.find('.contact-form-title').text(sec.formCard.title);
    if (sec.formCard.descHtml !== undefined) sFormCard.find('.contact-form-desc').html(sec.formCard.descHtml);
    if (sec.formCard.submitLabel) sFormCard.find('#c-submit-btn .btn-text').text(sec.formCard.submitLabel);
    if (sec.formCard.submitSubtext) sFormCard.find('.inq-btn-subtext span').text(sec.formCard.submitSubtext);
    const waAlt = sFormCard.find('a.inq-whatsapp-alt');
    if (waAlt.length) {
      if (sec.formCard.whatsappHref) waAlt.attr('href', sanitizeHref(sec.formCard.whatsappHref));
      if (sec.formCard.whatsappLabel) waAlt.find('span').last().text(sec.formCard.whatsappLabel);
    }
    if (sec.formCard.autoresponse) {
      sFormCard.find('input[name="_autoresponse"]').attr('value', sec.formCard.autoresponse);
    }
  }

  // 3. Info Cards Stack
  const cards = $('.contact-cards-stack > .contact-info-card');
  if (sec.officeCard && cards.eq(0).length) {
    const cOffice = cards.eq(0);
    if (sec.officeCard.title) cOffice.find('.contact-info-title').text(sec.officeCard.title);
    cOffice.find('.contact-info-body > p').first().html(
      `<strong>${escapeHtml(sec.officeCard.companyName || '')}</strong><br>${escapeHtml(sec.officeCard.streetAddress || '')}<br>${escapeHtml(sec.officeCard.cityPostal || '')}`
    );
    if (Array.isArray(sec.officeCard.badges)) {
      cOffice.find('.contact-badge-strip').html(
        sec.officeCard.badges
          .map((b) => String(b || '').trim())
          .filter(Boolean)
          .map((b) => `<span class="contact-mini-badge">${escapeHtml(b)}</span>`)
          .join('\n                ')
      );
    }
    const mapLink = cOffice.find('.contact-info-body a').first();
    if (mapLink.length) {
      if (sec.officeCard.mapsUrl) mapLink.attr('href', sanitizeHref(sec.officeCard.mapsUrl));
      if (sec.officeCard.mapsLabel) mapLink.find('span').last().text(sec.officeCard.mapsLabel);
    }
  }

  if (sec.directLinesCard && cards.eq(1).length) {
    const cLines = cards.eq(1);
    const dl = sec.directLinesCard;
    if (dl.title) cLines.find('.contact-info-title').text(dl.title);
    const lineParas = cLines.find('.contact-info-body > p');
    if (lineParas.eq(0).length) {
      if (dl.phoneLabel) lineParas.eq(0).find('span').first().text(dl.phoneLabel);
      const aPhone = lineParas.eq(0).find('a').first();
      if (dl.phoneHref) aPhone.attr('href', sanitizeHref(dl.phoneHref));
      if (dl.phoneDisplay) aPhone.text(dl.phoneDisplay);
    }
    if (lineParas.eq(1).length) {
      if (dl.whatsappLabel) lineParas.eq(1).find('span').first().text(dl.whatsappLabel);
      const aWa = lineParas.eq(1).find('a').first();
      if (dl.whatsappHref) aWa.attr('href', sanitizeHref(dl.whatsappHref));
      if (dl.whatsappDisplay) {
        const waSvg = extractSvgHtml($, aWa);
        aWa.html(`${waSvg ? `${waSvg}\n                  ` : ''}${escapeHtml(dl.whatsappDisplay)}`);
      }
    }
    if (lineParas.eq(2).length) {
      if (dl.emailLabel) lineParas.eq(2).find('span').first().text(dl.emailLabel);
      const emails = lineParas.eq(2).find('a');
      if (dl.primaryEmail && emails.eq(0).length) {
        emails.eq(0).attr('href', `mailto:${dl.primaryEmail}`).text(dl.primaryEmail);
      }
      if (dl.secondaryEmail && emails.eq(1).length) {
        emails.eq(1).attr('href', `mailto:${dl.secondaryEmail}`).text(dl.secondaryEmail);
      }
    }
    const hoursDiv = cLines.find('.contact-info-body > div').last();
    if (hoursDiv.length && (dl.workingHours || dl.emergencyNote)) {
      hoursDiv.html(
        `<strong>Office Working Hours:</strong> ${escapeHtml(dl.workingHours || '')}<br>\n                <span style="color: #16A34A; font-weight: 700;">${escapeHtml(dl.emergencyNote || '')}</span>`
      );
    }
  }

  if (sec.socialsCard && cards.eq(2).length) {
    const cSocial = cards.eq(2);
    if (sec.socialsCard.title) cSocial.find('.contact-info-title').text(sec.socialsCard.title);
    if (sec.socialsCard.intro) cSocial.find('.contact-info-body > p').first().text(sec.socialsCard.intro);
    if (Array.isArray(sec.socialsCard.links)) {
      const btns = cSocial.find('.contact-social-grid > a.contact-social-btn');
      sec.socialsCard.links.forEach((lnk, i) => {
        const $b = btns.eq(i);
        if (!$b.length) return;
        if (lnk.href) $b.attr('href', sanitizeHref(lnk.href));
        if (lnk.label) $b.find('span').last().text(lnk.label);
      });
    }
  }

  // 4. Interactive Map Section
  if (sec.mapSection) {
    const sMap = $('section.contact-map-section');
    const hdr = sMap.find('.contact-map-header');
    if (sec.mapSection.eyebrow) hdr.find('span').first().text(sec.mapSection.eyebrow);
    if (sec.mapSection.title) hdr.find('h2').first().text(sec.mapSection.title);
    if (sec.mapSection.subtitle) hdr.find('p').first().text(sec.mapSection.subtitle);
    if (sec.mapSection.embedUrl) {
      sMap.find('iframe.contact-map-iframe').attr('src', sanitizeHref(sec.mapSection.embedUrl));
    }
    const fl = sMap.find('.contact-map-floating-card');
    if (sec.mapSection.cardStatus) fl.find('strong').first().text(sec.mapSection.cardStatus);
    if (sec.mapSection.cardAddress) fl.find('p').first().text(sec.mapSection.cardAddress);
    const dirA = fl.find('a').first();
    if (dirA.length) {
      if (sec.mapSection.directionsUrl) dirA.attr('href', sanitizeHref(sec.mapSection.directionsUrl));
      if (sec.mapSection.directionsLabel) dirA.find('span').last().text(sec.mapSection.directionsLabel);
    }
  }

  // 5. Categorized FAQs
  if (sec.faqs) {
    const sFaq = $('section#faq.faq-section');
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
        .join('\n            ');
      sFaq.find('.faq-pill-nav').html(navHtml);

      const panelsHtml = sec.faqs.categories
        .map((cat, cIdx) => {
          const safeKey = String(cat.key || `cat-${cIdx + 1}`).replace(/[^a-z0-9_-]/gi, '');
          const items = Array.isArray(cat.items) ? cat.items : [];
          const itemsHtml = items
            .map((it, iIdx) => {
              const isOpen = cIdx === 0 && iIdx === 0;
              return `
            <div class="faq-accordion-item${isOpen ? ' active' : ''}">
              <div class="faq-accordion-header">
                <div class="faq-header-left">
                  <div class="faq-icon-bubble">
                    ${CHAT_BUBBLE_SVG}
                  </div>
                  <h3 class="faq-question-title">${escapeHtml(it.question || '')}</h3>
                </div>
                <span class="faq-chevron" aria-hidden="true">&#9660;</span>
              </div>
              <div class="faq-accordion-body">
                <p>${it.answerHtml || escapeHtml(it.answer || '')}</p>
              </div>
            </div>`;
            })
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

  // 6. Sync JSON-LD Structured Data
  updateContactJsonLd($, sec, seo);

  return $.html();
}

function loadContactDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'contact-us', 'index.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractContactPageSections(rawHtml);
}

module.exports = {
  extractContactPageSections,
  syncContactPageDom,
  loadContactDefaultsFromHtml
};
