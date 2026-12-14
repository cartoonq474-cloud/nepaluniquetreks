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
const { extractOverview } = require('../services/packageDomMapper');

const router = express.Router();
router.use(requireAuth);

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const listQuerySchema = z.object({
  type: z.enum(['TREK', 'TOUR', 'PEAK_CLIMB']).optional(),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
  destinationId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(150).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25)
});

const itineraryDaySchema = z.object({
  dayNumber: z.number().int().positive(),
  title: z.string().trim().min(1, 'Day title is required').max(255),
  subtitle: z.string().trim().max(255).optional().nullable(),
  altitudeM: z.number().int().min(0, 'Altitude cannot be negative').max(9000, 'Altitude cannot exceed 9000m').optional().nullable(),
  locationName: z.string().trim().max(150).optional().nullable(),
  durationHours: z.string().trim().max(80).optional().nullable(),
  distanceKm: z.string().trim().max(80).optional().nullable(),
  accommodation: z.string().trim().max(180).optional().nullable(),
  meals: z.string().trim().max(180).optional().nullable(),
  activityType: z.string().trim().max(180).optional().nullable(),
  routeSummary: z.string().trim().max(255).optional().nullable(),
  descriptionHtml: z.string().optional().nullable(),
  mediaId: z.number().int().positive().optional().nullable()
});

const faqItemSchema = z.object({
  category: z.enum(['GENERAL', 'GEAR', 'HEALTH', 'BOOKING']).optional().default('GENERAL'),
  question: z.string().trim().min(1, 'FAQ question is required'),
  answerHtml: z.string().trim().min(1, 'FAQ answer is required'),
  sortOrder: z.number().int().nonnegative().optional().default(0)
});

const galleryItemSchema = z.object({
  slot: z.enum(['HERO_MAIN', 'HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4', 'GALLERY']).optional().default('GALLERY'),
  mediaId: z.number().int().positive().optional().nullable(),
  imageUrl: z.string().trim().max(1000).optional().nullable(),
  altText: z.string().trim().max(255).optional().nullable(),
  caption: z.string().trim().max(255).optional().nullable(),
  sortOrder: z.number().int().nonnegative().optional().default(0)
});

