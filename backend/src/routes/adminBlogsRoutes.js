'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const { prisma } = require('../db/prisma');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');
const { sanitizeRichHtml } = require('../utils/sanitize');
const { mountSectionEndpoints } = require('../services/sectionRouteHelper');
const { publishBlogPostToStatic, rebuildSitemapXml, removeStaticDirSafe, enrichBlogPostFromBundle } = require('../services/publishService');

const router = express.Router();
router.use(requireAuth);

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const listBlogsQuerySchema = z.object({
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  authorId: z.coerce.number().int().positive().optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['updated_desc', 'published_desc', 'title_asc', 'words_desc']).optional().default('updated_desc'),
  q: z.string().trim().max(150).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25)
});

const blogPayloadSchema = z.object({
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(255),
  h1: z.string().trim().min(2).max(255),
  breadcrumbTitle: z.string().trim().max(150).optional().nullable(),
  subCategory: z.string().trim().max(120).optional().nullable(),
  excerpt: z.string().optional().nullable(),
  lead: z.string().optional().nullable(),
  quickAnswerJson: z.any().optional().nullable(),
  tocJson: z.array(z.any()).optional().nullable(),
  sectionsJson: z.array(z.any()).optional().nullable(),
  comparisonTableJson: z.array(z.any()).optional().nullable(),
  faqJson: z.array(z.any()).optional().nullable(),
  readingMinutes: z.number().int().positive().optional(),
  categoryId: z.number().int().positive().optional().nullable(),
  authorId: z.number().int().positive().optional().nullable(),
  heroMediaId: z.number().int().positive().optional().nullable(),
  heroImageUrl: z.string().trim().max(500).optional().nullable(),
  heroAlt: z.string().trim().max(255).optional().nullable(),
  heroCaption: z.string().optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional().default('DRAFT'),
  publishedAt: z.string().optional().nullable(),
  seo: z.object({
    metaTitle: z.string().trim().max(255).optional().nullable(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
    canonicalUrl: z.string().trim().max(500).optional().nullable(),
    keywords: z.string().trim().max(500).optional().nullable(),
    ogTitle: z.string().trim().max(255).optional().nullable(),
    ogDescription: z.string().trim().max(500).optional().nullable(),
    robotsDirective: z.string().trim().max(64).optional().nullable()
  }).optional()
});

const TX_OPTIONS = { maxWait: 10000, timeout: 20000 };

async function resolveBlogHeroMediaId(tx, rawUrl, altText, folder = 'blog') {
  const cleanUrl = String(rawUrl || '').trim().replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  if (!cleanUrl) return null;
  const noLeadingSlash = cleanUrl.replace(/^\/+/, '');
  const isRemoteOrData = /^https?:\/\//i.test(cleanUrl) || cleanUrl.startsWith('data:');
  const secureUrl = isRemoteOrData ? cleanUrl : `/${noLeadingSlash}`;
  const legacyLocalPath = !isRemoteOrData && noLeadingSlash.length <= 255 ? noLeadingSlash : null;
  const existing = await tx.mediaAsset.findFirst({
    where: {
      OR: [
        { secureUrl: cleanUrl },
        { secureUrl },
        ...(legacyLocalPath ? [{ legacyLocalPath }] : [])
      ]
    }
  });
  if (existing) {
    return existing.id;
  }
  const slugPart = noLeadingSlash.replace(/[^a-z0-9/_-]+/gi, '-').slice(0, 170) || `${folder}-img`;
  const publicId = `cms/${folder}-${slugPart}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const created = await tx.mediaAsset.create({
    data: {
      cloudinaryPublicId: publicId,
      resourceType: 'IMAGE',
      secureUrl,
      legacyLocalPath,
      folder,
      title: (noLeadingSlash.split('/').pop() || `${folder}-img`).slice(0, 200),
      altText: altText ? String(altText).trim().slice(0, 255) : null
    }
  });
  return created.id;
}

function computeWordStats(sectionsJson, lead, quickAnswerJson, faqJson) {
  const parts = [String(lead || '').replace(/<[^>]+>/g, ' ')];
  if (quickAnswerJson && typeof quickAnswerJson === 'object' && !Array.isArray(quickAnswerJson)) {
    parts.push(quickAnswerJson.title || '');
    parts.push(String(quickAnswerJson.content || quickAnswerJson.contentHtml || '').replace(/<[^>]+>/g, ' '));
  }
  if (Array.isArray(sectionsJson)) {
    for (const sec of sectionsJson) {
      if (!sec) continue;
      parts.push(sec.h2 || '');
      parts.push(String(sec.content || '').replace(/<[^>]+>/g, ' '));
    }
  }
  if (Array.isArray(faqJson)) {
    for (const faq of faqJson) {
      if (!faq) continue;
      parts.push(faq.q || faq.question || '');
      parts.push(String(faq.a || faq.answer || faq.answerHtml || '').replace(/<[^>]+>/g, ' '));
    }
  }
  const words = parts.join(' ').trim().split(/\s+/).filter(Boolean).length;
  return {
    wordCount: words,
    readingMinutes: Math.max(1, Math.ceil(words / 220))
  };
}

function sanitizeQuickAnswer(qa) {
  if (!qa || typeof qa !== 'object' || Array.isArray(qa)) return qa;
  const next = { ...qa };
  if (typeof next.content === 'string') next.content = sanitizeRichHtml(next.content);
  if (typeof next.contentHtml === 'string') next.contentHtml = sanitizeRichHtml(next.contentHtml);
  return next;
}

function deriveTocFromSections(sectionsJson) {
  if (!Array.isArray(sectionsJson)) return undefined;
  const toc = sectionsJson
    .filter((s) => s && String(s.h2 || '').trim())
    .map((s, idx) => ({
      id: s.id || `section-${idx + 1}`,
      title: String(s.h2).trim(),
      order: idx + 1
    }));
  return toc.length ? toc : undefined;
}

function sanitizeBlogSections(sectionsJson) {
  if (!Array.isArray(sectionsJson)) return sectionsJson;
  return sectionsJson.map((sec) => ({
    ...sec,
    content: sec.content ? sanitizeRichHtml(sec.content) : ''
  }));
}

function sanitizeBlogFaqs(faqJson) {
  if (!Array.isArray(faqJson)) return faqJson;
  return faqJson
    .map((item) => {
      const q = String((item && (item.q || item.question)) || '').trim();
      const rawA = (item && (item.a || item.answer || item.answerHtml)) || '';
      const cleanA = rawA ? sanitizeRichHtml(rawA) : '';
      const cat = item && item.category ? String(item.category).trim().toLowerCase() : '';
      return {
        ...(cat ? { category: cat } : {}),
        q,
        a: cleanA
      };
    })
    .filter((item) => item.q && item.a);
}

router.get(
  '/options',
  requirePermission('blogs:read'),
  asyncHandler(async (_req, res) => {
    const [categories, authors, articles] = await Promise.all([
      prisma.blogCategory.findMany({
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { posts: true } } }
      }),
      prisma.authorProfile.findMany({
        orderBy: { name: 'asc' },
        include: { avatarMedia: true, _count: { select: { posts: true } } }
      }),
      prisma.blogPost.findMany({
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          slug: true,
          title: true,
          h1: true,
          status: true,
          readingMinutes: true,
          publishedAt: true,
          categoryId: true,
          category: { select: { id: true, name: true } },
          author: { select: { id: true, name: true } },
          heroMedia: { select: { legacyLocalPath: true, secureUrl: true, altText: true } }
        }
      })
    ]);
    return sendSuccess(res, { categories, authors, articles });
  })
);

router.post(
  '/categories',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({
    body: z.object({
      slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
      name: z.string().trim().min(2).max(150)
    })
  }),
  asyncHandler(async (req, res) => {
    const category = await prisma.blogCategory.create({ data: req.body });
    return sendSuccess(res, { category }, 201);
  })
);

const authorPayloadSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(150),
  roleTitle: z.string().trim().max(180).optional().nullable(),
  experience: z.string().trim().max(100).optional().nullable(),
  summits: z.string().trim().max(100).optional().nullable(),
  bio: z.string().trim().max(2000).optional().nullable(),
  avatarMediaId: z.number().int().positive().optional().nullable(),
  avatarUrl: z.string().trim().max(500).optional().nullable()
});

const authorIdParamSchema = z.object({
  authorId: z.coerce.number().int().positive()
});

router.post(
  '/authors',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ body: authorPayloadSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.authorProfile.findUnique({ where: { slug: req.body.slug }, select: { id: true } });
    if (existing) {
      return next(new AppError(409, 'SLUG_TAKEN', `An author with slug "${req.body.slug}" already exists.`));
    }
    const { avatarUrl, ...fields } = req.body;
    const author = await prisma.$transaction(async (tx) => {
      let avatarMediaId = fields.avatarMediaId || null;
      if (!avatarMediaId && avatarUrl) {
        avatarMediaId = await resolveBlogHeroMediaId(tx, avatarUrl, fields.name, 'authors');
      }
      return tx.authorProfile.create({
        data: { ...fields, avatarMediaId },
        include: { avatarMedia: true, _count: { select: { posts: true } } }
      });
    }, TX_OPTIONS);
    return sendSuccess(res, { author }, 201);
  })
);

router.patch(
  '/authors/:authorId',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ params: authorIdParamSchema, body: authorPayloadSchema.partial() }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.authorProfile.findUnique({ where: { id: req.params.authorId } });
    if (!existing) {
      return next(new AppError(404, 'AUTHOR_NOT_FOUND', 'Author profile not found.'));
    }
    const { avatarUrl, ...fields } = req.body;
    const author = await prisma.$transaction(async (tx) => {
      let avatarMediaId = fields.avatarMediaId !== undefined ? fields.avatarMediaId : existing.avatarMediaId;
      if (avatarUrl !== undefined) {
        if (!fields.avatarMediaId && avatarUrl) {
          avatarMediaId = await resolveBlogHeroMediaId(tx, avatarUrl, fields.name || existing.name, 'authors');
        } else if (!fields.avatarMediaId && !avatarUrl) {
          avatarMediaId = null;
        }
      }
      return tx.authorProfile.update({
        where: { id: existing.id },
        data: {
          ...fields,
          ...(fields.avatarMediaId !== undefined || avatarUrl !== undefined ? { avatarMediaId } : {})
        },
        include: { avatarMedia: true, _count: { select: { posts: true } } }
      });
    }, TX_OPTIONS);
    return sendSuccess(res, { author });
  })
);

router.delete(
  '/authors/:authorId',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ params: authorIdParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.authorProfile.findUnique({ where: { id: req.params.authorId } });
    if (!existing) {
      return next(new AppError(404, 'AUTHOR_NOT_FOUND', 'Author profile not found.'));
    }
    await prisma.authorProfile.delete({ where: { id: existing.id } });
    return sendSuccess(res, { deletedId: existing.id });
  })
);

router.get(
  '/',
  requirePermission('blogs:read'),
  validate({ query: listBlogsQuerySchema }),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.categoryId) where.categoryId = req.query.categoryId;
    if (req.query.authorId) where.authorId = req.query.authorId;
    if (req.query.featured === 'true') where.isFeatured = true;
    if (req.query.featured === 'false') where.isFeatured = false;
    if (req.query.q) {
      where.OR = [
        { title: { contains: req.query.q, mode: 'insensitive' } },
        { h1: { contains: req.query.q, mode: 'insensitive' } },
        { slug: { contains: req.query.q, mode: 'insensitive' } },
        { subCategory: { contains: req.query.q, mode: 'insensitive' } }
      ];
    }

    const orderByMap = {
      updated_desc: [{ updatedAt: 'desc' }, { id: 'desc' }],
      published_desc: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
      title_asc: [{ title: 'asc' }],
      words_desc: [{ wordCount: 'desc' }, { updatedAt: 'desc' }]
    };
    const orderBy = orderByMap[req.query.sort] || orderByMap.updated_desc;

    const skip = (req.query.page - 1) * req.query.limit;
    const [rawPosts, total, summaryRows] = await Promise.all([
      prisma.blogPost.findMany({
        where,
        skip,
        take: req.query.limit,
        orderBy,
          select: {
          id: true,
          slug: true,
          title: true,
          h1: true,
          subCategory: true,
          excerpt: true,
          lead: true,
          readingMinutes: true,
          wordCount: true,
          status: true,
          isFeatured: true,
          publishedAt: true,
          updatedAt: true,
          sectionsJson: true,
          faqJson: true,
          quickAnswerJson: true,
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true, roleTitle: true, bio: true } },
          heroMedia: { select: { id: true, legacyLocalPath: true, secureUrl: true, altText: true } },
          seo: { select: { id: true, metaTitle: true, metaDescription: true, keywords: true } }
        }
      }),
      prisma.blogPost.count({ where }),
      prisma.$queryRaw`
        SELECT
          COUNT(*)::int AS "total",
          COUNT(*) FILTER (WHERE status = 'PUBLISHED')::int AS "published",
          COUNT(*) FILTER (WHERE status = 'DRAFT')::int AS "draft",
          COUNT(*) FILTER (WHERE status = 'REVIEW')::int AS "review",
          COUNT(*) FILTER (WHERE status = 'ARCHIVED')::int AS "archived",
          COUNT(*) FILTER (WHERE "isFeatured" = true)::int AS "featured"
        FROM blog_posts
      `
    ]);

    const posts = rawPosts.map((p) => {
      const { sectionsJson, faqJson, quickAnswerJson, excerpt, lead, ...rest } = p;
      const sectionsCount = Array.isArray(sectionsJson) ? sectionsJson.length : 0;
      const faqCount = Array.isArray(faqJson) ? faqJson.length : 0;
      const hasQuickAnswer = Boolean(quickAnswerJson && typeof quickAnswerJson === 'object' && (quickAnswerJson.content || quickAnswerJson.contentHtml));
      const mt = (p.seo && p.seo.metaTitle) || '';
      const md = (p.seo && p.seo.metaDescription) || '';
      const hasSeoMeta = Boolean(mt && md);
      const hasDupBrand = /\|\s*Nepal Unique Treks\s*\|\s*Nepal Unique Treks/i.test(mt);
      const seoTitleOk = mt.length >= 30 && mt.length <= 70 && !hasDupBrand;
      const metaDescOk = md.length >= 110 && md.length <= 165;
      const hasHeroAlt = Boolean(p.heroMedia && p.heroMedia.altText);
      const excerptClean = Boolean(excerpt && excerpt.trim() && !/\.\.\.$/.test(excerpt.trim()));
      const healthChecks = [
        seoTitleOk,
        metaDescOk,
        hasHeroAlt,
        Boolean(lead && excerptClean),
        (p.wordCount || 0) >= 400 && sectionsCount >= 2,
        faqCount >= 2
      ];
      const healthScore = healthChecks.filter(Boolean).length;
      return {
        ...rest,
        sectionsCount,
        faqCount,
        hasQuickAnswer,
        hasSeoMeta,
        healthScore,
        healthMax: 6
      };
    });

    const summary = (summaryRows && summaryRows[0]) || {
      total: 0,
      published: 0,
      draft: 0,
      review: 0,
      archived: 0,
      featured: 0
    };

    return sendSuccess(
      res,
      { posts, summary },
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
  '/:id',
  requirePermission('blogs:read'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const post = await prisma.blogPost.findUnique({
      where: { id: req.params.id },
      include: { category: true, author: { include: { avatarMedia: true } }, heroMedia: true, seo: true }
    });
    if (!post) {
      return next(new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.'));
    }
    const hydrated = enrichBlogPostFromBundle(post);
    return sendSuccess(res, { post: hydrated });
  })
);

router.post(
  '/',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ body: blogPayloadSchema }),
  asyncHandler(async (req, res, next) => {
    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('blogs:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: blogs:publish'));
    }

    const existingSlug = await prisma.blogPost.findUnique({ where: { slug: req.body.slug }, select: { id: true } });
    if (existingSlug) {
      return next(new AppError(409, 'SLUG_TAKEN', `A blog article with slug "${req.body.slug}" already exists.`));
    }

    const { seo, heroImageUrl, heroAlt, publishedAt: publishedAtRaw, ...fields } = req.body;
    const cleanSections = sanitizeBlogSections(fields.sectionsJson);
    const cleanFaqs = sanitizeBlogFaqs(fields.faqJson);
    const cleanQa = sanitizeQuickAnswer(fields.quickAnswerJson);
    const stats = computeWordStats(cleanSections, fields.lead, cleanQa, cleanFaqs);
    const nextToc = fields.tocJson !== undefined ? fields.tocJson : deriveTocFromSections(cleanSections);

    let parsedPubAt = null;
    if (publishedAtRaw) {
      const d = new Date(publishedAtRaw);
      if (!Number.isNaN(d.getTime())) parsedPubAt = d;
    }

    const created = await prisma.$transaction(async (tx) => {
      let seoId = null;
      if (seo && (seo.metaTitle || seo.metaDescription || seo.canonicalUrl || seo.keywords || seo.ogTitle || seo.ogDescription)) {
        const s = await tx.seoMeta.create({
          data: {
            entityType: 'BlogPost',
            metaTitle: seo.metaTitle || fields.title,
            metaDescription: seo.metaDescription || null,
            canonicalUrl: seo.canonicalUrl || null,
            keywords: seo.keywords || null,
            ogTitle: seo.ogTitle || null,
            ogDescription: seo.ogDescription || null,
            robotsDirective: seo.robotsDirective || 'index,follow',
            schemaType: 'Article'
          }
        });
        seoId = s.id;
      }

      let resolvedHeroId = fields.heroMediaId || null;
      if (!resolvedHeroId && heroImageUrl) {
        resolvedHeroId = await resolveBlogHeroMediaId(tx, heroImageUrl, heroAlt);
      } else if (resolvedHeroId && heroAlt) {
        await tx.mediaAsset.update({ where: { id: resolvedHeroId }, data: { altText: heroAlt } }).catch(() => {});
      }

      return tx.blogPost.create({
        data: {
          ...fields,
          heroMediaId: resolvedHeroId,
          quickAnswerJson: cleanQa || undefined,
          tocJson: nextToc || undefined,
          sectionsJson: cleanSections || undefined,
          faqJson: cleanFaqs || undefined,
          wordCount: stats.wordCount,
          readingMinutes: fields.readingMinutes || stats.readingMinutes,
          seoId,
          publishedAt: parsedPubAt || (fields.status === 'PUBLISHED' ? new Date() : null)
        }
      });
    }, TX_OPTIONS);

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'BlogPost',
      entityId: created.id,
      summary: `Created blog post ${created.slug}`,
      req
    });

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    if (created.status === 'PUBLISHED' && req.currentUser.hasPermission('blogs:publish')) {
      try {
        const pub = await publishBlogPostToStatic(created.id);
        publishedRoute = pub.route;
        staticSynced = pub.staticSynced !== false;
        if (staticSynced) {
          await rebuildSitemapXml().catch(() => {});
        }
      } catch (err) {
        publishWarning = err.message;
      }
    }

    return sendSuccess(res, { post: created, publishedRoute, publishWarning, staticSynced }, 201);
  })
);

router.patch(
  '/:id',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ params: idParamSchema, body: blogPayloadSchema.partial() }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.'));
    }
    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('blogs:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: blogs:publish'));
    }
    if (req.body.slug && req.body.slug !== existing.slug) {
      const slugMatch = await prisma.blogPost.findUnique({ where: { slug: req.body.slug }, select: { id: true } });
      if (slugMatch && slugMatch.id !== existing.id) {
        return next(new AppError(409, 'SLUG_TAKEN', `A blog article with slug "${req.body.slug}" already exists.`));
      }
    }

    const { seo, heroImageUrl, heroAlt, publishedAt: publishedAtRaw, ...fields } = req.body;
    const nextSections = fields.sectionsJson !== undefined ? sanitizeBlogSections(fields.sectionsJson) : existing.sectionsJson;
    const nextFaqs = fields.faqJson !== undefined ? sanitizeBlogFaqs(fields.faqJson) : existing.faqJson;
    const nextQa = fields.quickAnswerJson !== undefined ? sanitizeQuickAnswer(fields.quickAnswerJson) : existing.quickAnswerJson;
    const nextLead = fields.lead !== undefined ? fields.lead : existing.lead;
    const stats = computeWordStats(nextSections, nextLead, nextQa, nextFaqs);
    const nextToc = fields.tocJson !== undefined
      ? fields.tocJson
      : (fields.sectionsJson !== undefined ? deriveTocFromSections(nextSections) : undefined);

    let parsedPubAt;
    if (publishedAtRaw !== undefined) {
      if (publishedAtRaw === null || publishedAtRaw === '') {
        parsedPubAt = null;
      } else {
        const d = new Date(publishedAtRaw);
        if (!Number.isNaN(d.getTime())) parsedPubAt = d;
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      let seoId = existing.seoId;
      if (seo) {
        const seoData = {
          ...(seo.metaTitle !== undefined ? { metaTitle: seo.metaTitle || fields.title || existing.title } : {}),
          ...(seo.metaDescription !== undefined ? { metaDescription: seo.metaDescription || null } : {}),
          ...(seo.canonicalUrl !== undefined ? { canonicalUrl: seo.canonicalUrl || null } : {}),
          ...(seo.keywords !== undefined ? { keywords: seo.keywords || null } : {}),
          ...(seo.ogTitle !== undefined ? { ogTitle: seo.ogTitle || null } : {}),
          ...(seo.ogDescription !== undefined ? { ogDescription: seo.ogDescription || null } : {}),
          ...(seo.robotsDirective !== undefined ? { robotsDirective: seo.robotsDirective || 'index,follow' } : {})
        };
        if (seoId && Object.keys(seoData).length > 0) {
          await tx.seoMeta.update({ where: { id: seoId }, data: seoData });
        } else if (!seoId && (seoData.metaTitle || seoData.metaDescription || seoData.canonicalUrl || seoData.keywords)) {
          const s = await tx.seoMeta.create({
            data: {
              entityType: 'BlogPost',
              metaTitle: seoData.metaTitle || fields.title || existing.title,
              metaDescription: seoData.metaDescription || null,
              canonicalUrl: seoData.canonicalUrl || null,
              keywords: seoData.keywords || null,
              ogTitle: seoData.ogTitle || null,
              ogDescription: seoData.ogDescription || null,
              robotsDirective: seoData.robotsDirective || 'index,follow',
              schemaType: 'Article'
            }
          });
          seoId = s.id;
        }
      }

      let nextHeroId = fields.heroMediaId !== undefined ? fields.heroMediaId : existing.heroMediaId;
      if (heroImageUrl !== undefined) {
        if (!fields.heroMediaId && heroImageUrl) {
          nextHeroId = await resolveBlogHeroMediaId(tx, heroImageUrl, heroAlt);
        } else if (!fields.heroMediaId && !heroImageUrl) {
          nextHeroId = null;
        }
      }
      if (nextHeroId && heroAlt !== undefined) {
        await tx.mediaAsset.update({ where: { id: nextHeroId }, data: { altText: heroAlt || null } }).catch(() => {});
      }

      return tx.blogPost.update({
        where: { id: existing.id },
        data: {
          ...fields,
          ...(fields.heroMediaId !== undefined || heroImageUrl !== undefined ? { heroMediaId: nextHeroId } : {}),
          ...(fields.quickAnswerJson !== undefined ? { quickAnswerJson: nextQa } : {}),
          ...(nextToc !== undefined ? { tocJson: nextToc } : {}),
          ...(fields.sectionsJson !== undefined ? { sectionsJson: nextSections } : {}),
          ...(fields.faqJson !== undefined ? { faqJson: nextFaqs } : {}),
          wordCount: stats.wordCount,
          readingMinutes: fields.readingMinutes || stats.readingMinutes,
          seoId,
          ...(parsedPubAt !== undefined
            ? { publishedAt: parsedPubAt }
            : (fields.status === 'PUBLISHED' && !existing.publishedAt ? { publishedAt: new Date() } : {}))
        }
      });
    }, TX_OPTIONS);

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'BlogPost',
      entityId: updated.id,
      summary: `Updated blog post ${updated.slug}`,
      req
    });

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    if (updated.status === 'PUBLISHED' && req.currentUser.hasPermission('blogs:publish')) {
      try {
        const pub = await publishBlogPostToStatic(updated.id);
        publishedRoute = pub.route;
        staticSynced = pub.staticSynced !== false;
        if (staticSynced) {
          await rebuildSitemapXml().catch(() => {});
        }
      } catch (err) {
        publishWarning = err.message;
      }
    }

    return sendSuccess(res, { post: updated, publishedRoute, publishWarning, staticSynced });
  })
);

router.post(
  '/:id/duplicate',
  requireCsrf,
  requirePermission('blogs:write'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.blogPost.findUnique({
      where: { id: req.params.id },
      include: { seo: true }
    });
    if (!existing) {
      return next(new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.'));
    }
    const hydrated = enrichBlogPostFromBundle(existing);

    const baseSlug = `${existing.slug}-copy`.slice(0, 185);
    let candidateSlug = baseSlug;
    let attempt = 1;
    while (await prisma.blogPost.findUnique({ where: { slug: candidateSlug }, select: { id: true } })) {
      attempt += 1;
      candidateSlug = `${baseSlug}-${attempt}`.slice(0, 200);
    }

    const cloned = await prisma.$transaction(async (tx) => {
      let seoId = null;
      if (existing.seo) {
        const s = await tx.seoMeta.create({
          data: {
            entityType: 'BlogPost',
            metaTitle: `${existing.seo.metaTitle} (Copy)`.slice(0, 255),
            metaDescription: existing.seo.metaDescription,
            keywords: existing.seo.keywords,
            ogTitle: existing.seo.ogTitle,
            ogDescription: existing.seo.ogDescription,
            robotsDirective: existing.seo.robotsDirective || 'index,follow',
            schemaType: 'Article'
          }
        });
        seoId = s.id;
      }

      return tx.blogPost.create({
        data: {
          slug: candidateSlug,
          title: `${existing.title} (Copy)`.slice(0, 255),
          h1: `${existing.h1} (Copy)`.slice(0, 255),
          breadcrumbTitle: existing.breadcrumbTitle,
          subCategory: existing.subCategory,
          excerpt: existing.excerpt,
          lead: hydrated.lead || existing.lead,
          quickAnswerJson: hydrated.quickAnswerJson || undefined,
          tocJson: existing.tocJson || undefined,
          sectionsJson: hydrated.sectionsJson || undefined,
          comparisonTableJson: existing.comparisonTableJson || undefined,
          faqJson: hydrated.faqJson || undefined,
          readingMinutes: existing.readingMinutes,
          wordCount: existing.wordCount,
          categoryId: existing.categoryId,
          authorId: existing.authorId,
          heroMediaId: existing.heroMediaId,
          heroCaption: existing.heroCaption,
          seoId,
          isFeatured: false,
          status: 'DRAFT',
          publishedAt: null
        }
      });
    }, TX_OPTIONS);

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DUPLICATE',
      entityType: 'BlogPost',
      entityId: cloned.id,
      summary: `Duplicated blog post ${existing.slug} -> ${cloned.slug}`,
      req
    });

    return sendSuccess(res, { post: cloned }, 201);
  })
);

router.post(
  '/:id/publish',
  requireCsrf,
  requirePermission('blogs:publish'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.'));
    }
    const nextStatus = existing.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const updated = await prisma.blogPost.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        publishedAt: nextStatus === 'PUBLISHED' ? new Date() : existing.publishedAt
      }
    });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: nextStatus === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH',
      entityType: 'BlogPost',
      entityId: updated.id,
      summary: `${nextStatus === 'PUBLISHED' ? 'Published' : 'Unpublished'} blog post ${updated.slug}`,
      req
    });

    let publishedRoute = null;
    let staticSynced = false;
    if (nextStatus === 'PUBLISHED') {
      const pub = await publishBlogPostToStatic(updated.id).catch(() => null);
      if (pub) {
        publishedRoute = pub.route;
        staticSynced = pub.staticSynced !== false;
      }
      if (staticSynced) {
        await rebuildSitemapXml().catch(() => {});
      }
    }

    return sendSuccess(res, { post: updated, publishedRoute, staticSynced });
  })
);

router.delete(
  '/:id',
  requireCsrf,
  requirePermission('blogs:delete'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'BLOG_NOT_FOUND', 'Blog post not found.'));
    }
    await prisma.blogPost.delete({ where: { id: existing.id } });

    const targetDir = path.join(ROOT_DIR, 'blog', existing.slug);
    if (removeStaticDirSafe(targetDir)) {
      await rebuildSitemapXml().catch(() => {});
    }

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'BlogPost',
      entityId: existing.id,
      summary: `Deleted blog post ${existing.slug}`,
      req
    });
    return sendSuccess(res, { deletedId: existing.id });
  })
);

mountSectionEndpoints(router, {
  entityType: 'BlogPost',
  paramKey: 'id',
  paramSchema: idParamSchema,
  readPerm: 'blogs:read',
  writePerm: 'blogs:write',
  findEntity: async (id) => {
    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) return null;
    const qaJson = post.quickAnswerJson && typeof post.quickAnswerJson === 'object' && !Array.isArray(post.quickAnswerJson) ? post.quickAnswerJson : {};
    return {
      id: post.id,
      slug: post.slug,
      title: post.title,
      rawJson: qaJson,
      sectionOverrides: qaJson.sectionOverrides && typeof qaJson.sectionOverrides === 'object' ? qaJson.sectionOverrides : {}
    };
  },
  saveOverrides: async (entity, nextOverrides) => {
    await prisma.blogPost.update({
      where: { id: entity.id },
      data: {
        quickAnswerJson: {
          ...entity.rawJson,
          sectionOverrides: nextOverrides
        }
      }
    });
  }
});

module.exports = router;
