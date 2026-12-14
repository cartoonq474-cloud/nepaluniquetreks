'use strict';

const nodemailer = require('nodemailer');

const DEFAULT_ORIGIN = 'https://www.nepaluniquetreks.com';
const DEFAULT_INQUIRY_RECIPIENT = 'info@nepaluniquetreks.com';
const DEFAULT_FORMSUBMIT_TIMEOUT_MS = 75000;

let cachedTransporter = null;
let cachedTransporterKey = '';

function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

function isWeb3FormsConfigured() {
  return Boolean(process.env.WEB3FORMS_ACCESS_KEY && process.env.WEB3FORMS_ACCESS_KEY.trim());
}

function getSmtpConfig() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  let host = (process.env.SMTP_HOST || '').trim();
  if (!host && user && /@(?:gmail|googlemail)\.com$/i.test(user)) {
    host = 'smtp.gmail.com';
  }
  const defaultPort = host === 'smtp.gmail.com' ? '465' : '587';
  const port = parseInt((process.env.SMTP_PORT || defaultPort).trim(), 10) || 587;
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.trim().toLowerCase() === 'true'
    : port === 465;

  return { host, port, secure, user, pass };
}

function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

function isFastEmailConfigured() {
  return isResendConfigured() || isSmtpConfigured();
}

function getWeb3FormsAccessKey() {
  return (process.env.WEB3FORMS_ACCESS_KEY || '').trim();
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  const cfg = getSmtpConfig();
  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });
    cachedTransporterKey = key;
  }
  return cachedTransporter;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function resolveOriginAndReferer(sourceUrl) {
  if (!sourceUrl) {
    return { origin: DEFAULT_ORIGIN, referer: `${DEFAULT_ORIGIN}/` };
  }
  try {
    const parsed = new URL(String(sourceUrl));
    const host = parsed.hostname.toLowerCase();
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local');
    if (!isLocalHost && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
      return { origin: parsed.origin, referer: parsed.toString() };
    }
  } catch (_err) {
    // Fall back to canonical production origin
  }
  return { origin: DEFAULT_ORIGIN, referer: `${DEFAULT_ORIGIN}/` };
}

function formatDateMode(mode) {
  if (!mode) return '';
  if (mode === 'exact') return 'Exact Date';
  if (mode === 'month') return 'Month / Season';
  return String(mode);
}

