'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const cheerio = require('cheerio');
const { prisma } = require('../db/prisma');
const BLOG_TEMPLATE_PATH = path.resolve(__dirname, '..', '..', '..', 'components', 'blog', 'BlogArticleTemplate.js');
const BLOG_HTML_TEMPLATE_PATH = path.resolve(__dirname, '..', '..', '..', 'templates', 'blog-post.html');

function slugifyBlogHeading(text, idx = 0) {
  const base = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base ? `sec-${idx}-${base}` : `sec-${idx}`;
}

function renderBlogArticleFromSiteTemplate(articleObj, rootPrefix = '../../') {
  const tpl = fs.existsSync(BLOG_HTML_TEMPLATE_PATH)
    ? fs.readFileSync(BLOG_HTML_TEMPLATE_PATH, 'utf8')
    : null;
  if (!tpl) {
    const canonicalUrl = articleObj.canonicalUrl || `${BASE_URL}/blog/${articleObj.slug}/`;
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${escapeHtml(articleObj.title || articleObj.h1 || 'Blog')}</title><link rel="canonical" href="${escapeHtml(canonicalUrl)}"></head><body><main><h1>${escapeHtml(articleObj.h1 || '')}</h1><p>${escapeHtml(articleObj.lead || '')}</p></main><footer></footer></body></html>`;
  }

  const normalizeSrc = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return `${rootPrefix}images/hero-himalayas.webp`;
    if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
    const cleaned = s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
    const encoded = cleaned.split('/').map((seg) => {
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch (_e) {
        return encodeURIComponent(seg);
      }
    }).join('/');
    return `${rootPrefix}${encoded}`;
  };

  const canonicalUrl = articleObj.canonicalUrl || `${BASE_URL}/blog/${articleObj.slug}/`;
  const pageTitle = articleObj.title
    ? (articleObj.title.includes('Nepal Unique Treks') ? articleObj.title : `${articleObj.title} — Nepal Unique Treks`)
    : `${articleObj.h1 || 'Blog'} — Nepal Unique Treks`;
  const metaDesc = articleObj.desc || articleObj.lead || articleObj.h1 || '';
  const heroImgSrc = normalizeSrc(articleObj.heroImg || 'images/hero-himalayas.webp');
  const authorAvatarSrc = normalizeSrc(articleObj.authorAvatar || 'images/dil-gurung.jpg');
  const authorName = articleObj.authorName || 'Dil Gurung';
  const authorTitle = articleObj.authorTitle || 'Founder & Managing Director';
  const authorBio = articleObj.authorBio || 'Licensed Himalayan mountain leader and travel specialist at Nepal Unique Treks & Expeditions in Kathmandu.';

  const leadParagraphs = String(articleObj.lead || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const leadBlock = leadParagraphs.length
    ? `<div class="blog-hero-lead-wrap">
              <div class="blog-hero-lead-content">
                ${leadParagraphs.map((p) => `<p class="blog-post-hero-lead">${escapeHtml(p)}</p>`).join('\n                ')}
              </div>
              <button type="button" class="blog-lead-see-more-btn" aria-expanded="false">
                <span class="blog-lead-see-more-label">See more</span>
                <svg class="blog-lead-see-more-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 10 4 4 4-4"/></svg>
              </button>
            </div>`
    : '';

  const mediaColumn = articleObj.heroImg
    ? `<aside class="blog-hero-aside" aria-label="Article highlight">
            <figure class="blog-hero-media-card">
              <img src="${escapeHtml(heroImgSrc)}" alt="${escapeHtml(articleObj.heroAlt || articleObj.h1 || articleObj.title || '')}" class="blog-hero-media-img" fetchpriority="high" decoding="async">
              ${articleObj.heroCaption ? `<figcaption class="article-hero-caption">${escapeHtml(articleObj.heroCaption)}</figcaption>` : ''}
            </figure>
          </aside>`
    : '';

  const heroAuthorPill = `<a href="#author-bio" class="blog-post-author-pill">
              <img src="${escapeHtml(authorAvatarSrc)}" alt="${escapeHtml(authorName)}" class="blog-post-author-mini-avatar">
              <span>By ${escapeHtml(authorName)} &bull; ${escapeHtml(authorTitle)}</span>
            </a>`;

  const heroDatesBlock = [
    articleObj.publishedDateText
      ? `<span class="blog-post-meta-item blog-post-meta-item--published"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span class="blog-post-meta-label">Published:</span> <time datetime="${escapeHtml(articleObj.publishedDateAttr || '')}">${escapeHtml(articleObj.publishedDateText)}</time></span>`
      : '',
    articleObj.updatedDateText
      ? `<span class="blog-post-meta-item blog-post-meta-item--updated"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg><span class="blog-post-meta-label">Updated:</span> <time datetime="${escapeHtml(articleObj.updatedDateAttr || '')}">${escapeHtml(articleObj.updatedDateText)}</time></span>`
      : ''
  ].filter(Boolean).join('\n              ');

  // Assemble body HTML from Quick Answer + Sections + Comparison Table + FAQs
  const bodyChunks = [];
  if (articleObj.quickAnswerContent) {
    bodyChunks.push(`<section class="article-section blog-quick-answer-box" aria-labelledby="quick-answer-title">
              <h2 id="quick-answer-title">${escapeHtml(articleObj.quickAnswerTitle || 'Quick Summary & Essential Takeaways')}</h2>
              <div class="quick-answer-body">${String(articleObj.quickAnswerContent).replaceAll('{{ROOT}}', rootPrefix)}</div>
              ${articleObj.quickAnswerCtaText ? `<p class="quick-answer-cta-text"><strong>${escapeHtml(articleObj.quickAnswerCtaText)}</strong></p>` : ''}
            </section>`);
  }

  const sections = Array.isArray(articleObj.sections) ? articleObj.sections : [];
  for (let i = 0; i < sections.length; i += 1) {
    const sec = sections[i] || {};
    const secHtml = String(sec.content || '').replaceAll('{{ROOT}}', rootPrefix);
    const secTitle = String(sec.h2 || '').trim();
    if (!secTitle && !secHtml) continue;
    const secId = sec.id ? String(sec.id).replace(/[^a-zA-Z0-9_-]/g, '-') : slugifyBlogHeading(secTitle || `section-${i + 1}`, i);
    const trimmedContent = secHtml.trim();
    const startsWithHeading = /^<h[23]\b/i.test(trimmedContent);
    const showHeading = Boolean(secTitle) && !startsWithHeading;
    bodyChunks.push(`<section id="${escapeHtml(secId)}" class="article-section">
              ${showHeading ? `<h2>${escapeHtml(secTitle)}</h2>` : ''}
              ${secHtml}
            </section>`);
  }

  const cmpRows = Array.isArray(articleObj.comparisonTable) ? articleObj.comparisonTable : [];
  if (cmpRows.length > 0 && typeof cmpRows[0] === 'object' && cmpRows[0] !== null) {
    const cols = Object.keys(cmpRows[0]);
    if (cols.length > 0) {
      bodyChunks.push(`<section id="sec-comparison-table" class="article-section">
              <h2>Quick Comparison</h2>
              <table>
                <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
                <tbody>${cmpRows.map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c] == null ? '' : String(r[c]))}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </section>`);
    }
  }

  const faqs = Array.isArray(articleObj.faqs) ? articleObj.faqs.filter((f) => f && (f.q || f.question) && (f.a || f.answer || f.answerHtml)) : [];
  if (faqs.length > 0) {
    bodyChunks.push(`<section id="sec-faqs" class="article-section blog-faq-section">
              <h2>Frequently Asked Questions</h2>
              <div class="blog-faq-meta-bar">
                <p class="blog-faq-meta-note">${faqs.length} essential ${faqs.length === 1 ? 'answer' : 'answers'} for planning your trip</p>
                <button type="button" class="blog-faq-toggle-all" aria-expanded="false" hidden>
                  <span class="blog-faq-toggle-all-label">Expand all</span>
                </button>
              </div>
              <div class="blog-faq-grid">
                ${faqs.map((f, idx) => {
                  const qText = f.q || f.question || '';
                  const aHtml = String(f.a || f.answer || f.answerHtml || '').replaceAll('{{ROOT}}', rootPrefix);
                  const openAttr = idx === 0 ? ' open' : '';
                  const numStr = String(idx + 1).padStart(2, '0');
                  return `<details class="blog-faq-item"${openAttr}>
                  <summary class="blog-faq-question">
                    <span class="blog-faq-question-left">
                      <span class="blog-faq-num" aria-hidden="true">${numStr}</span>
                      <h3 class="blog-faq-question-title">${escapeHtml(qText)}</h3>
                    </span>
                    <span class="blog-faq-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></span>
                  </summary>
                  <div class="blog-faq-answer"><div class="blog-faq-answer-inner">${aHtml.startsWith('<') ? aHtml : `<p>${escapeHtml(aHtml)}</p>`}</div></div>
                </details>`;
                }).join('\n                ')}
              </div>
            </section>`);
  }

  let rawBodyHtml = bodyChunks.join('\n\n') || '<p>Article content coming soon.</p>';
  const tocItems = [];
  let headingCounter = 0;
  rawBodyHtml = rawBodyHtml.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (_full, level, attrs, inner) => {
    const plain = String(inner || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    const id = idMatch ? idMatch[1] : slugifyBlogHeading(plain, headingCounter++);
    if (plain) tocItems.push({ level: Number(level), id, text: plain });
    const cleanedAttrs = attrs.replace(/\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '').trim();
    return cleanedAttrs ? `<h${level} id="${escapeHtml(id)}" ${cleanedAttrs}>${inner}</h${level}>` : `<h${level} id="${escapeHtml(id)}">${inner}</h${level}>`;
  });
  rawBodyHtml = rawBodyHtml.replace(/<table\b[\s\S]*?<\/table>/gi, (m) => `<div class="blog-table-wrap">${m}</div>`);
  rawBodyHtml = rawBodyHtml.replace(/<img\b([^>]*?)src=(["'])(?!https?:\/\/|data:|\/|\.\.\/)([^"']+)\2/gi, `<img$1src=$2${rootPrefix}$3$2`);

  let sidebarToc = '';
  if (tocItems.length >= 2) {
    let h2Num = 0;
    const links = tocItems.map((it) => {
      if (it.level === 3) {
        return `<li class="blog-sidebar-toc-sub"><a href="#${escapeHtml(it.id)}"><span class="blog-sidebar-toc-dot" aria-hidden="true"></span><span class="blog-sidebar-toc-text">${escapeHtml(it.text)}</span></a></li>`;
      }
      h2Num += 1;
      return `<li class="blog-sidebar-toc-h2"><a href="#${escapeHtml(it.id)}"><span class="blog-sidebar-toc-num" aria-hidden="true">${h2Num}.</span><span class="blog-sidebar-toc-text">${escapeHtml(it.text)}</span></a></li>`;
    }).join('\n                ');
    sidebarToc = `<details class="blog-sidebar-card blog-sidebar-card--toc" open>
              <summary class="blog-sidebar-heading-row blog-sidebar-toc-summary">
                <span class="blog-sidebar-heading-left">
                  <span class="blog-sidebar-heading-icon" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></span>
                  <span class="blog-sidebar-heading">On This Page</span>
                </span>
                <span class="blog-sidebar-toc-controls">
                  <span class="blog-sidebar-count-pill">${tocItems.length}</span>
                  <span class="blog-sidebar-toc-chevron" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
                </span>
              </summary>
              <ul class="blog-sidebar-toc-list">
                ${links}
              </ul>
            </details>`;
  }

  const authorBadges = Array.isArray(articleObj.authorBadges) && articleObj.authorBadges.length
    ? `<div class="blog-author-badges">${articleObj.authorBadges.map((b) => `<span class="blog-author-badge-chip">${escapeHtml(b)}</span>`).join('\n                ')}</div>`
    : '';

  const authorSectionHtml = `<section id="author-bio" class="blog-author-section" aria-label="About the author">
              <img src="${escapeHtml(authorAvatarSrc)}" alt="${escapeHtml(authorName)}" class="blog-author-avatar-lg" loading="lazy">
              <div class="blog-author-body">
                <span class="blog-author-eyebrow">Written &amp; Field-Verified By</span>
                <h2 class="blog-author-heading">${escapeHtml(authorName)}</h2>
                <div class="blog-author-role">${escapeHtml(authorTitle)} &bull; Nepal Unique Treks</div>
                <p class="blog-author-bio">${escapeHtml(authorBio)}</p>
                ${authorBadges}
                <div class="blog-author-actions">
                  <a href="${rootPrefix}team.html" class="btn" style="background:#FFFFFF; border:1px solid #DDE6DF; color:#1B2921; padding:9px 16px; border-radius:8px; font-weight:700; text-decoration:none; font-size:0.86rem;">Meet Full Team →</a>
                  <button type="button" class="btn btn-primary open-inquiry-btn" data-trek-title="${escapeHtml(articleObj.h1 || articleObj.title || '')}" style="padding:9px 18px; font-size:0.86rem;">Ask ${escapeHtml(authorName.split(' ')[0] || authorName)} ↗</button>
                </div>
              </div>
            </section>`;

  const relatedPosts = Array.isArray(articleObj.relatedPosts) ? articleObj.relatedPosts : [];
  const relMeta = articleObj.relatedArticlesMeta || {};
  const relEnabled = relMeta.enabled !== false && relatedPosts.length > 0;
  const relEyebrow = relMeta.eyebrow || 'KEEP READING';
  const relHeading = relMeta.heading || 'Related Articles';
  const relSubtitle = relMeta.subtitle || 'Explore more field guides, route breakdowns, and practical Nepal trekking advice from our local mountain team.';
  const relTotal = relMeta.totalPublished || relatedPosts.length;
  const relCtaLabel = relMeta.ctaLabel || `Browse All ${relTotal} Articles →`;

  const relatedHtml = relEnabled
    ? `<section class="related-articles-section" aria-labelledby="related-articles-heading">
      <div class="container">
        <div class="yml-header">
          <span class="yml-pill-tag">${escapeHtml(relEyebrow)}</span>
          <div class="yml-title-row">
            <span class="yml-accent-bar" aria-hidden="true"></span>
            <h2 id="related-articles-heading" class="yml-title">${escapeHtml(relHeading)}</h2>
          </div>
          ${relSubtitle ? `<p class="yml-subtitle">${escapeHtml(relSubtitle)}</p>` : ''}
        </div>
        <div class="yml-cards-grid related-articles-grid">
          ${relatedPosts.slice(0, 3).map((rp) => {
            const rpImg = normalizeSrc(rp.heroImg || 'images/hero-himalayas.webp');
            const rpAuthorAvatar = normalizeSrc(rp.authorAvatar || 'images/dil-gurung.jpg');
            const rpExcerpt = String(rp.excerpt || '').trim();
            const shortExcerpt = rpExcerpt.length > 175 ? `${rpExcerpt.slice(0, 172).replace(/\s+\S*$/, '')}...` : rpExcerpt;
            return `<a href="${rootPrefix}blog/${escapeHtml(rp.slug)}/" class="blog-card" style="text-decoration:none;">
              <div class="blog-card-media">
                <img src="${escapeHtml(rpImg)}" alt="${escapeHtml(rp.heroAlt || rp.h1 || rp.title)}" class="blog-card-img" loading="lazy">
                <span class="blog-card-badge badge-route">${escapeHtml(rp.category || 'Travel Guide')}</span>
                <span class="blog-card-readtime">${escapeHtml(String(rp.readingMinutes || 5))} MIN READ</span>
              </div>
              <div class="blog-card-body">
                ${rp.publishedDateText ? `<div class="blog-card-meta"><span>${escapeHtml(rp.publishedDateText)}</span><span>&bull;</span><span>${escapeHtml(rp.category || 'Travel Guide')}</span></div>` : ''}
                <h3 class="blog-card-title">${escapeHtml(rp.h1 || rp.title)}</h3>
                <p class="blog-card-excerpt">${escapeHtml(shortExcerpt)}</p>
                <div class="blog-card-footer">
                  <div class="blog-card-author">
                    <img src="${escapeHtml(rpAuthorAvatar)}" alt="${escapeHtml(rp.authorName || 'Dil Gurung')}" class="blog-card-author-avatar" loading="lazy">
                    <div>
                      <div class="blog-card-author-name">${escapeHtml(rp.authorName || 'Dil Gurung')}</div>
                      <div class="blog-card-author-role">${escapeHtml(rp.authorRole || 'Mountain Guide')}</div>
                    </div>
                  </div>
                  <span class="blog-card-btn"><span>Read Article</span> →</span>
                </div>
              </div>
            </a>`;
          }).join('\n          ')}
        </div>
        <div class="related-articles-actions">
          <a href="${rootPrefix}blog/" class="btn btn-primary related-articles-all-btn">${escapeHtml(relCtaLabel)}</a>
        </div>
      </div>
    </section>`
    : '';

  let html = tpl
    .replaceAll('{{ROOT}}', rootPrefix)
    .replaceAll('{{PAGE_TITLE}}', escapeHtml(pageTitle))
    .replaceAll('{{META_DESCRIPTION}}', escapeHtml(metaDesc))
    .replaceAll('{{TITLE}}', escapeHtml(articleObj.h1 || articleObj.title || ''))
    .replaceAll('{{TITLE_ATTR}}', escapeHtml(articleObj.h1 || articleObj.title || ''))
    .replaceAll('{{DATE}}', escapeHtml(articleObj.publishedDateText || ''))
    .replace('{{HERO_DATES_BLOCK}}', heroDatesBlock)
    .replaceAll('{{READ_TIME}}', escapeHtml(String(articleObj.readingTime || '5 MIN READ').toUpperCase()))
    .replace('{{HERO_VARIANT_CLASS}}', articleObj.heroImg ? ' blog-post-hero--split' : '')
    .replace('{{HERO_LEAD_BLOCK}}', leadBlock)
    .replace('{{HERO_AUTHOR_PILL}}', heroAuthorPill)
    .replace('{{HERO_MEDIA_COLUMN}}', mediaColumn)
    .replace('{{FEATURED_IMAGE_BLOCK}}', '')
    .replace('{{BODY_HTML}}', rawBodyHtml)
    .replace('{{AUTHOR_SECTION_BLOCK}}', authorSectionHtml)
    .replace('{{SIDEBAR_TOC_BLOCK}}', sidebarToc)
    .replace('{{RELATED_ARTICLES_BLOCK}}', relatedHtml);

  // Apply optional Sidebar CTA customizations from quickAnswerJson.sidebarCta
  if (articleObj.sidebarCta && typeof articleObj.sidebarCta === 'object') {
    const $out = cheerio.load(html, { decodeEntities: false });
    const ctaCard = $out('.blog-sidebar-card--cta').first();
    if (ctaCard.length) {
      if (articleObj.sidebarCta.eyebrow) ctaCard.find('.blog-sidebar-cta-eyebrow span').last().text(articleObj.sidebarCta.eyebrow);
      if (articleObj.sidebarCta.title) ctaCard.find('.blog-sidebar-cta-title').text(articleObj.sidebarCta.title);
      if (articleObj.sidebarCta.desc) ctaCard.find('.blog-sidebar-cta-desc').text(articleObj.sidebarCta.desc);
      if (articleObj.sidebarCta.primaryLabel) ctaCard.find('.blog-sidebar-cta-primary span').first().text(articleObj.sidebarCta.primaryLabel);
      if (articleObj.sidebarCta.showWhatsapp === false) ctaCard.find('.blog-sidebar-cta-whatsapp').remove();
      html = $out.html();
    }
  }

  const absHeroImg = /^https?:\/\//i.test(String(articleObj.heroImg || ''))
    ? articleObj.heroImg
    : `${BASE_URL}/${String(articleObj.heroImg || 'images/hero-himalayas.webp').replace(/^(\.\.\/)+/, '').replace(/^\/+/, '')}`;
  const blogPostingLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: articleObj.h1 || articleObj.title,
    description: metaDesc,
    image: absHeroImg,
    author: { '@type': 'Person', name: authorName },
    datePublished: articleObj.publishedDateAttr || undefined,
    dateModified: articleObj.updatedDateAttr || undefined,
    mainEntityOfPage: canonicalUrl
  };
  const ldBlocks = [`<script type="application/ld+json">${JSON.stringify(blogPostingLd)}</script>`];
  if (faqs.length > 0) {
    ldBlocks.push(`<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q || f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: String(f.a || f.answer || f.answerHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        }
      }))
    })}</script>`);
  }

  const headInject = [
    `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
    articleObj.robotsDirective ? `  <meta name="robots" content="${escapeHtml(articleObj.robotsDirective)}">` : '',
    articleObj.keywords ? `  <meta name="keywords" content="${escapeHtml(articleObj.keywords)}">` : '',
    `  <meta property="og:type" content="article">`,
    `  <meta property="og:title" content="${escapeHtml(articleObj.ogTitle || pageTitle)}">`,
    `  <meta property="og:description" content="${escapeHtml(articleObj.ogDescription || metaDesc)}">`,
    `  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
    `  <meta property="og:image" content="${escapeHtml(absHeroImg)}">`,
    ...ldBlocks.map((b) => `  ${b}`)
  ].filter(Boolean).join('\n');

  html = html.replace('</head>', `${headInject}\n</head>`);
  return html;
}

function getRenderBlogArticle() {
  if (!fs.existsSync(BLOG_TEMPLATE_PATH)) {
    return renderBlogArticleFromSiteTemplate;
  }
  if (process.env.NODE_ENV !== 'production') {
    delete require.cache[require.resolve(BLOG_TEMPLATE_PATH)];
  }
  return require(BLOG_TEMPLATE_PATH).renderBlogArticle;
}
const { renderCanonicalPackageHtml, normalizeItineraryDescriptionHtml } = require('./trekTemplateRenderer');
const { validateTrekHtml, validateBlogHtml, checkTagBalance } = require('./publishValidator');
const { syncAboutPageDom } = require('./aboutPageSync');
const { syncContactPageDom } = require('./contactPageSync');
const { syncCustomPlanPageDom } = require('./customPlanPageSync');
const { syncEquipmentPageDom } = require('./equipmentPageSync');
const { syncHomePageDom } = require('./homePageSync');
const { syncLegalPageDom } = require('./legalPageSync');
const { syncPrivacyPageDom } = require('./privacyPageSync');
const { syncReviewsPageDom } = require('./reviewsPageSync');
const { syncTermsPageDom } = require('./termsPageSync');
const { syncDestinationHtml } = require('./destinationPageSyncService');
const { syncPackageListingPagesForPackage } = require('./packageCatalogSync');
const { extractBlogArticleFromHtml } = require('./blogContentExtractor');
const { AppError } = require('../utils/http');
const env = require('../config/env');
const {
  resolveEntityHtmlPath,
  resolveLiveUrl,
  applySectionsToHtml
} = require('./sectionCmsEngine');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const BASE_URL = 'https://www.nepaluniquetreks.com';
const FAQ_ENUM_ORDER = ['GENERAL', 'GEAR', 'HEALTH', 'BOOKING'];
const READ_ONLY_FS_CODES = new Set(['EROFS', 'EACCES', 'EPERM', 'ENOENT']);

function isReadOnlyFsError(err) {
  return Boolean(err && READ_ONLY_FS_CODES.has(err.code));
}

function writeStaticFileSafe(targetFile, content, targetDir = null) {
  if (env.isVercel) {
    return { staticSynced: false, readOnlyFs: true };
  }
  try {
    if (targetDir && !fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    fs.writeFileSync(targetFile, content, 'utf8');
    return { staticSynced: true, readOnlyFs: false };
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      return { staticSynced: false, readOnlyFs: true };
    }
    throw err;
  }
}

function removeStaticDirSafe(targetDir) {
  if (env.isVercel || !targetDir || !fs.existsSync(targetDir)) {
    return false;
  }
  try {
    fs.rmSync(targetDir, { recursive: true, force: true });
    return true;
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      return false;
    }
    throw err;
  }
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

function formatDayLabel(days) {
  const n = Number(days) || 1;
  return `${n} ${n === 1 ? 'Day' : 'Days'}`;
}

function toRelativeMediaSrc(raw, prefix = '../../') {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  const cleaned = s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
  return `${prefix}${cleaned}`;
}

function buildHighlightCardHtml(text) {
  return `<div style="display: flex; align-items: flex-start; gap: 12px;">
    <span style="display: flex; width: 24px; height: 24px; flex-shrink: 0; align-items: center; justify-content: center; border: 1px solid #10B981; border-radius: 50%; background: #ECFDF5; margin-top: 2px;">
      <svg width="14" height="14" stroke="#10B981" stroke-width="2.5" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
    </span>
    <span style="font-size: 0.98rem; color: #334155; line-height: 1.55; font-weight: 500;">${escapeHtml(text)}</span>
  </div>`;
}

function buildSidebarBulletHtml(text) {
  return `<li style="display: flex; align-items: flex-start; gap: 10px; font-size: 0.93rem; color: #334155; font-weight: 500; margin-bottom: 10px;">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0; margin-top: 2px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
    <span>${escapeHtml(text)}</span>
  </li>`;
}

function syncHeroAndSeo($, pkg, fullDisplayTitle, metaTitle, metaDesc, canonical, ogImage) {
  $('title').first().text(metaTitle);
  const descEl = $('meta[name="description"]').first();
  if (descEl.length) descEl.attr('content', metaDesc);
  const canonEl = $('link[rel="canonical"]').first();
  if (canonEl.length) canonEl.attr('href', canonical);
  if (pkg.seo && pkg.seo.keywords) {
    let kwEl = $('meta[name="keywords"]').first();
    if (!kwEl.length) {
      $('head').append(`<meta name="keywords" content="${escapeHtml(pkg.seo.keywords)}">`);
    } else {
      kwEl.attr('content', pkg.seo.keywords);
    }
  }

  const ogTitle = $('meta[property="og:title"]').first();
  if (ogTitle.length) ogTitle.attr('content', metaTitle);
  const ogDesc = $('meta[property="og:description"]').first();
  if (ogDesc.length) ogDesc.attr('content', metaDesc);
  const twTitle = $('meta[name="twitter:title"]').first();
  if (twTitle.length) twTitle.attr('content', metaTitle);
  const twDesc = $('meta[name="twitter:description"]').first();
  if (twDesc.length) twDesc.attr('content', metaDesc);

  if (ogImage) {
    const absOg = ogImage.startsWith('http') ? ogImage : `${BASE_URL}/${ogImage.replace(/^\/+/, '')}`;
    const ogImgEl = $('meta[property="og:image"]').first();
    if (ogImgEl.length) ogImgEl.attr('content', absOg);
    const twImgEl = $('meta[name="twitter:image"]').first();
    if (twImgEl.length) twImgEl.attr('content', absOg);
  }

  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  const h1 = $('h1.trek-hero-title, h1').first();
  if (h1.length) {
    const existingH1 = h1.text().trim();
    const keepRawTitle = Boolean(existingH1 && !/[—–-]\s*\d+\s+Day/i.test(existingH1));
    h1.text(keepRawTitle ? pkg.title : fullDisplayTitle);
  }

  if ((pkg.heroSummary && pkg.heroSummary.trim()) || (tagsMeta && tagsMeta.heroMoreText)) {
    let heroDesc = $('p[itemprop="description"], #ebc-short-desc').first();
    if (!heroDesc.length && h1.length) {
      heroDesc = h1.parent().find('p').first();
    }
    if (heroDesc.length) {
      const moreSpan = heroDesc.find('#ebc-more-text').first();
      const toggleBtn = heroDesc.find('#ebc-toggle-btn').first();
      const anchor = heroDesc.find('a').first();
      if (moreSpan.length) {
        if (tagsMeta && tagsMeta.heroMoreText !== undefined) {
          moreSpan.text(` ${String(tagsMeta.heroMoreText || '').trim()}`);
        }
        const summaryText = pkg.heroSummary ? pkg.heroSummary.trim() : '';
        const moreHtml = $.html(moreSpan);
        const btnHtml = toggleBtn.length ? $.html(toggleBtn) : '';
        heroDesc.html(`\n          ${escapeHtml(summaryText)}\n          ${moreHtml}\n          ${btnHtml}\n        `);
      } else if (pkg.heroSummary && pkg.heroSummary.trim()) {
        if (anchor.length) {
          const anchorHtml = $.html(anchor);
          heroDesc.html(`${escapeHtml(pkg.heroSummary)} ${anchorHtml}`);
        } else {
          heroDesc.text(pkg.heroSummary);
        }
      }
    }
  }

  // Sync 5 Hero Bento Collage images if PackageGallery items exist
  if (Array.isArray(pkg.galleries) && pkg.galleries.length > 0) {
    const heroSlots = ['HERO_MAIN', 'HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4'];
    const imgs = $('.trek-gallery-collage img');
    if (imgs.length > 0) {
      const sorted = [];
      for (const slot of heroSlots) {
        const match = pkg.galleries.find((g) => g.slot === slot);
        if (match && match.media) sorted.push(match);
      }
      const tiles = $('.trek-gallery-collage .trek-gallery-main, .trek-gallery-collage .trek-gallery-sub');
      const list = sorted.length > 0 ? sorted : pkg.galleries;
      list.forEach((g, idx) => {
        const imgEl = imgs.eq(idx);
        if (imgEl.length && g.media) {
          const rawSrc = g.media.legacyLocalPath || g.media.secureUrl;
          if (rawSrc) imgEl.attr('src', toRelativeMediaSrc(rawSrc));
          if (g.media.altText || g.caption) imgEl.attr('alt', g.media.altText || g.caption);
        }
        const capInfo = tagsMeta && Array.isArray(tagsMeta.heroTileCaptions) ? tagsMeta.heroTileCaptions[idx] : null;
        if (capInfo && tiles.eq(idx).length && (capInfo.title || capInfo.sub)) {
          const capEl = tiles.eq(idx).find('.trek-gallery-tile-caption').first();
          if (capEl.length) {
            capEl.html(capInfo.sub ? `${escapeHtml(capInfo.title || '')} <small>${escapeHtml(capInfo.sub)}</small>` : escapeHtml(capInfo.title || ''));
          }
        }
      });
    }
  }
}

function syncSidebar($, pkg, fullDisplayTitle, priceText) {
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  const sidebar = $('.sidebar-booking-card').first();
  if (sidebar.length) {
    if (tagsMeta && tagsMeta.sidebarBadge) {
      const firstBadge = sidebar.children('div').first();
      if (firstBadge.length && firstBadge.text().trim().length <= 40 && !firstBadge.hasClass('group-discount-toggle')) {
        firstBadge.text(tagsMeta.sidebarBadge);
      }
    }

    const headerLabel = sidebar.children('span').first();
    const priceRow = headerLabel.next('div');
    const porSpan = priceRow.find('span').filter((_i, el) => /price\s+on\s+request|^\$[\d,]+$/i.test($(el).text().trim())).first();

    if (pkg.priceOnRequest) {
      if (headerLabel.length) headerLabel.text('CUSTOM QUOTE');
      if (porSpan.length) porSpan.text('Price on Request');
    } else {
      if (headerLabel.length && /custom\s+quote|from/i.test(headerLabel.text())) headerLabel.text('FROM');
      if (porSpan.length) {
        porSpan.text(priceText);
      } else {
        const priceNode = sidebar.find('.hero-price-val, span, strong, div').filter((_i, el) => {
          const n = $(el);
          return n.children().length === 0 && /^\$[\d,]+$/.test(n.text().trim());
        });
        if (priceNode.length) {
          priceNode.first().text(priceText);
        }
      }
    }

    const durLink = sidebar.find('a[href="#section-itinerary"]').first();
    if (durLink.length) {
      durLink.text(`${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'} trip`);
    }

    const gp = pkg.groupPricingJson;
    if (gp && !Array.isArray(gp)) {
      if (Array.isArray(gp.sidebarTiers) && gp.sidebarTiers.length > 0) {
        const tiersWrap = sidebar.find('.group-discount-content').first();
        if (tiersWrap.length) {
          const firstRow = tiersWrap.children('div').first();
          const labelColor = (firstRow.find('span').attr('style') || '').match(/color:\s*([^;]+)/i)?.[1] || '#64748B';
          const valColor = (firstRow.find('strong').attr('style') || '').match(/color:\s*([^;]+)/i)?.[1] || '#0E3458';
          tiersWrap.html(
            gp.sidebarTiers
              .map(
                (t, idx) => `<div style="display: flex; justify-content: space-between; padding: 6px 0;${idx < gp.sidebarTiers.length - 1 ? ' border-bottom: 1px solid #E2E8F0;' : ''}">
                  <span style="color: ${labelColor};">${escapeHtml(t.label)}</span>
                  <strong style="color: ${/best/i.test(t.price || '') ? '#F6851F' : valColor};">${escapeHtml(t.price)}</strong>
                </div>`
              )
              .join('\n')
          );
        }
      }
      if (Array.isArray(gp.sidebarBullets) && gp.sidebarBullets.length > 0) {
        const ul = sidebar.find('ul').first();
        if (ul.length) {
          ul.html(gp.sidebarBullets.map((b) => buildSidebarBulletHtml(b)).join('\n'));
        }
      }
    }
  }

  $('.hero-price-val, .mobile-sticky-price-val').each((_i, el) => {
    $(el).text(pkg.priceOnRequest ? 'Price on Request' : priceText);
  });
  $('.open-inquiry-btn[data-trek-title]').each((_i, el) => {
    $(el).attr('data-trek-title', fullDisplayTitle);
  });
}

