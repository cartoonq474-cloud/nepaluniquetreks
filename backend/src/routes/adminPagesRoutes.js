'use strict';

const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');
const { sanitizeRichHtml } = require('../utils/sanitize');
const { mountSectionEndpoints } = require('../services/sectionRouteHelper');
const { resolveEntityHtmlPath, resolveLiveUrl } = require('../services/sectionCmsEngine');

const PAGE_HYDRATORS = {
  'about': {
    isHydrated: (sec) => Boolean(sec.hero && sec.story && sec.founder),
    loadDefaults: () => require('../services/aboutPageSync').loadAboutDefaultsFromHtml()
  },
  'about-us': {
    isHydrated: (sec) => Boolean(sec.hero && sec.story && sec.founder),
    loadDefaults: () => require('../services/aboutPageSync').loadAboutDefaultsFromHtml()
  },
  'contact': {
    isHydrated: (sec) => Boolean(sec.hero && sec.officeCard && sec.mapSection),
    loadDefaults: () => require('../services/contactPageSync').loadContactDefaultsFromHtml()
  },
  'contact-us': {
    isHydrated: (sec) => Boolean(sec.hero && sec.officeCard && sec.mapSection),
    loadDefaults: () => require('../services/contactPageSync').loadContactDefaultsFromHtml()
  },
  'custom-plan': {
    isHydrated: (sec) => Boolean(sec.hero && sec.formCard && sec.whyCard),
    loadDefaults: () => require('../services/customPlanPageSync').loadCustomPlanDefaultsFromHtml()
  },
  'equipment-checklist': {
    isHydrated: (sec) => Boolean(sec.hero && Array.isArray(sec.categories) && sec.categories.length),
    loadDefaults: () => require('../services/equipmentPageSync').loadEquipmentDefaultsFromHtml()
  },
  'home': {
    isHydrated: (sec) => Boolean(sec.hero && sec.milestones && sec.whyUs && sec.faqs),
    loadDefaults: () => require('../services/homePageSync').loadHomeDefaultsFromHtml()
  },
  'legal': {
    isHydrated: (sec) => Boolean(sec.hero && sec.matrix && sec.gallery),
    loadDefaults: () => require('../services/legalPageSync').loadLegalDefaultsFromHtml()
  },
  'legal-documents': {
    isHydrated: (sec) => Boolean(sec.hero && sec.matrix && sec.gallery),
    loadDefaults: () => require('../services/legalPageSync').loadLegalDefaultsFromHtml()
  },
  'privacy-policy': {
    isHydrated: (sec) => Boolean(sec.hero && Array.isArray(sec.cards) && sec.cards.length),
    loadDefaults: () => require('../services/privacyPageSync').loadPrivacyDefaultsFromHtml()
  },
  'reviews': {
    isHydrated: (sec) => Boolean(sec.hero && sec.platformsSection && sec.leaderboard),
    loadDefaults: () => require('../services/reviewsPageSync').loadReviewsDefaultsFromHtml()
  },
  'terms-and-conditions': {
    isHydrated: (sec) => Boolean(sec.hero && Array.isArray(sec.cards) && sec.cards.length),
    loadDefaults: () => require('../services/termsPageSync').loadTermsDefaultsFromHtml()
  }
};

const PAGE_DEFAULTS_TTL_MS = 60 * 1000;
const pageDefaultsCache = new Map();

function hydratePageSections(page) {
  if (!page) return page;
  const spec = PAGE_HYDRATORS[page.slug];
  if (!spec) return page;
  const sec = page.sectionsJson && typeof page.sectionsJson === 'object' ? page.sectionsJson : {};
  if (spec.isHydrated(sec)) return page;

  const now = Date.now();
  const cached = pageDefaultsCache.get(page.slug);
  let extracted;
  if (cached && now < cached.expiresAt) {
    extracted = cached.data;
  } else {
    try {
      extracted = spec.loadDefaults();
    } catch (_err) {
      extracted = null;
    }
    if (extracted) {
      pageDefaultsCache.set(page.slug, { data: extracted, expiresAt: now + PAGE_DEFAULTS_TTL_MS });
    }
  }
  if (!extracted) return page;
  return {
    ...page,
    sectionsJson: { ...extracted, ...sec }
  };
}

