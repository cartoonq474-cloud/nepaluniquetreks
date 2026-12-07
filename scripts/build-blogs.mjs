import fs from 'fs';
import path from 'path';
import {
  REPO_ROOT,
  encodeAssetPath,
  escapeHtmlAttr,
  escapeHtmlText,
  htmlToNormalizedPlainText,
  loadManifest,
  parseOnlyArg,
  slugifyHeading
} from './lib/blog-utils.mjs';

function loadAuthorsData() {
  const authorsPath = path.join(REPO_ROOT, 'content', 'authors.json');
  return JSON.parse(fs.readFileSync(authorsPath, 'utf8'));
}

function resolvePostAuthor(slug, meta, authorsData) {
  const mappedId = meta.authorId || authorsData.slugToAuthor[slug] || authorsData.defaultAuthor;
  return authorsData.authors[mappedId] || authorsData.authors[authorsData.defaultAuthor];
}

function buildHeroAuthorPill(author, rootPrefix) {
  const avatarSrc = `${rootPrefix}${encodeAssetPath(author.avatar)}`;
  return `<a href="#author-bio" class="blog-post-author-pill">
              <img src="${avatarSrc}" alt="${escapeHtmlAttr(author.name)}" class="blog-post-author-mini-avatar">
              <span>By ${escapeHtmlText(author.name)} &bull; ${escapeHtmlText(author.role)}</span>
            </a>`;
}

function buildAuthorBoxHtml(author, rootPrefix) {
  const avatarSrc = `${rootPrefix}${encodeAssetPath(author.avatar)}`;
  const badgesHtml = (author.badges || [])
    .map(b => `<span class="blog-author-badge-chip">${escapeHtmlText(b)}</span>`)
    .join('\n                ');

  return `<section id="author-bio" class="blog-author-section" aria-label="About the author">
              <img src="${avatarSrc}" alt="${escapeHtmlAttr(author.name)} - ${escapeHtmlAttr(author.role)}" class="blog-author-avatar-lg" loading="lazy">
              <div class="blog-author-body">
                <span class="blog-author-eyebrow">Written &amp; Field-Verified By</span>
                <h2 class="blog-author-heading">${escapeHtmlText(author.name)}</h2>
                <div class="blog-author-role">${escapeHtmlText(author.role)} &bull; Nepal Unique Treks</div>
                <p class="blog-author-bio">${escapeHtmlText(author.bio)}</p>
                <div class="blog-author-badges">
                  ${badgesHtml}
                </div>
                <div class="blog-author-actions">
                  <a href="${rootPrefix}team.html" class="btn" style="background:#FFFFFF; border:1px solid #DDE6DF; color:#1B2921; padding:9px 16px; border-radius:8px; font-weight:700; text-decoration:none; font-size:0.86rem;">Meet Full Team →</a>
                  <button type="button" class="btn btn-primary open-inquiry-btn" data-trek-title="${escapeHtmlAttr(author.inquiryTitle || author.name)}" style="padding:9px 18px; font-size:0.86rem;">Ask ${escapeHtmlText(author.shortName || author.name)} ↗</button>
                </div>
              </div>
            </section>`;
}

function buildEditorialAuthorsSection(authorsData, rootPrefix) {
  const cardsHtml = Object.values(authorsData.authors)
    .map(author => {
      const avatarSrc = `${rootPrefix}${encodeAssetPath(author.avatar)}`;
      const statsHtml = (author.badges || [])
        .slice(0, 2)
        .map(b => `<span>${escapeHtmlText(b)}</span>`)
        .join('\n              ');
      return `<div class="blog-team-card">
            <img src="${avatarSrc}" alt="${escapeHtmlAttr(author.name)} - ${escapeHtmlAttr(author.role)}" class="blog-team-avatar" loading="lazy">
            <h3 class="blog-team-name">${escapeHtmlText(author.name)}</h3>
            <div class="blog-team-title">${escapeHtmlText(author.role)}</div>
            <p class="blog-team-bio">${escapeHtmlText(author.bio)}</p>
            <div class="blog-team-stats">
              ${statsHtml}
            </div>
          </div>`;
    })
    .join('\n          ');

  return `<section id="editorial-team" class="blog-team-section" aria-labelledby="editorial-team-heading">
      <div class="container">
        <div class="text-center" style="max-width: 720px; margin: 0 auto;">
          <span class="pill pill-alpine" style="margin-bottom: 8px; display: inline-flex;">Authentic Himalayan Authors</span>
          <h2 id="editorial-team-heading" style="font-size: clamp(1.8rem, 3vw, 2.4rem); color: #1F6B93; margin-bottom: 8px;">
            Written by Local Mountain Leaders
          </h2>
          <p style="color: #626563; font-size: 1rem;">
            Our articles are field dispatches reviewed and authored by Nepal Unique Treks founders, IFMGA guides, and safety specialists in Kathmandu.
          </p>
        </div>

        <div class="blog-team-grid">
          ${cardsHtml}
        </div>

        <div class="text-center" style="margin-top: 32px;">
          <a href="${rootPrefix}team.html" class="btn btn-primary" style="padding: 12px 26px; font-weight: 700;">Meet All Mountain Leaders →</a>
        </div>
      </div>
    </section>`;
}

