'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const env = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');
const {
  isCloudinaryConfigured,
  createSignedUploadParams,
  deleteCloudinaryAsset
} = require('../services/cloudinaryService');

const router = express.Router();
router.use(requireAuth);

const ROOT_DIR = path.resolve(__dirname, '../../..');
const ALLOWED_LOCAL_EXTS = {
  '.webp': 'IMAGE',
  '.jpg': 'IMAGE',
  '.jpeg': 'IMAGE',
  '.png': 'IMAGE',
  '.gif': 'IMAGE',
  '.svg': 'IMAGE',
  '.avif': 'IMAGE',
  '.mp4': 'VIDEO',
  '.webm': 'VIDEO',
  '.mov': 'VIDEO'
};

const MEDIA_USAGE_COUNT_SELECT = {
  packageGalleries: true,
  packageRouteMaps: true,
  packageDayMedia: true,
  destinationHeroes: true,
  blogHeroes: true,
  authorAvatars: true,
  teamAvatars: true,
  reviewAuthorAvatars: true,
  reviewThumbnails: true,
  seoOgImages: true
};

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const listMediaQuerySchema = z.object({
  folder: z.string().trim().max(120).optional(),
  resourceType: z.enum(['IMAGE', 'VIDEO']).optional(),
  q: z.string().trim().max(150).optional(),
  sort: z.enum(['newest', 'oldest', 'largest', 'name_asc', 'name_desc']).optional().default('newest'),
  unusedOnly: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(30)
});

const signatureSchema = z.object({
  folder: z.string().trim().max(120).optional().default('nut-cms/general'),
  resourceType: z.enum(['image', 'video']).optional().default('image'),
  publicId: z.string().trim().max(200).optional()
});

const registerMediaSchema = z.object({
  cloudinaryPublicId: z.string().trim().min(2).max(255),
  resourceType: z.enum(['IMAGE', 'VIDEO']).optional().default('IMAGE'),
  secureUrl: z.string().trim().min(5).max(1000),
  legacyLocalPath: z.string().trim().max(255).optional().nullable(),
  format: z.string().trim().max(32).optional().nullable(),
  width: z.number().int().nonnegative().optional().nullable(),
  height: z.number().int().nonnegative().optional().nullable(),
  bytes: z.number().int().nonnegative().optional().nullable(),
  folder: z.string().trim().max(120).optional().default('general'),
  title: z.string().trim().max(200).optional().nullable(),
  altText: z.string().trim().max(255).optional().nullable(),
  caption: z.string().trim().max(2000).optional().nullable(),
  tagsJson: z.array(z.string().trim().max(50)).optional().nullable()
});

const localUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  dataBase64: z.string().min(4).max(15_000_000),
  folder: z.string().trim().max(120).optional().default('images/uploads'),
  title: z.string().trim().max(200).optional().nullable(),
  altText: z.string().trim().max(255).optional().nullable(),
  caption: z.string().trim().max(2000).optional().nullable(),
  width: z.number().int().nonnegative().optional().nullable(),
  height: z.number().int().nonnegative().optional().nullable(),
  tagsJson: z.array(z.string().trim().max(50)).optional().nullable()
});

const updateMediaSchema = z.object({
  folder: z.string().trim().min(1).max(120).optional(),
  title: z.string().trim().max(200).optional().nullable(),
  altText: z.string().trim().max(255).optional().nullable(),
  caption: z.string().trim().max(2000).optional().nullable(),
  tagsJson: z.array(z.string().trim().max(50)).optional().nullable(),
  secureUrl: z.string().trim().min(5).max(1000).optional(),
  cloudinaryPublicId: z.string().trim().min(2).max(255).optional(),
  format: z.string().trim().max(32).optional().nullable(),
  width: z.number().int().nonnegative().optional().nullable(),
  height: z.number().int().nonnegative().optional().nullable(),
  bytes: z.number().int().nonnegative().optional().nullable()
});

const bulkIdsSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100)
});

const bulkMoveSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100),
  folder: z.string().trim().min(1).max(120)
});