const packageBaseSchema = z.object({
  slug: z.string().trim().min(1, 'Slug is required').max(180).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  trekKey: z.string().trim().min(1, 'Trek Key is required').max(120).regex(/^[a-z0-9_-]+$/, 'Trek Key can only contain lowercase letters, numbers, hyphens, and underscores'),
  type: z.enum(['TREK', 'TOUR', 'PEAK_CLIMB']).optional(),
  title: z.string().trim().min(1, 'Title is required').max(255),
  subtitle: z.string().trim().max(255).optional().nullable(),
  durationDays: z.number().int().min(1, 'Duration must be at least 1 day').max(365, 'Duration cannot exceed 365 days'),
  maxAltitudeM: z.number().int().min(0, 'Max altitude cannot be negative').max(9000, 'Max altitude cannot exceed 9000m').optional().nullable(),
  maxAltitudeFt: z.number().int().min(0).max(30000).optional().nullable(),
  difficulty: z.enum(['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS']).optional(),
  startingPriceUsd: z.number().nonnegative('Starting price cannot be negative').max(99999999.99, 'Starting price exceeds maximum limit'),
  discountPriceUsd: z.number().nonnegative().max(99999999.99).optional().nullable(),
  luxuryPriceUsd: z.number().nonnegative().max(99999999.99).optional().nullable(),
  priceOnRequest: z.boolean().optional(),
  bestSeasonsJson: z.array(z.string()).optional().nullable(),
  tagsJson: z.any().optional().nullable(),
  heroSummary: z.string().optional().nullable(),
  overviewHtml: z.string().optional().nullable(),
  highlightsJson: z.array(z.union([
    z.string(),
    z.object({
      title: z.string().max(400),
      text: z.string().max(2000).optional().nullable()
    })
  ])).optional().nullable(),
  tripFactsJson: z.array(z.any()).optional().nullable(),
  inclusionsJson: z.array(z.any()).optional().nullable(),
  exclusionsJson: z.array(z.any()).optional().nullable(),
  groupPricingJson: z.any().optional().nullable(),
  departureDatesJson: z.any().optional().nullable(),
  packingListJson: z.any().optional().nullable(),
  readBeforeBookJson: z.any().optional().nullable(),
  altitudeProfileJson: z.any().optional().nullable(),
  weatherProfileJson: z.any().optional().nullable(),
  destinationId: z.number().int().positive().optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  routeMapMediaId: z.number().int().positive().optional().nullable(),
  routeMapUrl: z.string().trim().max(1000).optional().nullable(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
  seo: z.object({
    metaTitle: z.string().trim().max(255).optional(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
    canonicalUrl: z.string().trim().max(500).optional().nullable(),
    keywords: z.string().trim().max(500).optional().nullable()
  }).optional(),
  itineraryDays: z.array(itineraryDaySchema).optional(),
  faqs: z.array(faqItemSchema).optional(),
  galleries: z.array(galleryItemSchema).optional(),
  recommendedPackageIds: z.array(z.number().int().positive()).optional()
});

const packagePayloadSchema = packageBaseSchema.extend({
  type: z.enum(['TREK', 'TOUR', 'PEAK_CLIMB']).optional().default('TREK'),
  difficulty: z.enum(['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS']).optional().default('MODERATE'),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional().default(0),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional().default('DRAFT')
});

const updatePackageSchema = packageBaseSchema.partial();

const TX_OPTIONS = { maxWait: 10000, timeout: 30000 };

function normalizeMediaRef(rawUrl) {
  const cleanUrl = String(rawUrl || '').trim().replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  if (!cleanUrl) return null;
  const noLeadingSlash = cleanUrl.replace(/^\/+/, '');
  const isRemoteOrData = /^https?:\/\//i.test(cleanUrl) || cleanUrl.startsWith('data:');
  const secureUrl = isRemoteOrData ? cleanUrl : `/${noLeadingSlash}`;
  const legacyLocalPath = !isRemoteOrData && noLeadingSlash.length <= 255 ? noLeadingSlash : null;
  return { cleanUrl, noLeadingSlash, secureUrl, legacyLocalPath };
}

/**
 * Batch-resolve media URLs to MediaAsset IDs outside the DB transaction so
 * gallery saves do not hold a transaction open across dozens of roundtrips.
 */
async function resolveMediaBatch(items) {
  const uniqueByKey = new Map();
  for (const item of items) {
    const ref = normalizeMediaRef(item && item.rawUrl);
    if (!ref) continue;
    if (!uniqueByKey.has(ref.cleanUrl)) {
      uniqueByKey.set(ref.cleanUrl, {
        ...ref,
        altText: item.altText ? String(item.altText).trim().slice(0, 255) : null
      });
    }
  }
  if (uniqueByKey.size === 0) return new Map();

  const secureCandidates = new Set();
  const legacyCandidates = new Set();
  for (const entry of uniqueByKey.values()) {
    secureCandidates.add(entry.cleanUrl);
    secureCandidates.add(entry.secureUrl);
    if (entry.legacyLocalPath) legacyCandidates.add(entry.legacyLocalPath);
  }

  const orConditions = [{ secureUrl: { in: Array.from(secureCandidates) } }];
  if (legacyCandidates.size > 0) {
    orConditions.push({ legacyLocalPath: { in: Array.from(legacyCandidates) } });
  }

  const existingAssets = await prisma.mediaAsset.findMany({
    where: { OR: orConditions },
    select: { id: true, secureUrl: true, legacyLocalPath: true }
  });

  const bySecure = new Map();
  const byLegacy = new Map();
  for (const a of existingAssets) {
    if (a.secureUrl) bySecure.set(a.secureUrl, a.id);
    if (a.legacyLocalPath) byLegacy.set(a.legacyLocalPath, a.id);
  }

  const resolvedMap = new Map();
  for (const entry of uniqueByKey.values()) {
    const foundId =
      bySecure.get(entry.cleanUrl) ||
      bySecure.get(entry.secureUrl) ||
      (entry.legacyLocalPath ? byLegacy.get(entry.legacyLocalPath) : null);

    if (foundId) {
      resolvedMap.set(entry.cleanUrl, foundId);
      continue;
    }

    const slugPart = entry.noLeadingSlash.replace(/[^a-z0-9/_-]+/gi, '-').slice(0, 180) || 'asset';
    const publicId = `cms/${slugPart}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const rawTitle = entry.noLeadingSlash.split('/').pop() || 'media';
    try {
      const created = await prisma.mediaAsset.create({
        data: {
          cloudinaryPublicId: publicId,
          resourceType: 'IMAGE',
          secureUrl: entry.secureUrl,
          legacyLocalPath: entry.legacyLocalPath,
          folder: 'packages',
          title: rawTitle.slice(0, 200),
          altText: entry.altText
        },
        select: { id: true }
      });
      resolvedMap.set(entry.cleanUrl, created.id);
    } catch (err) {
      if (err && err.code === 'P2002') {
        const retry = await prisma.mediaAsset.findFirst({
          where: {
            OR: [
              { secureUrl: entry.secureUrl },
              ...(entry.legacyLocalPath ? [{ legacyLocalPath: entry.legacyLocalPath }] : [])
            ]
          },
          select: { id: true }
        });
        if (retry) {
          resolvedMap.set(entry.cleanUrl, retry.id);
          continue;
        }
      }
      throw err;
    }
  }

  return resolvedMap;
}

function assertUniqueItineraryDays(itineraryDays) {
  if (!Array.isArray(itineraryDays)) return;
  const seen = new Set();
  for (const d of itineraryDays) {
    if (seen.has(d.dayNumber)) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Duplicate itinerary day number (${d.dayNumber}). Each itinerary day must have a unique Day #.`
      );
    }
    seen.add(d.dayNumber);
  }
}