function prepareArticleBodyAndToc(bodyHtml, rootPrefix) {
  const tocItems = [];
  let headingCounter = 0;

  let rendered = bodyHtml.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (full, level, attrs, inner) => {
    const plain = htmlToNormalizedPlainText(inner);
    const id = slugifyHeading(plain, headingCounter++);
    tocItems.push({ level: Number(level), id, text: plain });
    const cleanedAttrs = attrs.replace(/\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '').trim();
    return cleanedAttrs
      ? `<h${level} id="${id}" ${cleanedAttrs}>${inner}</h${level}>`
      : `<h${level} id="${id}">${inner}</h${level}>`;
  });

  rendered = rendered.replace(/<table\b[\s\S]*?<\/table>/gi, match => {
    return `<div class="blog-table-wrap">${match}</div>`;
  });

  rendered = rendered.replaceAll('{{ROOT}}', rootPrefix);
  return { renderedBodyHtml: rendered, tocItems };
}

function buildTocHtml(tocItems) {
  if (tocItems.length < 2) {
    return { sidebarToc: '' };
  }

  let h2Num = 0;
  const sidebarLinks = tocItems
    .map(item => {
      if (item.level === 3) {
        return `                <li class="blog-sidebar-toc-sub"><a href="#${item.id}"><span class="blog-sidebar-toc-dot" aria-hidden="true"></span><span class="blog-sidebar-toc-text">${escapeHtmlText(item.text)}</span></a></li>`;
      }
      h2Num += 1;
      const h2Text = item.text.replace(new RegExp(`^${h2Num}\\.\\s+`), '');
      return `                <li class="blog-sidebar-toc-h2"><a href="#${item.id}"><span class="blog-sidebar-toc-num" aria-hidden="true">${h2Num}.</span><span class="blog-sidebar-toc-text">${escapeHtmlText(h2Text)}</span></a></li>`;
    })
    .join('\n');

  const sidebarToc = `<details class="blog-sidebar-card blog-sidebar-card--toc">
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
${sidebarLinks}
              </ul>
            </details>`;

  return { sidebarToc };
}

const RELATED_STOP_WORDS = new Set([
  'a', 'an', 'the', 'in', 'on', 'for', 'to', 'of', 'and', 'or', 'is', 'with',
  'from', 'all', 'about', 'complete', 'guide', 'nepal', 'trek', 'treks',
  'trekking', 'best', 'top', 'how', 'why', 'what', 'where', 'when', 'you',
  'your', 'need', 'know', 'everything', 'session', 'travel', 'information',
  'lets', 'go', 'into', 'this', 'that', 'are', 'can', 'do'
]);

const TOPIC_CLUSTERS = [
  ['everest', 'everest', 'ebc', 'gokyo', 'mount', 'khumbu', 'lukla'],
  ['annapurna', 'annapurna', 'abc', 'mardi'],
  ['mustang', 'mustang', 'tiji', 'shinta'],
  ['manaslu', 'manaslu'],
  ['lumbini', 'lumbini', 'buddha', 'buddhist', 'spiritual', 'vietnam'],
  ['peak_climbing', 'peak', 'climbing'],
  ['permits', 'permit', 'permits', 'fee', 'drone', 'rules'],
  ['altitude', 'altitude', 'elevation', 'acclimatization'],
  ['gear', 'gear', 'packing', 'list'],
  ['season', 'time', 'season', 'winter', 'spring', 'summer', 'november', 'weather'],
  ['guides', 'guide', 'agency', 'local'],
  ['difficulty', 'beginners', 'short', 'grades', 'kathmandu'],
  ['hospitality', 'hotel', 'hotels', 'luxury', 'vehicle', 'rental', 'food', 'holidays']
];