function syncTripFacts($, pkg) {
  if (pkg.maxAltitudeM) {
    $('[data-altitude-m]').first().attr('data-altitude-m', String(pkg.maxAltitudeM));
  }
  if (!Array.isArray(pkg.tripFactsJson) || pkg.tripFactsJson.length === 0) return;

  const factItems = $('.trip-fact-item');
  if (!factItems.length) return;
  const grid = factItems.first().parent();
  const templateHtml = $.html(factItems.last());

  factItems.each((idx, el) => {
    if (idx >= pkg.tripFactsJson.length) {
      $(el).remove();
    }
  });

  pkg.tripFactsJson.forEach((fact, idx) => {
    let item = $('.trip-fact-item').eq(idx);
    if (!item.length) {
      grid.append('\n' + templateHtml);
      item = $('.trip-fact-item').last();
    }
    const spans = item.find('span');
    const strong = item.find('strong, h4').first();
    if (spans.eq(0).length) spans.eq(0).text(fact.category || '');
    if (strong.length) {
      strong.text(fact.value || '');
      if (spans.eq(1).length && fact.subtitle !== undefined) spans.eq(1).text(fact.subtitle || '');
    } else {
      if (spans.eq(1).length) spans.eq(1).text(fact.value || '');
      if (spans.eq(2).length) spans.eq(2).text(fact.subtitle || '');
    }
    if (fact.altitudeM) {
      item.find('[data-altitude-m]').attr('data-altitude-m', String(fact.altitudeM));
    }
  });
}

