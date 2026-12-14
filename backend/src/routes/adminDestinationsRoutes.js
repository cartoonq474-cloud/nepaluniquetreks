'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');
const { sanitizeRichHtml } = require('../utils/sanitize');
const { mountSectionEndpoints } = require('../services/sectionRouteHelper');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const DEST_DEFAULTS_TTL_MS = 60 * 1000;
const destDefaultsCache = new Map();

function getCachedDestinationSections(slug) {
  const now = Date.now();
  const cached = destDefaultsCache.get(slug);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }
  const { extractDestinationSections } = require('../services/destinationPageSyncService');
  const extracted = extractDestinationSections(slug);
  destDefaultsCache.set(slug, { data: extracted, expiresAt: now + DEST_DEFAULTS_TTL_MS });
  return extracted;
}

function hasLiveDestinationHtml(slug) {
  if (!slug) return false;
  return fs.existsSync(path.join(ROOT_DIR, slug, 'index.html'));
}

function hydrateDestination(dest) {
  if (!dest) return dest;
  const hasLiveHtml = hasLiveDestinationHtml(dest.slug);
  const cur = dest.permitInfoJson && typeof dest.permitInfoJson === 'object' && !Array.isArray(dest.permitInfoJson)
    ? dest.permitInfoJson
    : null;

  const live = hasLiveHtml ? getCachedDestinationSections(dest.slug) : {};
  const liveFaqs = live.faqSection && Array.isArray(live.faqSection.faqs) ? live.faqSection.faqs : [];
  const liveSeo = live.seo || {};

  let mergedSections;
  if (cur && Number(cur._schemaVersion || 0) >= 2) {
    mergedSections = cur;
  } else {
    mergedSections = {
      ...live,
      ...(cur || {}),
      treksSection: (cur && cur.treksSection && Array.isArray(cur.treksSection.cards) && cur.treksSection.cards.length > 0)
        ? cur.treksSection
        : (live.treksSection || (cur && cur.treksSection) || { heading: '', subtitle: '', cards: [] }),
      faqSection: (cur && cur.faqSection && Array.isArray(cur.faqSection.faqs) && cur.faqSection.faqs.length > 0)
        ? cur.faqSection
        : (live.faqSection || (cur && cur.faqSection) || { heading: 'Frequently Asked Questions', faqs: [] }),
      _schemaVersion: 2
    };
  }

  const faqJson = Array.isArray(dest.faqJson) && dest.faqJson.length > 0
    ? dest.faqJson
    : (mergedSections.faqSection && Array.isArray(mergedSections.faqSection.faqs) ? mergedSections.faqSection.faqs : liveFaqs);
  const summary = dest.summary || (mergedSections.hero && mergedSections.hero.subtitle) || (live.hero && live.hero.subtitle) || '';
  const mergedSeoData = (mergedSections && mergedSections.seo) || {};
  const seo = {
    ...(dest.seo || {}),
    metaTitle: (dest.seo && dest.seo.metaTitle) || mergedSeoData.metaTitle || liveSeo.metaTitle || dest.name,
    metaDescription: (dest.seo && dest.seo.metaDescription) || mergedSeoData.metaDescription || liveSeo.metaDescription || '',
    keywords: (dest.seo && dest.seo.keywords) || mergedSeoData.keywords || liveSeo.keywords || '',
    canonicalUrl: (dest.seo && dest.seo.canonicalUrl) || mergedSeoData.canonicalUrl || liveSeo.canonicalUrl || '',
    ogTitle: (dest.seo && dest.seo.ogTitle) || mergedSeoData.ogTitle || liveSeo.ogTitle || '',
    ogDescription: (dest.seo && dest.seo.ogDescription) || mergedSeoData.ogDescription || liveSeo.ogDescription || '',
    ogImage: mergedSeoData.ogImage || liveSeo.ogImage || ''
  };

  return {
    ...dest,
    hasLiveHtml,
    summary,
    seo,
    faqJson,
    permitInfoJson: mergedSections
  };
}

const router = express.Router();
router.use(requireAuth);

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const destinationSchema = z.object({
  slug: z.string().trim().min(2).max(150).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(150),
  regionKey: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/),
  tagline: z.string().trim().max(255).optional().nullable(),
  summary: z.string().optional().nullable(),
  overviewHtml: z.string().optional().nullable(),
  permitInfoJson: z.any().optional().nullable(),
  bestSeasonSummary: z.string().trim().max(255).optional().nullable(),
  faqJson: z.array(z.any()).optional().nullable(),
  heroMediaId: z.number().int().positive().optional().nullable(),
  displayOrder: z.number().int().optional().default(0),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional().default('DRAFT'),
  seo: z.object({
    metaTitle: z.string().trim().max(255).optional().nullable(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
    keywords: z.string().trim().max(500).optional().nullable(),
    canonicalUrl: z.string().trim().max(500).optional().nullable(),
    ogTitle: z.string().trim().max(255).optional().nullable(),
    ogDescription: z.string().trim().max(500).optional().nullable(),
    ogImage: z.string().trim().max(500).optional().nullable()
  }).optional()
});

