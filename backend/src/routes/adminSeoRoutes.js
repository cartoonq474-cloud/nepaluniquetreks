'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const cheerio = require('cheerio');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const env = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');
const { invalidateRedirectCache } = require('../middleware/redirectMiddleware');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const ALLOWED_CANONICAL_HOSTS = new Set(['www.nepaluniquetreks.com', 'nepaluniquetreks.com']);
const CANONICAL_BASE_URL = 'https://www.nepaluniquetreks.com';

const router = express.Router();
router.use(requireAuth);

const LINKED_SEO_WHERE = {
  OR: [
    { packages: { some: {} } },
    { destinations: { some: {} } },
    { blogPosts: { some: {} } },
    { pages: { some: {} } }
  ]
};

const SEO_ENTITY_INCLUDE = {
  ogImageMedia: { select: { id: true, secureUrl: true } },
  packages: { select: { id: true, slug: true, title: true, type: true, status: true } },
  destinations: { select: { id: true, slug: true, name: true, status: true } },
  blogPosts: { select: { id: true, slug: true, title: true, status: true } },
  pages: { select: { id: true, slug: true, title: true, status: true } }
};

function resolveLinkedEntity(row) {
  if (Array.isArray(row.packages) && row.packages[0]) {
    const p = row.packages[0];
    const prefix = p.type === 'TOUR' ? 'tour' : 'trek';
    return {
      entityTitle: p.title,
      entitySlug: p.slug,
      entityStatus: p.status,
      liveUrl: `/${prefix}/${p.slug}/`
    };
  }
  if (Array.isArray(row.destinations) && row.destinations[0]) {
    const d = row.destinations[0];
    return {
      entityTitle: d.name,
      entitySlug: d.slug,
      entityStatus: d.status,
      liveUrl: `/${d.slug}/`
    };
  }
  if (Array.isArray(row.blogPosts) && row.blogPosts[0]) {
    const b = row.blogPosts[0];
    return {
      entityTitle: b.title,
      entitySlug: b.slug,
      entityStatus: b.status,
      liveUrl: `/blog/${b.slug}/`
    };
  }
  if (Array.isArray(row.pages) && row.pages[0]) {
    const pg = row.pages[0];
    const hasRootHtml = pg.slug !== 'home' && fs.existsSync(path.join(ROOT_DIR, `${pg.slug}.html`));
    return {
      entityTitle: pg.title,
      entitySlug: pg.slug,
      entityStatus: pg.status,
      liveUrl: pg.slug === 'home' ? '/' : (hasRootHtml ? `/${pg.slug}.html` : `/${pg.slug}/`)
    };
  }
  return {
    entityTitle: null,
    entitySlug: null,
    entityStatus: 'ORPHAN',
    liveUrl: null
  };
}

