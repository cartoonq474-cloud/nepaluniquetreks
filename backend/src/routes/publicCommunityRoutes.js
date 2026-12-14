'use strict';

const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const env = require('../config/env');
const { asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const { isFastEmailConfigured, sendCareerApplicationNotification } = require('../services/mailService');

const router = express.Router();

const communityLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 100 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests from this address. Please try again shortly.'
    }
  }
});

function getClientIp(req) {
  return (
    req.ip ||
    (req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : null)
  );
}

const newsletterSchema = z.object({
  email: z.string().trim().email().max(255),
  sourceUrl: z.string().trim().max(500).optional()
});

router.post(
  '/newsletter',
  communityLimiter,
  validate({ body: newsletterSchema }),
  asyncHandler(async (req, res) => {
    const email = req.body.email.toLowerCase().trim();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing && existing.isActive) {
      return sendSuccess(
        res,
        {
          subscribed: true,
          alreadySubscribed: true,
          email
        },
        200
      );
    }

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {
        isActive: true,
        unsubscribedAt: null,
        sourceUrl: req.body.sourceUrl || existing?.sourceUrl || null,
        ipAddress: getClientIp(req)
      },
      create: {
        email,
        sourceUrl: req.body.sourceUrl || null,
        isActive: true,
        ipAddress: getClientIp(req)
      },
      select: { id: true, email: true, createdAt: true }
    });

    return sendSuccess(
      res,
      {
        subscribed: true,
        alreadySubscribed: false,
        subscriber
      },
      201
    );
  })
);

const careerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(5).max(80),
  position: z.string().trim().min(2).max(200),
  experience: z.string().trim().max(255).optional().default(''),
  cvUrl: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(4000).optional().default(''),
  sourceUrl: z.string().trim().max(500).optional(),
  website: z.string().max(100).optional() // honeypot
});

function generateJobReferenceCode() {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `NUT-JOB-${year}-${suffix}`;
}

router.post(
  '/careers',
  communityLimiter,
  validate({ body: careerSchema }),
  asyncHandler(async (req, res) => {
    if (req.body.website && req.body.website.trim().length > 0) {
      return sendSuccess(
        res,
        {
          received: true,
          referenceCode: generateJobReferenceCode()
        },
        201
      );
    }

    const referenceCode = generateJobReferenceCode();
    const created = await prisma.careerApplication.create({
      data: {
        referenceCode,
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        phone: req.body.phone,
        position: req.body.position,
        experience: req.body.experience || null,
        cvUrl: req.body.cvUrl || null,
        notes: req.body.notes || null,
        ipAddress: getClientIp(req)
      },
      select: {
        id: true,
        referenceCode: true,
        position: true,
        createdAt: true
      }
    });

    let emailSent = false;
    if (!env.isTest && isFastEmailConfigured()) {
      try {
        const siteSetting = await prisma.siteSetting.findUnique({
          where: { id: 1 },
          select: { emailPrimary: true, emailSecondary: true }
        });
        const mailRes = await sendCareerApplicationNotification(
          {
            ...req.body,
            referenceCode: created.referenceCode
          },
          { siteSetting, sourceUrl: req.body.sourceUrl, timeoutMs: 10000 }
        );
        emailSent = Boolean(mailRes && mailRes.sent);
      } catch (_err) {
        emailSent = false;
      }
    }

    return sendSuccess(
      res,
      {
        id: created.id,
        referenceCode: created.referenceCode,
        position: created.position,
        createdAt: created.createdAt,
        emailSent
      },
      201
    );
  })
);

module.exports = router;