function syncOverviewSection($, pkg) {
  const overview = $('#section-overview');
  if (!overview.length) return;
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.overviewTitle) {
    overview.find('h2').first().text(tagsMeta.sectionHeadings.overviewTitle);
  }

  if (pkg.overviewHtml && String(pkg.overviewHtml).trim()) {
    const proseExisting = overview.find('.trip-overview-prose').first();
    const rteExisting = overview.find('[data-rte-overview]').first();
    if (proseExisting.length) {
      proseExisting.html(`<div data-rte-overview>${pkg.overviewHtml}</div>`);
    } else if (rteExisting.length) {
      rteExisting.html(pkg.overviewHtml);
    } else {
      const wrappedHtml = `<div class="rte-overview-content" data-rte-overview>${pkg.overviewHtml}</div>`;
      const directParas = overview.children('p');
      if (directParas.length > 0) {
        directParas.first().before(wrappedHtml);
        directParas.remove();
      } else {
        const firstWrappedDiv = overview.children('div').filter((_i, el) => {
          const $el = $(el);
          return $el.children('p').length > 0 && !$el.find('.trek-expert-cta-card, .rich-highlights-grid, .highlights-showcase, .why-book-container').length && !$el.find('polyline[points="20 6 9 17 4 12"]').length;
        }).first();
        if (firstWrappedDiv.length) {
          firstWrappedDiv.replaceWith(wrappedHtml);
        } else {
          const heading = overview.find('h2').first();
          if (heading.length) heading.after(wrappedHtml);
          else overview.prepend(wrappedHtml);
        }
      }
    }
  }

  const showcase = overview.find('.highlights-showcase').first();
  if (showcase.length) {
    if (tagsMeta && tagsMeta.highlightsTitle) showcase.find('.highlights-showcase-title').first().text(tagsMeta.highlightsTitle);
    if (tagsMeta && tagsMeta.highlightsSubtitle) showcase.find('.highlights-showcase-subtitle').first().text(tagsMeta.highlightsSubtitle);
    if (Array.isArray(pkg.highlightsJson) && pkg.highlightsJson.length > 0) {
      const grid = showcase.find('.highlight-card-grid').first();
      const firstCard = grid.find('.highlight-luxury-card').first();
      if (grid.length && firstCard.length) {
        const tmplHtml = $.html(firstCard);
        grid.empty();
        pkg.highlightsJson.forEach((item) => {
          const $card = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)('.highlight-luxury-card').first();
          const titleText = typeof item === 'string' ? item : (item.title || '');
          const bodyText = typeof item === 'string' ? '' : (item.text || '');
          $card.find('h3, h4, strong').first().text(titleText);
          $card.find('p').first().text(bodyText);
          grid.append('\n' + $.html($card));
        });
      }
    }
  } else if (Array.isArray(pkg.highlightsJson) && pkg.highlightsJson.length > 0) {
    const asText = (item) => (typeof item === 'string' ? item : `${item.title || ''}${item.text ? `: ${item.text}` : ''}`);
    const inlineGrid = overview
      .find('div[style*="grid-template-columns"]')
      .filter((_i, el) => $(el).find('polyline[points="20 6 9 17 4 12"]').length > 0)
      .first();

    if (inlineGrid.length) {
      inlineGrid.html(pkg.highlightsJson.map((item) => buildHighlightCardHtml(asText(item))).join('\n'));
    } else {
      const richGrid = overview.find('.rich-highlights-grid').first();
      if (richGrid.length) {
        const tmpl = richGrid.find('.rich-highlight-item').first();
        const tmplHtml = tmpl.length ? $.html(tmpl) : '';
        if (tmplHtml) {
          richGrid.empty();
          pkg.highlightsJson.forEach((h) => {
            const $item = cheerio.load(tmplHtml)('.rich-highlight-item').first();
            $item.find('.rich-highlight-content').html(escapeHtml(asText(h)));
            richGrid.append('\n' + $.html($item));
          });
        }
      }
    }
  }

  if (tagsMeta && (tagsMeta.whyBookTitle || tagsMeta.whyBookIntro || (Array.isArray(tagsMeta.whyBookCards) && tagsMeta.whyBookCards.length > 0))) {
    const whyContainer = overview.find('.why-book-container').first();
    if (whyContainer.length) {
      if (tagsMeta.whyBookTitle) whyContainer.find('.why-book-title, h2, h3').first().text(tagsMeta.whyBookTitle);
      if (tagsMeta.whyBookIntro) whyContainer.children('p').first().text(tagsMeta.whyBookIntro);
      const grid = whyContainer.find('.why-book-grid').first();
      const firstCard = grid.find('.why-book-card').first();
      if (Array.isArray(tagsMeta.whyBookCards) && tagsMeta.whyBookCards.length > 0 && grid.length && firstCard.length) {
        const tmplHtml = $.html(firstCard);
        grid.empty();
        tagsMeta.whyBookCards.forEach((c) => {
          const $c = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)('.why-book-card').first();
          $c.find('.why-book-card-title, h3, h4, strong').first().text(c.title || '');
          $c.find('.why-book-card-text, p').first().text(c.desc || '');
          grid.append('\n' + $.html($c));
        });
      }
    } else {
      const whyHeading = overview.find('h2, h3').filter((_i, el) => /why\s+book/i.test($(el).text())).first();
      if (whyHeading.length) {
        if (tagsMeta.whyBookTitle) whyHeading.text(tagsMeta.whyBookTitle);
        if (tagsMeta.whyBookIntro) {
          const whyIntroP = whyHeading.closest('div').next('p');
          if (whyIntroP.length) whyIntroP.text(tagsMeta.whyBookIntro);
        }
        if (Array.isArray(tagsMeta.whyBookCards) && tagsMeta.whyBookCards.length > 0) {
          const grid = whyHeading.closest('div').find('div[style*="grid-template-columns"]').first();
          const cards = grid.children('div');
          tagsMeta.whyBookCards.forEach((c, idx) => {
            const card = cards.eq(idx);
            if (!card.length) return;
            const h = card.find('h3, h4, strong').first();
            if (h.length && c.title) h.text(c.title);
            const p = card.find('p').first();
            if (p.length && c.desc !== undefined) p.text(c.desc);
          });
        }
      }
    }
  }
}

