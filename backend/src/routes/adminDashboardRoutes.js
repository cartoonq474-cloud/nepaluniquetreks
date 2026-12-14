'use strict';

const express = require('express');
const { prisma } = require('../db/prisma');
const { asyncHandler, sendSuccess } = require('../utils/http');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [countsRows, recentInquiries, recentAuditLogs] = await Promise.all([
      prisma.$queryRaw`
        SELECT
          (SELECT COUNT(*)::int FROM packages) AS "packagesTotal",
          (SELECT COUNT(*)::int FROM packages WHERE status = 'PUBLISHED') AS "packagesPublished",
          (SELECT COUNT(*)::int FROM destinations) AS "destinationsTotal",
          (SELECT COUNT(*)::int FROM blog_posts) AS "blogsTotal",
          (SELECT COUNT(*)::int FROM pages) AS "pagesTotal",
          (SELECT COUNT(*)::int FROM media_assets) AS "mediaTotal",
          (SELECT COUNT(*)::int FROM inquiries WHERE status = 'NEW') AS "inquiriesOpenNew",
          (SELECT COUNT(*)::int FROM inquiries) AS "inquiriesTotal",
          (SELECT COUNT(*)::int FROM reviews WHERE status = 'PENDING') AS "reviewsPending",
          (SELECT COUNT(*)::int FROM reviews WHERE status = 'APPROVED') AS "reviewsApproved",
          (SELECT COUNT(*)::int FROM career_applications WHERE status = 'NEW') AS "careersOpenNew",
          (SELECT COUNT(*)::int FROM career_applications) AS "careersTotal",
          (SELECT COUNT(*)::int FROM newsletter_subscribers WHERE "isActive" = true) AS "newsletterActive",
          (SELECT COUNT(*)::int FROM users WHERE "isActive" = true) AS "staffActive"
      `,
      prisma.inquiry.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          referenceCode: true,
          name: true,
          email: true,
          subject: true,
          status: true,
          priority: true,
          createdAt: true
        }
      }),
      prisma.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          action: true,
          entityType: true,
          summary: true,
          createdAt: true,
          user: { select: { fullName: true, email: true } }
        }
      })
    ]);

    const c = countsRows[0] || {};
    return sendSuccess(res, {
      metrics: {
        packages: { total: c.packagesTotal || 0, published: c.packagesPublished || 0 },
        destinations: { total: c.destinationsTotal || 0 },
        blogs: { total: c.blogsTotal || 0 },
        pages: { total: c.pagesTotal || 0 },
        media: { total: c.mediaTotal || 0 },
        inquiries: { openNew: c.inquiriesOpenNew || 0, total: c.inquiriesTotal || 0 },
        reviews: { pending: c.reviewsPending || 0, approved: c.reviewsApproved || 0 },
        careers: { openNew: c.careersOpenNew || 0, total: c.careersTotal || 0 },
        newsletter: { active: c.newsletterActive || 0 },
        staff: { active: c.staffActive || 0 }
      },
      recentInquiries,
      recentAuditLogs
    });
  })
);

module.exports = router;