router.get(
  '/',
  requirePermission('destinations:read'),
  asyncHandler(async (_req, res) => {
    const destinations = await prisma.destination.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      include: {
        seo: true,
        heroMedia: { select: { id: true, secureUrl: true, altText: true } },
        _count: { select: { packages: true, reviews: true } }
      }
    });
    return sendSuccess(res, {
      destinations: destinations.map((d) => ({
        ...d,
        hasLiveHtml: hasLiveDestinationHtml(d.slug)
      }))
    });
  })
);

router.get(
  '/:id',
  requirePermission('destinations:read'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const destination = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: {
        seo: true,
        heroMedia: true,
        packages: {
          orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
          select: {
            id: true,
            slug: true,
            type: true,
            title: true,
            durationDays: true,
            startingPriceUsd: true,
            heroSummary: true,
            difficulty: true,
            status: true,
            galleries: {
              where: { slot: 'HERO_MAIN' },
              take: 1,
              select: { media: { select: { legacyLocalPath: true, secureUrl: true, altText: true } } }
            }
          }
        }
      }
    });
    if (!destination) {
      return next(new AppError(404, 'DESTINATION_NOT_FOUND', 'Destination not found.'));
    }
    return sendSuccess(res, { destination: hydrateDestination(destination) });
  })
);

router.post(
  '/',
  requireCsrf,
  requirePermission('destinations:write'),
  validate({ body: destinationSchema }),
  asyncHandler(async (req, res, next) => {
    const { seo, ...fields } = req.body;
    if (fields.status === 'PUBLISHED' && !req.currentUser.hasPermission('destinations:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: destinations:publish'));
    }
    if (fields.overviewHtml) fields.overviewHtml = sanitizeRichHtml(fields.overviewHtml);

    const created = await prisma.$transaction(async (tx) => {
      let seoId = null;
      if (seo && seo.metaTitle) {
        const s = await tx.seoMeta.create({
          data: {
            entityType: 'Destination',
            metaTitle: seo.metaTitle,
            metaDescription: seo.metaDescription || null,
            keywords: seo.keywords || null,
            canonicalUrl: seo.canonicalUrl || null,
            ogTitle: seo.ogTitle || null,
            ogDescription: seo.ogDescription || null,
            schemaType: 'CollectionPage'
          }
        });
        seoId = s.id;
      }
      return tx.destination.create({
        data: {
          ...fields,
          seoId,
          publishedAt: fields.status === 'PUBLISHED' ? new Date() : null
        }
      });
    }, { maxWait: 10000, timeout: 20000 });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'Destination',
      entityId: created.id,
      summary: `Created destination ${created.name}`,
      req
    });

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    if (created.status === 'PUBLISHED' && req.currentUser.hasPermission('destinations:publish')) {
      try {
        const { publishDestinationToStatic, rebuildSitemapXml } = require('../services/publishService');
        const pub = await publishDestinationToStatic(created.id);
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

    return sendSuccess(res, { destination: created, publishedRoute, publishWarning, staticSynced }, 201);
  })
);