function extractPostSignals(post) {
  const rawWords = `${post.slug || ''} ${post.title || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const tokens = new Set(rawWords.filter(w => w.length > 2 && !RELATED_STOP_WORDS.has(w)));
  const clusters = new Set();

  for (const [clusterName, ...keywords] of TOPIC_CLUSTERS) {
    if (keywords.some(kw => rawWords.includes(kw))) {
      clusters.add(clusterName);
    }
  }

  return { tokens, clusters };
}

function selectRelatedPosts(currentMeta, allPosts, authorsData, count = 3) {
  const currentSignals = extractPostSignals(currentMeta);
  const currentAuthorId = resolvePostAuthor(currentMeta.slug, currentMeta, authorsData).id;

  const scored = allPosts
    .filter(p => p.slug !== currentMeta.slug)
    .map(cand => {
      const candSignals = extractPostSignals(cand);
      let score = 0;

      for (const c of currentSignals.clusters) {
        if (candSignals.clusters.has(c)) score += 4;
      }
      for (const t of currentSignals.tokens) {
        if (candSignals.tokens.has(t)) score += 2;
      }
      if (cand.category && cand.category === currentMeta.category) {
        score += currentMeta.category === 'Travel Information' ? 0.25 : 1.5;
      }
      if (resolvePostAuthor(cand.slug, cand, authorsData).id === currentAuthorId) {
        score += 0.5;
      }

      const orderDist = Math.abs((cand.order || 0) - (currentMeta.order || 0));
      return { post: cand, score, orderDist };
    })
    .sort((a, b) => b.score - a.score || a.orderDist - b.orderDist || (a.post.order || 0) - (b.post.order || 0));

  const picked = [];
  const usedImgs = new Set();

  for (const item of scored) {
    if (picked.length >= count) break;
    const img = item.post.thumbImage || item.post.featuredImage || '';
    if (!usedImgs.has(img)) {
      if (img) usedImgs.add(img);
      picked.push(item.post);
    }
  }

  for (const item of scored) {
    if (picked.length >= count) break;
    if (!picked.some(p => p.slug === item.post.slug)) {
      picked.push(item.post);
    }
  }

  return picked;
}

function buildBlogCardHtml(p, authorsData, { rootPrefix, cardPrefix, includeFilterAttrs = false }) {
  const author = resolvePostAuthor(p.slug, p, authorsData);
  const readMins = Math.max(1, Math.round((p.wordCount || 200) / 220));
  const imgRel = p.thumbImage || p.featuredImage || 'images/hero-himalayas.jpg';
  const rawExcerpt = (p.excerpt || '').trim() || (p.metaDescription || '').trim() || (p.sourcePlainText || '').trim();
  const excerptText = rawExcerpt.length > 180
    ? `${rawExcerpt.slice(0, 177).replace(/\s+\S*$/, '')}...`
    : rawExcerpt;
  const filterAttrs = includeFilterAttrs
    ? ` data-category="${escapeHtmlAttr(p.category)}" data-search="${escapeHtmlAttr(`${p.title} ${p.category} ${excerptText} ${author.name}`.toLowerCase())}"`
    : '';

  return `<a href="${cardPrefix}${p.slug}/" class="blog-card"${filterAttrs} style="text-decoration:none;">
            <div class="blog-card-media">
              <img src="${rootPrefix}${encodeAssetPath(imgRel)}" alt="${escapeHtmlAttr(p.featuredImageAlt || p.title)}" class="blog-card-img" loading="lazy">
              <span class="blog-card-badge badge-route">${escapeHtmlText(p.category)}</span>
              <span class="blog-card-readtime">${readMins} MIN READ</span>
            </div>
            <div class="blog-card-body">
              <div class="blog-card-meta">
                <span>${escapeHtmlText(p.datePublished)}</span>
                <span>&bull;</span>
                <span>${escapeHtmlText(p.category)}</span>
              </div>
              <h3 class="blog-card-title">${escapeHtmlText(p.title)}</h3>
              <p class="blog-card-excerpt">${escapeHtmlText(excerptText)}</p>
              <div class="blog-card-footer">
                <div class="blog-card-author">
                  <img src="${rootPrefix}${encodeAssetPath(author.avatar)}" alt="${escapeHtmlAttr(author.name)}" class="blog-card-author-avatar" loading="lazy">
                  <div>
                    <div class="blog-card-author-name">${escapeHtmlText(author.name)}</div>
                    <div class="blog-card-author-role">${escapeHtmlText(author.role)}</div>
                  </div>
                </div>
                <span class="blog-card-btn"><span>Read Article</span> →</span>
              </div>
            </div>
          </a>`;
}

function buildRelatedArticlesHtml(currentMeta, allPosts, authorsData, rootPrefix) {
  const related = selectRelatedPosts(currentMeta, allPosts, authorsData, 3);
  if (related.length === 0) return '';

  const cardsHtml = related
    .map(p => buildBlogCardHtml(p, authorsData, { rootPrefix, cardPrefix: `${rootPrefix}blog/` }))
    .join('\n          ');

  return `<section class="related-articles-section" aria-labelledby="related-articles-heading">
      <div class="container">
        <div class="yml-header">
          <span class="yml-pill-tag">KEEP READING</span>
          <div class="yml-title-row">
            <span class="yml-accent-bar" aria-hidden="true"></span>
            <h2 id="related-articles-heading" class="yml-title">Related Articles</h2>
          </div>
          <p class="yml-subtitle">Explore more field guides, route breakdowns, and practical Nepal trekking advice from our local mountain team.</p>
        </div>
        <div class="yml-cards-grid related-articles-grid">
          ${cardsHtml}
        </div>
        <div class="related-articles-actions">
          <a href="${rootPrefix}blog/" class="btn btn-primary related-articles-all-btn">Browse All ${allPosts.length} Articles →</a>
        </div>
      </div>
    </section>`;
}

function buildSplitHeroParts(meta, rootPrefix) {
  const hero = meta.hero;
  if (!hero || hero.variant !== 'split') {
    return {
      variantClass: '',
      leadBlock: '',
      mediaColumn: '',
      hasHeroMedia: false
    };
  }

  const imgSrc = `${rootPrefix}${encodeAssetPath(hero.image || meta.featuredImage)}`;

  const leadBlock = hero.lead
    ? String(hero.lead)
        .split(/\n{2,}/)
        .map(p => p.trim())
        .filter(Boolean)
        .map(p => `<p class="blog-post-hero-lead">${escapeHtmlText(p)}</p>`)
        .join('\n            ')
    : '';

  const dimAttrs =
    hero.imageWidth && hero.imageHeight
      ? ` width="${hero.imageWidth}" height="${hero.imageHeight}"`
      : '';

  const captionBadge = hero.imageBadge
    ? `<span class="blog-hero-media-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg><span>${escapeHtmlText(hero.imageBadge)}</span></span>`
    : '';

  const captionLoc = hero.imageCaption
    ? `<span class="blog-hero-media-loc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtmlText(hero.imageCaption)}</span></span>`
    : '';

  const captionHtml =
    captionLoc || captionBadge
      ? `<figcaption class="blog-hero-media-caption">
                  ${captionLoc}
                  ${captionBadge}
                </figcaption>`
      : '';

  const mediaColumn = `<aside class="blog-hero-aside" aria-label="Destination highlight">
            <figure class="blog-hero-media-card">
              <img src="${imgSrc}" alt="" aria-hidden="true" class="blog-hero-media-backdrop"${dimAttrs} decoding="async">
              <img src="${imgSrc}" alt="${escapeHtmlAttr(hero.imageAlt || meta.featuredImageAlt || meta.title)}" class="blog-hero-media-img"${dimAttrs} fetchpriority="high" decoding="async">
              ${captionHtml}
            </figure>
          </aside>`;

  return {
    variantClass: ' blog-post-hero--split',
    leadBlock,
    mediaColumn,
    hasHeroMedia: true
  };
}