function sanitizeLocalSubfolder(rawFolder, resourceType) {
  const defaultBase = resourceType === 'VIDEO' ? 'video/uploads' : 'images/uploads';
  const cleaned = String(rawFolder || '')
    .replace(/\\/g, '/')
    .replace(/\.\./g, '')
    .replace(/[^a-zA-Z0-9/_-]/g, '-')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/+/g, '/');

  if (!cleaned) return defaultBase;
  if (cleaned === 'images' || cleaned.startsWith('images/')) return cleaned;
  if (cleaned === 'video' || cleaned.startsWith('video/')) return cleaned;
  return `${resourceType === 'VIDEO' ? 'video' : 'images'}/${cleaned}`;
}

function buildUnusedWhere() {
  return {
    packageGalleries: { none: {} },
    packageRouteMaps: { none: {} },
    packageDayMedia: { none: {} },
    destinationHeroes: { none: {} },
    blogHeroes: { none: {} },
    authorAvatars: { none: {} },
    teamAvatars: { none: {} },
    reviewAuthorAvatars: { none: {} },
    reviewThumbnails: { none: {} },
    seoOgImages: { none: {} }
  };
}

const MEDIA_STATUS_TTL_MS = 15 * 1000;
let cachedMediaStatus = null;
let mediaStatusExpiresAt = 0;

function invalidateMediaStatusCache() {
  cachedMediaStatus = null;
  mediaStatusExpiresAt = 0;
}

router.get(
  '/status',
  requirePermission('media:read'),
  asyncHandler(async (_req, res) => {
    const now = Date.now();
    if (!env.isTest && cachedMediaStatus && now < mediaStatusExpiresAt) {
      return sendSuccess(res, cachedMediaStatus);
    }

    const [folders, summaryRows] = await Promise.all([
      prisma.mediaAsset.groupBy({
        by: ['folder'],
        _count: { _all: true },
        orderBy: { folder: 'asc' }
      }),
      prisma.$queryRaw`
        WITH used_ids AS (
          SELECT "mediaId" AS id FROM package_galleries WHERE "mediaId" IS NOT NULL
          UNION SELECT "routeMapMediaId" FROM packages WHERE "routeMapMediaId" IS NOT NULL
          UNION SELECT "mediaId" FROM package_itinerary_days WHERE "mediaId" IS NOT NULL
          UNION SELECT "heroMediaId" FROM destinations WHERE "heroMediaId" IS NOT NULL
          UNION SELECT "heroMediaId" FROM blog_posts WHERE "heroMediaId" IS NOT NULL
          UNION SELECT "avatarMediaId" FROM author_profiles WHERE "avatarMediaId" IS NOT NULL
          UNION SELECT "avatarMediaId" FROM team_members WHERE "avatarMediaId" IS NOT NULL
          UNION SELECT "authorAvatarMediaId" FROM reviews WHERE "authorAvatarMediaId" IS NOT NULL
          UNION SELECT "thumbnailMediaId" FROM reviews WHERE "thumbnailMediaId" IS NOT NULL
          UNION SELECT "ogImageMediaId" FROM seo_meta WHERE "ogImageMediaId" IS NOT NULL
        )
        SELECT
          COUNT(*)::int AS "totalAssets",
          COUNT(*) FILTER (WHERE m."resourceType" = 'IMAGE')::int AS "imageCount",
          COUNT(*) FILTER (WHERE m."resourceType" = 'VIDEO')::int AS "videoCount",
          COALESCE(SUM(m.bytes), 0)::bigint AS "totalBytes",
          COUNT(*) FILTER (WHERE u.id IS NULL)::int AS "unusedCount"
        FROM media_assets m
        LEFT JOIN used_ids u ON u.id = m.id
      `
    ]);

    const s = summaryRows[0] || {};
    const totalAssets = Number(s.totalAssets || 0);
    const unusedCount = Number(s.unusedCount || 0);
    const payload = {
      cloudinaryConfigured: isCloudinaryConfigured(),
      folders: folders.map((f) => ({ folder: f.folder, count: f._count._all })),
      summary: {
        totalAssets,
        imageCount: Number(s.imageCount || 0),
        videoCount: Number(s.videoCount || 0),
        totalBytes: Number(s.totalBytes || 0),
        unusedCount,
        referencedCount: Math.max(0, totalAssets - unusedCount)
      }
    };
    cachedMediaStatus = payload;
    mediaStatusExpiresAt = now + MEDIA_STATUS_TTL_MS;
    return sendSuccess(res, payload);
  })
);