router.patch(
  '/:id',
  requireCsrf,
  requirePermission('destinations:write'),
  validate({ params: idParamSchema, body: destinationSchema.partial() }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.destination.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'DESTINATION_NOT_FOUND', 'Destination not found.'));
    }
    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('destinations:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: destinations:publish'));
    }

    const { seo, ...fields } = req.body;
    if (fields.overviewHtml !== undefined && fields.overviewHtml !== null) {
      fields.overviewHtml = sanitizeRichHtml(fields.overviewHtml);
    }

    const existingPermit = existing.permitInfoJson && typeof existing.permitInfoJson === 'object' && !Array.isArray(existing.permitInfoJson)
      ? existing.permitInfoJson
      : null;
    if (fields.permitInfoJson && typeof fields.permitInfoJson === 'object' && !Array.isArray(fields.permitInfoJson)) {
      if (!fields.permitInfoJson.sectionOverrides && existingPermit && existingPermit.sectionOverrides) {
        fields.permitInfoJson = {
          ...fields.permitInfoJson,
          sectionOverrides: existingPermit.sectionOverrides
        };
      }
      if (seo && seo.ogImage !== undefined) {
        fields.permitInfoJson = {
          ...fields.permitInfoJson,
          seo: {
            ...(fields.permitInfoJson.seo || {}),
            ogImage: seo.ogImage || ''
          }
        };
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      let seoId = existing.seoId;
      if (seo) {
        const seoData = {
          ...(seo.metaTitle !== undefined ? { metaTitle: seo.metaTitle || existing.name } : {}),
          ...(seo.metaDescription !== undefined ? { metaDescription: seo.metaDescription || null } : {}),
          ...(seo.keywords !== undefined ? { keywords: seo.keywords || null } : {}),
          ...(seo.canonicalUrl !== undefined ? { canonicalUrl: seo.canonicalUrl || null } : {}),
          ...(seo.ogTitle !== undefined ? { ogTitle: seo.ogTitle || null } : {}),
          ...(seo.ogDescription !== undefined ? { ogDescription: seo.ogDescription || null } : {})
        };
        if (seoId) {
          await tx.seoMeta.update({ where: { id: seoId }, data: seoData });
        } else if (seoData.metaTitle) {
          const s = await tx.seoMeta.create({
            data: {
              entityType: 'Destination',
              metaTitle: seoData.metaTitle,
              metaDescription: seoData.metaDescription || null,
              keywords: seoData.keywords || null,
              canonicalUrl: seoData.canonicalUrl || null,
              ogTitle: seoData.ogTitle || null,
              ogDescription: seoData.ogDescription || null,
              schemaType: 'CollectionPage'
            }
          });
          seoId = s.id;
        }
      }
      return tx.destination.update({
        where: { id: existing.id },
        data: {
          ...fields,
          seoId,
          ...(fields.status === 'PUBLISHED' && !existing.publishedAt ? { publishedAt: new Date() } : {})
        }
      });
    }, { maxWait: 10000, timeout: 20000 });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'Destination',
      entityId: updated.id,
      summary: `Updated destination ${updated.name}`,
      req
    });

    destDefaultsCache.delete(updated.slug);
    if (existing.slug !== updated.slug) destDefaultsCache.delete(existing.slug);

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    if (updated.status === 'PUBLISHED' && req.currentUser.hasPermission('destinations:publish')) {
      try {
        const { publishDestinationToStatic, rebuildSitemapXml } = require('../services/publishService');
        const pub = await publishDestinationToStatic(updated.id);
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

    return sendSuccess(res, { destination: updated, publishedRoute, publishWarning, staticSynced });
  })
);

router.delete(
  '/:id',
  requireCsrf,
  requirePermission('destinations:delete'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { packages: true } } }
    });
    if (!existing) {
      return next(new AppError(404, 'DESTINATION_NOT_FOUND', 'Destination not found.'));
    }
    if (existing._count.packages > 0) {
      return next(
        new AppError(409, 'DESTINATION_HAS_PACKAGES', 'Reassign linked packages before deleting this destination.')
      );
    }
    await prisma.destination.delete({ where: { id: existing.id } });

    destDefaultsCache.delete(existing.slug);
    const { rebuildSitemapXml, removeStaticDirSafe } = require('../services/publishService');
    const targetDir = path.join(ROOT_DIR, existing.slug);
    if (removeStaticDirSafe(targetDir)) {
      await rebuildSitemapXml().catch(() => {});
    }

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'Destination',
      entityId: existing.id,
      summary: `Deleted destination ${existing.name}`,
      req
    });
    return sendSuccess(res, { deletedId: existing.id });
  })
);

mountSectionEndpoints(router, {
  entityType: 'Destination',
  paramKey: 'id',
  paramSchema: idParamSchema,
  readPerm: 'destinations:read',
  writePerm: 'destinations:write',
  findEntity: async (id) => {
    const dest = await prisma.destination.findUnique({ where: { id } });
    if (!dest) return null;
    const pJson = dest.permitInfoJson && typeof dest.permitInfoJson === 'object' && !Array.isArray(dest.permitInfoJson) ? dest.permitInfoJson : {};
    return {
      id: dest.id,
      slug: dest.slug,
      title: dest.name,
      rawJson: pJson,
      sectionOverrides: pJson.sectionOverrides && typeof pJson.sectionOverrides === 'object' ? pJson.sectionOverrides : {}
    };
  },
  saveOverrides: async (entity, nextOverrides) => {
    await prisma.destination.update({
      where: { id: entity.id },
      data: {
        permitInfoJson: {
          ...entity.rawJson,
          _cmsVersion: 2,
          sectionOverrides: nextOverrides
        }
      }
    });
    destDefaultsCache.delete(entity.slug);
  }
});

module.exports = router;