const router = express.Router();
router.use(requireAuth);

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(150).regex(/^[a-z0-9-]+$/)
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const pagePayloadSchema = z.object({
  slug: z.string().trim().min(1).max(150).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(255),
  templateKey: z.string().trim().min(2).max(80).default('standard'),
  sectionsJson: z.any().optional().default({ _cmsVersion: 2, sectionOverrides: {} }),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional().default('PUBLISHED'),
  seo: z.object({
    metaTitle: z.string().trim().max(255).optional().nullable(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
    canonicalUrl: z.string().trim().max(500).optional().nullable(),
    robotsDirective: z.string().trim().max(64).optional().nullable(),
    keywords: z.string().trim().max(500).optional().nullable(),
    ogTitle: z.string().trim().max(255).optional().nullable(),
    ogDescription: z.string().trim().max(500).optional().nullable(),
    schemaType: z.string().trim().max(64).optional().nullable()
  }).optional()
});

const teamMemberSchema = z.object({
  slug: z.string().trim().min(2).max(150).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(150),
  role: z.string().trim().min(2).max(150),
  countryBadge: z.string().trim().max(60).optional().default('NEPAL'),
  phone: z.string().trim().max(50).optional().nullable(),
  whatsappUrl: z.string().trim().max(500).optional().nullable(),
  bioHtml: z.string().optional().nullable(),
  avatarMediaId: z.number().int().positive().optional().nullable(),
  avatarUrl: z.string().trim().max(500).optional().nullable(),
  isFooterRep: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true)
});

const TEAM_MEMBER_INCLUDE = {
  avatarMedia: {
    select: { id: true, secureUrl: true, legacyLocalPath: true, altText: true }
  },
  _count: {
    select: { authorProfiles: true }
  }
};

