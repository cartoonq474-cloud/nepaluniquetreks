'use strict';

const fs = require('fs');
const path = require('path');
const { z } = require('zod');
const env = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('./auditService');
const {
  ROOT_DIR,
  resolveEntityHtmlPath,
  resolveLiveUrl,
  extractSectionsFromHtml,
  applySectionsToHtml
} = require('./sectionCmsEngine');

const sectionPatchSchema = z.object({
  hidden: z.boolean().optional(),
  eyebrow: z.string().max(400).optional(),
  heading: z.string().max(500).optional(),
  headingAccent: z.string().max(300).optional(),
  subheading: z.string().max(4000).optional(),
  subSectionHeading: z.string().max(500).optional(),
  subHeadings: z.array(z.string().max(500)).max(50).optional(),
  quote: z.string().max(2000).optional(),
  founderBadge: z.object({
    name: z.string().max(200).optional(),
    title: z.string().max(200).optional(),
    meta: z.string().max(300).optional()
  }).optional(),
  paragraphs: z.array(z.string().max(5000)).max(100).optional(),
  lists: z.array(z.object({
    items: z.array(z.string().max(2000)).max(100)
  })).max(30).optional(),
  tables: z.array(z.object({
    headers: z.array(z.string().max(500)).max(20).optional(),
    rows: z.array(z.array(z.string().max(2000)).max(20)).max(100)
  })).max(20).optional(),
  ctas: z.array(z.object({
    text: z.string().max(200).optional(),
    href: z.string().max(500).optional(),
    inquiryTitle: z.string().max(300).optional()
  })).max(30).optional(),
  images: z.array(z.object({
    src: z.string().max(1000).optional(),
    alt: z.string().max(500).optional()
  })).max(150).optional(),
  faqs: z.array(z.object({
    question: z.string().max(1000).optional(),
    answer: z.string().max(5000).optional(),
    category: z.string().max(80).optional()
  })).max(60).optional(),
  cards: z.array(z.object({
    badge: z.string().max(200).optional(),
    subtitle: z.string().max(300).optional(),
    title: z.string().max(500).optional(),
    body: z.string().max(3000).optional(),
    meta: z.string().max(500).optional(),
    bullets: z.array(z.string().max(1000)).max(40).optional(),
    href: z.string().max(500).optional(),
    imageSrc: z.string().max(1000).optional(),
    imageAlt: z.string().max(500).optional()
  })).max(150).optional(),
  customHtml: z.string().max(150000).optional()
});

const sectionKeyParamSchema = z.object({
  sectionKey: z.string().trim().min(1).max(100).regex(/^[a-z0-9_-]+$/i)
});

function mountSectionEndpoints(router, cfg) {
  const {
    entityType,
    paramKey,
    paramSchema,
    readPerm,
    writePerm,
    findEntity,
    saveOverrides
  } = cfg;

  const fullSectionParamSchema = paramSchema.merge(sectionKeyParamSchema);

  router.get(
    `/:${paramKey}/sections`,
    requirePermission(readPerm),
    validate({ params: paramSchema }),
    asyncHandler(async (req, res, next) => {
      const entity = await findEntity(req.params[paramKey]);
      if (!entity) {
        return next(new AppError(404, 'NOT_FOUND', `${entityType} not found.`));
      }

      const filePath = resolveEntityHtmlPath(entityType, entity.slug, entity.pkgType);
      if (!filePath || !fs.existsSync(filePath)) {
        return sendSuccess(res, {
          entity: { id: entity.id, slug: entity.slug, title: entity.title, liveUrl: resolveLiveUrl(entityType, entity.slug, entity.pkgType) },
          sections: [],
          hasHtmlFile: false
        });
      }

      const rawHtml = fs.readFileSync(filePath, 'utf8');
      const sections = extractSectionsFromHtml(rawHtml, entity.sectionOverrides || {});
      return sendSuccess(res, {
        entity: {
          id: entity.id,
          slug: entity.slug,
          title: entity.title,
          liveUrl: resolveLiveUrl(entityType, entity.slug, entity.pkgType)
        },
        sections,
        hasHtmlFile: true
      });
    })
  );

  router.patch(
    `/:${paramKey}/sections/:sectionKey`,
    requireCsrf,
    requirePermission(writePerm),
    validate({ params: fullSectionParamSchema, body: sectionPatchSchema }),
    asyncHandler(async (req, res, next) => {
      const entity = await findEntity(req.params[paramKey]);
      if (!entity) {
        return next(new AppError(404, 'NOT_FOUND', `${entityType} not found.`));
      }

      const sectionKey = req.params.sectionKey;
      const nextOverrides = {
        ...(entity.sectionOverrides || {}),
        [sectionKey]: {
          ...((entity.sectionOverrides && entity.sectionOverrides[sectionKey]) || {}),
          ...req.body
        }
      };

      await saveOverrides(entity, nextOverrides, req.currentUser.id);

      let staticSynced = false;
      const filePath = resolveEntityHtmlPath(entityType, entity.slug, entity.pkgType);
      let sections = [];
      if (filePath && fs.existsSync(filePath)) {
        const rawHtml = fs.readFileSync(filePath, 'utf8');
        const patchedHtml = applySectionsToHtml(rawHtml, { [sectionKey]: nextOverrides[sectionKey] });
        if (!env.isVercel) {
          try {
            fs.writeFileSync(filePath, patchedHtml, 'utf8');
            staticSynced = true;
            if (entityType === 'Page' && entity.slug !== 'home') {
              const folderIndex = path.join(ROOT_DIR, String(entity.slug), 'index.html');
              if (path.resolve(folderIndex) !== path.resolve(filePath) && fs.existsSync(folderIndex)) {
                const rawFolderHtml = fs.readFileSync(folderIndex, 'utf8');
                const patchedFolderHtml = applySectionsToHtml(rawFolderHtml, { [sectionKey]: nextOverrides[sectionKey] });
                fs.writeFileSync(folderIndex, patchedFolderHtml, 'utf8');
              }
            }
          } catch (fsErr) {
            if (!['EROFS', 'EACCES', 'EPERM'].includes(fsErr.code)) throw fsErr;
          }
        }
        sections = extractSectionsFromHtml(patchedHtml, nextOverrides);
      }

      await recordAuditLog({
        userId: req.currentUser.id,
        action: 'UPDATE_SECTION',
        entityType,
        entityId: entity.slug || entity.id,
        summary: `Updated section "${sectionKey}" on ${entityType} ${entity.slug}`,
        req
      });

      return sendSuccess(res, {
        sectionKey,
        staticSynced,
        sections
      });
    })
  );

  router.delete(
    `/:${paramKey}/sections/:sectionKey`,
    requireCsrf,
    requirePermission(writePerm),
    validate({ params: fullSectionParamSchema }),
    asyncHandler(async (req, res, next) => {
      const entity = await findEntity(req.params[paramKey]);
      if (!entity) {
        return next(new AppError(404, 'NOT_FOUND', `${entityType} not found.`));
      }

      const sectionKey = req.params.sectionKey;
      const nextOverrides = { ...(entity.sectionOverrides || {}) };
      delete nextOverrides[sectionKey];

      await saveOverrides(entity, nextOverrides, req.currentUser.id);

      await recordAuditLog({
        userId: req.currentUser.id,
        action: 'RESET_SECTION',
        entityType,
        entityId: entity.slug || entity.id,
        summary: `Reset section override "${sectionKey}" on ${entityType} ${entity.slug}`,
        req
      });

      return sendSuccess(res, { sectionKey, reset: true });
    })
  );
}

module.exports = {
  mountSectionEndpoints
};
