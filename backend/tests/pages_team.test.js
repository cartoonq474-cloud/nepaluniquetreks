'use strict';

process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { createApp } = require('../src/app');
const { prisma, pgPool } = require('../src/db/prisma');
const envConfig = require('../src/config/env');

const app = createApp();

describe('Admin Main Pages & Team API Enhancements', () => {
  let adminAgent;
  let adminCsrf;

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
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('returns liveUrl and hasHtmlFile on GET /admin/pages while omitting sectionsJson', async () => {
    const res = await adminAgent.get('/api/v1/admin/pages');
    assert.equal(res.statusCode, 200);
    const pages = res.body.data.pages || [];
    assert.ok(pages.length >= 1, 'Expected at least 1 main page');

    for (const pg of pages) {
      assert.equal(pg.sectionsJson, undefined, `List item ${pg.slug} should omit sectionsJson`);
      assert.equal(typeof pg.liveUrl, 'string', `Expected liveUrl on ${pg.slug}`);
      assert.equal(typeof pg.hasHtmlFile, 'boolean', `Expected hasHtmlFile on ${pg.slug}`);
    }
  });

  it('supports extended SEO fields on PATCH /admin/pages/:slug without mutating disk in Vercel mode', async () => {
    const targetSlug = 'home';
    const orig = await prisma.page.findUnique({
      where: { slug: targetSlug },
      include: { seo: true }
    });
    assert.ok(orig, 'Expected seeded home page');

    const prevVercel = envConfig.isVercel;
    envConfig.isVercel = true;

    try {
      const patchRes = await adminAgent
        .patch(`/api/v1/admin/pages/${targetSlug}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          seo: {
            metaTitle: orig.seo?.metaTitle || 'Nepal Unique Treks',
            keywords: 'test-keyword-nepal, trek',
            ogTitle: 'Test OG Title'
          }
        });
      assert.equal(patchRes.statusCode, 200);

      const getRes = await adminAgent.get(`/api/v1/admin/pages/${targetSlug}`);
      assert.equal(getRes.statusCode, 200);
      assert.equal(getRes.body.data.page.seo.keywords, 'test-keyword-nepal, trek');
      assert.equal(getRes.body.data.page.seo.ogTitle, 'Test OG Title');
      assert.equal(getRes.body.data.page.liveUrl, '/');
      assert.equal(getRes.body.data.page.hasHtmlFile, true);
    } finally {
      envConfig.isVercel = prevVercel;
      if (orig.seoId && orig.seo) {
        await prisma.seoMeta.update({
          where: { id: orig.seoId },
          data: {
            metaTitle: orig.seo.metaTitle,
            keywords: orig.seo.keywords,
            ogTitle: orig.seo.ogTitle
          }
        });
      }
    }
  });

  it('creates, updates with avatarUrl, reorders, and deletes a TeamMember cleanly', async () => {
    const suffix = Date.now();
    const slugA = `test-guide-a-${suffix}`;
    const slugB = `test-guide-b-${suffix}`;
    let idA = null;
    let idB = null;
    const createdMediaIds = [];

    try {
      const createA = await adminAgent
        .post('/api/v1/admin/pages/team')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: slugA,
          name: `Test Guide A ${suffix}`,
          role: 'Senior Trekking Guide',
          countryBadge: 'NEPAL',
          phone: '+977-9800000001',
          whatsappUrl: 'https://wa.me/9779800000001',
          avatarUrl: 'images/dil-gurung.jpg',
          bioHtml: '<p>Experienced mountain guide.</p><script>alert(1)</script>',
          isFooterRep: true,
          sortOrder: 901,
          isActive: true
        });
      assert.equal(createA.statusCode, 201);
      const memA = createA.body.data.member;
      idA = memA.id;
      assert.ok(memA.avatarMediaId, 'Expected avatarMediaId resolved from avatarUrl');
      assert.ok(memA.avatarMedia, 'Expected avatarMedia included');
      assert.equal(memA.isFooterRep, true);
      assert.ok(!String(memA.bioHtml || '').includes('<script>'), 'Expected bioHtml sanitized');

      // Duplicate slug check returns 409
      const dupRes = await adminAgent
        .post('/api/v1/admin/pages/team')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: slugA,
          name: 'Duplicate',
          role: 'Guide'
        });
      assert.equal(dupRes.statusCode, 409);
      assert.equal(dupRes.body.error.code, 'SLUG_TAKEN');

      const createB = await adminAgent
        .post('/api/v1/admin/pages/team')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: slugB,
          name: `Test Guide B ${suffix}`,
          role: 'Climbing Sherpa',
          sortOrder: 902,
          isActive: false
        });
      assert.equal(createB.statusCode, 201);
      idB = createB.body.data.member.id;

      // Update A & toggle isFooterRep
      const patchA = await adminAgent
        .patch(`/api/v1/admin/pages/team/${idA}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ isFooterRep: false, role: 'Lead Expedition Guide' });
      assert.equal(patchA.statusCode, 200);
      assert.equal(patchA.body.data.member.isFooterRep, false);
      assert.equal(patchA.body.data.member.role, 'Lead Expedition Guide');

      // Reorder B before A (preserve existing members' order too)
      const listRes = await adminAgent.get('/api/v1/admin/pages/team');
      assert.equal(listRes.statusCode, 200);
      const allMembers = listRes.body.data.members;
      const otherIds = allMembers.filter((m) => m.id !== idA && m.id !== idB).map((m) => m.id);
      const reorderRes = await adminAgent
        .patch('/api/v1/admin/pages/team/reorder')
        .set('X-CSRF-Token', adminCsrf)
        .send({ ids: [...otherIds, idB, idA] });
      assert.equal(reorderRes.statusCode, 200);
      const reordered = reorderRes.body.data.members;
      const posA = reordered.findIndex((m) => m.id === idA);
      const posB = reordered.findIndex((m) => m.id === idB);
      assert.ok(posB >= 0 && posA > posB, 'Expected B to come before A after reorder');

      // Delete both
      const delA = await adminAgent.delete(`/api/v1/admin/pages/team/${idA}`).set('X-CSRF-Token', adminCsrf);
      assert.equal(delA.statusCode, 200);
      idA = null;
      const delB = await adminAgent.delete(`/api/v1/admin/pages/team/${idB}`).set('X-CSRF-Token', adminCsrf);
      assert.equal(delB.statusCode, 200);
      idB = null;
    } finally {
      if (idA) await prisma.teamMember.deleteMany({ where: { id: idA } });
      if (idB) await prisma.teamMember.deleteMany({ where: { id: idB } });
      if (createdMediaIds.length) {
        await prisma.mediaAsset.deleteMany({ where: { id: { in: createdMediaIds } } });
      }
    }
  });

  it('extracts and patches all 12 About page sections without duplicate paragraphs or broken cards', async () => {
    const origAbout = await prisma.page.findUnique({ where: { slug: 'about' } });
    assert.ok(origAbout, 'Expected seeded about page');

    const prevVercel = envConfig.isVercel;
    envConfig.isVercel = true;

    try {
      const getRes = await adminAgent.get('/api/v1/admin/pages/about/sections');
      assert.equal(getRes.statusCode, 200);
      const secs = getRes.body.data.sections || [];
      assert.equal(secs.length, 12, 'Expected 12 editable sections on about.html');

      const byKey = Object.fromEntries(secs.map((s) => [s.key, s]));
      for (const s of secs) {
        if (s.hasSubheading && s.paragraphs.length > 0) {
          assert.notEqual(s.subheading, s.paragraphs[0].text, `Section ${s.key} should not duplicate subheading in paragraphs[0]`);
        }
      }

      assert.equal(byKey['sec-1'].cards.length, 4);
      assert.equal(byKey['sec-1'].paragraphs.length, 0);
      assert.equal(byKey['founder-story'].eyebrow, "Founder's Story & Philosophy");
      assert.equal(byKey['founder-story'].paragraphs.length, 3);
      assert.equal(byKey['our-history'].cards.length, 6);
      assert.equal(byKey['safety-chain'].cards.length, 6);
      assert.equal(byKey['core-values'].cards.length, 4);
      assert.equal(byKey['core-values'].cards[0].bullets.length, 3);
      assert.equal(byKey['day-in-life'].cards.length, 7);
      assert.equal(byKey['our-guides'].cards.length, 4);
      assert.equal(byKey['accreditations'].cards.length, 12);
      assert.equal(byKey['explore-regions'].cards.length, 8);
      assert.equal(byKey['about-faqs'].faqs.length, 6);
      assert.ok(!byKey['about-faqs'].faqs[0].question.includes('▼'));
      assert.equal(byKey['office-location'].cards.length, 3);
      assert.equal(byKey['sec-12'].ctas.length, 3);

      const patchHero = await adminAgent
        .patch('/api/v1/admin/pages/about/sections/sec-1')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          heading: 'Born on Himalayan Trails, Built for Every Summit.',
          headingAccent: 'Built for Every Summit.',
          cards: byKey['sec-1'].cards.map((c, idx) => (idx === 0 ? { ...c, title: '16+' } : c))
        });
      assert.equal(patchHero.statusCode, 200);
      const patchedSec1 = (patchHero.body.data.sections || []).find((s) => s.key === 'sec-1');
      assert.equal(patchedSec1.headingAccent, 'Built for Every Summit.');
      assert.equal(patchedSec1.cards[0].title, '16+');

      const patchCore = await adminAgent
        .patch('/api/v1/admin/pages/about/sections/core-values')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          eyebrow: 'Updated Core Values',
          cards: byKey['core-values'].cards.map((c, idx) => (idx === 0 ? { ...c, bullets: ['Safety Check 1', 'Safety Check 2'] } : c))
        });
      assert.equal(patchCore.statusCode, 200);
      const patchedCore = (patchCore.body.data.sections || []).find((s) => s.key === 'core-values');
      assert.equal(patchedCore.eyebrow, 'Updated Core Values');
      assert.deepEqual(patchedCore.cards[0].bullets, ['Safety Check 1', 'Safety Check 2']);
    } finally {
      envConfig.isVercel = prevVercel;
      await prisma.page.update({
        where: { slug: 'about' },
        data: { sectionsJson: origAbout.sectionsJson }
      });
    }
  });

  it('extracts and patches Home page sections (subheading, paragraphs, cards) and Legal tables', async () => {
    const origHome = await prisma.page.findUnique({ where: { slug: 'home' } });
    const origLegal = await prisma.page.findUnique({ where: { slug: 'legal' } });
    assert.ok(origHome && origLegal, 'Expected seeded home and legal pages');

    const prevVercel = envConfig.isVercel;
    envConfig.isVercel = true;

    try {
      const homeGet = await adminAgent.get('/api/v1/admin/pages/home/sections');
      assert.equal(homeGet.statusCode, 200);
      const homeByKey = Object.fromEntries((homeGet.body.data.sections || []).map((s) => [s.key, s]));
      assert.ok(homeByKey['sec-1'].hasSubheading, 'Expected home hero subheading');
      assert.equal(homeByKey['why-choose-us'].cards.length, 8, 'Expected 8 why-choose-us cards');
      assert.equal(homeByKey['founder-message'].paragraphs.length, 3, 'Expected 3 founder-message paragraphs');

      const patchHomeHero = await adminAgent
        .patch('/api/v1/admin/pages/home/sections/sec-1')
        .set('X-CSRF-Token', adminCsrf)
        .send({ subheading: 'Updated Home Hero Subheading Copy' });
      assert.equal(patchHomeHero.statusCode, 200);
      const patchedHomeHero = (patchHomeHero.body.data.sections || []).find((s) => s.key === 'sec-1');
      assert.equal(patchedHomeHero.subheading, 'Updated Home Hero Subheading Copy');

      const legalGet = await adminAgent.get('/api/v1/admin/pages/legal/sections');
      assert.equal(legalGet.statusCode, 200);
      const legalMatrix = (legalGet.body.data.sections || []).find((s) => s.key === 'verification-matrix');
      assert.ok(legalMatrix && legalMatrix.tables && legalMatrix.tables.length === 1, 'Expected verification matrix table');
      const tbl = legalMatrix.tables[0];
      const patchTbl = await adminAgent
        .patch('/api/v1/admin/pages/legal/sections/verification-matrix')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          tables: [{
            headers: tbl.headers,
            rows: tbl.rows.map((r, idx) => (idx === 0 ? r.map((c, ci) => (ci === 0 ? 'Test Authority' : c)) : r))
          }]
        });
      assert.equal(patchTbl.statusCode, 200);
      const patchedLegalMatrix = (patchTbl.body.data.sections || []).find((s) => s.key === 'verification-matrix');
      assert.equal(patchedLegalMatrix.tables[0].rows[0][0], 'Test Authority');
    } finally {
      envConfig.isVercel = prevVercel;
      await prisma.page.update({ where: { slug: 'home' }, data: { sectionsJson: origHome.sectionsJson } });
      await prisma.page.update({ where: { slug: 'legal' }, data: { sectionsJson: origLegal.sectionsJson } });
    }
  });
});