function syncItinerarySection($, pkg) {
  const container = $('#section-itinerary');
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.itineraryTitle) {
    container.find('h2').first().text(tagsMeta.sectionHeadings.itineraryTitle);
  }
  if (tagsMeta && tagsMeta.itineraryIntro) {
    const introEl = container.find('.abc-itin-intro, .itinerary-header-bar p').first();
    if (introEl.length) introEl.text(tagsMeta.itineraryIntro);
  }
  if (!Array.isArray(pkg.itineraryDays) || pkg.itineraryDays.length === 0) return;

  const cards = container.find('.itinerary-card');
  if (!cards.length) return;

  const listParent = cards.first().parent();
  const templateHtml = $.html(cards.last());

  // Remove trailing cards if admin removed days
  cards.each((idx, el) => {
    if (idx >= pkg.itineraryDays.length) $(el).remove();
  });

  pkg.itineraryDays.forEach((day, idx) => {
    let card = container.find('.itinerary-card').eq(idx);
    if (!card.length) {
      listParent.append('\n' + templateHtml);
      card = container.find('.itinerary-card').last();
    }
    card.attr('data-day', String(day.dayNumber));

    const hEl = card.find('h3, h4.itinerary-day-title-new, .itinerary-title, .itinerary-day-title-new').first();
    if (hEl.length) {
      const existingPin = hEl.find('.day-label svg.abc-itin-day-pin').first();
      if (existingPin.length) {
        hEl.html(`<span class="day-label">${$.html(existingPin)}Day ${day.dayNumber}</span> ${escapeHtml(day.title)}`);
      } else {
        hEl.html(`<span class="day-label">Day ${day.dayNumber}:</span> ${escapeHtml(day.title)}`);
      }
    }

    const subEl = card.find('.itinerary-subtitle, .itinerary-day-subtitle-new').first();
    if (subEl.length) {
      if (day.subtitle) {
        subEl.text(day.subtitle);
        if (day.altitudeM !== null && day.altitudeM !== undefined) {
          subEl.attr('data-altitude-m', String(day.altitudeM));
        }
      }
    }

    if (day.altitudeM !== null && day.altitudeM !== undefined) {
      const altSpan = card.find('[data-altitude-m]').first();
      if (altSpan.length) altSpan.attr('data-altitude-m', String(day.altitudeM));
    }

    card.find('.itinerary-metric-item, .itinerary-meta-box-item').each((_j, item) => {
      const $item = $(item);
      const fullTxt = $item.text().trim();
      const colonIdx = fullTxt.indexOf(':');
      const strong = $item.find('strong').first();
      if (colonIdx > 0 && strong.length && strong.text().trim().endsWith(':')) {
        const label = fullTxt.slice(0, colonIdx).trim().toLowerCase();
        const spanWrap = $item.find('span').first();
        if (spanWrap.length) {
          if ((label.includes('stay') || label.includes('accommodation') || label.includes('transport')) && day.accommodation) {
            spanWrap.html(`<strong>${escapeHtml(strong.text())}</strong> ${escapeHtml(day.accommodation)}`);
          } else if ((label.includes('meal') || label.includes('food')) && day.meals) {
            spanWrap.html(`<strong>${escapeHtml(strong.text())}</strong> ${escapeHtml(day.meals)}`);
          } else if ((label.includes('time') || label.includes('duration') || label.includes('hours')) && day.durationHours) {
            spanWrap.html(`<strong>${escapeHtml(strong.text())}</strong> ${escapeHtml(day.durationHours)}`);
          } else if (label.includes('distance') && day.distanceKm) {
            spanWrap.html(`<strong>${escapeHtml(strong.text())}</strong> ${escapeHtml(day.distanceKm)}`);
          }
        }
        return;
      }

      const spans = $item.find('span');
      const label = spans.first().text().trim().toLowerCase();
      const setVal = (val) => {
        if (!val) return;
        if (strong.length) strong.text(val);
        else if (spans.length >= 2) spans.last().text(val);
      };

      if (label.includes('route') && day.routeSummary) setVal(day.routeSummary);
      else if ((label.includes('activity') || label.includes('main')) && day.activityType) setVal(day.activityType);
      else if ((label.includes('time') || label.includes('duration') || label.includes('hours')) && day.durationHours) setVal(day.durationHours);
      else if (label.includes('distance') && day.distanceKm) setVal(day.distanceKm);
      else if ((label.includes('stay') || label.includes('accommodation') || label.includes('transport')) && day.accommodation) setVal(day.accommodation);
      else if ((label.includes('meal') || label.includes('food')) && day.meals) setVal(day.meals);
    });

    if (day.descriptionHtml !== undefined && day.descriptionHtml !== null) {
      const descBox = card.find('.itinerary-description').first();
      if (descBox.length) {
        const normalized = normalizeItineraryDescriptionHtml(day.descriptionHtml, '../../');
        if (normalized) descBox.html(normalized);
      }
    }
  });
}

function syncIncludesExcludesSection($, pkg) {
  const sec = $('#section-includes, #section-inclusions, #section-cost').first();
  if (!sec.length) return;
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.includesTitle) {
    sec.find('h2').first().text(tagsMeta.sectionHeadings.includesTitle);
  }

  if (tagsMeta && tagsMeta.includesIntro) {
    sec.find('.abc-inc-intro').first().text(tagsMeta.includesIntro);
  }
  const incPanel = sec.find('.abc-inc-panel--included').first();
  const excPanel = sec.find('.abc-inc-panel--excluded').first();
  if (incPanel.length || excPanel.length) {
    if (tagsMeta && tagsMeta.includesSub && incPanel.length) incPanel.find('.abc-inc-panel-sub').first().text(tagsMeta.includesSub);
    if (tagsMeta && tagsMeta.excludesSub && excPanel.length) excPanel.find('.abc-inc-panel-sub').first().text(tagsMeta.excludesSub);

    const syncAbcPanel = (panel, items) => {
      if (!panel.length || !Array.isArray(items) || items.length === 0) return;
      const ul = panel.find('ul.abc-inc-grid').first();
      const firstLi = ul.find('li.abc-inc-item').first();
      if (!ul.length || !firstLi.length) return;
      const tmplHtml = $.html(firstLi);
      ul.empty();
      items.forEach((entry) => {
        const $li = cheerio.load(`<ul>${tmplHtml}</ul>`)('li.abc-inc-item').first();
        const title = typeof entry === 'string' ? entry : (entry.title || '');
        const desc = typeof entry === 'string' ? '' : (entry.text || '');
        $li.find('.abc-inc-item-title').first().text(title);
        $li.find('.abc-inc-item-desc').first().text(desc);
        ul.append('\n' + $.html($li));
      });
    };
    syncAbcPanel(incPanel, pkg.inclusionsJson);
    syncAbcPanel(excPanel, pkg.exclusionsJson);

    if (tagsMeta && (tagsMeta.protectionTitle || tagsMeta.protectionBody)) {
      const prot = sec.find('.abc-inc-protection').first();
      if (prot.length) {
        if (tagsMeta.protectionTitle) prot.find('h3, h4, strong').first().text(tagsMeta.protectionTitle);
        if (tagsMeta.protectionBody) prot.find('p').first().text(tagsMeta.protectionBody);
      }
    }
    return;
  }

  const syncList = (selector, items) => {
    if (!Array.isArray(items) || items.length === 0) return false;
    const existingCards = sec.find(selector);
    if (!existingCards.length) return false;
    const grid = existingCards.first().parent();
    const tmplHtml = $.html(existingCards.first());

    grid.empty();
    items.forEach((entry) => {
      const $c = cheerio.load(tmplHtml)('.inc-exc-card').first();
      const tEl = $c.find('.inc-exc-card-title, h4, h3, strong').first();
      const pEl = $c.find('.inc-exc-card-text, p').first();
      if (typeof entry === 'string') {
        if (tEl.length) tEl.text(entry);
        if (pEl.length) pEl.text('');
      } else {
        if (tEl.length) tEl.text(entry.title || '');
        if (pEl.length) pEl.text(entry.text || '');
      }
      grid.append('\n' + $.html($c));
    });
    return true;
  };

  const didIncCard = syncList('.inc-exc-card:not(.exclude-card)', pkg.inclusionsJson);
  const didExcCard = syncList('.inc-exc-card.exclude-card', pkg.exclusionsJson);

  // Fallback for pages using inline styled grids beneath .inc-exc-section-title-wrapper (e.g. gokyo-lakes-trek)
  if (!didIncCard || !didExcCard) {
    const wrappers = sec.find('.inc-exc-section-title-wrapper');
    const syncInlineGrid = (wrapper, items) => {
      if (!wrapper || !wrapper.length || !Array.isArray(items) || items.length === 0) return false;
      const grid = wrapper.next('div');
      const firstItem = grid.children('div').first();
      if (!grid.length || !firstItem.length) return false;
      const tmplHtml = $.html(firstItem);
      grid.empty();
      items.forEach((entry) => {
        const $box = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)('._wrap > div').first();
        const bodyDiv = $box.children('div').last();
        if (bodyDiv.length) {
          if (typeof entry === 'string') {
            bodyDiv.html(escapeHtml(entry));
          } else {
            const titleHtml = entry.title ? `<strong>${escapeHtml(entry.title)}:</strong> ` : '';
            bodyDiv.html(`${titleHtml}${escapeHtml(entry.text || '')}`);
          }
        }
        grid.append('\n' + $.html($box));
      });
      return true;
    };

    if (!didIncCard) {
      const incWrap = wrappers.filter((_i, el) => !/not\s+included|excluded/i.test($(el).text())).first();
      syncInlineGrid(incWrap, pkg.inclusionsJson);
    }
    if (!didExcCard) {
      const excWrap = wrappers.filter((_i, el) => /not\s+included|excluded/i.test($(el).text())).first();
      syncInlineGrid(excWrap, pkg.exclusionsJson);
    }
  }

  // Fallback for 2-column <ul> list layout (e.g. mohare-danda-trek)
  if (!sec.find('.inc-exc-card, .inc-exc-section-title-wrapper').length) {
    const uls = sec.find('ul');
    const syncUl = (ul, items) => {
      if (!ul.length || !Array.isArray(items) || items.length === 0) return;
      const firstLi = ul.children('li').first();
      if (!firstLi.length) return;
      const tmplHtml = $.html(firstLi);
      ul.empty();
      items.forEach((entry) => {
        const $li = cheerio.load(`<ul>${tmplHtml}</ul>`)('li').first();
        const iconSpan = $li.children('span').first();
        const textHtml = typeof entry === 'string'
          ? escapeHtml(entry)
          : `${entry.title ? `<strong>${escapeHtml(entry.title)}:</strong> ` : ''}${escapeHtml(entry.text || '')}`;
        if (iconSpan.length) {
          $li.html(`${$.html(iconSpan)}\n    <span>${textHtml}</span>`);
        } else {
          $li.html(textHtml);
        }
        ul.append('\n' + $.html($li));
      });
    };
    if (uls.eq(0).length) syncUl(uls.eq(0), pkg.inclusionsJson);
    if (uls.eq(1).length) syncUl(uls.eq(1), pkg.exclusionsJson);
  }
}

function syncDatesAndPricesSection($, pkg) {
  const sec = $('#section-dates, #section-dates-prices, #section-cost').first();
  if (!sec.length) return;
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.datesTitle) {
    sec.find('h2').first().text(tagsMeta.sectionHeadings.datesTitle);
  }

  // Strip legacy clutter so #section-dates matches the clean EBC design
  sec.find('.dates-group-pricing-card').remove();
  sec.find('table.dates-table').closest('div').remove();
  sec.children('div').each((_i, el) => {
    const $el = $(el);
    if (!$el.attr('class') && $el.find('strong').length > 0 && /group departures|private trip dates/i.test($el.text())) {
      $el.remove();
    }
  });
  sec.find('.dates-mode-btn[data-mode="group"]').text('Group Joining');
  sec.find('.dates-mode-btn[data-mode="private"]').text('Private Date');
  sec.find('.private-dates-icon, .calendar-footer-meta').remove();
  const privTitle = sec.find('.private-dates-title').first();
  if (privTitle.length) privTitle.text('Choose Your Private Departure');
  const privDesc = sec.find('.private-dates-desc').first();
  if (privDesc.length && pkg.title) {
    const dCount = pkg.durationDays || 1;
    privDesc.text(`Select your preferred start date for this ${dCount} ${dCount === 1 ? 'Day' : 'Days'} ${pkg.title} itinerary.`);
  }
  const privBtn = sec.find('#btn-select-private-date').first();
  if (privBtn.length && pkg.title) {
    privBtn.attr('data-base-title', pkg.title);
    privBtn.attr('data-trek-title', `${pkg.title} Private`);
  }

  if (Array.isArray(pkg.departureDatesJson) && pkg.departureDatesJson.length > 0) {
    const depRows = sec.find('.departure-item-row');
    if (depRows.length > 0) {
      const list = depRows.first().parent();
      const tmplHtml = $.html(depRows.first());
      depRows.remove();

      const uniqueMonths = [];
      const monthTotals = {};
      const yearsSet = new Set();
      pkg.departureDatesJson.forEach((dep) => {
        const m = String(dep.month || '').trim().toUpperCase().slice(0, 3);
        if (m) {
          if (!uniqueMonths.includes(m)) uniqueMonths.push(m);
          monthTotals[m] = (monthTotals[m] || 0) + 1;
        }
        const yMatches = String(dep.title || '').match(/\b(20\d{2})\b/g);
        if (yMatches) yMatches.forEach((y) => yearsSet.add(Number(y)));
      });
      const firstMonth = uniqueMonths[0] || '';
      const hasExtraDates = Object.values(monthTotals).some((c) => c > 5);
      if (!hasExtraDates) {
        sec.find('.dates-load-more-wrapper').remove();
      }

      // Rebuild month tabs to match updated departures (with ALL option first)
      const tabsWrap = sec.find('.dates-month-tabs').first();
      if (tabsWrap.length && uniqueMonths.length > 0) {
        tabsWrap.empty();
        tabsWrap.append('<button type="button" class="dates-month-tab active" data-month="ALL">ALL</button>');
        uniqueMonths.forEach((m) => {
          tabsWrap.append(`<button type="button" class="dates-month-tab" data-month="${escapeHtml(m)}">${escapeHtml(m)}</button>`);
        });
      }

      // Sync year range badge (e.g. 2026–2027)
      const yearBadge = sec.find('.dates-year-badge').first();
      if (yearBadge.length && yearsSet.size > 0) {
        const sortedYears = [...yearsSet].sort((a, b) => a - b);
        yearBadge.text(sortedYears.length === 1 ? String(sortedYears[0]) : `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}`);
      }

      // Sync private dual-calendar duration if present
      if (pkg.durationDays) {
        const calMount = sec.find('#dual-calendar-mount').first();
        if (calMount.length) calMount.attr('data-duration', String(pkg.durationDays));
      }

      pkg.departureDatesJson.forEach((dep) => {
        const $r = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)('.departure-item-row').first();
        $r.removeClass('extra-date');
        $r.find('.calendar-ring-dots').remove();
        const depMonth = String(dep.month || '').trim().toUpperCase().slice(0, 3);
        const dayEl = $r.find('.calendar-day-num, .departure-day').first();
        const monthEl = $r.find('.calendar-month-txt, .departure-month').first();
        if (dayEl.length && dep.day) dayEl.text(String(dep.day).trim().padStart(2, '0'));
        if (monthEl.length && depMonth) monthEl.text(depMonth);
        if (!dayEl.length || !monthEl.length) {
          const badgeSpans = $r.find('.departure-date-badge > span');
          if (badgeSpans.eq(0).length && dep.day) badgeSpans.eq(0).text(String(dep.day).trim().padStart(2, '0'));
          if (badgeSpans.eq(1).length && depMonth) badgeSpans.eq(1).text(depMonth);
        }
        if (depMonth) $r.attr('data-month', depMonth);
        $r.removeAttr('style');
        $r.find('.departure-title, h4').first().text(dep.title || '');
        if (dep.status) $r.find('.departure-status-pill, .departure-status-badge').first().text(dep.status);
        if (dep.price) {
          const priceVal = $r.find('.price-val').first();
          if (priceVal.length) {
            if ($r.find('.price-unit').length > 0) $r.find('.price-unit').remove();
            const rawP = String(dep.price).trim();
            priceVal.text(/pp$|request/i.test(rawP) ? rawP : `${rawP} pp`);
          } else {
            $r.find('strong, span').filter((_i, el) => /\$\d/.test($(el).text())).first().text(dep.price);
          }
        }
        const bookBtn = $r.find('.btn-book-now[data-trek-title], button[data-trek-title]').first();
        if (bookBtn.length) {
          const shortTitle = String(dep.title || '').split('•')[0].trim();
          bookBtn.attr('data-trek-title', shortTitle ? `${pkg.title} (${shortTitle})` : pkg.title);
        }
        list.append('\n' + $.html($r));
      });
    } else {
      const tbody = sec.find('table:not(.dates-table) tbody').first();
      const firstTr = tbody.find('tr').first();
      if (tbody.length && firstTr.length) {
        const tmplHtml = $.html(firstTr);
        const fallbackDur = `${String(pkg.durationDays || 7).padStart(2, '0')} Days`;
        tbody.empty();
        pkg.departureDatesJson.forEach((dep) => {
          const $tr = cheerio.load(`<table><tbody>${tmplHtml}</tbody></table>`)('tr').first();
          const tds = $tr.find('td');
          if (tds.eq(0).length) tds.eq(0).text(dep.title || '');
          if (tds.eq(1).length) tds.eq(1).text(dep.duration || fallbackDur);
          if (tds.eq(2).length) {
            const stSpan = tds.eq(2).find('span').first();
            if (stSpan.length) stSpan.text(dep.status || 'Available');
            else tds.eq(2).text(dep.status || 'Available');
          }
          if (tds.eq(3).length) tds.eq(3).text(dep.price || (pkg.priceOnRequest ? 'Price on Request' : ''));
          $tr.find('button[data-trek-title]').attr('data-trek-title', `${pkg.title} (${dep.title || ''})`);
          tbody.append('\n' + $.html($tr));
        });
      }
    }
  }
}