async function resolveGalleryRows(galleries, mediaMap) {
  if (!Array.isArray(galleries) || galleries.length === 0) return [];
  const explicitIds = Array.from(new Set(galleries.map((g) => g.mediaId).filter(Boolean)));
  let validExplicitIds = new Set();
  if (explicitIds.length > 0) {
    const found = await prisma.mediaAsset.findMany({
      where: { id: { in: explicitIds } },
      select: { id: true }
    });
    validExplicitIds = new Set(found.map((m) => m.id));
  }

  const rows = [];
  for (let idx = 0; idx < galleries.length; idx++) {
    const g = galleries[idx];
    const ref = normalizeMediaRef(g.imageUrl);
    const resolvedId =
      (g.mediaId && validExplicitIds.has(g.mediaId) ? g.mediaId : null) ||
      (ref ? mediaMap.get(ref.cleanUrl) : null);
    if (resolvedId) {
      rows.push({
        mediaId: resolvedId,
        slot: g.slot || 'GALLERY',
        sortOrder: g.sortOrder ?? idx,
        caption: g.caption || g.altText || null
      });
    }
  }
  return rows;
}

let baselineCategoriesEnsured = false;
async function ensureBaselineCategories() {
  if (baselineCategoriesEnsured) return;
  const { BASELINE_PACKAGE_CATEGORIES } = require('../services/packageCatalogSync');
  const existing = await prisma.packageCategory.findMany({ select: { slug: true } });
  const existingSlugs = new Set(existing.map((c) => c.slug));
  const missing = BASELINE_PACKAGE_CATEGORIES.filter((c) => !existingSlugs.has(c.slug));
  if (missing.length > 0) {
    await prisma.packageCategory.createMany({
      data: missing.map((c) => ({ slug: c.slug, name: c.name, sortOrder: c.sortOrder })),
      skipDuplicates: true
    });
  }
  baselineCategoriesEnsured = true;
}