async function resolveTeamAvatarMediaId(tx, rawUrl, altText) {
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
    },
    select: { id: true }
  });
  if (existing) return existing.id;

  const slugPart = noLeadingSlash.replace(/[^a-z0-9/_-]+/gi, '-').slice(0, 170) || 'team-avatar';
  const publicId = `cms/team-${slugPart}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const created = await tx.mediaAsset.create({
    data: {
      cloudinaryPublicId: publicId,
      resourceType: 'IMAGE',
      secureUrl,
      legacyLocalPath,
      folder: 'team',
      title: (noLeadingSlash.split('/').pop() || 'team-avatar').slice(0, 200),
      altText: altText ? String(altText).trim().slice(0, 255) : null
    },
    select: { id: true }
  });
  return created.id;
}

// Pages (list returns lightweight metadata; sectionsJson is hydrated on GET /:slug)
router.get(
  '/',
  requirePermission('pages:read'),
  asyncHandler(async (_req, res) => {
    const rawPages = await prisma.page.findMany({
      orderBy: { slug: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        templateKey: true,
        status: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        seo: true,
        updatedBy: { select: { id: true, fullName: true } }
      }
    });
    const pages = rawPages.map((pg) => {
      const htmlPath = resolveEntityHtmlPath('Page', pg.slug);
      return {
        ...pg,
        liveUrl: resolveLiveUrl('Page', pg.slug),
        hasHtmlFile: Boolean(htmlPath && fs.existsSync(htmlPath))
      };
    });
    return sendSuccess(res, { pages });
  })
);

router.get(
  '/team',
  requirePermission('pages:read'),
  asyncHandler(async (_req, res) => {
    const members = await prisma.teamMember.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: TEAM_MEMBER_INCLUDE
    });
    return sendSuccess(res, { members });
  })
);

router.post(
  '/team',
  requireCsrf,
  requirePermission('pages:write'),
  validate({ body: teamMemberSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.teamMember.findUnique({ where: { slug: req.body.slug }, select: { id: true } });
    if (existing) {
      return next(new AppError(409, 'SLUG_TAKEN', `A team member with slug "${req.body.slug}" already exists.`));
    }
    const { avatarUrl, ...fields } = req.body;
    const member = await prisma.$transaction(async (tx) => {
      let avatarMediaId = fields.avatarMediaId || null;
      if (!avatarMediaId && avatarUrl) {
        avatarMediaId = await resolveTeamAvatarMediaId(tx, avatarUrl, fields.name);
      }
      return tx.teamMember.create({
        data: {
          ...fields,
          avatarMediaId,
          bioHtml: fields.bioHtml ? sanitizeRichHtml(fields.bioHtml) : null
        },
        include: TEAM_MEMBER_INCLUDE
      });
    }, { maxWait: 10000, timeout: 20000 });
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'TeamMember',
      entityId: member.id,
      summary: `Created team profile ${member.name}`,
      req
    });
    return sendSuccess(res, { member }, 201);
  })
);

router.patch(
  '/team/reorder',
  requireCsrf,
  requirePermission('pages:write'),
  validate({
    body: z.object({
      ids: z.array(z.coerce.number().int().positive()).min(1).max(200)
    })
  }),
  asyncHandler(async (req, res) => {
    const uniqueIds = Array.from(new Set(req.body.ids));
    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < uniqueIds.length; i += 1) {
        await tx.teamMember.updateMany({
          where: { id: uniqueIds[i] },
          data: { sortOrder: i }
        });
      }
    }, { maxWait: 10000, timeout: 20000 });

    const members = await prisma.teamMember.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: TEAM_MEMBER_INCLUDE
    });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'REORDER',
      entityType: 'TeamMember',
      entityId: String(uniqueIds.length),
      summary: `Reordered ${uniqueIds.length} team profiles`,
      req
    });

    return sendSuccess(res, { members });
  })
);

router.patch(
  '/team/:id',
  requireCsrf,
  requirePermission('pages:write'),
  validate({ params: idParamSchema, body: teamMemberSchema.partial() }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.teamMember.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'TEAM_MEMBER_NOT_FOUND', 'Team member not found.'));
    }
    const { avatarUrl, ...fields } = req.body;
    if (fields.bioHtml !== undefined && fields.bioHtml !== null) {
      fields.bioHtml = sanitizeRichHtml(fields.bioHtml);
    }
    const member = await prisma.$transaction(async (tx) => {
      let avatarMediaId = fields.avatarMediaId !== undefined ? fields.avatarMediaId : existing.avatarMediaId;
      if (avatarUrl !== undefined) {
        if (!fields.avatarMediaId && avatarUrl) {
          avatarMediaId = await resolveTeamAvatarMediaId(tx, avatarUrl, fields.name || existing.name);
        } else if (!fields.avatarMediaId && !avatarUrl) {
          avatarMediaId = null;
        }
      }
      return tx.teamMember.update({
        where: { id: existing.id },
        data: {
          ...fields,
          ...(fields.avatarMediaId !== undefined || avatarUrl !== undefined ? { avatarMediaId } : {})
        },
        include: TEAM_MEMBER_INCLUDE
      });
    }, { maxWait: 10000, timeout: 20000 });
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'TeamMember',
      entityId: member.id,
      summary: `Updated team profile ${member.name}`,
      req
    });
    return sendSuccess(res, { member });
  })
);

router.delete(
  '/team/:id',
  requireCsrf,
  requirePermission('pages:write'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.teamMember.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'TEAM_MEMBER_NOT_FOUND', 'Team member not found.'));
    }
    await prisma.teamMember.delete({ where: { id: existing.id } });
    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'TeamMember',
      entityId: existing.id,
      summary: `Deleted team profile ${existing.name}`,
      req
    });
    return sendSuccess(res, { deletedId: existing.id });
  })
);

router.post(
  '/',
  requireCsrf,
  requirePermission('pages:write'),
  validate({ body: pagePayloadSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.page.findUnique({ where: { slug: req.body.slug }, select: { id: true } });
    if (existing) {
      return next(new AppError(409, 'SLUG_TAKEN', `A page with slug "${req.body.slug}" already exists.`));
    }
    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('pages:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: pages:publish'));
    }
    const { seo, ...fields } = req.body;
    const created = await prisma.$transaction(async (tx) => {
      let seoId = null;
      if (seo && (seo.metaTitle || seo.metaDescription || seo.canonicalUrl)) {
        const s = await tx.seoMeta.create({
          data: {
            entityType: 'Page',
            metaTitle: seo.metaTitle || fields.title,
            metaDescription: seo.metaDescription || null,
            canonicalUrl: seo.canonicalUrl || null,
            robotsDirective: seo.robotsDirective || 'index,follow',
            keywords: seo.keywords || null,
            ogTitle: seo.ogTitle || null,
            ogDescription: seo.ogDescription || null,
            schemaType: seo.schemaType || 'WebPage'
          }
        });
        seoId = s.id;
      }
      return tx.page.create({
        data: {
          ...fields,
          sectionsJson: fields.sectionsJson ?? { _cmsVersion: 2, sectionOverrides: {} },
          seoId,
          updatedById: req.currentUser.id,
          publishedAt: fields.status === 'PUBLISHED' ? new Date() : null
        },
        include: { seo: true }
      });
    }, { maxWait: 10000, timeout: 20000 });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'Page',
      entityId: created.slug,
      summary: `Created page ${created.slug}`,
      req
    });

    const htmlPath = resolveEntityHtmlPath('Page', created.slug);
    return sendSuccess(res, {
      page: {
        ...created,
        liveUrl: resolveLiveUrl('Page', created.slug),
        hasHtmlFile: Boolean(htmlPath && fs.existsSync(htmlPath))
      }
    }, 201);
  })
);

router.get(
  '/:slug',
  requirePermission('pages:read'),
  validate({ params: slugParamSchema }),
  asyncHandler(async (req, res, next) => {
    const page = await prisma.page.findUnique({
      where: { slug: req.params.slug },
      include: { seo: true }
    });
    if (!page) {
      return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
    }
    const hydrated = hydratePageSections(page);
    const htmlPath = resolveEntityHtmlPath('Page', hydrated.slug);
    return sendSuccess(res, {
      page: {
        ...hydrated,
        liveUrl: resolveLiveUrl('Page', hydrated.slug),
        hasHtmlFile: Boolean(htmlPath && fs.existsSync(htmlPath))
      }
    });
  })
);

router.patch(
  '/:slug',
  requireCsrf,
  requirePermission('pages:write'),
  validate({ params: slugParamSchema, body: pagePayloadSchema.partial() }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.page.findUnique({ where: { slug: req.params.slug } });
    if (!existing) {
      return next(new AppError(404, 'PAGE_NOT_FOUND', 'Page not found.'));
    }
    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('pages:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: pages:publish'));
    }

    const { seo, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      let seoId = existing.seoId;
      if (seo) {
        const seoPatch = {
          ...(seo.metaTitle ? { metaTitle: seo.metaTitle } : {}),
          ...(seo.metaDescription !== undefined ? { metaDescription: seo.metaDescription } : {}),
          ...(seo.canonicalUrl !== undefined ? { canonicalUrl: seo.canonicalUrl } : {}),
          ...(seo.robotsDirective ? { robotsDirective: seo.robotsDirective } : {}),
          ...(seo.keywords !== undefined ? { keywords: seo.keywords } : {}),
          ...(seo.ogTitle !== undefined ? { ogTitle: seo.ogTitle } : {}),
          ...(seo.ogDescription !== undefined ? { ogDescription: seo.ogDescription } : {}),
          ...(seo.schemaType ? { schemaType: seo.schemaType } : {})
        };
        if (seoId && Object.keys(seoPatch).length > 0) {
          await tx.seoMeta.update({ where: { id: seoId }, data: seoPatch });
        } else if (!seoId && (seo.metaTitle || fields.title || existing.title)) {
          const s = await tx.seoMeta.create({
            data: {
              entityType: 'Page',
              metaTitle: seo.metaTitle || fields.title || existing.title,
              metaDescription: seo.metaDescription || null,
              canonicalUrl: seo.canonicalUrl || null,
              robotsDirective: seo.robotsDirective || 'index,follow',
              keywords: seo.keywords || null,
              ogTitle: seo.ogTitle || null,
              ogDescription: seo.ogDescription || null,
              schemaType: seo.schemaType || 'WebPage'
            }
          });
          seoId = s.id;
        }
      }
      return tx.page.update({
        where: { slug: existing.slug },
        data: {
          ...fields,
          seoId,
          updatedById: req.currentUser.id,
          ...(fields.status === 'PUBLISHED' ? { publishedAt: new Date() } : {})
        }
      });
    }, { maxWait: 10000, timeout: 20000 });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'Page',
      entityId: updated.slug,
      summary: `Updated page ${updated.slug}`,
      req
    });

    pageDefaultsCache.delete(updated.slug);

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    if (updated.status === 'PUBLISHED') {
      try {
        const { publishPageToStatic, rebuildSitemapXml } = require('../services/publishService');
        const pub = await publishPageToStatic(updated.slug);
        if (pub) {
          publishedRoute = pub.route;
          staticSynced = pub.staticSynced !== false;
        }
        if (staticSynced) {
          await rebuildSitemapXml().catch(() => {});
        }
      } catch (err) {
        publishWarning = err.message;
      }
    }

    return sendSuccess(res, { page: updated, publishedRoute, publishWarning, staticSynced });
  })
);

mountSectionEndpoints(router, {
  entityType: 'Page',
  paramKey: 'slug',
  paramSchema: slugParamSchema,
  readPerm: 'pages:read',
  writePerm: 'pages:write',
  findEntity: async (slug) => {
    const page = await prisma.page.findUnique({ where: { slug } });
    if (!page) return null;
    const secJson = page.sectionsJson && typeof page.sectionsJson === 'object' ? page.sectionsJson : {};
    return {
      id: page.id,
      slug: page.slug,
      title: page.title,
      rawJson: secJson,
      sectionOverrides: secJson.sectionOverrides && typeof secJson.sectionOverrides === 'object' ? secJson.sectionOverrides : {}
    };
  },
  saveOverrides: async (entity, nextOverrides, userId) => {
    await prisma.page.update({
      where: { slug: entity.slug },
      data: {
        updatedById: userId,
        sectionsJson: {
          ...entity.rawJson,
          _cmsVersion: 2,
          sectionOverrides: nextOverrides
        }
      }
    });
    pageDefaultsCache.delete(entity.slug);
  }
});

module.exports = router;
