'use strict';

const express = require('express');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { requireCsrf } = require('../middleware/csrf');
const { recordAuditLog } = require('../services/auditService');

const router = express.Router();
router.use(requireAuth);

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const listCareersQuerySchema = z.object({
  status: z.enum(['NEW', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED']).optional(),
  q: z.string().trim().max(150).optional()
});

const updateCareerSchema = z.object({
  status: z.enum(['NEW', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED'])
});

router.get(
  '/careers',
  requirePermission('inquiries:read'),
  validate({ query: listCareersQuerySchema }),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.q) {
      where.OR = [
        { referenceCode: { contains: req.query.q, mode: 'insensitive' } },
        { name: { contains: req.query.q, mode: 'insensitive' } },
        { email: { contains: req.query.q, mode: 'insensitive' } },
        { position: { contains: req.query.q, mode: 'insensitive' } }
      ];
    }

    const applications = await prisma.careerApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200
    });

    return sendSuccess(res, { applications });
  })
);

router.patch(
  '/careers/:id',
  requirePermission('inquiries:write'),
  requireCsrf,
  validate({ params: idParamSchema, body: updateCareerSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.careerApplication.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'APPLICATION_NOT_FOUND', 'Career application not found.'));
    }

    const application = await prisma.careerApplication.update({
      where: { id: existing.id },
      data: { status: req.body.status }
    });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'UPDATE',
      entityType: 'CareerApplication',
      entityId: application.referenceCode,
      summary: `Updated career application ${application.referenceCode} to ${application.status}`,
      req
    });

    return sendSuccess(res, { application });
  })
);

router.delete(
  '/careers/:id',
  requirePermission('inquiries:write'),
  requireCsrf,
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.careerApplication.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'APPLICATION_NOT_FOUND', 'Career application not found.'));
    }

    await prisma.careerApplication.delete({ where: { id: existing.id } });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'CareerApplication',
      entityId: existing.referenceCode,
      summary: `Deleted career application ${existing.referenceCode}`,
      req
    });

    return sendSuccess(res, { deletedId: existing.id });
  })
);

const listNewsletterQuerySchema = z.object({
  q: z.string().trim().max(150).optional()
});

router.get(
  '/newsletter',
  requirePermission('inquiries:read'),
  validate({ query: listNewsletterQuerySchema }),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.q) {
      where.email = { contains: req.query.q, mode: 'insensitive' };
    }

    const subscribers = await prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500
    });

    return sendSuccess(res, { subscribers });
  })
);

router.delete(
  '/newsletter/:id',
  requirePermission('inquiries:write'),
  requireCsrf,
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res, next) => {
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'SUBSCRIBER_NOT_FOUND', 'Newsletter subscriber not found.'));
    }

    await prisma.newsletterSubscriber.delete({ where: { id: existing.id } });

    await recordAuditLog({
      userId: req.currentUser.id,
      action: 'DELETE',
      entityType: 'NewsletterSubscriber',
      entityId: existing.id,
      summary: `Removed newsletter subscriber ${existing.email}`,
      req
    });

    return sendSuccess(res, { deletedId: existing.id });
  })
);

module.exports = router;