router.get(
  '/options',
  requirePermission('packages:read'),
  asyncHandler(async (_req, res) => {
    await ensureBaselineCategories();
    const { resolveCategoryListingMeta } = require('../services/packageCatalogSync');
    const [destinations, rawCategories, allPackages] = await Promise.all([
      prisma.destination.findMany({ orderBy: { displayOrder: 'asc' }, select: { id: true, name: true, slug: true } }),
      prisma.packageCategory.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true, slug: true } }),
      prisma.package.findMany({
        orderBy: { title: 'asc' },
        select: {
          id: true,
          title: true,
          slug: true,
          type: true,
          status: true,
          durationDays: true,
          startingPriceUsd: true,
          heroSummary: true,
          destination: { select: { id: true, name: true } },
          galleries: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
            include: { media: { select: { legacyLocalPath: true, secureUrl: true } } }
          }
        }
      })
    ]);
    const categories = rawCategories.map((c) => {
      const meta = resolveCategoryListingMeta(c);
      return {
        ...c,
        listingPage: meta ? meta.listingPage : 'trekking',
        filterCategory: meta ? meta.filterCategory : null
      };
    });
    return sendSuccess(res, { destinations, categories, packages: allPackages });
  })
);

router.get(
  '/',
  requirePermission('packages:read'),
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.type) where.type = req.query.type;
    if (req.query.status) where.status = req.query.status;
    if (req.query.destinationId) where.destinationId = req.query.destinationId;
    if (req.query.q) {
      where.OR = [
        { title: { contains: req.query.q, mode: 'insensitive' } },
        { slug: { contains: req.query.q, mode: 'insensitive' } },
        { trekKey: { contains: req.query.q, mode: 'insensitive' } }
      ];
    }

    const skip = (req.query.page - 1) * req.query.limit;
    const [packages, total] = await Promise.all([
      prisma.package.findMany({
        where,
        skip,
        take: req.query.limit,
        orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          slug: true,
          trekKey: true,
          type: true,
          title: true,
          durationDays: true,
          maxAltitudeM: true,
          difficulty: true,
          startingPriceUsd: true,
          status: true,
          isFeatured: true,
          updatedAt: true,
          destination: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          _count: { select: { itineraryDays: true, faqs: true, reviews: true } }
        }
      }),
      prisma.package.count({ where })
    ]);

    return sendSuccess(
      res,
      { packages },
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
  requirePermission('packages:read'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const pkg = await prisma.package.findUnique({
      where: { id: req.params.id },
      include: {
        destination: true,
        category: true,
        seo: true,
        routeMapMedia: true,
        itineraryDays: { orderBy: { dayNumber: 'asc' }, include: { media: true } },
        galleries: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
        faqs: { orderBy: { sortOrder: 'asc' } },
        recommendations: {
          orderBy: { sortOrder: 'asc' },
          include: {
            recommendedPackage: {
              select: {
                id: true,
                slug: true,
                title: true,
                type: true,
                status: true,
                durationDays: true,
                heroSummary: true,
                destination: { select: { id: true, name: true } },
                galleries: {
                  orderBy: { sortOrder: 'asc' },
                  take: 1,
                  include: { media: { select: { legacyLocalPath: true, secureUrl: true } } }
                }
              }
            }
          }
        }
      }
    });

    if (!pkg) {
      return next(new AppError(404, 'PACKAGE_NOT_FOUND', 'Package not found.'));
    }

    if (!pkg.overviewHtml || !String(pkg.overviewHtml).trim()) {
      const folder = pkg.type === 'TOUR' ? 'tour' : 'trek';
      const candidatePaths = [
        path.join(ROOT_DIR, folder, pkg.slug, 'index.html'),
        path.join(ROOT_DIR, folder === 'tour' ? 'trek' : 'tour', pkg.slug, 'index.html')
      ];
      for (const filePath of candidatePaths) {
        if (!fs.existsSync(filePath)) continue;
        try {
          const raw = fs.readFileSync(filePath, 'utf8');
          if (/<meta\s+http-equiv=["']refresh["']/i.test(raw)) continue;
          const cheerio = require('cheerio');
          const extracted = extractOverview(cheerio.load(raw));
          if (extracted && extracted.overviewHtml) {
            pkg.overviewHtml = extracted.overviewHtml;
            break;
          }
        } catch (_err) {
          // ignore read error
        }
      }
    }

    return sendSuccess(res, { package: pkg });
  })
);

/**
 * Resolve route map URL + gallery image URLs in batch before opening the DB transaction,
 * then replace child relations cleanly inside a single fast transaction.
 */
async function preparePackageMedia({ title, routeMapUrl, routeMapMediaId, galleries }) {
  const mediaInputs = [];
  if (routeMapUrl && !routeMapMediaId) {
    mediaInputs.push({ rawUrl: routeMapUrl, altText: `${title} Route Map` });
  }
  if (Array.isArray(galleries)) {
    for (const g of galleries) {
      if (!g.mediaId && g.imageUrl) {
        mediaInputs.push({ rawUrl: g.imageUrl, altText: g.altText || g.caption || title });
      }
    }
  }

  const mediaMap = await resolveMediaBatch(mediaInputs);
  let resolvedRouteMapMediaId = routeMapMediaId;
  if (routeMapUrl !== undefined && !routeMapMediaId) {
    const mapRef = normalizeMediaRef(routeMapUrl);
    resolvedRouteMapMediaId = mapRef ? (mediaMap.get(mapRef.cleanUrl) || null) : null;
  }

  const galleryRows = Array.isArray(galleries)
    ? await resolveGalleryRows(galleries, mediaMap)
    : null;

  return { resolvedRouteMapMediaId, galleryRows };
}

async function syncPackageRelations(tx, pkgId, { itineraryDays, faqs, galleryRows, recommendedPackageIds, replaceExisting }) {
  if (Array.isArray(itineraryDays)) {
    if (replaceExisting) {
      await tx.packageItineraryDay.deleteMany({ where: { packageId: pkgId } });
    }
    if (itineraryDays.length > 0) {
      const explicitMediaIds = Array.from(new Set(itineraryDays.map((d) => d.mediaId).filter(Boolean)));
      let validMediaIds = new Set();
      if (explicitMediaIds.length > 0) {
        const foundMedia = await tx.mediaAsset.findMany({
          where: { id: { in: explicitMediaIds } },
          select: { id: true }
        });
        validMediaIds = new Set(foundMedia.map((m) => m.id));
      }
      await tx.packageItineraryDay.createMany({
        data: itineraryDays.map((d) => ({
          ...d,
          mediaId: d.mediaId && validMediaIds.has(d.mediaId) ? d.mediaId : null,
          descriptionHtml: d.descriptionHtml ? sanitizeRichHtml(d.descriptionHtml) : null,
          packageId: pkgId
        }))
      });
    }
  }

  if (Array.isArray(faqs)) {
    if (replaceExisting) {
      await tx.packageFaq.deleteMany({ where: { packageId: pkgId } });
    }
    if (faqs.length > 0) {
      await tx.packageFaq.createMany({
        data: faqs.map((f, idx) => ({
          ...f,
          answerHtml: sanitizeRichHtml(f.answerHtml),
          sortOrder: f.sortOrder ?? idx,
          packageId: pkgId
        }))
      });
    }
  }

  if (Array.isArray(galleryRows)) {
    if (replaceExisting) {
      await tx.packageGallery.deleteMany({ where: { packageId: pkgId } });
    }
    if (galleryRows.length > 0) {
      await tx.packageGallery.createMany({
        data: galleryRows.map((row) => ({ ...row, packageId: pkgId }))
      });
    }
  }

  if (Array.isArray(recommendedPackageIds)) {
    if (replaceExisting) {
      await tx.packageRecommendation.deleteMany({ where: { packageId: pkgId } });
    }
    const candidateIds = recommendedPackageIds.filter((rid) => rid !== pkgId).slice(0, 4);
    if (candidateIds.length > 0) {
      const existingTargets = await tx.package.findMany({
        where: { id: { in: candidateIds } },
        select: { id: true }
      });
      const validIds = new Set(existingTargets.map((p) => p.id));
      const rows = candidateIds
        .filter((rid) => validIds.has(rid))
        .map((rid, idx) => ({
          packageId: pkgId,
          recommendedPackageId: rid,
          sortOrder: idx
        }));
      if (rows.length > 0) {
        await tx.packageRecommendation.createMany({ data: rows, skipDuplicates: true });
      }
    }
  }
}

router.post(
  '/',
  requireCsrf,
  requirePermission('packages:write'),
  validate({ body: packagePayloadSchema }),
  asyncHandler(async (req, res, next) => {
    const { seo, itineraryDays, faqs, galleries, recommendedPackageIds, routeMapUrl, ...fields } = req.body;
    if (fields.status === 'PUBLISHED' && !req.currentUser.hasPermission('packages:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: packages:publish'));
    }
    assertUniqueItineraryDays(itineraryDays);
    if (fields.overviewHtml) fields.overviewHtml = sanitizeRichHtml(fields.overviewHtml);

    const { resolvedRouteMapMediaId, galleryRows } = await preparePackageMedia({
      title: fields.title,
      routeMapUrl,
      routeMapMediaId: fields.routeMapMediaId,
      galleries
    });
    if (routeMapUrl !== undefined && !fields.routeMapMediaId) {
      fields.routeMapMediaId = resolvedRouteMapMediaId;
    }

    const created = await prisma.$transaction(async (tx) => {
      let seoId = null;
      if (seo && seo.metaTitle) {
        const seoRow = await tx.seoMeta.create({
          data: {
            entityType: 'Package',
            metaTitle: seo.metaTitle,
            metaDescription: seo.metaDescription || null,
            canonicalUrl: seo.canonicalUrl || null,
            keywords: seo.keywords || null,
            schemaType: 'TouristTrip'
          }
        });
        seoId = seoRow.id;
      }

      const pkg = await tx.package.create({
        data: {
          ...fields,
          seoId,
          publishedAt: fields.status === 'PUBLISHED' ? new Date() : null
        }
      });

      await syncPackageRelations(tx, pkg.id, {
        itineraryDays,
        faqs,
        galleryRows,
        recommendedPackageIds,
        replaceExisting: false
      });

      return pkg;
    }, TX_OPTIONS);

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'Package',
      entityId: created.id,
      summary: `Created package ${created.title} (${created.slug})`,
      req
    });

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    let listingPage = null;
    if (created.status === 'PUBLISHED' && req.currentUser.hasPermission('packages:publish')) {
      try {
        const { publishPackageToStatic, rebuildSitemapXml } = require('../services/publishService');
        const pub = await publishPackageToStatic(created.id);
        publishedRoute = pub.route;
        listingPage = pub.listingPage || null;
        staticSynced = pub.staticSynced !== false;
        if (staticSynced) {
          await rebuildSitemapXml().catch(() => {});
        }
      } catch (err) {
        publishWarning = err.message;
      }
    }

    return sendSuccess(res, { package: created, publishedRoute, listingPage, publishWarning, staticSynced }, 201);
  })
);

