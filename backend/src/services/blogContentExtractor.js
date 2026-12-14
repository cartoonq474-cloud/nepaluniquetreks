'use strict';

const cheerio = require('cheerio');
const mapper = require('./packageDomMapper');

/**
 * Computes word count across lead, quick answer, sections, and FAQs.
 */
function computeBlogWordCount(lead, quickAnswerJson, sectionsJson, faqJson) {
  const parts = [String(lead || '').replace(/<[^>]+>/g, ' ')];
  if (quickAnswerJson && typeof quickAnswerJson === 'object') {
    parts.push(quickAnswerJson.title || '');
    parts.push(String(quickAnswerJson.content || quickAnswerJson.contentHtml || '').replace(/<[^>]+>/g, ' '));
  }
  if (Array.isArray(sectionsJson)) {
    for (const sec of sectionsJson) {
      parts.push(sec.h2 || '');
      parts.push(String(sec.content || '').replace(/<[^>]+>/g, ' '));
    }
  }
  if (Array.isArray(faqJson)) {
    for (const faq of faqJson) {
      parts.push(faq.q || faq.question || '');
      parts.push(String(faq.a || faq.answer || faq.answerHtml || '').replace(/<[^>]+>/g, ' '));
    }
  }
  return parts.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Splits a "Category · Subcategory" badge string into normalized slug, name, and subCategory.
 */
function splitBlogCategory(rawLabel) {
  const cleanLabel = String(rawLabel || 'Trekking Guides')
    .replace(/\s*Continue Reading\s*$/i, '')
    .trim();
  const parts = cleanLabel.split('·').map((p) => p.trim()).filter(Boolean);
  const catName = parts[0] || 'Trekking Guides';
  const subCategory = parts.length > 1 ? parts.slice(1).join(' · ') : null;
  const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trekking-guides';
  return { catName, catSlug, subCategory };
}

/**
 * Extracts structured blog sections, categorized FAQs, quick-answer box, lead, and hero image
 * from an existing static /blog/<slug>/index.html document.
 */
function extractBlogArticleFromHtml(rawHtml, slug) {
  const $ = cheerio.load(rawHtml);
  const title = $('title').text().trim() || slug;
  const h1 = $('h1').first().text().trim() || title;
  const breadcrumbTitle = $('.blog-breadcrumb-current').first().text().trim() || h1;
  const desc = $('meta[name="description"]').attr('content') || null;
  const canonical = $('link[rel="canonical"]').attr('href') || `https://www.nepaluniquetreks.com/blog/${slug}`;

  const categoryRaw = $('.article-category-badge').first().text().trim();
  const { catName, catSlug, subCategory } = splitBlogCategory(categoryRaw);

  const leadEl = $('.article-lead-description').first();
  const lead = (leadEl.length ? (leadEl.html() || leadEl.text()) : '').trim() || desc || '';

  const heroEl = $('.article-hero-media').first();
  const heroImgRaw = heroEl.attr('src') ? mapper.normalizeLocalPath(heroEl.attr('src')) : null;
  const heroAlt = heroEl.attr('alt') || h1;
  const heroCaption = ($('.article-hero-caption span').first().text() || $('.article-hero-caption').first().text() || '').trim() || null;

  const qaTitle = $('#quick-answer-title').first().text().trim();
  const qaBody = ($('.quick-answer-body').first().html() || '').trim();
  const qaCta = $('.quick-answer-cta-text').first().text().trim();
  const quickAnswerJson = (qaTitle || qaBody || qaCta)
    ? {
        title: qaTitle || 'Quick Summary & Essential Takeaways',
        content: qaBody,
        ctaText: qaCta
      }
    : null;

  const faqJson = [];
  const sectionsJson = [];
  $('article.article-content-column > section.article-section').each((idx, sec) => {
    const secEl = $(sec);
    const id = secEl.attr('id') || `section-${idx + 1}`;
    const h2 = secEl.find('h2').first().text().trim();
    const faqContainer = secEl.find('.faq-layout-container');
    if (faqContainer.length > 0) {
      faqContainer.find('.faq-category-content').each((_pIdx, panel) => {
        const panelEl = $(panel);
        const catId = (panelEl.attr('id') || '').replace(/^faq-cat-/, '') || 'general';
        panelEl.find('.faq-item').each((_fIdx, item) => {
          const itemEl = $(item);
          const q = (itemEl.find('.faq-item-question span').first().text() || itemEl.find('.faq-item-question').first().text() || '').trim();
          const a = (itemEl.find('.faq-item-answer').first().html() || '').trim();
          if (q && a) {
            faqJson.push({ category: catId, q, a });
          }
        });
      });
      if (faqJson.length > 0) {
        sectionsJson.push({ id, h2, content: '' });
        return;
      }
    }

    const detailsFaqs = secEl.find('details.faq-item');
    if (detailsFaqs.length > 0) {
      detailsFaqs.each((_dIdx, det) => {
        const detEl = $(det);
        const q = detEl.find('summary').first().text().trim();
        const detClone = detEl.clone();
        detClone.find('summary').first().remove();
        const a = (detClone.html() || '').trim();
        if (q && a) faqJson.push({ q, a });
      });
      if (faqJson.length > 0) {
        sectionsJson.push({ id, h2, content: '' });
        return;
      }
    }

    const clone = secEl.clone();
    clone.find('h2').first().remove();
    const content = (clone.html() || '').trim();
    sectionsJson.push({ id, h2, content });
  });

  const tocJson = sectionsJson
    .filter((s) => s.h2)
    .map((s, i) => ({ id: s.id, title: s.h2, order: i + 1 }));

  let readingMinutes = null;
  $('.article-meta-item').each((_i, el) => {
    const txt = $(el).text();
    const m = txt.match(/(\d+)\s*min\s*read/i);
    if (m) readingMinutes = parseInt(m[1], 10);
  });

  const publishedAttr = $('.article-meta-item time').first().attr('datetime');
  const parsedPubDate = publishedAttr ? new Date(publishedAttr) : null;
  const publishedAt = parsedPubDate && !Number.isNaN(parsedPubDate.getTime()) ? parsedPubDate : new Date();

  const wordCount = computeBlogWordCount(lead, quickAnswerJson, sectionsJson, faqJson);
  if (!readingMinutes || readingMinutes < 1) {
    readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  }

  return {
    slug,
    title,
    h1,
    breadcrumbTitle,
    catName,
    catSlug,
    subCategory,
    desc,
    canonical,
    lead,
    heroImgRaw,
    heroAlt,
    heroCaption,
    quickAnswerJson,
    tocJson,
    sectionsJson,
    faqJson,
    readingMinutes,
    wordCount,
    publishedAt
  };
}

module.exports = {
  computeBlogWordCount,
  splitBlogCategory,
  extractBlogArticleFromHtml
};