const MONTH_MAP = {
  january: '01', february: '02', march: '03', april: '04',
  may: '05', june: '06', july: '07', august: '08',
  september: '09', october: '10', november: '11', december: '12'
};

function toIsoDate(dateStr) {
  const m = String(dateStr || '').trim().match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!m) return '';
  const month = MONTH_MAP[m[1].toLowerCase()];
  if (!month) return '';
  return `${m[3]}-${month}-${m[2].padStart(2, '0')}`;
}

function buildDateTimeTag(dateStr) {
  const iso = toIsoDate(dateStr);
  const text = escapeHtmlText(dateStr);
  return iso ? `<time datetime="${escapeHtmlAttr(iso)}">${text}</time>` : text;
}

function buildMetaDatesHtml(meta) {
  const items = [];
  const published = String(meta.datePublished || '').trim();
  const updated = String(meta.dateUpdated || meta.dateModified || '').trim();

  if (published) {
    items.push(
      `<span class="blog-post-meta-item blog-post-meta-item--published"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span class="blog-post-meta-label">Published:</span> ${buildDateTimeTag(published)}</span>`
    );
  }
  if (updated) {
    items.push(
      `<span class="blog-post-meta-item blog-post-meta-item--updated"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg><span class="blog-post-meta-label">Updated:</span> ${buildDateTimeTag(updated)}</span>`
    );
  }
  return items.join('\n              ');
}

