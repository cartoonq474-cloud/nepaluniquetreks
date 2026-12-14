'use strict';

const fs = require('fs');
const { prisma } = require('../db/prisma');
const { applyGlobalChromeOverrides } = require('./sectionCmsEngine');

let cachedSettings = null;
let cacheExpiresAt = 0;

function invalidateSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
}

async function getLiveSettings() {
  const now = Date.now();
  if (cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }
  try {
    const s = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    cachedSettings = s;
    cacheExpiresAt = now + 30 * 1000;
    return s;
  } catch (_err) {
    return null;
  }
}

function applyLiveSettingsToHtml(rawHtml, s) {
  let html = rawHtml;
  if (s) {
    if (s.phonePrimary) {
      const telDigits = s.phonePrimary.replace(/[^\d+]/g, '');
      html = html
        .replace(/href="tel:\+9779851023285"/g, `href="tel:${telDigits}"`)
        .replace(/\+977[\s-]*9851023285/g, s.phonePrimary);
    }
    if (s.whatsappNumber) {
      const waDigits = s.whatsappNumber.replace(/\D/g, '');
      html = html.replace(/https:\/\/wa\.me\/9779851023285/g, `https://wa.me/${waDigits}`);
    }
    if (s.emailPrimary) {
      html = html.replace(/info@nepaluniquetreks\.com/g, s.emailPrimary);
    }
    if (s.emailSecondary) {
      html = html.replace(/nepaluniquetreks@gmail\.com/g, s.emailSecondary);
    }
    if (s.officeAddress) {
      html = html.replace(/Thamel,\s*Kathmandu,\s*Nepal/g, s.officeAddress);
    }
    if (s.copyrightText) {
      html = html.replace(/©\s*2026\s*Nepal Unique Treks[^<]*All rights reserved\./gi, s.copyrightText);
    }
    if (s.tripadvisorAwardJson && typeof s.tripadvisorAwardJson === 'object' && s.tripadvisorAwardJson.chromeOverrides) {
      html = applyGlobalChromeOverrides(html, s.tripadvisorAwardJson.chromeOverrides);
    }
  }
  return html;
}

/**
 * Applies live Website Settings onto raw HTML string and sends it with standard headers.
 */
async function sendPublicHtmlString(res, rawHtml) {
  const s = await getLiveSettings();
  const html = applyLiveSettingsToHtml(rawHtml, s);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  return res.status(200).send(html);
}

/**
 * Applies live Website Settings (phone, WhatsApp, emails, office address, copyright)
 * onto served public HTML so Admin Website Settings changes take effect immediately.
 */
async function sendPublicHtmlFile(res, filePath) {
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return sendPublicHtmlString(res, rawHtml);
}

module.exports = {
  invalidateSettingsCache,
  sendPublicHtmlFile,
  sendPublicHtmlString
};