function normalizeRedirectFromPath(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function normalizeComparablePath(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const withSlash = s.startsWith('/') ? s : `/${s}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

async function validateRedirectPaths(fromPath, toPath, excludeId = null) {
  const cleanFrom = normalizeRedirectFromPath(fromPath);
  const cleanTo = String(toPath || '').trim();

  if (!cleanFrom || /\s/.test(cleanFrom)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'From path must be a valid URL path without spaces.');
  }
  if (!cleanTo || /\s/.test(cleanTo) || (!cleanTo.startsWith('/') && !/^https?:\/\//i.test(cleanTo))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'To path must start with "/" or "https://" and contain no spaces.');
  }

  const cmpFrom = normalizeComparablePath(cleanFrom);
  const cmpTo = /^https?:\/\//i.test(cleanTo) ? '' : normalizeComparablePath(cleanTo);

  if (cmpTo && cmpFrom === cmpTo) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Redirect source and destination paths cannot be the same (self-loop).');
  }

  let chainWarning = null;
  if (cmpTo) {
    const toWithSlash = cmpTo === '/' ? '/' : `${cmpTo}/`;
    const fromWithSlash = cmpFrom === '/' ? '/' : `${cmpFrom}/`;
    const related = await prisma.redirectRule.findMany({
      where: {
        isActive: true,
        ...(excludeId ? { id: { not: excludeId } } : {}),
        OR: [
          { fromPath: { in: [cmpTo, toWithSlash] } },
          { toPath: { in: [cmpFrom, fromWithSlash] } }
        ]
      },
      select: { id: true, fromPath: true, toPath: true }
    });

    for (const rule of related) {
      const ruleCmpFrom = normalizeComparablePath(rule.fromPath);
      const ruleCmpTo = /^https?:\/\//i.test(rule.toPath) ? '' : normalizeComparablePath(rule.toPath);
      if (ruleCmpFrom === cmpTo && ruleCmpTo === cmpFrom) {
        throw new AppError(
          400,
          'REDIRECT_LOOP',
          `Redirect loop detected: "${rule.fromPath}" already redirects to "${rule.toPath}".`
        );
      }
      if (ruleCmpFrom === cmpTo) {
        chainWarning = `Redirect chain detected: "${cleanTo}" already redirects to "${rule.toPath}". Consider pointing directly to "${rule.toPath}".`;
      }
    }
  }

  return { cleanFrom, cleanTo, chainWarning };
}

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const listSeoQuerySchema = z.object({
  entityType: z.enum(['Package', 'Destination', 'BlogPost', 'Page']).optional(),
  q: z.string().trim().max(150).optional(),
  includeOrphans: z.enum(['true', 'false']).optional().default('false'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25)
});

const auditQuerySchema = z.object({
  entityType: z.enum(['Package', 'Destination', 'BlogPost', 'Page']).optional(),
  severity: z.enum(['critical', 'warning']).optional(),
  q: z.string().trim().max(150).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50)
});

const listRedirectsQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  statusCode: z.enum(['301', '302']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(250).optional().default(50)
});

const updateSeoSchema = z.object({
  metaTitle: z.string().trim().min(2).max(255).optional(),
  metaDescription: z.string().trim().max(500).optional().nullable(),
  keywords: z.string().trim().max(500).optional().nullable(),
  canonicalUrl: z.string().trim().max(500).optional().nullable(),
  robotsDirective: z.string().trim().max(64).optional(),
  ogTitle: z.string().trim().max(255).optional().nullable(),
  ogDescription: z.string().trim().max(500).optional().nullable(),
  ogImageMediaId: z.number().int().positive().optional().nullable(),
  twitterCard: z.string().trim().max(64).optional(),
  schemaType: z.string().trim().max(64).optional().nullable(),
  schemaOverrideJson: z.any().optional().nullable()
});

const redirectSchema = z.object({
  fromPath: z.string().trim().min(1).max(500),
  toPath: z.string().trim().min(1).max(500),
  statusCode: z.number().int().refine((v) => v === 301 || v === 302, 'Must be 301 or 302').optional().default(301),
  isActive: z.boolean().optional().default(true),
  note: z.string().trim().max(255).optional().nullable()
});

const updateRedirectSchema = redirectSchema.partial();

router.get(
  '/',
  requirePermission('seo:read'),
  validate({ query: listSeoQuerySchema }),
  asyncHandler(async (req, res) => {
    const andClauses = [];
    if (req.query.includeOrphans !== 'true') {
      andClauses.push(LINKED_SEO_WHERE);
    }
    if (req.query.entityType) {
      andClauses.push({ entityType: req.query.entityType });
    }
    if (req.query.q) {
      const q = req.query.q;
      andClauses.push({
        OR: [
          { metaTitle: { contains: q, mode: 'insensitive' } },
          { metaDescription: { contains: q, mode: 'insensitive' } },
          { canonicalUrl: { contains: q, mode: 'insensitive' } },
          { packages: { some: { OR: [{ title: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] } } },
          { destinations: { some: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] } } },
          { blogPosts: { some: { OR: [{ title: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] } } },
          { pages: { some: { OR: [{ title: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] } } }
        ]
      });
    }

    const where = andClauses.length > 0 ? { AND: andClauses } : {};
    const skip = (req.query.page - 1) * req.query.limit;

    const [rawRecords, total, orphanCount] = await Promise.all([
      prisma.seoMeta.findMany({
        where,
        skip,
        take: req.query.limit,
        orderBy: { updatedAt: 'desc' },
        include: SEO_ENTITY_INCLUDE
      }),
      prisma.seoMeta.count({ where }),
      prisma.seoMeta.count({ where: { NOT: LINKED_SEO_WHERE } })
    ]);

    const records = rawRecords.map((r) => ({
      ...r,
      ...resolveLinkedEntity(r)
    }));

    return sendSuccess(
      res,
      { records, orphanCount },
      200,
      {
        page: req.query.page,
        limit: req.query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / req.query.limit))
      }
    );
  })
);

router.get(
  '/audit',
  requirePermission('seo:read'),
  validate({ query: auditQuerySchema }),
  asyncHandler(async (req, res) => {
    const [linkedSeo, orphanCount, missingCounts] = await Promise.all([
      prisma.seoMeta.findMany({
        where: LINKED_SEO_WHERE,
        orderBy: { updatedAt: 'desc' },
        include: SEO_ENTITY_INCLUDE
      }),
      prisma.seoMeta.count({ where: { NOT: LINKED_SEO_WHERE } }),
      Promise.all([
        prisma.package.count({ where: { seoId: null, status: 'PUBLISHED' } }),
        prisma.destination.count({ where: { seoId: null, status: 'PUBLISHED' } }),
        prisma.blogPost.count({ where: { seoId: null, status: 'PUBLISHED' } }),
        prisma.page.count({ where: { seoId: null, status: 'PUBLISHED' } })
      ])
    ]);

    const missingSeoCount = missingCounts.reduce((acc, n) => acc + n, 0);

    const enriched = linkedSeo.map((row) => ({
      row,
      linked: resolveLinkedEntity(row)
    }));

    const titleCounts = new Map();
    const descCounts = new Map();
    for (const { row, linked } of enriched) {
      if (linked.entityStatus !== 'PUBLISHED') continue;
      const t = (row.metaTitle || '').trim().toLowerCase();
      if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
      const d = (row.metaDescription || '').trim().toLowerCase();
      if (d && d.length >= 20) descCounts.set(d, (descCounts.get(d) || 0) + 1);
    }

    const summary = {
      criticalCount: 0,
      warningCount: 0,
      missingSeoCount,
      duplicateTitles: 0,
      missingDescriptions: 0,
      wrongDomainCanonicals: 0
    };

    const allIssues = [];
    for (const { row, linked } of enriched) {
      const problems = [];
      let hasCritical = false;

      const title = (row.metaTitle || '').trim();
      const desc = (row.metaDescription || '').trim();
      const canon = (row.canonicalUrl || '').trim();
      const robots = (row.robotsDirective || 'index,follow').trim();

      if (!desc) {
        problems.push('Missing meta description');
        summary.missingDescriptions++;
        hasCritical = true;
      } else if (desc.length < 50) {
        problems.push(`Short meta description (${desc.length} chars < 50)`);
      } else if (desc.length > 160) {
        problems.push(`Long meta description (${desc.length} chars > 160)`);
      }

      if (!title || title.length < 25) {
        problems.push(`Short meta title (${title.length} chars < 25)`);
      } else if (title.length > 65) {
        problems.push(`Long meta title (${title.length} chars > 65)`);
      }

      if (!canon) {
        problems.push('Missing canonical URL');
        hasCritical = true;
      } else if (!/^https:\/\/.+/i.test(canon)) {
        problems.push('Canonical URL should be absolute HTTPS');
        hasCritical = true;
      } else {
        try {
          const parsedCanon = new URL(canon);
          if (!ALLOWED_CANONICAL_HOSTS.has(parsedCanon.hostname.toLowerCase())) {
            problems.push(`Wrong-domain canonical URL (${parsedCanon.hostname})`);
            summary.wrongDomainCanonicals++;
            hasCritical = true;
          }
        } catch (_e) {
          problems.push('Malformed canonical URL');
          hasCritical = true;
        }
      }

      if (linked.entityStatus === 'PUBLISHED' && /noindex/i.test(robots)) {
        problems.push('Published page is set to noindex');
        hasCritical = true;
      }

      if (linked.entityStatus === 'PUBLISHED') {
        if (title && titleCounts.get(title.toLowerCase()) > 1) {
          problems.push('Duplicate meta title');
          summary.duplicateTitles++;
        }
        if (desc && descCounts.get(desc.toLowerCase()) > 1) {
          problems.push('Duplicate meta description');
        }
      }

      if (problems.length > 0) {
        const severity = hasCritical ? 'critical' : 'warning';
        if (hasCritical) summary.criticalCount++;
        else summary.warningCount++;

        allIssues.push({
          id: row.id,
          entityType: row.entityType,
          entityTitle: linked.entityTitle,
          entitySlug: linked.entitySlug,
          entityStatus: linked.entityStatus,
          liveUrl: linked.liveUrl,
          metaTitle: row.metaTitle,
          metaDescription: row.metaDescription,
          canonicalUrl: row.canonicalUrl,
          robotsDirective: row.robotsDirective,
          schemaType: row.schemaType,
          keywords: row.keywords,
          ogTitle: row.ogTitle,
          ogDescription: row.ogDescription,
          severity,
          problems
        });
      }
    }

    let filtered = allIssues;
    if (req.query.entityType) {
      filtered = filtered.filter((iss) => iss.entityType === req.query.entityType);
    }
    if (req.query.severity) {
      filtered = filtered.filter((iss) => iss.severity === req.query.severity);
    }
    if (req.query.q) {
      const needle = req.query.q.toLowerCase();
      filtered = filtered.filter((iss) =>
        (iss.metaTitle || '').toLowerCase().includes(needle) ||
        (iss.entityTitle || '').toLowerCase().includes(needle) ||
        (iss.entitySlug || '').toLowerCase().includes(needle) ||
        (iss.canonicalUrl || '').toLowerCase().includes(needle)
      );
    }

    const skip = (req.query.page - 1) * req.query.limit;
    const pagedIssues = filtered.slice(skip, skip + req.query.limit);

    return sendSuccess(
      res,
      {
        totalRecords: linkedSeo.length,
        orphanCount,
        missingSeoCount,
        issueCount: filtered.length,
        totalIssueCount: allIssues.length,
        summary,
        issues: pagedIssues
      },
      200,
      {
        page: req.query.page,
        limit: req.query.limit,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / req.query.limit))
      }
    );
  })
);

function patchStaticHtmlSeoHead(targetFile, seoRow) {
  if (env.isVercel || !targetFile || !fs.existsSync(targetFile)) {
    return false;
  }
  const rawHtml = fs.readFileSync(targetFile, 'utf8');
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  const upsertMeta = (selector, attrName, attrVal, content) => {
    if (content === undefined || content === null || content === '') return;
    let el = $(selector).first();
    if (!el.length) {
      $('head').append(`<meta ${attrName}="${attrVal}" content="">`);
      el = $(selector).first();
    }
    el.attr('content', String(content));
  };

  if (seoRow.metaTitle) {
    if ($('title').length) $('title').first().text(seoRow.metaTitle);
    else $('head').prepend(`<title>${seoRow.metaTitle}</title>`);
  }
  upsertMeta('meta[name="description"]', 'name', 'description', seoRow.metaDescription);
  upsertMeta('meta[name="keywords"]', 'name', 'keywords', seoRow.keywords);
  upsertMeta('meta[name="robots"]', 'name', 'robots', seoRow.robotsDirective);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', seoRow.ogTitle || seoRow.metaTitle);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', seoRow.ogDescription || seoRow.metaDescription);
  upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', seoRow.twitterCard);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seoRow.ogTitle || seoRow.metaTitle);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seoRow.ogDescription || seoRow.metaDescription);

  if (seoRow.canonicalUrl) {
    let canonEl = $('link[rel="canonical"]').first();
    if (!canonEl.length) {
      $('head').append('<link rel="canonical" href="">');
      canonEl = $('link[rel="canonical"]').first();
    }
    canonEl.attr('href', seoRow.canonicalUrl);
  }

  fs.writeFileSync(targetFile, $.html(), 'utf8');
  return true;
}

router.post(
  '/fix-canonicals',
  requireCsrf,
  requirePermission('seo:write'),
  asyncHandler(async (req, res) => {
    const linked = await prisma.seoMeta.findMany({
      where: LINKED_SEO_WHERE,
      include: SEO_ENTITY_INCLUDE
    });

    let fixedCount = 0;
    for (const row of linked) {
      const info = resolveLinkedEntity(row);
      if (!info.liveUrl) continue;

      const cur = (row.canonicalUrl || '').trim();
      let needsFix = !cur || !/^https:\/\/.+/i.test(cur);
      if (!needsFix) {
        try {
          const parsed = new URL(cur);
          if (!ALLOWED_CANONICAL_HOSTS.has(parsed.hostname.toLowerCase())) {
            needsFix = true;
          }
        } catch (_e) {
          needsFix = true;
        }
      }

      if (needsFix) {
        const expectedCanon = `${CANONICAL_BASE_URL}${info.liveUrl}`;
        await prisma.seoMeta.update({
          where: { id: row.id },
          data: { canonicalUrl: expectedCanon }
        });
        fixedCount++;
      }
    }

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'FIX_CANONICALS',
      entityType: 'SeoMeta',
      summary: `Normalized ${fixedCount} canonical URLs to ${CANONICAL_BASE_URL}`,
      req
    });

    return sendSuccess(res, { fixedCount, totalChecked: linked.length });
  })
);

router.patch(
  '/:id',
  requireCsrf,
  requirePermission('seo:write'),
  validate({ params: idParamSchema, body: updateSeoSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.seoMeta.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'SEO_NOT_FOUND', 'SEO metadata record not found.'));
    }

    const data = { ...req.body };
    if (data.canonicalUrl === '') data.canonicalUrl = null;
    if (data.metaDescription === '') data.metaDescription = null;
    if (data.keywords === '') data.keywords = null;
    if (data.ogTitle === '') data.ogTitle = null;
    if (data.ogDescription === '') data.ogDescription = null;
    if (data.schemaType === '') data.schemaType = null;

    const updated = await prisma.seoMeta.update({
      where: { id: existing.id },
      data,
      include: SEO_ENTITY_INCLUDE
    });

    let staticSynced = false;
    const warnings = [];

    const tryPatch = (filePath) => {
      try {
        if (patchStaticHtmlSeoHead(filePath, updated)) {
          staticSynced = true;
        }
      } catch (err) {
        if (!['EROFS', 'EACCES', 'EPERM'].includes(err.code)) {
          warnings.push(err.message);
        }
      }
    };

    for (const p of updated.packages) {
      if (p.status === 'PUBLISHED') {
        const folder = p.type === 'TOUR' ? 'tour' : 'trek';
        tryPatch(path.join(ROOT_DIR, folder, p.slug, 'index.html'));
      }
    }
    for (const d of updated.destinations) {
      if (d.status === 'PUBLISHED') {
        tryPatch(path.join(ROOT_DIR, d.slug, 'index.html'));
      }
    }
    for (const b of updated.blogPosts) {
      if (b.status === 'PUBLISHED') {
        tryPatch(path.join(ROOT_DIR, 'blog', b.slug, 'index.html'));
      }
    }
    for (const pg of updated.pages) {
      if (pg.status === 'PUBLISHED') {
        const rootHtml = pg.slug === 'home' ? 'index.html' : `${pg.slug}.html`;
        const candidate = fs.existsSync(path.join(ROOT_DIR, rootHtml))
          ? path.join(ROOT_DIR, rootHtml)
          : path.join(ROOT_DIR, pg.slug, 'index.html');
        tryPatch(candidate);
      }
    }

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'SeoMeta',
      entityId: updated.id,
      summary: `Updated SEO metadata #${updated.id} (${updated.entityType})`,
      req
    });

    return sendSuccess(res, {
      seo: { ...updated, ...resolveLinkedEntity(updated) },
      staticSynced,
      publishWarning: warnings.length > 0 ? warnings.join('; ') : null
    });
  })
);