function renderSinglePost(slug, postTemplate, manifest, allPosts, authorsData) {
  const metaPath = path.join(REPO_ROOT, 'content', 'blogs', `${slug}.json`);
  const bodyPath = path.join(REPO_ROOT, 'content', 'blogs', `${slug}.body.html`);
  if (!fs.existsSync(metaPath) || !fs.existsSync(bodyPath)) {
    throw new Error(`Missing content files for "${slug}". Run scripts/fetch-post.mjs first.`);
  }

  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const rawBody = fs.readFileSync(bodyPath, 'utf8');
  const rootPrefix = '../../';
  const author = resolvePostAuthor(slug, meta, authorsData);

  const { renderedBodyHtml, tocItems } = prepareArticleBodyAndToc(rawBody, rootPrefix);
  const { sidebarToc } = buildTocHtml(tocItems);
  const relatedArticlesHtml = buildRelatedArticlesHtml(meta, allPosts, authorsData, rootPrefix);
  const heroAuthorPill = buildHeroAuthorPill(author, rootPrefix);
  const authorSectionHtml = buildAuthorBoxHtml(author, rootPrefix);
  const heroDatesHtml = buildMetaDatesHtml(meta);
  const heroParts = buildSplitHeroParts(meta, rootPrefix);

  const readMins = Math.max(1, Math.round((meta.wordCount || 200) / 220));
  const readTime = `${readMins} MIN READ`;

  const featuredBlock =
    meta.featuredImage && (!heroParts.hasHeroMedia || meta.hero?.showFeaturedImageInBody)
      ? `<figure class="blog-post-featured-figure">
              <img src="${rootPrefix}${encodeAssetPath(meta.featuredImage)}" alt="${escapeHtmlAttr(meta.featuredImageAlt || meta.title)}" class="blog-post-featured-img">
            </figure>`
      : '';

  const pageTitle = meta.title ? `${meta.title} — Nepal Unique Treks` : 'Blog — Nepal Unique Treks';

  const out = postTemplate
    .replaceAll('{{ROOT}}', rootPrefix)
    .replaceAll('{{PAGE_TITLE}}', escapeHtmlText(pageTitle))
    .replaceAll('{{META_DESCRIPTION}}', escapeHtmlAttr(meta.metaDescription || meta.excerpt || meta.title))
    .replaceAll('{{TITLE}}', escapeHtmlText(meta.title))
    .replaceAll('{{TITLE_ATTR}}', escapeHtmlAttr(meta.title))
    .replaceAll('{{DATE}}', escapeHtmlText(meta.datePublished || ''))
    .replace('{{HERO_DATES_BLOCK}}', heroDatesHtml)
    .replaceAll('{{READ_TIME}}', escapeHtmlText(readTime))
    .replace('{{HERO_VARIANT_CLASS}}', heroParts.variantClass)
    .replace('{{HERO_LEAD_BLOCK}}', heroParts.leadBlock)
    .replace('{{HERO_AUTHOR_PILL}}', heroAuthorPill)
    .replace('{{HERO_MEDIA_COLUMN}}', heroParts.mediaColumn)
    .replace('{{FEATURED_IMAGE_BLOCK}}', featuredBlock)
    .replace('{{BODY_HTML}}', renderedBodyHtml)
    .replace('{{AUTHOR_SECTION_BLOCK}}', authorSectionHtml)
    .replace('{{SIDEBAR_TOC_BLOCK}}', sidebarToc)
    .replace('{{RELATED_ARTICLES_BLOCK}}', relatedArticlesHtml);

  const outFile = path.join(REPO_ROOT, 'blog', slug, 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, out, 'utf8');
  console.log(`[BUILT] blog/${slug}/index.html (author=${author.id}, ${tocItems.length} TOC items, ${meta.wordCount} words)`);
}