router.patch(
  '/:id',
  requireCsrf,
  requirePermission('packages:write'),
  validate({ params: idParamSchema, body: updatePackageSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.package.findUnique({
      where: { id: req.params.id },
      include: { category: true, destination: true }
    });
    if (!existing) {
      return next(new AppError(404, 'PACKAGE_NOT_FOUND', 'Package not found.'));
    }

    if (req.body.status === 'PUBLISHED' && !req.currentUser.hasPermission('packages:publish')) {
      return next(new AppError(403, 'FORBIDDEN', 'Missing required permission: packages:publish'));
    }

    const { seo, itineraryDays, faqs, galleries, recommendedPackageIds, routeMapUrl, ...fields } = req.body;
    assertUniqueItineraryDays(itineraryDays);
    if (fields.overviewHtml !== undefined && fields.overviewHtml !== null) {
      fields.overviewHtml = sanitizeRichHtml(fields.overviewHtml);
    }

    const { resolvedRouteMapMediaId, galleryRows } = await preparePackageMedia({
      title: fields.title || existing.title,
      routeMapUrl,
      routeMapMediaId: fields.routeMapMediaId,
      galleries
    });
    if (routeMapUrl !== undefined && !fields.routeMapMediaId) {
      fields.routeMapMediaId = resolvedRouteMapMediaId;
    }

    const updated = await prisma.$transaction(async (tx) => {
      let seoId = existing.seoId;
      if (seo) {
        if (seoId) {
          await tx.seoMeta.update({
            where: { id: seoId },
            data: {
              ...(seo.metaTitle !== undefined ? { metaTitle: seo.metaTitle } : {}),
              ...(seo.metaDescription !== undefined ? { metaDescription: seo.metaDescription } : {}),
              ...(seo.canonicalUrl !== undefined ? { canonicalUrl: seo.canonicalUrl } : {}),
              ...(seo.keywords !== undefined ? { keywords: seo.keywords } : {})
            }
          });
        } else if (seo.metaTitle) {
          const createdSeo = await tx.seoMeta.create({
            data: {
              entityType: 'Package',
              metaTitle: seo.metaTitle,
              metaDescription: seo.metaDescription || null,
              canonicalUrl: seo.canonicalUrl || null,
              keywords: seo.keywords || null,
              schemaType: 'TouristTrip'
            }
          });
          seoId = createdSeo.id;
        }
      }

      const pkg = await tx.package.update({
        where: { id: existing.id },
        data: {
          ...fields,
          seoId,
          ...(fields.status === 'PUBLISHED' && !existing.publishedAt ? { publishedAt: new Date() } : {})
        }
      });

      await syncPackageRelations(tx, pkg.id, {
        itineraryDays,
        faqs,
        galleryRows,
        recommendedPackageIds,
        replaceExisting: true
      });

      return pkg;
    }, TX_OPTIONS);

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'Package',
      entityId: updated.id,
      summary: `Updated package ${updated.title}`,
      req
    });

    const { publishPackageToStatic, rebuildSitemapXml, removeStaticDirSafe } = require('../services/publishService');
    const { resolvePackageListingPlacement, removePackageFromListingPages } = require('../services/packageCatalogSync');

    let publishedRoute = null;
    let publishWarning = null;
    let staticSynced = false;
    let listingPage = null;
    if (updated.status === 'PUBLISHED' && req.currentUser.hasPermission('packages:publish')) {
      try {
        if (existing.slug !== updated.slug || existing.type !== updated.type) {
          const oldFolder = existing.type === 'TOUR' ? 'tour' : 'trek';
          removeStaticDirSafe(path.join(ROOT_DIR, oldFolder, existing.slug));
        }

        const prevPlacement = resolvePackageListingPlacement(existing);
        const listingCardChanged =
          existing.status !== updated.status ||
          existing.slug !== updated.slug ||
          existing.type !== updated.type ||
          existing.title !== updated.title ||
          existing.durationDays !== updated.durationDays ||
          Number(existing.startingPriceUsd) !== Number(updated.startingPriceUsd) ||
          existing.maxAltitudeM !== updated.maxAltitudeM ||
          existing.difficulty !== updated.difficulty ||
          existing.destinationId !== updated.destinationId ||
          existing.categoryId !== updated.categoryId ||
          existing.heroSummary !== updated.heroSummary ||
          Array.isArray(galleries);

        const pub = await publishPackageToStatic(updated.id, {
          previousSlug: existing.slug !== updated.slug ? existing.slug : null,
          previousListingPage: existing.status === 'PUBLISHED' ? prevPlacement.listingPage : null,
          skipListingSync: existing.status === 'PUBLISHED' && !listingCardChanged,
          listingPageHint: prevPlacement.listingPage
        });
        publishedRoute = pub.route;
        listingPage = pub.listingPage || null;
        staticSynced = pub.staticSynced !== false;
        const sitemapRelevantChanged =
          existing.slug !== updated.slug ||
          existing.type !== updated.type ||
          existing.status !== updated.status;
        if (staticSynced && sitemapRelevantChanged) {
          await rebuildSitemapXml().catch(() => {});
        }
      } catch (err) {
        publishWarning = err.message;
      }
    } else if (existing.status === 'PUBLISHED' && updated.status !== 'PUBLISHED') {
      removePackageFromListingPages(existing.slug);
      if (updated.slug !== existing.slug) {
        removePackageFromListingPages(updated.slug);
      }
      await rebuildSitemapXml().catch(() => {});
    }

    return sendSuccess(res, { package: updated, publishedRoute, listingPage, publishWarning, staticSynced });
  })
);