router.get(
  '/',
  requirePermission('media:read'),
  validate({ query: listMediaQuerySchema }),
  asyncHandler(async (req, res) => {
    const andClauses = [];
    if (req.query.folder) andClauses.push({ folder: req.query.folder });
    if (req.query.resourceType) andClauses.push({ resourceType: req.query.resourceType });
    if (req.query.unusedOnly === 'true') andClauses.push(buildUnusedWhere());
    if (req.query.q) {
      andClauses.push({
        OR: [
          { title: { contains: req.query.q, mode: 'insensitive' } },
          { altText: { contains: req.query.q, mode: 'insensitive' } },
          { caption: { contains: req.query.q, mode: 'insensitive' } },
          { folder: { contains: req.query.q, mode: 'insensitive' } },
          { cloudinaryPublicId: { contains: req.query.q, mode: 'insensitive' } },
          { legacyLocalPath: { contains: req.query.q, mode: 'insensitive' } }
        ]
      });
    }

    const where = andClauses.length > 0 ? { AND: andClauses } : {};
    const orderByMap = {
      newest: [{ createdAt: 'desc' }, { id: 'desc' }],
      oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
      largest: [{ bytes: 'desc' }, { id: 'desc' }],
      name_asc: [{ title: 'asc' }, { id: 'asc' }],
      name_desc: [{ title: 'desc' }, { id: 'desc' }]
    };

    const skip = (req.query.page - 1) * req.query.limit;
    const [assets, total] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        skip,
        take: req.query.limit,
        orderBy: orderByMap[req.query.sort] || orderByMap.newest,
        include: {
          uploadedBy: { select: { id: true, fullName: true } },
          _count: { select: MEDIA_USAGE_COUNT_SELECT }
        }
      }),
      prisma.mediaAsset.count({ where })
    ]);

    const enrichedAssets = assets.map((asset) => {
      const usageCount = Object.values(asset._count || {}).reduce((sum, n) => sum + n, 0);
      return { ...asset, usageCount };
    });

    return sendSuccess(
      res,
      { assets: enrichedAssets },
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
  requirePermission('media:read'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id: req.params.id },
      include: {
        uploadedBy: { select: { id: true, fullName: true } },
        packageGalleries: { select: { package: { select: { id: true, title: true, slug: true } } }, take: 10 },
        packageRouteMaps: { select: { id: true, title: true, slug: true }, take: 10 },
        destinationHeroes: { select: { id: true, name: true, slug: true }, take: 10 },
        blogHeroes: { select: { id: true, title: true, slug: true }, take: 10 },
        teamAvatars: { select: { id: true, name: true }, take: 10 },
        _count: { select: MEDIA_USAGE_COUNT_SELECT }
      }
    });

    if (!asset) {
      return next(new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.'));
    }

    const usageCount = Object.values(asset._count || {}).reduce((sum, n) => sum + n, 0);
    return sendSuccess(res, { asset: { ...asset, usageCount } });
  })
);

router.post(
  '/signature',
  requireCsrf,
  requirePermission('media:write'),
  validate({ body: signatureSchema }),
  asyncHandler(async (req, res, next) => {
    const signed = createSignedUploadParams(req.body);
    if (!signed) {
      return next(
        new AppError(
          503,
          'CLOUDINARY_NOT_CONFIGURED',
          'Cloudinary credentials are not configured in .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
        )
      );
    }
    return sendSuccess(res, signed);
  })
);