// Redirects
router.get(
  '/redirects',
  requirePermission('seo:read'),
  validate({ query: listRedirectsQuerySchema }),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.statusCode) where.statusCode = Number(req.query.statusCode);
    if (req.query.isActive) where.isActive = req.query.isActive === 'true';
    if (req.query.q) {
      const q = req.query.q;
      where.OR = [
        { fromPath: { contains: q, mode: 'insensitive' } },
        { toPath: { contains: q, mode: 'insensitive' } },
        { note: { contains: q, mode: 'insensitive' } }
      ];
    }

    const skip = (req.query.page - 1) * req.query.limit;
    const [redirects, total] = await Promise.all([
      prisma.redirectRule.findMany({
        where,
        orderBy: { id: 'desc' },
        skip,
        take: req.query.limit
      }),
      prisma.redirectRule.count({ where })
    ]);

    return sendSuccess(
      res,
      { redirects },
      200,
      {
        page: req.query.page,
        limit: req.query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / req.query.limit))
      }
    );
  })
);

router.post(
  '/redirects',
  requireCsrf,
  requirePermission('seo:write'),
  validate({ body: redirectSchema }),
  asyncHandler(async (req, res) => {
    const { cleanFrom, cleanTo, chainWarning } = await validateRedirectPaths(req.body.fromPath, req.body.toPath);

    const rule = await prisma.redirectRule.create({
      data: {
        fromPath: cleanFrom,
        toPath: cleanTo,
        statusCode: req.body.statusCode,
        isActive: req.body.isActive,
        note: req.body.note || null
      }
    });
    invalidateRedirectCache();
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'RedirectRule',
      entityId: rule.id,
      summary: `Added ${rule.statusCode} redirect ${rule.fromPath} -> ${rule.toPath}`,
      req
    });
    return sendSuccess(res, { redirect: rule, chainWarning }, 201);
  })
);