function humanizeKey(key) {
  return String(key || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractCustomPlanFields(inquiry) {
  const cp = inquiry && inquiry.customPlanJson && typeof inquiry.customPlanJson === 'object'
    ? inquiry.customPlanJson
    : null;
  if (!cp) return [];

  const fields = [];
  const handled = new Set(['targetDate', 'travelers']);

  const mapped = [
    ['country', 'Country'],
    ['dateMode', 'Travel Date Mode', formatDateMode],
    ['region', 'Preferred Region'],
    ['duration', 'Trip Duration'],
    ['accommodation', 'Accommodation Preference'],
    ['helicopter', 'Helicopter Option'],
    ['pace', 'Trekking Pace']
  ];

  for (const [key, label, formatter] of mapped) {
    handled.add(key);
    const rawVal = cp[key];
    if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '') continue;
    const formatted = formatter ? formatter(rawVal) : String(rawVal).trim();
    if (formatted) fields.push([label, formatted]);
  }

  for (const [k, v] of Object.entries(cp)) {
    if (handled.has(k) || v === null || v === undefined || v === '') continue;
    fields.push([humanizeKey(k), typeof v === 'object' ? JSON.stringify(v) : String(v)]);
  }

  return fields;
}

function resolveAddresses(options = {}) {
  const siteSetting = options.siteSetting || null;
  const smtpCfg = getSmtpConfig();
  const toAddress =
    (options.toAddress || '').trim() ||
    (process.env.MAIL_TO_INQUIRIES || '').trim() ||
    (siteSetting && (siteSetting.emailSecondary || siteSetting.emailPrimary)) ||
    DEFAULT_INQUIRY_RECIPIENT;

  let fromAddress = (options.fromAddress || process.env.MAIL_FROM || '').trim();
  if (!fromAddress) {
    fromAddress =
      smtpCfg.user && /@(?:gmail|googlemail)\.com$/i.test(smtpCfg.user)
        ? `Nepal Unique Treks <${smtpCfg.user}>`
        : 'Nepal Unique Treks <info@nepaluniquetreks.com>';
  }

  return { fromAddress, toAddress };
}

function buildAdminInquiryHtml(inquiry, planFields) {
  const extraRows = planFields
    .map(
      ([label, val]) =>
        `<tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">${escapeHtml(label)}</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(val)}</td></tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:680px;">
      <h2 style="color:#0e3458;margin-bottom:14px;">New Website Inquiry (${escapeHtml(inquiry.referenceCode)})</h2>
      <table cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Reference</td><td style="padding:8px 12px;border:1px solid #cbd5e1;"><strong>${escapeHtml(inquiry.referenceCode)}</strong></td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Source Form</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.source || 'MODAL')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Name</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.name)}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Email</td><td style="padding:8px 12px;border:1px solid #cbd5e1;"><a href="mailto:${escapeHtml(inquiry.email)}">${escapeHtml(inquiry.email)}</a></td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Phone / WhatsApp</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.phone || 'Not provided')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Travelers</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.travelersLabel || 'Not specified')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Preferred Date</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.preferredDate || 'Flexible')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Package</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.packageTitleSnapshot || inquiry.subject)}</td></tr>
        ${extraRows}
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Message</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.message).replace(/\n/g, '<br>')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;">Source URL</td><td style="padding:8px 12px;border:1px solid #cbd5e1;">${escapeHtml(inquiry.sourceUrl || '')}</td></tr>
      </table>
    </div>
  `;
}

function buildCustomerAutoReplyHtml(inquiry) {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:620px;line-height:1.6;">
      <p>Namaste <strong>${escapeHtml(inquiry.name)}</strong>,</p>
      <p>Thank you for contacting <strong>Nepal Unique Treks & Expeditions Pvt. Ltd.</strong>! We have received your inquiry (Reference: <strong>${escapeHtml(inquiry.referenceCode)}</strong>) regarding <strong>${escapeHtml(inquiry.packageTitleSnapshot || inquiry.subject)}</strong>.</p>
      <p>Our senior Sherpa expedition planner in Kathmandu is reviewing your request and will reply within <strong>2–4 hours</strong> with your personalized route proposal and confirmed quote.</p>
      <p>For immediate assistance, message us 24/7 on WhatsApp: <a href="https://wa.me/9779851023285">+977 9851023285</a>.</p>
      <p>Warm Himalayan regards,<br><strong>Nepal Unique Treks Team</strong><br>Thamel, Kathmandu, Nepal</p>
    </div>
  `;
}

async function sendViaResend(inquiry, { toAddress, fromAddress, planFields }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  const sendOne = async (payload) => {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error((data && (data.message || data.name)) || `RESEND_HTTP_${res.status}`);
    }
    return data;
  };

  try {
    const [adminResult] = await Promise.allSettled([
      sendOne({
        from: fromAddress,
        to: [toAddress],
        reply_to: inquiry.email,
        subject: `[${inquiry.referenceCode}] ${inquiry.subject} — ${inquiry.name}`,
        html: buildAdminInquiryHtml(inquiry, planFields)
      }),
      sendOne({
        from: fromAddress,
        to: [inquiry.email],
        subject: `Namaste ${inquiry.name} — Inquiry Received (${inquiry.referenceCode})`,
        html: buildCustomerAutoReplyHtml(inquiry)
      })
    ]);

    if (adminResult.status === 'rejected') {
      throw adminResult.reason;
    }

    return { sent: true, provider: 'resend' };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function sendViaSmtp(inquiry, { toAddress, fromAddress, planFields }) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  const [adminResult] = await Promise.allSettled([
    transporter.sendMail({
      from: fromAddress,
      to: toAddress,
      replyTo: inquiry.email,
      subject: `[${inquiry.referenceCode}] ${inquiry.subject} — ${inquiry.name}`,
      html: buildAdminInquiryHtml(inquiry, planFields)
    }),
    transporter.sendMail({
      from: fromAddress,
      to: inquiry.email,
      subject: `Namaste ${inquiry.name} — Inquiry Received (${inquiry.referenceCode})`,
      html: buildCustomerAutoReplyHtml(inquiry)
    })
  ]);

  if (adminResult.status === 'rejected') {
    throw adminResult.reason;
  }

  return { sent: true, provider: 'smtp' };
}

function buildStructuredFields(inquiry, planFields, referer) {
  const extraEntries = {};
  for (const [label, val] of planFields) {
    extraEntries[label] = val;
  }

  const pkgTitle = inquiry.packageTitleSnapshot || inquiry.subject;
  return {
    pkgTitle,
    fields: {
      'Reference Code': inquiry.referenceCode || '',
      'Source': inquiry.source || 'WEBSITE',
      'Full Name': inquiry.name,
      'Email Address': inquiry.email,
      'WhatsApp / Phone': inquiry.phone || 'Not provided',
      'Travelers': inquiry.travelersLabel || 'Not specified',
      'Target Travel Dates': inquiry.preferredDate || 'Flexible',
      'Package': pkgTitle,
      ...extraEntries,
      'Your Message': inquiry.message || '',
      'Source Page URL': inquiry.sourceUrl || referer
    }
  };
}

async function sendViaWeb3Forms(inquiry, { toAddress, planFields, timeoutMs = 10000 }) {
  const accessKey = (process.env.WEB3FORMS_ACCESS_KEY || '').trim();
  if (!accessKey) {
    throw new Error('WEB3FORMS_NOT_CONFIGURED');
  }

  const { referer } = resolveOriginAndReferer(inquiry.sourceUrl);
  const { pkgTitle, fields } = buildStructuredFields(inquiry, planFields, referer);

  const payload = {
    access_key: accessKey,
    from_name: 'Nepal Unique Treks',
    subject: `[${inquiry.referenceCode || 'Inquiry'}] ${inquiry.subject} — ${inquiry.name}`,
    name: inquiry.name,
    email: inquiry.email,
    replyto: inquiry.email,
    ...fields,
    Package: pkgTitle
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.success) {
      throw new Error((data && data.message) || `WEB3FORMS_HTTP_${res.status}`);
    }
    return {
      sent: true,
      provider: 'web3forms',
      recipientEmail: toAddress
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function sendViaFormSubmit(inquiry, toAddress = DEFAULT_INQUIRY_RECIPIENT, options = {}) {
  const { origin, referer } = resolveOriginAndReferer(inquiry.sourceUrl);
  const planFields = options.planFields || extractCustomPlanFields(inquiry);
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_FORMSUBMIT_TIMEOUT_MS;

  const { pkgTitle, fields } = buildStructuredFields(inquiry, planFields, referer);
  const payload = {
    ...fields,
    '_subject': `[${inquiry.referenceCode || 'Inquiry'}] ${inquiry.subject} — ${inquiry.name}`,
    '_replyto': inquiry.email,
    '_template': 'table',
    '_captcha': 'false',
    '_autoresponse': `Namaste ${inquiry.name}! Thank you for contacting Nepal Unique Treks regarding ${pkgTitle} (Reference: ${inquiry.referenceCode || 'Submitted'}). Our Kathmandu Sherpa planner will reply within 2–4 hours.`
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toAddress)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Origin': origin,
        'Referer': referer,
        'User-Agent': 'NepalUniqueTreks-Mailer/1.0 (+https://www.nepaluniquetreks.com)'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    const ok = Boolean(res.ok && data && (data.success === true || data.success === 'true'));
    if (!ok) {
      console.warn('[MailService] FormSubmit relay rejected:', (data && data.message) || res.status);
    }
    return {
      sent: ok,
      provider: 'formsubmit',
      recipientEmail: toAddress,
      reason: ok ? undefined : ((data && data.message) || `HTTP_${res.status}`)
    };
  } catch (err) {
    const reason = err && err.name === 'AbortError' ? 'FORMSUBMIT_TIMEOUT' : err.message;
    console.warn('[MailService] FormSubmit relay failed:', reason);
    return { sent: false, provider: 'formsubmit', recipientEmail: toAddress, reason };
  } finally {
    clearTimeout(timeoutId);
  }
}

function getMailTransportStatus({ siteSetting } = {}) {
  const smtpCfg = getSmtpConfig();
  const { fromAddress, toAddress } = resolveAddresses({ siteSetting });
  const resendConfigured = isResendConfigured();
  const smtpConfigured = isSmtpConfigured();
  const web3formsConfigured = isWeb3FormsConfigured();

  let activeProvider = 'formsubmit';
  if (resendConfigured) activeProvider = 'resend';
  else if (smtpConfigured) activeProvider = 'smtp';
  else if (web3formsConfigured) activeProvider = 'web3forms';

  return {
    fastEmailConfigured: resendConfigured || smtpConfigured || web3formsConfigured,
    serverEmailConfigured: resendConfigured || smtpConfigured,
    activeProvider,
    resendConfigured,
    smtpConfigured,
    web3formsConfigured,
    web3formsAccessKey: web3formsConfigured ? getWeb3FormsAccessKey() : null,
    smtpHost: smtpConfigured ? smtpCfg.host : null,
    smtpPort: smtpConfigured ? smtpCfg.port : null,
    recipientEmail: toAddress,
    mailFrom: fromAddress
  };
}

async function sendInquiryNotifications(inquiry, options = {}) {
  const { fromAddress, toAddress } = resolveAddresses(options);
  const planFields = extractCustomPlanFields(inquiry);

  if (options.deferFormSubmitToClient && !isFastEmailConfigured()) {
    return {
      sent: false,
      deferredToClient: true,
      provider: isWeb3FormsConfigured() ? 'web3forms_client' : 'formsubmit_client',
      web3formsAccessKey: getWeb3FormsAccessKey() || null,
      recipientEmail: toAddress
    };
  }

  if (isResendConfigured()) {
    try {
      const result = await sendViaResend(inquiry, { toAddress, fromAddress, planFields });
      return { ...result, recipientEmail: toAddress };
    } catch (err) {
      console.warn('[MailService] Resend failed, trying next transport:', err.message);
    }
  }

  if (isSmtpConfigured()) {
    try {
      const result = await sendViaSmtp(inquiry, { toAddress, fromAddress, planFields });
      return { ...result, recipientEmail: toAddress };
    } catch (err) {
      console.warn('[MailService] SMTP failed, trying next transport:', err.message);
    }
  }

  if (isWeb3FormsConfigured()) {
    try {
      const result = await sendViaWeb3Forms(inquiry, {
        toAddress,
        planFields,
        timeoutMs: Math.min(options.timeoutMs || 10000, 15000)
      });
      return { ...result, recipientEmail: toAddress };
    } catch (err) {
      console.warn('[MailService] Web3Forms failed, trying FormSubmit fallback:', err.message);
    }
  }

  return sendViaFormSubmit(inquiry, toAddress, {
    planFields,
    timeoutMs: options.timeoutMs
  });
}

async function sendCareerApplicationNotification(application, options = {}) {
  const pseudoInquiry = {
    referenceCode: application.referenceCode,
    source: 'CAREERS_PAGE',
    name: application.name,
    email: application.email,
    phone: application.phone,
    travelersLabel: application.experience || 'Not specified',
    preferredDate: 'Career Application',
    packageTitleSnapshot: application.position,
    subject: `Career Application: ${application.position}`,
    message: application.notes || 'No additional notes provided.',
    sourceUrl: options.sourceUrl || `${DEFAULT_ORIGIN}/careers.html`,
    customPlanJson: {
      position: application.position,
      experience: application.experience || '',
      cvUrl: application.cvUrl || ''
    }
  };
  return sendInquiryNotifications(pseudoInquiry, options);
}

module.exports = {
  isSmtpConfigured,
  isResendConfigured,
  isWeb3FormsConfigured,
  isFastEmailConfigured,
  getWeb3FormsAccessKey,
  resolveOriginAndReferer,
  extractCustomPlanFields,
  getMailTransportStatus,
  sendViaWeb3Forms,
  sendViaFormSubmit,
  sendInquiryNotifications,
  sendCareerApplicationNotification
};