function syncPackingSection($, pkg) {
  const sec = $('#section-packing');
  const pl = pkg.packingListJson;
  if (!sec.length) return;
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.packingTitle) {
    sec.find('h2').first().text(tagsMeta.sectionHeadings.packingTitle);
  }
  if (!pl || typeof pl !== 'object') return;

  if (pl.intro) sec.find('.abc-pack-intro, .packing-intro-text').first().text(pl.intro);
  if (pl.bannerTitle || pl.bannerDesc) {
    const banner = sec.find('.packing-rental-banner').first();
    if (banner.length) {
      if (pl.bannerTitle) banner.find('h3, h4, strong').first().text(pl.bannerTitle);
      if (pl.bannerDesc) banner.find('p').first().text(pl.bannerDesc);
    }
  }
  if (pl.concludingNote) {
    sec.find('.packing-concluding-note p').first().text(pl.concludingNote);
  }

  if (Array.isArray(pl.categories) && pl.categories.length > 0) {
    const abcCards = sec.find('.abc-pack-cat-card');
    if (abcCards.length > 0) {
      const gridParent = abcCards.first().parent();
      const cardTmplHtml = $.html(abcCards.first());
      const itemTmplEl = abcCards.first().find('.abc-pack-item').first();
      const itemTmplHtml = itemTmplEl.length ? $.html(itemTmplEl) : '';
      let globalIdx = 1;

      abcCards.remove();
      pl.categories.forEach((cat) => {
        const $card = cheerio.load(`<div class="_wrap">${cardTmplHtml}</div>`)('.abc-pack-cat-card').first();
        $card.find('.abc-pack-cat-heading, h3').first().text(cat.title || '');
        const items = Array.isArray(cat.items) ? cat.items : [];
        $card.find('.abc-pack-cat-status').first().text(`0 / ${items.length}`);
        const list = $card.find('.abc-pack-list').first();
        if (list.length && itemTmplHtml) {
          list.empty();
          items.forEach((item) => {
            const $row = cheerio.load(`<div class="_wrap">${itemTmplHtml}</div>`)('.abc-pack-item').first();
            $row.find('input[type="checkbox"]').attr('id', `pack-gear-${globalIdx++}`);
            $row.find('.gear-item-label').first().text(item.label || '');
            $row.find('.abc-pack-qty').first().text(item.qty || '');
            $row.find('.abc-pack-item-spec').first().text(item.desc || '');
            list.append('\n' + $.html($row));
          });
        }
        gridParent.append('\n' + $.html($card));
      });
      if (globalIdx > 1) sec.find('.gear-total-count').text(String(globalIdx - 1));
      return;
    }

    const catCards = sec.find('.packing-category-card');
    if (catCards.length > 0) {
      const gridParent = catCards.first().parent();
      const cardTmplHtml = $.html(catCards.first());
      const rowTmplEl = catCards.first().find('.gear-item-row').first();
      const rowTmplHtml = rowTmplEl.length ? $.html(rowTmplEl) : '';
      let totalItems = 0;

      catCards.remove();
      pl.categories.forEach((cat, cIdx) => {
        const $card = cheerio.load(`<div class="_wrap">${cardTmplHtml}</div>`)('.packing-category-card').first();
        $card.find('h3, .gear-section-title').first().text(cat.title || '');
        const itemsList = $card.find('.gear-item-row').first().parent();
        itemsList.empty();

        const items = Array.isArray(cat.items) ? cat.items : [];
        totalItems += items.length;
        items.forEach((item, iIdx) => {
          if (!rowTmplHtml) return;
          const $row = cheerio.load(`<div class="_wrap">${rowTmplHtml}</div>`)('.gear-item-row').first();
          const cbId = `pack_cat_${cIdx}_item_${iIdx}`;
          $row.find('input[type="checkbox"]').attr('id', cbId).attr('name', cbId);
          $row.find('.gear-item-label').first().text(item.label || '');

          const descEl = $row.find('.gear-item-desc').first();
          if (descEl.length) {
            const qtyHtml = item.qty ? ` <span class="gear-qty-tag">${escapeHtml(item.qty)}</span>` : '';
            descEl.html(`${escapeHtml(item.desc || '')}${qtyHtml}`);
          }
          itemsList.append('\n' + $.html($row));
        });
        gridParent.append('\n' + $.html($card));
      });

      if (totalItems > 0) {
        sec.find('.gear-total-count').text(String(totalItems));
      }
    }
  }
}

function syncReadBeforeBookSection($, pkg) {
  const sec = $('#section-details');
  const data = pkg.readBeforeBookJson;
  if (!sec.length || !data || Array.isArray(data)) return;

  if (data.title) sec.find('.details-main-title, h2').first().text(data.title);
  const subs = sec.find('.details-subtitle-text');
  if (data.subtitle) {
    if (subs.eq(0).length) subs.eq(0).text(data.subtitle);
    else sec.find('.abc-guides-intro').first().text(data.subtitle);
  }
  if (data.secondarySubtitle && subs.eq(1).length) subs.eq(1).html(data.secondarySubtitle);

  if (Array.isArray(data.items) && data.items.length > 0) {
    const list = sec.find('.detail-accordion-list').first();
    const firstCard = list.find('.detail-accordion-card').first();
    if (list.length && firstCard.length) {
      const tmplHtml = $.html(firstCard);
      list.empty();
      data.items.forEach((topic, idx) => {
        const $card = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)('.detail-accordion-card').first();
        $card.attr('data-detail-id', topic.id || `topic-${idx + 1}`);
        $card.find('.detail-accordion-title, h4').first().text(topic.title || '');
        const body = $card.find('.detail-accordion-content-inner').first();
        if (body.length) {
          const val = String(topic.contentHtml || '').trim();
          body.html(val.startsWith('<') ? val : `<p>${escapeHtml(val)}</p>`);
        }
        list.append('\n' + $.html($card));
      });
      sec.find('.details-progress-count').first().text(`0/${data.items.length} read`);
    }
  }
}

function syncAltitudeSection($, pkg) {
  const sec = $('#section-altitude-profile');
  const alt = pkg.altitudeProfileJson;
  if (!sec.length) return;

  // Strip legacy unstyled altitude clutter to match the clean EBC chart-only layout
  sec.find('.details-subtitle-text, .alt-stats-grid, .altitude-chart-card-header, .alt-table-card, .alt-lodging-note-card').remove();
  sec.find('.higher-places-grid').parent().remove();

  if (!alt || typeof alt !== 'object') return;

  if (alt.sectionTitle) sec.find('h2').first().text(alt.sectionTitle);

  if (Array.isArray(alt.overnightTable) && alt.overnightTable.length > 0) {
    // Sync inline #trip-chart-data JSON used by js/altitude-visualizer.js
    const chartScript = $('#trip-chart-data').first();
    if (chartScript.length) {
      try {
        const payload = JSON.parse(chartScript.html() || '{}');
        payload.points = alt.overnightTable.map((row, idx) => {
          const mMatch = String(row.altitude || '').replace(/,/g, '').match(/\d+/);
          const altitudeM = mMatch ? Number(mMatch[0]) : 1400;
          return {
            day: String(row.day || `Day ${idx + 1}`).trim(),
            spot: String(row.stop || `Stop ${idx + 1}`).trim(),
            altitudeM,
            altitudeFt: Math.round(altitudeM * 3.28084)
          };
        });
        if (pkg.title) {
          payload.name = pkg.durationDays ? `${pkg.title} (${pkg.durationDays} Days)` : pkg.title;
        }
        chartScript.text(JSON.stringify(payload).replace(/<\/script/gi, '<\\/script'));
      } catch (_err) {
        // Keep existing chart payload if malformed
      }
    }
  }
}

function syncWeatherSection($, pkg) {
  const sec = $('#section-weather');
  const w = pkg.weatherProfileJson;
  if (!sec.length) return;

  // Strip legacy unstyled weather clutter to match the clean EBC chart-only layout
  sec.find('> p, .alt-stats-grid, .altitude-chart-card-header').remove();
  sec.find('h3').filter((_i, el) => /seasonal weather conditions/i.test($(el).text())).parent().parent().remove();
  sec.find('h4').filter((_i, el) => /how weather changes|which season/i.test($(el).text())).closest('div[style*="grid-template-columns"]').remove();

  if (!w || typeof w !== 'object') return;

  if (w.sectionTitle) sec.find('h2').first().text(w.sectionTitle);

  // Sync inline #trip-chart-data JSON used by js/weather-visualizer.js
  const chartScript = $('#trip-chart-data').first();
  if (chartScript.length) {
    try {
      const payload = JSON.parse(chartScript.html() || '{}');
      let changed = false;

      if (w.weatherTitle && String(w.weatherTitle).trim()) {
        payload.weatherTitle = String(w.weatherTitle).trim();
        changed = true;
      }

      if (Array.isArray(w.baseDailyData) && w.baseDailyData.length > 0) {
        payload.weatherPoints = w.baseDailyData.map((row, idx) => ({
          label: String(row.label || `Day ${idx + 1}`).trim(),
          min: Number.isFinite(Number(row.min)) ? Number(row.min) : 0,
          max: Number.isFinite(Number(row.max)) ? Number(row.max) : 15
        }));
        changed = true;
      }

      if (Array.isArray(w.monthData) && w.monthData.length === 12) {
        payload.monthData = w.monthData.map((m) => ({
          name: String(m.name || m.month || 'Month').trim(),
          min: Number.isFinite(Number(m.min)) ? Number(m.min) : 0,
          max: Number.isFinite(Number(m.max)) ? Number(m.max) : 15
        }));
        changed = true;
      }

      if (changed) {
        chartScript.text(JSON.stringify(payload).replace(/<\/script/gi, '<\\/script'));
      }
    } catch (_err) {
      // Keep existing chart payload if malformed
    }
  }
}