router.post(
  '/upload-local',
  requireCsrf,
  requirePermission('media:write'),
  validate({ body: localUploadSchema }),
  asyncHandler(async (req, res, next) => {
    const rawName = path.basename(req.body.filename);
    const ext = path.extname(rawName).toLowerCase();
    const resourceType = ALLOWED_LOCAL_EXTS[ext];
    if (!resourceType) {
      return next(
        new AppError(
          400,
          'UNSUPPORTED_FILE_TYPE',
          `Unsupported file format "${ext || 'unknown'}". Allowed formats: WebP, JPG, PNG, GIF, SVG, AVIF, MP4, WebM, MOV.`
        )
      );
    }

    const base64Body = String(req.body.dataBase64).replace(/^data:[^;]+;base64,/i, '');
    const buffer = Buffer.from(base64Body, 'base64');
    if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
      return next(new AppError(400, 'INVALID_FILE_SIZE', 'Uploaded file must be between 1 byte and 10 MB.'));
    }

    const safeSubfolder = sanitizeLocalSubfolder(req.body.folder, resourceType);
    const targetDir = path.resolve(ROOT_DIR, safeSubfolder);
    if (!targetDir.startsWith(ROOT_DIR)) {
      return next(new AppError(400, 'INVALID_FOLDER', 'Invalid destination folder path.'));
    }

    const stem = path
      .basename(rawName, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'asset';
    let finalName = `${stem}${ext}`;
    if (fs.existsSync(path.join(targetDir, finalName))) {
      finalName = `${stem}-${Date.now()}${ext}`;
    }

    const targetFile = path.join(targetDir, finalName);
    const relPath = `${safeSubfolder}/${finalName}`.replace(/\\/g, '/');

    try {
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(targetFile, buffer);
    } catch (fsErr) {
      if (fsErr && (fsErr.code === 'EROFS' || fsErr.code === 'EACCES' || fsErr.code === 'EPERM' || fsErr.code === 'ENOENT')) {
        return next(
          new AppError(
            503,
            'READONLY_FILESYSTEM',
            'This hosting environment has a read-only filesystem. Configure Cloudinary credentials for cloud uploads.'
          )
        );
      }
      throw fsErr;
    }

    const asset = await prisma.mediaAsset.create({
      data: {
        cloudinaryPublicId: `local:${relPath}`,
        resourceType,
        secureUrl: `/${relPath}`,
        legacyLocalPath: relPath,
        format: ext.replace(/^\./, ''),
        width: req.body.width ?? null,
        height: req.body.height ?? null,
        bytes: buffer.length,
        folder: safeSubfolder,
        title: req.body.title || finalName,
        altText: req.body.altText || stem.replace(/[-_]+/g, ' '),
        caption: req.body.caption || null,
        tagsJson: req.body.tagsJson || undefined,
        uploadedById: req.currentUser.id
      },
      include: {
        _count: { select: MEDIA_USAGE_COUNT_SELECT }
      }
    });

    invalidateMediaStatusCache();

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'MediaAsset',
      entityId: asset.id,
      summary: `Uploaded local media asset /${relPath}`,
      req
    });

    return sendSuccess(res, { asset: { ...asset, usageCount: 0 } }, 201);
  })
);

router.post(
  '/',
  requireCsrf,
  requirePermission('media:write'),
  validate({ body: registerMediaSchema }),
  asyncHandler(async (req, res) => {
    const asset = await prisma.mediaAsset.create({
      data: {
        cloudinaryPublicId: req.body.cloudinaryPublicId,
        resourceType: req.body.resourceType,
        secureUrl: req.body.secureUrl,
        legacyLocalPath: req.body.legacyLocalPath || null,
        format: req.body.format || null,
        width: req.body.width ?? null,
        height: req.body.height ?? null,
        bytes: req.body.bytes ?? null,
        folder: req.body.folder,
        title: req.body.title || req.body.cloudinaryPublicId.split('/').pop(),
        altText: req.body.altText || null,
        caption: req.body.caption || null,
        tagsJson: req.body.tagsJson || undefined,
        uploadedById: req.currentUser.id
      }
    });

    invalidateMediaStatusCache();

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'CREATE',
      entityType: 'MediaAsset',
      entityId: asset.id,
      summary: `Registered media asset ${asset.cloudinaryPublicId}`,
      req
    });

    return sendSuccess(res, { asset: { ...asset, usageCount: 0 } }, 201);
  })
);

router.patch(
  '/bulk-move',
  requireCsrf,
  requirePermission('media:write'),
  validate({ body: bulkMoveSchema }),
  asyncHandler(async (req, res) => {
    const cleanFolder = req.body.folder.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const result = await prisma.mediaAsset.updateMany({
      where: { id: { in: req.body.ids } },
      data: { folder: cleanFolder }
    });
    invalidateMediaStatusCache();

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'BULK_UPDATE',
      entityType: 'MediaAsset',
      entityId: null,
      summary: `Moved ${result.count} media asset(s) to folder "${cleanFolder}"`,
      req
    });

    return sendSuccess(res, { updatedCount: result.count, folder: cleanFolder });
  })
);

