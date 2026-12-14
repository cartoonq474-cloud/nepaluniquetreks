'use strict';

const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const { prisma } = require('../db/prisma');
const env = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/http');
const { validate } = require('../middleware/validate');
const {
  getWeb3FormsAccessKey,
  isFastEmailConfigured,
  sendInquiryNotifications
} = require('../services/mailService');

const router = express.Router();

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 100 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many inquiries submitted from this address. Please contact us directly on WhatsApp.'
    }
  }
});

const publicInquirySchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(80).optional().default('Not provided'),
  travelersLabel: z.string().trim().max(80).optional(),
  preferredDate: z.string().trim().max(120).optional(),
  subject: z.string().trim().min(2).max(255),
  message: z.string().trim().max(4000).optional().default(''),
  packageSlug: z.string().trim().max(180).optional(),
  packageTitle: z.string().trim().max(255).optional(),
  source: z.enum(['MODAL', 'CONTACT_PAGE', 'CUSTOM_PLAN', 'WHATSAPP_CALLBACK', 'CHATBOT']).optional().default('MODAL'),
  sourceUrl: z.string().trim().max(1000).optional(),
  preferredChannel: z.string().trim().max(50).optional(),
  customPlanJson: z.record(z.any()).optional(),
  clientEmailFallback: z.boolean().optional().default(false),
  website: z.string().max(100).optional() // honeypot
});

function generateReferenceCode() {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `NUT-${year}-${suffix}`;
}

router.post(
  '/',
  inquiryLimiter,
  validate({ body: publicInquirySchema }),
  asyncHandler(async (req, res) => {
    // Silent spam trap for bots filling hidden honeypot field
    if (req.body.website && req.body.website.trim().length > 0) {
      return sendSuccess(
        res,
        {
          received: true,
          referenceCode: generateReferenceCode()
        },
        201
      );
    }

    const [linkedPackage, siteSetting] = await Promise.all([
      req.body.packageSlug
        ? prisma.package.findUnique({
            where: { slug: req.body.packageSlug },
            select: { id: true, title: true }
          })
        : Promise.resolve(null),
      prisma.siteSetting.findUnique({
        where: { id: 1 },
        select: { whatsappNumber: true, emailPrimary: true, emailSecondary: true }
      })
    ]);
    const whatsappDigits = (siteSetting && siteSetting.whatsappNumber) || '9779851023285';

    const referenceCode = generateReferenceCode();
    const ipAddress =
      req.ip ||
      (req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : null);

    const normalizedPackageTitle = linkedPackage
      ? linkedPackage.title
      : req.body.packageTitle || req.body.subject.replace(/^Inquiry:\s*/i, '').trim();
    const normalizedSourceUrl = req.body.sourceUrl ? req.body.sourceUrl.slice(0, 500) : null;
    const normalizedMessage =
      req.body.message && req.body.message.trim().length > 0
        ? req.body.message.trim()
        : `Trip inquiry for ${normalizedPackageTitle || req.body.subject}`;

    const created = await prisma.inquiry.create({
      data: {
        referenceCode,
        source: req.body.source,
        sourceUrl: normalizedSourceUrl,
        packageId: linkedPackage ? linkedPackage.id : null,
        packageTitleSnapshot: normalizedPackageTitle,
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        phone: req.body.phone && req.body.phone.trim() ? req.body.phone.trim() : 'Not provided',
        travelersLabel: req.body.travelersLabel || null,
        preferredDate: req.body.preferredDate || null,
        subject: req.body.subject,
        message: normalizedMessage,
        preferredChannel: req.body.preferredChannel || null,
        customPlanJson: req.body.customPlanJson || undefined,
        ipAddress
      }
    });

    // Dispatch email notification: fast SMTP/Resend runs on server; browser Web3Forms/FormSubmit runs in client without blocking
    let emailResult = { sent: false, provider: null, web3formsAccessKey: getWeb3FormsAccessKey() || null };
    if (!env.isTest) {
      try {
        if (isFastEmailConfigured()) {
          emailResult = await sendInquiryNotifications(created, {
            siteSetting,
            timeoutMs: 12000
          });
        } else if (req.body.clientEmailFallback) {
          emailResult = await sendInquiryNotifications(created, {
            siteSetting,
            deferFormSubmitToClient: true
          });
        } else if (!env.isVercel) {
          sendInquiryNotifications(created, { siteSetting, timeoutMs: 75000 }).catch((err) => {
            console.warn('[PublicInquiry] Background email notification error:', err.message);
          });
          emailResult = { sent: false, provider: 'formsubmit_background' };
        } else {
          emailResult = await sendInquiryNotifications(created, {
            siteSetting,
            timeoutMs: 25000
          });
        }
      } catch (_err) {
        emailResult = { sent: false, provider: null };
      }
    }

    const waText =
      `Namaste Nepal Unique Treks! Inquiry Ref: ${created.referenceCode}\n` +
      `Name: ${req.body.name}\n` +
      `Subject: ${req.body.subject}\n` +
      `Phone: ${created.phone}\n` +
      `Message: ${created.message}`;

    return sendSuccess(
      res,
      {
        id: created.id,
        referenceCode: created.referenceCode,
        createdAt: created.createdAt,
        emailSent: Boolean(emailResult && emailResult.sent),
        emailProvider: (emailResult && emailResult.provider) || null,
        web3formsAccessKey: (emailResult && emailResult.web3formsAccessKey) || getWeb3FormsAccessKey() || null,
        whatsappUrl: `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}`
      },
      201
    );
  })
);

const deliverParamSchema = z.object({
  referenceCode: z.string().trim().min(6).max(32)
});

router.post(
  '/:referenceCode/deliver-email',
  inquiryLimiter,
  validate({ params: deliverParamSchema }),
  asyncHandler(async (req, res, next) => {
    const inquiry = await prisma.inquiry.findUnique({
      where: { referenceCode: req.params.referenceCode }
    });
    if (!inquiry) {
      return next(new AppError(404, 'INQUIRY_NOT_FOUND', 'Inquiry not found.'));
    }

    const ageMs = Date.now() - new Date(inquiry.createdAt).getTime();
    if (ageMs > 15 * 60 * 1000) {
      return next(new AppError(403, 'RELAY_WINDOW_EXPIRED', 'Public email retry window has expired.'));
    }

    const siteSetting = await prisma.siteSetting.findUnique({
      where: { id: 1 },
      select: { emailPrimary: true, emailSecondary: true }
    });

    const result = env.isTest
      ? { sent: true, provider: 'test_stub' }
      : await sendInquiryNotifications(inquiry, {
          siteSetting,
          timeoutMs: env.isVercel ? 25000 : 75000
        });

    return sendSuccess(res, {
      emailSent: Boolean(result && result.sent),
      provider: (result && result.provider) || null,
      reason: (result && result.reason) || null
    });
  })
);

module.exports = router;