router.post(
  '/:id/publish',
  requireCsrf,
  requirePermission('packages:publish'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.package.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'PACKAGE_NOT_FOUND', 'Package not found.'));
    }

    const nextStatus = existing.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const updated = await prisma.package.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        publishedAt: nextStatus === 'PUBLISHED' ? new Date() : existing.publishedAt
      }
    });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: nextStatus === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH',
      entityType: 'Package',
      entityId: updated.id,
      summary: `${nextStatus === 'PUBLISHED' ? 'Published' : 'Unpublished'} package ${updated.title}`,
      req
    });

    const { publishPackageToStatic, rebuildSitemapXml } = require('../services/publishService');
    const { removePackageFromListingPages } = require('../services/packageCatalogSync');

    let publishedRoute = null;
    let staticSynced = false;
    let listingPage = null;
    if (nextStatus === 'PUBLISHED') {
      const pub = await publishPackageToStatic(updated.id).catch(() => null);
      if (pub) {
        publishedRoute = pub.route;
        listingPage = pub.listingPage || null;
        staticSynced = pub.staticSynced !== false;
      }
      if (staticSynced) {
        await rebuildSitemapXml().catch(() => {});
      }
    } else {
      const rem = removePackageFromListingPages(updated.slug);
      if (rem.removedFiles > 0) {
        await rebuildSitemapXml().catch(() => {});
      }
    }

    return sendSuccess(res, { package: updated, publishedRoute, listingPage, staticSynced });
  })
);