function syncMapAndCtas($, pkg, tagsMeta) {
  const secMap = $('#section-map');
  if (secMap.length) {
    if (tagsMeta && tagsMeta.routeMap) {
      if (tagsMeta.routeMap.title) secMap.find('h2').first().text(tagsMeta.routeMap.title);
      if (tagsMeta.routeMap.subtitle) secMap.find('> p').first().text(tagsMeta.routeMap.subtitle);
    }
    const mapSrc = pkg.routeMapMedia
      ? toRelativeMediaSrc(pkg.routeMapMedia.legacyLocalPath || pkg.routeMapMedia.secureUrl)
      : (tagsMeta && tagsMeta.routeMap && tagsMeta.routeMap.imageUrl ? toRelativeMediaSrc(tagsMeta.routeMap.imageUrl) : null);
    if (mapSrc) {
      secMap.find('img').each((_i, img) => $(img).attr('src', mapSrc));
      secMap.find('a[download], a.btn-sm').each((_i, a) => $(a).attr('href', mapSrc));
    }
  }

  const secBooking = $('#section-booking');
  if (secBooking.length && tagsMeta) {
    if (tagsMeta.bookingBanner) {
      if (tagsMeta.bookingBanner.title) secBooking.find('h2').first().text(tagsMeta.bookingBanner.title);
      if (tagsMeta.bookingBanner.body) secBooking.find('p').first().text(tagsMeta.bookingBanner.body);
    }
    if (Array.isArray(tagsMeta.bookingTrustItems) && tagsMeta.bookingTrustItems.length > 0) {
      const trustItems = secBooking.find('.exp-booking-cta-trust-item');
      tagsMeta.bookingTrustItems.forEach((txt, idx) => {
        const el = trustItems.eq(idx);
        if (!el.length || !txt) return;
        const svg = el.find('svg').first();
        if (svg.length) el.html(`${$.html(svg)} ${escapeHtml(txt)}`);
        else el.text(txt);
      });
    }
  }

  const ctaBanner = $('#section-faqs .faq-bottom-cta-banner, #section-faqs div[style*="linear-gradient"]').last();
  if (ctaBanner.length && tagsMeta && tagsMeta.bottomCta) {
    if (tagsMeta.bottomCta.badge) ctaBanner.find('span').first().text(tagsMeta.bottomCta.badge);
    if (tagsMeta.bottomCta.title) ctaBanner.find('h2, h3').first().text(tagsMeta.bottomCta.title);
    if (tagsMeta.bottomCta.body) ctaBanner.find('p').first().text(tagsMeta.bottomCta.body);
  }
}

function computeInitials(name) {
  const parts = String(name || 'TR').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return (parts[0] || 'TR').slice(0, 2).toUpperCase();
}

function syncReviewsSection($, pkg, tagsMeta) {
  const sec = $('#section-reviews');
  if (!sec.length) return;
  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.reviewsTitle) {
    sec.find('h2').first().text(tagsMeta.sectionHeadings.reviewsTitle);
  }
  if (!tagsMeta || !Array.isArray(tagsMeta.pageReviews) || tagsMeta.pageReviews.length === 0) return;

  const stack = sec.find('.customer-reviews-stack').first();
  const firstCard = stack.find('.customer-review-card').first();
  if (!stack.length || !firstCard.length) return;

  const tmplHtml = $.html(firstCard);
  stack.empty();
  tagsMeta.pageReviews.forEach((rev) => {
    const $cw = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false });
    const $c = $cw('.customer-review-card').first();
    $c.find('.reviewer-avatar').first().text(computeInitials(rev.name));
    $c.find('.reviewer-name').first().text(rev.name || '');
    $c.find('.reviewer-country').first().text(rev.country || '');
    $c.find('.review-date-txt').first().text(rev.date || '');
    if (rev.badge) $c.find('.verified-badge').first().text(rev.badge);
    $c.find('.review-heading-title, .review-card-title').first().text(rev.title || '');
    if (rev.tripTitle) $c.find('.book-trek-link').first().text(rev.tripTitle);
    $c.find('.review-text-content').first().text(rev.body || '');
    if (rev.guideName) $c.find('.guided-by-tag strong').first().text(rev.guideName);
    if (rev.votes !== undefined && rev.votes !== null) {
      $c.find('.helpful-vote-btn').first().attr('data-votes', String(rev.votes));
      $c.find('.vote-count').first().text(String(rev.votes));
    }
    stack.append('\n' + $cw.html($c));
  });
}

function writeFaqItemHtml($itemTemplate, f) {
  const $fw = cheerio.load(`<div class="_wrap">${$itemTemplate}</div>`, { decodeEntities: false });
  const $it = $fw('.faq-item').first();
  const qBtn = $it.find('.faq-item-question, .faq-question').first();
  const qTitle = qBtn.find('.faq-question-title, h3, h4').first();
  const qSpan = qBtn.find('span').not('.faq-toggle-circle').first();
  if (qTitle.length) qTitle.text(f.question || '');
  else if (qSpan.length) qSpan.text(f.question || '');
  else qBtn.text(f.question || '');

  const ans = $it.find('.faq-item-answer, .faq-answer').first();
  const rawAns = String(f.answerHtml || '').trim();
  ans.html(rawAns.startsWith('<') ? rawAns : `<p>${escapeHtml(rawAns)}</p>`);
  return $fw.html($it);
}