router.post(
  '/bulk-delete',
  requireCsrf,
  requirePermission('media:delete'),
  validate({ body: bulkIdsSchema }),
  asyncHandler(async (req, res) => {
    const candidates = await prisma.mediaAsset.findMany({
      where: { id: { in: req.body.ids } },
      include: { _count: { select: MEDIA_USAGE_COUNT_SELECT } }
    });

    const deletedIds = [];
    const skippedReferenced = [];

    for (const asset of candidates) {
      const totalRefs = Object.values(asset._count || {}).reduce((sum, n) => sum + n, 0);
      if (totalRefs > 0) {
        skippedReferenced.push({ id: asset.id, title: asset.title || asset.cloudinaryPublicId, usageCount: totalRefs });
        continue;
      }
      await deleteCloudinaryAsset(asset.cloudinaryPublicId, asset.resourceType).catch((err) => {
        console.warn('[Cloudinary] Delete notice:', err.message);
      });
      await prisma.mediaAsset.delete({ where: { id: asset.id } });
      deletedIds.push(asset.id);
    }

    if (deletedIds.length > 0) {
      invalidateMediaStatusCache();
      await recordAuditLog({
        userId: req.currentUser.id,
        action: 'BULK_DELETE',
        entityType: 'MediaAsset',
        entityId: null,
        summary: `Bulk deleted ${deletedIds.length} media asset(s)`,
        req
      });
    }

    return sendSuccess(res, { deletedIds, skippedReferenced });
  })
);

router.patch(
  '/:id',
  requireCsrf,
  requirePermission('media:write'),
  validate({ params: idParamSchema, body: updateMediaSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.mediaAsset.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.'));
    }

    const updated = await prisma.mediaAsset.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.folder !== undefined ? { folder: req.body.folder } : {}),
        ...(req.body.title !== undefined ? { title: req.body.title } : {}),
        ...(req.body.altText !== undefined ? { altText: req.body.altText } : {}),
        ...(req.body.caption !== undefined ? { caption: req.body.caption } : {}),
        ...(req.body.tagsJson !== undefined ? { tagsJson: req.body.tagsJson } : {}),
        ...(req.body.secureUrl !== undefined ? { secureUrl: req.body.secureUrl } : {}),
        ...(req.body.cloudinaryPublicId !== undefined ? { cloudinaryPublicId: req.body.cloudinaryPublicId } : {}),
        ...(req.body.format !== undefined ? { format: req.body.format } : {}),
        ...(req.body.width !== undefined ? { width: req.body.width } : {}),
        ...(req.body.height !== undefined ? { height: req.body.height } : {}),
        ...(req.body.bytes !== undefined ? { bytes: req.body.bytes } : {})
      },
      include: { _count: { select: MEDIA_USAGE_COUNT_SELECT } }
    });

    invalidateMediaStatusCache();

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'MediaAsset',
      entityId: updated.id,
      summary: `Updated media asset ${updated.cloudinaryPublicId}`,
      req
    });

    const usageCount = Object.values(updated._count || {}).reduce((sum, n) => sum + n, 0);
    return sendSuccess(res, { asset: { ...updated, usageCount } });
  })
);

router.delete(
  '/:id',
  requireCsrf,
  requirePermission('media:delete'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: MEDIA_USAGE_COUNT_SELECT }
      }
    });

    if (!asset) {
      return next(new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.'));
    }

    const totalRefs = Object.values(asset._count).reduce((sum, n) => sum + n, 0);
    if (totalRefs > 0) {
      return next(
        new AppError(
          409,
          'MEDIA_IN_USE',
          `Asset is currently referenced ${totalRefs} time(s) across content. Replace or unlink it first.`,
          asset._count
        )
      );
    }

    await deleteCloudinaryAsset(asset.cloudinaryPublicId, asset.resourceType).catch((err) => {
      console.warn('[Cloudinary] Delete notice:', err.message);
    });

    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    invalidateMediaStatusCache();

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'MediaAsset',
      entityId: asset.id,
      summary: `Deleted media asset ${asset.cloudinaryPublicId}`,
      req
    });

    return sendSuccess(res, { deletedId: asset.id });
  })
);

module.exports = router;
