'use strict';

process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { createApp } = require('../src/app');
const { prisma, pgPool } = require('../src/db/prisma');
const mailService = require('../src/services/mailService');

const app = createApp();

describe('Phase 2 Modules: Inquiries CRM, Media Library & Website Settings', () => {
  let adminAgent;
  let adminCsrf;
  let createdInquiryId;
  let createdMediaId;
  const uniquePublicId = `test-media/ebc-${Date.now()}`;

  before(async () => {
    adminAgent = request.agent(app);
    const loginRes = await adminAgent
      .post('/api/v1/admin/auth/login')
      .send({
        email: process.env.SEED_ADMIN_EMAIL || 'admin@igloohimalayatreks.com',
        password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2026'
      });
    assert.equal(loginRes.statusCode, 200);
    adminCsrf = loginRes.body.data.csrfToken;
  });

  after(async () => {
    if (createdInquiryId) {
      await prisma.inquiry.deleteMany({ where: { id: createdInquiryId } });
    }
    if (createdMediaId) {
      await prisma.mediaAsset.deleteMany({ where: { id: createdMediaId } });
    }
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('creates an inquiry via public API and manages status, notes, and CSV export in admin API', async () => {
    const pubRes = await request(app)
      .post('/api/v1/public/inquiries')
      .send({
        name: 'Phase Two Trekker',
        email: 'phase2-trekker@example.com',
        phone: '+9779800001122',
        travelersLabel: '3 Persons',
        preferredDate: '2026-10-15',
        packageTitle: 'Manaslu Circuit Trek — 14 Days',
        subject: 'Inquiry: Manaslu Circuit Trek — 14 Days',
        message: 'Interested in autumn group departure.',
        source: 'CONTACT_PAGE',
        customPlanJson: {
          country: 'Germany',
          dateMode: 'exact',
          targetDate: '2026-10-15'
        }
      });
    assert.equal(pubRes.statusCode, 201);
    createdInquiryId = pubRes.body.data.id;

    const listRes = await adminAgent.get('/api/v1/admin/inquiries?source=CONTACT_PAGE&q=2026-10-15');
    assert.equal(listRes.statusCode, 200);
    assert.ok(listRes.body.data.inquiries.some((i) => i.id === createdInquiryId));

    const patchRes = await adminAgent
      .patch(`/api/v1/admin/inquiries/${createdInquiryId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'QUOTED', priority: 'HIGH' });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.body.data.inquiry.status, 'QUOTED');

    const noteRes = await adminAgent
      .post(`/api/v1/admin/inquiries/${createdInquiryId}/notes`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ noteText: 'Sent customized Manaslu itinerary PDF.' });
    assert.equal(noteRes.statusCode, 201);

    const csvRes = await adminAgent.get('/api/v1/admin/inquiries/export.csv?source=CONTACT_PAGE');
    assert.equal(csvRes.statusCode, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes('Phase Two Trekker'));
    assert.ok(csvRes.text.includes('Germany'));
    assert.ok(csvRes.text.includes('Exact Date'));

    const delRes = await adminAgent
      .delete(`/api/v1/admin/inquiries/${createdInquiryId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(delRes.statusCode, 200);
    createdInquiryId = null;
  });

  it('registers, updates, lists, and deletes a MediaAsset record', async () => {
    const createRes = await adminAgent
      .post('/api/v1/admin/media')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        cloudinaryPublicId: uniquePublicId,
        resourceType: 'IMAGE',
        secureUrl: '/images/hero-himalayas.webp',
        folder: 'test-media',
        title: 'Test Hero Himalayas',
        altText: 'Panoramic Himalayan peaks'
      });
    assert.equal(createRes.statusCode, 201);
    createdMediaId = createRes.body.data.asset.id;

    const patchRes = await adminAgent
      .patch(`/api/v1/admin/media/${createdMediaId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ altText: 'Updated Himalayan panorama alt text' });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.body.data.asset.altText, 'Updated Himalayan panorama alt text');

    const delRes = await adminAgent
      .delete(`/api/v1/admin/media/${createdMediaId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(delRes.statusCode, 200);
    createdMediaId = null;
  });

  it('reads and updates Website Settings and Navigation Menus', async () => {
    const getRes = await adminAgent.get('/api/v1/admin/settings');
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.body.data.settings.id, 1);

    const originalHours = getRes.body.data.settings.officeHours;
    const patchRes = await adminAgent
      .patch('/api/v1/admin/settings')
      .set('X-CSRF-Token', adminCsrf)
      .send({ officeHours: 'Sun - Fri: 09:00 AM - 07:00 PM (NPT)' });
    assert.equal(patchRes.statusCode, 200);

    // Restore original value
    await adminAgent
      .patch('/api/v1/admin/settings')
      .set('X-CSRF-Token', adminCsrf)
      .send({ officeHours: originalHours });

    const pubSettings = await request(app).get('/api/v1/public/settings');
    assert.equal(pubSettings.statusCode, 200);
    assert.ok(pubSettings.body.data.settings.phonePrimary);
  });

  it('exposes inquiry email relay status and normalizes localhost origin + custom plan fields in mailService', async () => {
    const statusRes = await adminAgent.get('/api/v1/admin/inquiries/email-status');
    assert.equal(statusRes.statusCode, 200);
    assert.ok(statusRes.body.data.transport.recipientEmail);
    assert.ok(['resend', 'smtp', 'web3forms', 'formsubmit'].includes(statusRes.body.data.transport.activeProvider));

    const localOrigin = mailService.resolveOriginAndReferer('http://localhost:4000/contact-us.html');
    assert.equal(localOrigin.origin, 'https://www.igloohimalayatreks.com');

    const prodOrigin = mailService.resolveOriginAndReferer('https://www.igloohimalayatreks.com/trek/everest-base-camp/');
    assert.equal(prodOrigin.origin, 'https://www.igloohimalayatreks.com');

    const fields = mailService.extractCustomPlanFields({
      customPlanJson: {
        country: 'Norway',
        dateMode: 'month',
        region: 'Annapurna',
        duration: '12 Days',
        accommodation: 'Luxury Lodge',
        helicopter: 'Yes',
        pace: 'Moderate'
      }
    });
    const fieldMap = Object.fromEntries(fields);
    assert.equal(fieldMap['Country'], 'Norway');
    assert.equal(fieldMap['Travel Date Mode'], 'Month / Season');
    assert.equal(fieldMap['Preferred Region'], 'Annapurna');
    assert.equal(fieldMap['Trip Duration'], '12 Days');

    const originalFetch = global.fetch;
    let capturedCall = null;
    global.fetch = async (url, init) => {
      capturedCall = { url, headers: init.headers, body: JSON.parse(init.body) };
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: 'true', message: 'The form was submitted successfully.' })
      };
    };

    try {
      const relayResult = await mailService.sendViaFormSubmit(
        {
          referenceCode: 'IHT-TEST-MAIL',
          source: 'CUSTOM_PLAN',
          sourceUrl: 'http://localhost:4000/custom-plan.html',
          name: 'Test Trekker',
          email: 'trekker@example.com',
          phone: '+9779800001111',
          travelersLabel: '2 Persons',
          preferredDate: 'October 2026',
          packageTitleSnapshot: 'Annapurna Circuit',
          subject: '[Custom Trip Request] Annapurna',
          message: 'Looking for autumn itinerary',
          customPlanJson: { country: 'Norway', region: 'Annapurna', duration: '12 Days' }
        },
        'igloohimalayatreks@gmail.com',
        { timeoutMs: 5000 }
      );
      assert.equal(relayResult.sent, true);
      assert.equal(capturedCall.headers.Origin, 'https://www.igloohimalayatreks.com');
      assert.equal(capturedCall.body['Country'], 'Norway');
      assert.equal(capturedCall.body['Preferred Region'], 'Annapurna');

      const prevWeb3Key = process.env.WEB3FORMS_ACCESS_KEY;
      process.env.WEB3FORMS_ACCESS_KEY = 'test-web3forms-key-1234';
      try {
        assert.equal(mailService.isWeb3FormsConfigured(), true);
        assert.equal(mailService.isFastEmailConfigured(), false);
        assert.equal(mailService.getMailTransportStatus().activeProvider, 'web3forms');

        const deferredResult = await mailService.sendInquiryNotifications(
          {
            referenceCode: 'IHT-TEST-DEF',
            source: 'MODAL',
            name: 'Deferred Trekker',
            email: 'deferred@example.com',
            phone: '+9779800001122',
            subject: 'Inquiry: Upper Mustang Jeep Tour — 12 Days',
            message: 'Testing client Web3Forms handoff'
          },
          { deferFormSubmitToClient: true }
        );
        assert.equal(deferredResult.provider, 'web3forms_client');
        assert.equal(deferredResult.web3formsAccessKey, 'test-web3forms-key-1234');

        const w3Result = await mailService.sendViaWeb3Forms(
          {
            referenceCode: 'IHT-TEST-W3F',
            source: 'MODAL',
            sourceUrl: 'http://localhost:4000/tour/upper-mustang-jeep-tour/',
            name: 'Web3 Trekker',
            email: 'web3@example.com',
            phone: '+9779800001122',
            travelersLabel: '2 Persons',
            preferredDate: 'November 2026',
            packageTitleSnapshot: 'Upper Mustang Jeep Tour — 12 Days',
            subject: 'Inquiry: Upper Mustang Jeep Tour — 12 Days',
            message: 'Interested in private jeep tour.',
            customPlanJson: { country: 'France', selectedDeparture: '05 NOV ($1,475 pp)' }
          },
          {
            toAddress: 'igloohimalayatreks@gmail.com',
            planFields: [
              ['Country', 'France'],
              ['Selected Departure', '05 NOV ($1,475 pp)']
            ]
          }
        );
        assert.equal(w3Result.sent, true);
        assert.equal(w3Result.provider, 'web3forms');
        assert.equal(capturedCall.url, 'https://api.web3forms.com/submit');
        assert.equal(capturedCall.body.access_key, 'test-web3forms-key-1234');
        assert.equal(capturedCall.body['Country'], 'France');
        assert.equal(capturedCall.body['Selected Departure'], '05 NOV ($1,475 pp)');
      } finally {
        if (prevWeb3Key === undefined) delete process.env.WEB3FORMS_ACCESS_KEY;
        else process.env.WEB3FORMS_ACCESS_KEY = prevWeb3Key;
      }
    } finally {
      global.fetch = originalFetch;
    }

    const tempRes = await request(app)
      .post('/api/v1/public/inquiries')
      .send({
        name: 'Retry Delivery Tester',
        email: 'retry-tester@example.com',
        phone: '+9779800001234',
        subject: 'Inquiry: Upper Mustang Jeep Tour — 12 Days',
        message: 'Testing deliver-email retry route.',
        clientEmailFallback: true
      });
    assert.equal(tempRes.statusCode, 201);
    const tempId = tempRes.body.data.id;
    const tempRef = tempRes.body.data.referenceCode;

    try {
      const deliverRes = await request(app).post(`/api/v1/public/inquiries/${tempRef}/deliver-email`);
      assert.equal(deliverRes.statusCode, 200);
      assert.equal(deliverRes.body.data.emailSent, true);

      const missingRes = await request(app).post('/api/v1/public/inquiries/IHT-9999-MISSING/deliver-email');
      assert.equal(missingRes.statusCode, 404);
    } finally {
      await prisma.inquiry.deleteMany({ where: { id: tempId } });
    }
  });
});