function syncFaqsAndJsonLd($, pkg, fullDisplayTitle, metaDesc, priceNum, tagsMeta) {
  const secFaqs = $('#section-faqs');
  if (secFaqs.length) {
    if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.faqsTitle) {
      secFaqs.find('h2').first().text(tagsMeta.sectionHeadings.faqsTitle);
    }

    const panes = secFaqs.find('.faq-category-content');
    const btns = secFaqs.find('.faq-category-btn');
    const firstItem = panes.find('.faq-item').first().length ? panes.find('.faq-item').first() : secFaqs.find('.faq-item').first();
    const itemTmplHtml = firstItem.length ? $.html(firstItem) : null;

    if (tagsMeta && Array.isArray(tagsMeta.faqGroups) && tagsMeta.faqGroups.length > 0 && panes.length > 0 && itemTmplHtml) {
      tagsMeta.faqGroups.forEach((grp, idx) => {
        const btn = (grp.key && btns.filter(`[data-category="${grp.key}"]`).first().length)
          ? btns.filter(`[data-category="${grp.key}"]`).first()
          : btns.eq(idx);
        const pane = (grp.key && secFaqs.find(`#faq-cat-${grp.key}, .faq-category-content[data-category="${grp.key}"]`).first().length)
          ? secFaqs.find(`#faq-cat-${grp.key}, .faq-category-content[data-category="${grp.key}"]`).first()
          : panes.eq(idx);

        const groupItems = Array.isArray(grp.items) ? grp.items : [];
        if (btn.length) {
          if (grp.label) {
            const lblEl = btn.find('.faq-cat-label').length ? btn.find('.faq-cat-label') : btn.find('span').last();
            if (lblEl.length) lblEl.text(grp.label);
          }
          btn.find('.faq-cat-badge').text(String(groupItems.length));
        }
        if (pane.length) {
          pane.empty();
          groupItems.forEach((f) => {
            pane.append('\n' + writeFaqItemHtml(itemTmplHtml, f));
          });
        }
      });
    } else if (Array.isArray(pkg.faqs) && pkg.faqs.length > 0 && panes.length > 0 && btns.length > 0 && itemTmplHtml) {
      FAQ_ENUM_ORDER.forEach((enumKey, idx) => {
        const pane = panes.eq(idx);
        const btn = btns.eq(idx);
        const catFaqs = pkg.faqs.filter((f) => f.category === enumKey);
        if (panes.length > FAQ_ENUM_ORDER.length && catFaqs.length === 0) return;
        if (btn.length) {
          btn.find('.faq-cat-badge').text(String(catFaqs.length));
        }
        if (pane.length && (catFaqs.length > 0 || panes.length <= FAQ_ENUM_ORDER.length)) {
          pane.removeAttr('style');
          pane.empty();
          catFaqs.forEach((f) => {
            pane.append('\n' + writeFaqItemHtml(itemTmplHtml, f));
          });
        }
      });
    }
  }

  if (tagsMeta && tagsMeta.sectionHeadings && tagsMeta.sectionHeadings.ymlTitle) {
    $('.you-might-like-section .yml-title, .you-might-like-section h2').first().text(tagsMeta.sectionHeadings.ymlTitle);
  }

  // Recommendations (.you-might-like-section)
  if (Array.isArray(pkg.recommendations) && pkg.recommendations.length > 0) {
    const grid = $('.you-might-like-section .yml-cards-grid').first();
    const cards = grid.find('.yml-card, article.tour-card');
    if (grid.length && cards.length > 0) {
      const isTourCard = cards.first().hasClass('tour-card');
      const tmplHtml = $.html(cards.first());
      grid.empty();
      pkg.recommendations.slice(0, 4).forEach((rec) => {
        const target = rec.recommendedPackage;
        if (!target) return;
        const $card = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`)(isTourCard ? 'article.tour-card' : '.yml-card').first();
        const tFolder = target.type === 'TOUR' ? 'tour' : 'trek';
        const dLabel = formatDayLabel(target.durationDays);
        const href = `../../${tFolder}/${target.slug}/`;
        if (isTourCard) {
          $card.find('a[href]').attr('href', href);
          $card.find('.pkg-meta-duration').first().text(dLabel);
          $card.find('.tour-title, h3, h4').first().text(target.title);
          if (target.heroSummary) $card.find('p').first().text(target.heroSummary.slice(0, 160));
        } else {
          $card.attr('href', href);
          $card.find('.yml-badge-duration').text(dLabel);
          $card.find('.yml-card-title').text(`${target.title} — ${dLabel}`);
          if (target.heroSummary) $card.find('p').first().text(target.heroSummary.slice(0, 180));
        }
        const g = target.galleries && target.galleries[0];
        if (g && g.media) {
          const src = toRelativeMediaSrc(g.media.legacyLocalPath || g.media.secureUrl);
          if (src) $card.find('img').attr('src', src).attr('alt', `${target.title} — ${dLabel}`);
        }
        grid.append('\n' + $.html($card));
      });
    }
  }

  // JSON-LD Structured Data sync
  $('script[type="application/ld+json"]').each((_i, el) => {
    try {
      const rawJson = $(el).html() || '';
      const parsed = JSON.parse(rawJson);
      const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
      let touched = false;
      for (const node of graph) {
        if (node['@type'] === 'TouristTrip') {
          node.name = fullDisplayTitle;
          if (pkg.heroSummary || metaDesc) node.description = pkg.heroSummary || metaDesc;
          if (node.offers && priceNum > 0) {
            node.offers.price = String(priceNum);
          }
          touched = true;
        }
        if (node['@type'] === 'BreadcrumbList' && Array.isArray(node.itemListElement) && node.itemListElement.length >= 2) {
          node.itemListElement[node.itemListElement.length - 1].name = pkg.title;
          touched = true;
        }
        const flatFaqs = (tagsMeta && Array.isArray(tagsMeta.faqGroups) && tagsMeta.faqGroups.length > 0)
          ? tagsMeta.faqGroups.flatMap((g) => (Array.isArray(g.items) ? g.items : []))
          : (Array.isArray(pkg.faqs) ? pkg.faqs : []);
        if (node['@type'] === 'FAQPage' && flatFaqs.length > 0) {
          node.mainEntity = flatFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: String(f.answerHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
            }
          }));
          touched = true;
        }
      }
      if (touched) {
        $(el).text('\n' + JSON.stringify(parsed, null, 2) + '\n');
      }
    } catch (_err) {
      // ignore non-standard json-ld
    }
  });
}

function syncExistingPackageDom(rawHtml, pkg) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const folder = pkg.type === 'TOUR' ? 'tour' : 'trek';
  const dayLabel = formatDayLabel(pkg.durationDays);
  const fullDisplayTitle = `${pkg.title} — ${dayLabel}`;
  const metaTitle = (pkg.seo && pkg.seo.metaTitle) || `${pkg.title} — ${dayLabel} — Nepal Unique Treks`;
  const metaDesc = (pkg.seo && pkg.seo.metaDescription) || pkg.heroSummary || '';
  const canonical = (pkg.seo && pkg.seo.canonicalUrl) || `${BASE_URL}/${folder}/${pkg.slug}`;
  const priceNum = Number(pkg.startingPriceUsd || 0);
  const priceText = `$${priceNum.toLocaleString()}`;
  const mainGal = Array.isArray(pkg.galleries) ? (pkg.galleries.find((g) => g.slot === 'HERO_MAIN') || pkg.galleries[0]) : null;
  const ogImage = mainGal && mainGal.media ? (mainGal.media.legacyLocalPath || mainGal.media.secureUrl) : null;
  const tagsMeta = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : null;

  syncHeroAndSeo($, pkg, fullDisplayTitle, metaTitle, metaDesc, canonical, ogImage);
  syncSidebar($, pkg, fullDisplayTitle, priceText);
  syncTripFacts($, pkg);
  syncOverviewSection($, pkg);
  syncItinerarySection($, pkg);
  syncIncludesExcludesSection($, pkg);
  syncDatesAndPricesSection($, pkg);
  syncPackingSection($, pkg);
  syncReadBeforeBookSection($, pkg);
  syncAltitudeSection($, pkg);
  syncWeatherSection($, pkg);
  syncMapAndCtas($, pkg, tagsMeta);
  syncReviewsSection($, pkg, tagsMeta);
  syncFaqsAndJsonLd($, pkg, fullDisplayTitle, metaDesc, priceNum, tagsMeta);

  return $.html();
}

const BLOG_FULL_INCLUDE = {
  category: true,
  author: { include: { avatarMedia: true } },
  heroMedia: true,
  seo: true
};

const PACKAGE_FULL_INCLUDE = {
  seo: true,
  destination: true,
  category: true,
  routeMapMedia: true,
  itineraryDays: { orderBy: { dayNumber: 'asc' } },
  faqs: { orderBy: { sortOrder: 'asc' } },
  galleries: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
  recommendations: {
    orderBy: { sortOrder: 'asc' },
    include: {
      recommendedPackage: {
        select: {
          slug: true,
          type: true,
          title: true,
          durationDays: true,
          heroSummary: true,
          galleries: { orderBy: { sortOrder: 'asc' }, include: { media: true }, take: 1 }
        }
      }
    }
  }
};

async function buildBlogHtml(post) {
  const allPublished = await prisma.blogPost.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
    select: {
      id: true,
      slug: true,
      title: true,
      h1: true,
      breadcrumbTitle: true,
      excerpt: true,
      readingMinutes: true,
      publishedAt: true,
      categoryId: true,
      authorId: true,
      category: { select: { name: true } },
      author: {
        select: {
          name: true,
          roleTitle: true,
          avatarMedia: { select: { legacyLocalPath: true, secureUrl: true } }
        }
      },
      heroMedia: { select: { legacyLocalPath: true, secureUrl: true, altText: true } }
    }
  });
  const idx = allPublished.findIndex((p) => p.slug === post.slug);
  const prevPost = allPublished.length > 1 ? allPublished[(idx - 1 + allPublished.length) % allPublished.length] : null;
  const nextPost = allPublished.length > 1 ? allPublished[(idx + 1) % allPublished.length] : null;

  const qaObj = post.quickAnswerJson && typeof post.quickAnswerJson === 'object' && !Array.isArray(post.quickAnswerJson)
    ? post.quickAnswerJson
    : null;
  const relCfg = qaObj && qaObj.relatedArticles && typeof qaObj.relatedArticles === 'object' && !Array.isArray(qaObj.relatedArticles)
    ? qaObj.relatedArticles
    : {};

  const mapRelatedCard = (p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    h1: p.h1,
    excerpt: p.excerpt || '',
    readingMinutes: p.readingMinutes || 5,
    publishedDateText: p.publishedAt
      ? new Date(p.publishedAt).toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' })
      : '',
    category: (p.category && p.category.name) || 'Travel Guide',
    heroImg: p.heroMedia ? (p.heroMedia.legacyLocalPath || p.heroMedia.secureUrl) : 'images/hero-himalayas.webp',
    heroAlt: (p.heroMedia && p.heroMedia.altText) || p.h1 || p.title,
    authorName: (p.author && p.author.name) || 'Dil Gurung',
    authorRole: (p.author && p.author.roleTitle) || 'Founder & Managing Director',
    authorAvatar: (p.author && p.author.avatarMedia)
      ? (p.author.avatarMedia.legacyLocalPath || p.author.avatarMedia.secureUrl)
      : 'images/dil-gurung.jpg'
  });

  let relatedPosts = [];
  if (relCfg.enabled !== false) {
    const manualIds = Array.isArray(relCfg.postIds) ? relCfg.postIds.map((x) => Number(x)).filter(Boolean) : [];
    const byId = new Map(allPublished.map((p) => [p.id, p]));
    if (manualIds.length > 0) {
      for (const rid of manualIds) {
        if (rid === post.id) continue;
        const found = byId.get(rid);
        if (found) relatedPosts.push(mapRelatedCard(found));
        if (relatedPosts.length >= 3) break;
      }
    } else {
      const stopWords = new Set(['a', 'an', 'the', 'in', 'on', 'for', 'to', 'of', 'and', 'or', 'is', 'with', 'from', 'all', 'about', 'guide', 'nepal', 'trek', 'treks', 'trekking', 'best', 'top']);
      const curTokens = new Set(`${post.slug || ''} ${post.title || ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !stopWords.has(w)));
      const scored = allPublished
        .filter((p) => p.slug !== post.slug)
        .map((cand) => {
          const words = `${cand.slug || ''} ${cand.title || ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter(Boolean);
          let score = 0;
          for (const w of words) {
            if (curTokens.has(w)) score += 3;
          }
          if (cand.categoryId && cand.categoryId === post.categoryId) score += 1;
          if (cand.authorId && cand.authorId === post.authorId) score += 0.5;
          return { cand, score };
        })
        .sort((a, b) => b.score - a.score);
      relatedPosts = scored.slice(0, 3).map((x) => mapRelatedCard(x.cand));
    }
  }

  const heroSrc = post.heroMedia ? (post.heroMedia.legacyLocalPath || post.heroMedia.secureUrl) : 'images/hero-himalayas.webp';
  const catBase = post.category ? post.category.name : 'Trekking Guides';
  const categoryLabel = post.subCategory ? `${catBase} · ${post.subCategory}` : catBase;
  const authorAvatar = post.author && post.author.avatarMedia
    ? (post.author.avatarMedia.legacyLocalPath || post.author.avatarMedia.secureUrl)
    : 'images/dil-gurung.jpg';
  const articleObj = {
    slug: post.slug,
    title: (post.seo && post.seo.metaTitle) || post.title,
    h1: post.h1,
    breadcrumbTitle: post.breadcrumbTitle || post.h1,
    canonicalUrl: (post.seo && post.seo.canonicalUrl) || undefined,
    keywords: (post.seo && post.seo.keywords) || undefined,
    ogTitle: (post.seo && post.seo.ogTitle) || undefined,
    ogDescription: (post.seo && post.seo.ogDescription) || undefined,
    robotsDirective: (post.seo && post.seo.robotsDirective) || undefined,
    category: categoryLabel,
    authorName: (post.author && post.author.name) || 'Dil Gurung',
    authorTitle: (post.author && post.author.roleTitle) || 'Founder & Managing Director · 20+ Years Guiding',
    authorBio: (post.author && post.author.bio) || undefined,
    authorBadges: [post.author && post.author.experience, post.author && post.author.summits].filter(Boolean),
    authorAvatar,
    authorUrl: post.author && post.author.slug ? `team/${post.author.slug}.html` : 'team/dil-gurung.html',
    desc: (post.seo && post.seo.metaDescription) || post.excerpt || '',
    lead: post.lead || post.excerpt || '',
    quickAnswerTitle: (qaObj && qaObj.title) || undefined,
    quickAnswerContent: (qaObj && (qaObj.content || qaObj.contentHtml)) || undefined,
    quickAnswerCtaText: (qaObj && qaObj.ctaText) || undefined,
    sidebarCta: (qaObj && qaObj.sidebarCta) || undefined,
    readingTime: `${post.readingMinutes} min read`,
    publishedDateText: (post.publishedAt || new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    publishedDateAttr: (post.publishedAt || new Date()).toISOString().split('T')[0],
    updatedDateText: (post.updatedAt || new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    updatedDateAttr: (post.updatedAt || new Date()).toISOString().split('T')[0],
    heroImg: heroSrc,
    heroAlt: (post.heroMedia && post.heroMedia.altText) || post.h1,
    heroCaption: post.heroCaption || '',
    sections: Array.isArray(post.sectionsJson) ? post.sectionsJson : [],
    comparisonTable: Array.isArray(post.comparisonTableJson) ? post.comparisonTableJson : [],
    faqs: Array.isArray(post.faqJson) ? post.faqJson : [],
    relatedPosts,
    relatedArticlesMeta: {
      enabled: relCfg.enabled !== false,
      eyebrow: relCfg.eyebrow || undefined,
      heading: relCfg.heading || undefined,
      subtitle: relCfg.subtitle || undefined,
      ctaLabel: relCfg.ctaLabel || undefined,
      totalPublished: allPublished.length
    }
  };

  const renderBlogArticle = getRenderBlogArticle();
  return renderBlogArticle(articleObj, '../../', prevPost, nextPost);
}

async function publishBlogPostToStatic(blogId) {
  const post = await prisma.blogPost.findUnique({
    where: { id: blogId },
    include: BLOG_FULL_INCLUDE
  });
  if (!post) throw new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.');

  const html = await buildBlogHtml(post);
  const validation = validateBlogHtml(html);
  if (!validation.valid) {
    const detailText = validation.errors.length ? ` (${validation.errors.join('; ')})` : '';
    throw new AppError(422, 'PUBLISH_VALIDATION_FAILED', `Blog HTML failed template quality validation.${detailText}`, validation.errors);
  }

  const targetDir = path.join(ROOT_DIR, 'blog', post.slug);
  const targetFile = path.join(targetDir, 'index.html');
  const writeStatus = writeStaticFileSafe(targetFile, html, targetDir);

  return {
    slug: post.slug,
    route: `/blog/${post.slug}/`,
    filePath: targetFile,
    ...writeStatus,
    validation
  };
}

let bundledBlogMapCache = null;

function getBundledBlogArticleBySlug(slug) {
  if (!bundledBlogMapCache) {
    bundledBlogMapCache = new Map();
    try {
      const { articles } = require('../../../data/blog/articles');
      for (const art of articles) {
        const key = String(art.slug || '').replace(/^\/+|\/+$/g, '');
        if (key) bundledBlogMapCache.set(key, art);
      }
    } catch (_err) {
      // ignore if data/blog/articles.js is unavailable
    }
  }
  return bundledBlogMapCache.get(slug) || null;
}

/**
 * Self-heals unhydrated BlogPost database rows on live SSR using bundled articles.js or static HTML.
 * Preserves all non-empty DB edits (title, SEO, excerpt, edited sections) while never rendering empty shells or raw <details> FAQs.
 */
function enrichBlogPostFromBundle(post) {
  if (!post) return post;
  const hasSections = Array.isArray(post.sectionsJson) && post.sectionsJson.length > 0;
  const hasFaqs = Array.isArray(post.faqJson) && post.faqJson.length > 0;
  const hasQa = Boolean(post.quickAnswerJson && typeof post.quickAnswerJson === 'object' && (post.quickAnswerJson.content || post.quickAnswerJson.contentHtml));
  if (hasSections && hasFaqs && hasQa) return post;

  const cloned = { ...post };
  const art = getBundledBlogArticleBySlug(post.slug);
  if (art) {
    if (!hasSections && Array.isArray(art.sections)) cloned.sectionsJson = art.sections;
    if (!hasFaqs) {
      const artFaqs = Array.isArray(art.faqs) ? art.faqs : (Array.isArray(art.faq) ? art.faq : []);
      if (artFaqs.length) cloned.faqJson = artFaqs;
    }
    if (!hasQa && (art.quickAnswerTitle || art.quickAnswerContent || art.quickAnswerCtaText)) {
      cloned.quickAnswerJson = {
        title: art.quickAnswerTitle || 'Quick Summary & Essential Takeaways',
        content: art.quickAnswerContent || '',
        ctaText: art.quickAnswerCtaText || ''
      };
    }
    if (!cloned.lead && art.lead) cloned.lead = art.lead;
    if (!cloned.heroCaption && art.heroCaption) cloned.heroCaption = art.heroCaption;
    if (!cloned.heroMedia && art.heroImg) {
      cloned.heroMedia = { legacyLocalPath: art.heroImg, altText: art.heroAlt || cloned.h1 };
    }
    return cloned;
  }

  const staticPath = path.join(ROOT_DIR, 'blog', post.slug, 'index.html');
  if (fs.existsSync(staticPath)) {
    const rawHtml = fs.readFileSync(staticPath, 'utf8');
    if (!/<meta\s+http-equiv=["']refresh["']/i.test(rawHtml) && !/<title>\s*Redirecting to/i.test(rawHtml)) {
      const parsed = extractBlogArticleFromHtml(rawHtml, post.slug);
      if (!hasSections && parsed.sectionsJson.length) cloned.sectionsJson = parsed.sectionsJson;
      if (!hasFaqs && parsed.faqJson.length) cloned.faqJson = parsed.faqJson;
      if (!hasQa && parsed.quickAnswerJson) cloned.quickAnswerJson = parsed.quickAnswerJson;
      if (!cloned.lead && parsed.lead) cloned.lead = parsed.lead;
      if (!cloned.heroCaption && parsed.heroCaption) cloned.heroCaption = parsed.heroCaption;
      if ((!cloned.readingMinutes || cloned.readingMinutes < parsed.readingMinutes) && parsed.readingMinutes) {
        cloned.readingMinutes = parsed.readingMinutes;
      }
      if (!cloned.heroMedia && parsed.heroImgRaw) {
        cloned.heroMedia = { legacyLocalPath: parsed.heroImgRaw, altText: parsed.heroAlt || cloned.h1 };
      }
    }
  }
  return cloned;
}

async function renderPublishedBlogHtmlBySlug(slug) {
  const post = await prisma.blogPost.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: BLOG_FULL_INCLUDE
  });
  if (!post) return null;
  if (String(post.title || '').startsWith('Redirecting to')) {
    return null;
  }
  const overrides = post.quickAnswerJson && typeof post.quickAnswerJson === 'object' ? post.quickAnswerJson.sectionOverrides : null;
  const staticPath = resolveEntityHtmlPath('BlogPost', post.slug);
  if (overrides && Object.keys(overrides).length > 0 && staticPath && fs.existsSync(staticPath)) {
    const html = applySectionsToHtml(fs.readFileSync(staticPath, 'utf8'), overrides);
    return { post, html };
  }
  const hydrated = enrichBlogPostFromBundle(post);
  const html = await buildBlogHtml(hydrated);
  return { post: hydrated, html };
}

let siteChromeModulePromise = null;
async function applySiteChromeToHtml(html, { relPath, rootPrefix }) {
  try {
    const chromePath = path.join(ROOT_DIR, 'scripts', 'lib', 'site-chrome.mjs');
    if (!fs.existsSync(chromePath)) return html;
    if (!siteChromeModulePromise) {
      siteChromeModulePromise = import(pathToFileURL(chromePath).href);
    }
    const { applySiteChrome } = await siteChromeModulePromise;
    return applySiteChrome(html, { relPath, rootPrefix });
  } catch (_err) {
    return html;
  }
}

async function hydratePackageRecommendations(pkg) {
  const existingRecIds = new Set([
    pkg.id,
    ...(pkg.recommendations || []).map((r) => r.recommendedPackageId)
  ]);
  const needed = 4 - (pkg.recommendations || []).length;
  if (needed > 0) {
    const baseSelect = {
      id: true,
      slug: true,
      type: true,
      title: true,
      durationDays: true,
      startingPriceUsd: true,
      priceOnRequest: true,
      heroSummary: true,
      galleries: { orderBy: { sortOrder: 'asc' }, include: { media: true }, take: 1 }
    };
    const collected = [];
    const seenIds = new Set(existingRecIds);
    const takeTier = async (extraWhere) => {
      if (collected.length >= needed) return;
      const rows = await prisma.package.findMany({
        where: {
          status: 'PUBLISHED',
          id: { notIn: Array.from(seenIds) },
          NOT: { title: { startsWith: 'Redirecting to' } },
          ...extraWhere
        },
        orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }],
        take: needed - collected.length,
        select: baseSelect
      });
      for (const r of rows) {
        if (!seenIds.has(r.id)) {
          seenIds.add(r.id);
          collected.push(r);
        }
      }
    };

    // Tier 1: Same type + same destination region
    if (pkg.destinationId) {
      await takeTier({ type: pkg.type, destinationId: pkg.destinationId });
    }
    // Tier 2: Same type (e.g. TREK -> other TREKs)
    await takeTier({ type: pkg.type });
    // Tier 3: Any remaining published package
    await takeTier({});

    pkg._fallbackRecommendations = [
      ...(pkg.recommendations || []).map((r) => r.recommendedPackage).filter(Boolean),
      ...collected
    ].slice(0, 4);
  }
}

async function buildPackageHtml(pkg) {
  const siteSetting = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  await hydratePackageRecommendations(pkg);

  const folder = pkg.type === 'TOUR' ? 'tour' : 'trek';
  const targetDir = path.join(ROOT_DIR, folder, pkg.slug);
  const targetFile = path.join(targetDir, 'index.html');

  let html;
  if (fs.existsSync(targetFile)) {
    const existingRaw = fs.readFileSync(targetFile, 'utf8');
    // Upgrade CMS-rendered stubs & v1/v2 canonical pages directly from DB while preserving hand-crafted pages via DOM sync
    const isCmsCanonical =
      existingRaw.includes('<!-- cms-template: gold-standard') ||
      existingRaw.includes('<!-- Section 10: Reviews (Rule 17 Gold Standard 3-Tab Structure) -->') ||
      existingRaw.includes('<footer class="site-footer">') ||
      !existingRaw.includes('class="faq-layout-container"');
    html = isCmsCanonical
      ? renderCanonicalPackageHtml(pkg, siteSetting)
      : syncExistingPackageDom(existingRaw, pkg);
  } else {
    html = renderCanonicalPackageHtml(pkg, siteSetting);
  }

  html = await applySiteChromeToHtml(html, {
    relPath: `${folder}/${pkg.slug}/index.html`,
    rootPrefix: '../../'
  });

  return { folder, targetDir, targetFile, html };
}

async function publishPackageToStatic(packageId, options = {}) {
  const pkg = await prisma.package.findUnique({
    where: { id: packageId },
    include: PACKAGE_FULL_INCLUDE
  });
  if (!pkg) throw new AppError(404, 'PACKAGE_NOT_FOUND', 'Package not found.');

  const { folder, targetDir, targetFile, html } = await buildPackageHtml(pkg);

  const validation = validateTrekHtml(html);
  if (!validation.valid) {
    const detailText = validation.errors.length ? ` (${validation.errors.join('; ')})` : '';
    throw new AppError(422, 'PUBLISH_VALIDATION_FAILED', `Package HTML failed template quality validation.${detailText}`, validation.errors);
  }

  const writeStatus = writeStaticFileSafe(targetFile, html, targetDir);
  const listingSync = options.skipListingSync
    ? { syncedFiles: 0, listingPage: options.listingPageHint || null }
    : syncPackageListingPagesForPackage(pkg, {
        previousSlug: options.previousSlug || null,
        previousListingPage: options.previousListingPage || null
      });

  return {
    slug: pkg.slug,
    route: `/${folder}/${pkg.slug}/`,
    filePath: targetFile,
    listingPage: listingSync.listingPage,
    listingSyncedFiles: listingSync.syncedFiles,
    ...writeStatus,
    validation
  };
}

async function renderPublishedPackageHtmlBySlug(slug, routeFolder = 'trek') {
  const typeFilter = routeFolder === 'tour' ? 'TOUR' : { in: ['TREK', 'PEAK_CLIMB'] };
  const pkg = await prisma.package.findFirst({
    where: {
      slug,
      status: 'PUBLISHED',
      type: typeFilter
    },
    include: PACKAGE_FULL_INCLUDE
  });
  if (!pkg) return null;
  const overrides = pkg.tagsJson && typeof pkg.tagsJson === 'object' ? pkg.tagsJson.sectionOverrides : null;
  const staticPath = resolveEntityHtmlPath('Package', pkg.slug, pkg.type);
  if (overrides && Object.keys(overrides).length > 0 && staticPath && fs.existsSync(staticPath)) {
    const html = applySectionsToHtml(fs.readFileSync(staticPath, 'utf8'), overrides);
    return { pkg, html };
  }
  const { html } = await buildPackageHtml(pkg);
  return { pkg, html };
}

async function buildDestinationHtml(dest) {
  const targetDir = path.join(ROOT_DIR, dest.slug);
  const targetFile = path.join(targetDir, 'index.html');
  const scaffoldFile = path.join(ROOT_DIR, 'everest-region-treks', 'index.html');
  const sourceFile = fs.existsSync(targetFile) ? targetFile : scaffoldFile;
  if (!fs.existsSync(sourceFile)) return null;

  const rawHtml = fs.readFileSync(sourceFile, 'utf8');
  let syncedHtml = syncDestinationHtml(rawHtml, dest);
  const overrides = dest.permitInfoJson && typeof dest.permitInfoJson === 'object' ? dest.permitInfoJson.sectionOverrides : null;
  if (overrides && Object.keys(overrides).length > 0) {
    syncedHtml = applySectionsToHtml(syncedHtml, overrides);
  }
  return { targetDir, targetFile, syncedHtml };
}

async function publishDestinationToStatic(destinationId) {
  const dest = await prisma.destination.findUnique({
    where: { id: destinationId },
    include: { seo: true }
  });
  if (!dest) throw new AppError(404, 'DESTINATION_NOT_FOUND', 'Destination not found.');

  const built = await buildDestinationHtml(dest);
  if (!built) return null;

  const tagMismatches = checkTagBalance(built.syncedHtml);
  if (tagMismatches.length > 0) {
    throw new AppError(422, 'PUBLISH_VALIDATION_FAILED', 'Destination HTML failed tag balance validation.', tagMismatches);
  }

  const writeStatus = writeStaticFileSafe(built.targetFile, built.syncedHtml, built.targetDir);
  return { slug: dest.slug, route: `/${dest.slug}/`, filePath: built.targetFile, ...writeStatus };
}

async function renderPublishedDestinationHtmlBySlug(slug) {
  const dest = await prisma.destination.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: { seo: true }
  });
  if (!dest) return null;
  const built = await buildDestinationHtml(dest);
  if (!built) return null;
  return { dest, html: built.syncedHtml };
}

const PAGE_DOM_SYNCERS = {
  'about-us': { sync: syncAboutPageDom, isReady: (sec) => Boolean(sec && sec.hero), label: 'About Us' },
  'contact-us': { sync: syncContactPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.officeCard)), label: 'Contact Us' },
  'custom-plan': { sync: syncCustomPlanPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.formCard)), label: 'Custom Plan' },
  'equipment-checklist': { sync: syncEquipmentPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.categories)), label: 'Equipment Checklist' },
  'home': { sync: syncHomePageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.whyUs)), label: 'Home Page' },
  'legal': { sync: syncLegalPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.gallery)), label: 'Legal Documents' },
  'legal-documents': { sync: syncLegalPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.gallery)), label: 'Legal Documents' },
  'privacy-policy': { sync: syncPrivacyPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.cards)), label: 'Privacy Policy' },
  'reviews': { sync: syncReviewsPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.leaderboard)), label: 'Reviews Page' },
  'terms-and-conditions': { sync: syncTermsPageDom, isReady: (sec) => Boolean(sec && (sec.hero || sec.cards)), label: 'Terms & Conditions' }
};

function buildPageHtml(page, options = {}) {
  const slug = page.slug;
  let targetFile = resolveEntityHtmlPath('Page', slug);
  if (!targetFile) return null;
  // When served at a trailing-slash route (e.g. /nepal-trekking-packages/), prefer the folder
  // index.html whose assets use ../ prefixes, so relative CSS/JS/image/link paths resolve correctly.
  if (options.preferFolderIndex && slug !== 'home') {
    const folderIndex = path.join(ROOT_DIR, slug, 'index.html');
    if (fs.existsSync(folderIndex)) targetFile = folderIndex;
  }

  const resolvedRoute = resolveLiveUrl('Page', slug);
  const rawHtml = fs.readFileSync(targetFile, 'utf8');

  const secJson = page.sectionsJson && typeof page.sectionsJson === 'object' ? page.sectionsJson : {};
  let html = rawHtml;
  if (secJson.sectionOverrides && typeof secJson.sectionOverrides === 'object' && Object.keys(secJson.sectionOverrides).length > 0) {
    html = applySectionsToHtml(rawHtml, secJson.sectionOverrides);
  } else if (secJson._cmsVersion !== 2) {
    const syncSpec = PAGE_DOM_SYNCERS[slug];
    if (syncSpec && syncSpec.isReady(secJson)) {
      html = syncSpec.sync(rawHtml, page);
    }
  }

  const $ = cheerio.load(html, { decodeEntities: false });
  const metaTitle = (page.seo && page.seo.metaTitle) || null;
  if (metaTitle) {
    $('title').first().text(metaTitle);
    $('meta[property="og:title"]').first().attr('content', metaTitle);
    $('meta[name="twitter:title"]').first().attr('content', metaTitle);
  }
  if (page.seo && page.seo.metaDescription) {
    $('meta[name="description"]').first().attr('content', page.seo.metaDescription);
    $('meta[property="og:description"]').first().attr('content', page.seo.metaDescription);
  }
  if (page.seo && page.seo.canonicalUrl) $('link[rel="canonical"]').first().attr('href', page.seo.canonicalUrl);

  return { targetFile, resolvedRoute, html: $.html(), label: page.title || slug, validateTags: false };
}

async function publishPageToStatic(slug) {
  const page = await prisma.page.findUnique({
    where: { slug },
    include: { seo: true }
  });
  if (!page) return null;

  const built = buildPageHtml(page);
  if (!built) return null;

  if (built.validateTags) {
    const tagMismatches = checkTagBalance(built.html);
    if (tagMismatches.length > 0) {
      throw new AppError(422, 'PUBLISH_VALIDATION_FAILED', `${built.label} HTML failed tag balance validation.`, tagMismatches);
    }
  }

  const writeStatus = writeStaticFileSafe(built.targetFile, built.html);
  return { slug: page.slug, route: built.resolvedRoute, ...writeStatus };
}

async function renderPublishedPageHtmlBySlug(slug, options = {}) {
  const page = await prisma.page.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: { seo: true }
  });
  if (!page) return null;
  const built = buildPageHtml(page, options);
  if (!built) return null;
  return { page, html: built.html };
}

async function buildSitemapXmlContent() {
  const [packages, destinations, blogs, pages] = await Promise.all([
    prisma.package.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, type: true, updatedAt: true, seo: { select: { robotsDirective: true } } }
    }),
    prisma.destination.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true, seo: { select: { robotsDirective: true } } }
    }),
    prisma.blogPost.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true, seo: { select: { robotsDirective: true } } }
    }),
    prisma.page.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true, seo: { select: { robotsDirective: true } } }
    })
  ]);

  const isNoIndex = (rec) => Boolean(rec && rec.seo && /noindex/i.test(rec.seo.robotsDirective || ''));
  const entries = new Map();
  const addEntry = (loc, lastmod, changefreq, priority) => {
    if (!entries.has(loc)) {
      entries.set(loc, { loc, lastmod: lastmod.toISOString().split('T')[0], changefreq, priority });
    }
  };

  addEntry(`${BASE_URL}/`, new Date(), 'daily', '1.0');
  for (const p of packages) {
    if (isNoIndex(p)) continue;
    const prefix = p.type === 'TOUR' ? 'tour' : 'trek';
    addEntry(`${BASE_URL}/${prefix}/${p.slug}/`, p.updatedAt, 'weekly', '0.9');
  }
  for (const d of destinations) {
    if (isNoIndex(d)) continue;
    addEntry(`${BASE_URL}/${d.slug}/`, d.updatedAt, 'weekly', '0.9');
  }
  for (const b of blogs) {
    if (isNoIndex(b)) continue;
    addEntry(`${BASE_URL}/blog/${b.slug}/`, b.updatedAt, 'weekly', '0.8');
  }
  for (const pg of pages) {
    if (pg.slug === 'home' || isNoIndex(pg)) continue;
    const hasRootHtml = fs.existsSync(path.join(ROOT_DIR, `${pg.slug}.html`));
    addEntry(`${BASE_URL}/${pg.slug}${hasRootHtml ? '.html' : '/'}`, pg.updatedAt, 'monthly', '0.7');
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...Array.from(entries.values()).map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    ),
    '</urlset>',
    ''
  ].join('\n');

  return { count: entries.size, xml };
}

async function rebuildSitemapXml() {
  const { count, xml } = await buildSitemapXmlContent();
  const outPath = path.join(ROOT_DIR, 'sitemap.xml');
  const writeStatus = writeStaticFileSafe(outPath, xml);
  return { count, filePath: outPath, ...writeStatus };
}

async function syncRedirectsFile() {
  const rules = await prisma.redirectRule.findMany({
    where: { isActive: true },
    orderBy: { id: 'asc' }
  });

  const lines = [
    '# Nepal Unique Treks - 301/302 Permanent Redirects',
    '# Managed by CMS SEO Redirect Manager',
    ...rules.map((r) => `${r.fromPath} ${r.toPath} ${r.statusCode}!`),
    ''
  ];

  const outPath = path.join(ROOT_DIR, '_redirects');
  const writeStatus = writeStaticFileSafe(outPath, lines.join('\n'));
  return { count: rules.length, filePath: outPath, ...writeStatus };
}

module.exports = {
  isReadOnlyFsError,
  removeStaticDirSafe,
  syncExistingPackageDom,
  publishBlogPostToStatic,
  renderPublishedBlogHtmlBySlug,
  enrichBlogPostFromBundle,
  publishPackageToStatic,
  renderPublishedPackageHtmlBySlug,
  publishDestinationToStatic,
  renderPublishedDestinationHtmlBySlug,
  publishPageToStatic,
  renderPublishedPageHtmlBySlug,
  buildSitemapXmlContent,
  rebuildSitemapXml,
  syncRedirectsFile
};