router.delete(
  '/:id',
  requireCsrf,
  requirePermission('packages:delete'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.package.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'PACKAGE_NOT_FOUND', 'Package not found.'));
    }

    await prisma.package.delete({ where: { id: existing.id } });

    const { rebuildSitemapXml, removeStaticDirSafe } = require('../services/publishService');
    const { removePackageFromListingPages } = require('../services/packageCatalogSync');

    const folder = existing.type === 'TOUR' ? 'tour' : 'trek';
    const targetDir = path.join(ROOT_DIR, folder, existing.slug);
    const removedDir = removeStaticDirSafe(targetDir);
    const removedCards = removePackageFromListingPages(existing.slug);
    if (removedDir || removedCards.removedFiles > 0) {
      await rebuildSitemapXml().catch(() => {});
    }

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'Package',
      entityId: existing.id,
      summary: `Deleted package ${existing.title} (${existing.slug})`,
      req
    });

    return sendSuccess(res, { deletedId: existing.id });
  })
);

mountSectionEndpoints(router, {
  entityType: 'Package',
  paramKey: 'id',
  paramSchema: idParamSchema,
  readPerm: 'packages:read',
  writePerm: 'packages:write',
  findEntity: async (id) => {
    const pkg = await prisma.package.findUnique({ where: { id } });
    if (!pkg) return null;
    const tJson = pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson) ? pkg.tagsJson : {};
    return {
      id: pkg.id,
      slug: pkg.slug,
      title: pkg.title,
      pkgType: pkg.type,
      rawJson: tJson,
      sectionOverrides: tJson.sectionOverrides && typeof tJson.sectionOverrides === 'object' ? tJson.sectionOverrides : {}
    };
  },
  saveOverrides: async (entity, nextOverrides) => {
    await prisma.package.update({
      where: { id: entity.id },
      data: {
        tagsJson: {
          ...entity.rawJson,
          sectionOverrides: nextOverrides
        }
      }
    });
  }
});

module.exports = router;