router.patch(
  '/redirects/:id',
  requireCsrf,
  requirePermission('seo:write'),
  validate({ params: idParamSchema, body: updateRedirectSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.redirectRule.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'REDIRECT_NOT_FOUND', 'Redirect rule not found.'));
    }

    const nextFrom = req.body.fromPath !== undefined ? req.body.fromPath : existing.fromPath;
    const nextTo = req.body.toPath !== undefined ? req.body.toPath : existing.toPath;
    const { cleanFrom, cleanTo, chainWarning } = await validateRedirectPaths(nextFrom, nextTo, existing.id);

    const updated = await prisma.redirectRule.update({
      where: { id: existing.id },
      data: {
        ...(req.body.fromPath !== undefined ? { fromPath: cleanFrom } : {}),
        ...(req.body.toPath !== undefined ? { toPath: cleanTo } : {}),
        ...(req.body.statusCode !== undefined ? { statusCode: req.body.statusCode } : {}),
        ...(req.body.isActive !== undefined ? { isActive: req.body.isActive } : {}),
        ...(req.body.note !== undefined ? { note: req.body.note || null } : {})
      }
    });
    invalidateRedirectCache();
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'RedirectRule',
      entityId: updated.id,
      summary: `Updated ${updated.statusCode} redirect ${updated.fromPath} -> ${updated.toPath}`,
      req
    });
    return sendSuccess(res, { redirect: updated, chainWarning });
  })
);

router.delete(
  '/redirects/:id',
  requireCsrf,
  requirePermission('seo:write'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.redirectRule.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'REDIRECT_NOT_FOUND', 'Redirect rule not found.'));
    }
    await prisma.redirectRule.delete({ where: { id: existing.id } });
    invalidateRedirectCache();
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'RedirectRule',
      entityId: existing.id,
      summary: `Deleted redirect ${existing.fromPath}`,
      req
    });
    return sendSuccess(res, { deletedId: existing.id });
  })
);

module.exports = router;