function renderArchiveVariant(postTemplate, indexTemplate, migratedPosts, catCounts, authorsData, { rootPrefix, cardPrefix, outRelPath }) {
  const headerMatch = postTemplate.match(/<header class="main-header">[\s\S]*?<div class="mobile-nav-backdrop"[^>]*><\/div>/i);
  const assocMatch = postTemplate.match(/<!-- Official Accreditations[\s\S]*?<\/section>/i);
  const footerMatch = postTemplate.match(/(?:<!-- Master Footer -->\s*)?<footer\b[^>]*class="site-footer"[\s\S]*?<\/body>/i);

  if (!headerMatch || !footerMatch) {
    throw new Error('Could not extract shared chrome blocks from templates/blog-post.html');
  }

  const headerHtml = headerMatch[0].replaceAll('{{ROOT}}', rootPrefix);
  const assocHtml = assocMatch ? assocMatch[0].replaceAll('{{ROOT}}', rootPrefix) : '';
  const footerHtml = footerMatch[0].replace(/<\/body>$/i, '').replaceAll('{{ROOT}}', rootPrefix);
  const editorialSection = buildEditorialAuthorsSection(authorsData, rootPrefix);

  const pillsHtml = [
    `<button class="blog-cat-pill active" data-cat="all"><span>All Articles (${migratedPosts.length})</span></button>`,
    ...[...catCounts.entries()].map(
      ([cat, count]) =>
        `<button class="blog-cat-pill" data-cat="${escapeHtmlAttr(cat)}"><span>${escapeHtmlText(cat)} (${count})</span></button>`
    )
  ].join('\n          ');

  const cardsHtml = migratedPosts
    .map(p => buildBlogCardHtml(p, authorsData, { rootPrefix, cardPrefix, includeFilterAttrs: true }))
    .join('\n          ');

  const indexHtml = indexTemplate
    .replaceAll('{{ROOT}}', rootPrefix)
    .replace('{{SITE_HEADER}}', headerHtml)
    .replace('{{EDITORIAL_AUTHORS_SECTION}}', editorialSection)
    .replace('{{ASSOCIATED_WITH}}', assocHtml)
    .replace('{{SITE_FOOTER}}', footerHtml)
    .replaceAll('{{TOTAL_COUNT}}', String(migratedPosts.length))
    .replace('{{CATEGORY_PILLS}}', pillsHtml)
    .replace('{{ARTICLE_CARDS}}', cardsHtml);

  const outFile = path.join(REPO_ROOT, outRelPath);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, indexHtml, 'utf8');
  console.log(`[BUILT] ${outRelPath} (${migratedPosts.length} cards + editorial authors)`);
}

function loadMigratedPosts(manifest) {
  const migratedPosts = [];
  for (const entry of manifest.posts) {
    const metaPath = path.join(REPO_ROOT, 'content', 'blogs', `${entry.slug}.json`);
    if (fs.existsSync(metaPath)) {
      migratedPosts.push(JSON.parse(fs.readFileSync(metaPath, 'utf8')));
    }
  }
  return migratedPosts;
}

function buildArchiveIndex(postTemplate, indexTemplate, migratedPosts, authorsData) {

  const catCounts = new Map();
  for (const p of migratedPosts) {
    const c = p.category || 'Travel Information';
    catCounts.set(c, (catCounts.get(c) || 0) + 1);
  }

  const targets = [
    { rootPrefix: '../', cardPrefix: './', outRelPath: 'blog/index.html' },
    { rootPrefix: '../', cardPrefix: '../blog/', outRelPath: 'blogs/index.html' },
    { rootPrefix: '', cardPrefix: 'blog/', outRelPath: 'blogs.html' }
  ];

  for (const target of targets) {
    renderArchiveVariant(postTemplate, indexTemplate, migratedPosts, catCounts, authorsData, target);
  }
}

function main() {
  const argv = process.argv.slice(2);
  const manifest = loadManifest();
  const authorsData = loadAuthorsData();
  const allPosts = loadMigratedPosts(manifest);
  const postTemplate = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'blog-post.html'), 'utf8');
  const indexTemplate = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'blog-index.html'), 'utf8');

  const onlySlugs = parseOnlyArg(argv);
  const buildIndexFlag = argv.includes('--index') || !onlySlugs;

  let targets = onlySlugs;
  if (!targets) {
    targets = allPosts.map(p => p.slug);
  }

  for (const slug of targets) {
    renderSinglePost(slug, postTemplate, manifest, allPosts, authorsData);
  }

  if (buildIndexFlag) {
    buildArchiveIndex(postTemplate, indexTemplate, allPosts, authorsData);
  }
}

main();
