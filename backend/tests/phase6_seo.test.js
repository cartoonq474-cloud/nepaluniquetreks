'use strict';

process.env.NODE_ENV = 'test';

const path = require('path');
const { execFileSync } = require('node:child_process');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { createApp } = require('../src/app');
const { prisma, pgPool } = require('../src/db/prisma');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const app = createApp();

describe('Phase 6 SEO Management Hardening, Audit & Redirect Safety', () => {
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

  it('does not load cheerio when requiring adminSeoRoutes.js', () => {
    const out = execFileSync(
      process.execPath,
      [
        '-e',
        "require('./backend/src/routes/adminSeoRoutes'); const hasCheerio = Boolean(require.cache[require.resolve('cheerio')]); console.log(JSON.stringify({ hasCheerio }));"
      ],
      { cwd: ROOT_DIR, encoding: 'utf8' }
    );
    const lines = out.trim().split(/\r?\n/);
    const parsed = JSON.parse(lines[lines.length - 1]);
    assert.equal(parsed.hasCheerio, false);
  });

  it('excludes orphan seo_meta rows from default GET /admin/seo and supports pagination + search', async () => {
    const orphanTitle = `Orphan Test SEO ${Date.now()}`;
    const orphan = await prisma.seoMeta.create({
      data: {
        entityType: 'Package',
        metaTitle: orphanTitle,
        metaDescription: 'Orphan row for test verification.'
      }
    });

    try {
      const listRes = await adminAgent.get('/api/v1/admin/seo?page=1&limit=10');
      assert.equal(listRes.statusCode, 200);
      assert.ok(listRes.body.data.orphanCount >= 1);
      assert.ok(listRes.body.meta.total >= 1);
      assert.equal(listRes.body.data.records.length <= 10, true);
      assert.equal(
        listRes.body.data.records.some((r) => r.id === orphan.id),
        false,
        'Default list should exclude orphan seo_meta rows'
      );

      const searchRes = await adminAgent.get('/api/v1/admin/seo?q=Everest&entityType=Package&limit=5');
      assert.equal(searchRes.statusCode, 200);
      assert.ok(searchRes.body.data.records.length >= 1);
      assert.ok(searchRes.body.data.records[0].entityTitle, 'Should include linked entityTitle');
    } finally {
      await prisma.seoMeta.deleteMany({ where: { id: orphan.id } });
    }
  });

  it('excludes orphan rows in GET /admin/seo/audit and flags critical noindex / missing description issues', async () => {
    const suffix = Date.now();
    const orphan = await prisma.seoMeta.create({
      data: {
        entityType: 'Package',
        metaTitle: `Orphan Audit ${suffix}`,
        metaDescription: null
      }
    });

    let pkgId = null;
    let pkgSeoId = null;
    try {
      const createPkg = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: `seo-audit-pkg-${suffix}`,
          trekKey: `seo_audit_${suffix}`,
          type: 'TREK',
          title: `SEO Audit Test Trek ${suffix}`,
          durationDays: 5,
          startingPriceUsd: 550,
          status: 'DRAFT',
          seo: {
            metaTitle: `SEO Audit Test Trek ${suffix}`,
            metaDescription: ''
          }
        });
      assert.equal(createPkg.statusCode, 201);
      pkgId = createPkg.body.data.package.id;
      pkgSeoId = createPkg.body.data.package.seoId;

      const auditRes = await adminAgent.get(`/api/v1/admin/seo/audit?q=SEO%20Audit%20Test%20Trek%20${suffix}`);
      assert.equal(auditRes.statusCode, 200);
      assert.equal(auditRes.body.data.issues.some((i) => i.id === orphan.id), false, 'Audit should exclude orphan rows');
      const flagged = auditRes.body.data.issues.find((i) => i.id === pkgSeoId);
      assert.ok(flagged, 'Linked package missing meta description & canonical should be flagged');
      assert.equal(flagged.severity, 'critical');
      assert.ok(flagged.problems.includes('Missing meta description'));
      assert.ok(flagged.problems.includes('Missing canonical URL'));
    } finally {
      if (pkgId) await prisma.package.deleteMany({ where: { id: pkgId } });
      if (pkgSeoId) await prisma.seoMeta.deleteMany({ where: { id: pkgSeoId } });
      await prisma.seoMeta.deleteMany({ where: { id: orphan.id } });
    }
  });

  it('updates SeoMeta cleanly via PATCH /admin/seo/:id in simulated Vercel mode without errors', async () => {
    const suffix = Date.now();
    const envConfig = require('../src/config/env');
    const prevIsVercel = envConfig.isVercel;
    let pkgId = null;
    let pkgSeoId = null;

    try {
      const createPkg = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: `seo-patch-pkg-${suffix}`,
          trekKey: `seo_patch_${suffix}`,
          type: 'TREK',
          title: `SEO Patch Trek ${suffix}`,
          durationDays: 6,
          startingPriceUsd: 650,
          status: 'DRAFT',
          seo: {
            metaTitle: `Initial Title ${suffix}`,
            metaDescription: 'Initial meta description with sufficient length for SEO compliance.'
          }
        });
      assert.equal(createPkg.statusCode, 201);
      pkgId = createPkg.body.data.package.id;
      pkgSeoId = createPkg.body.data.package.seoId;

      envConfig.isVercel = true;
      const patchRes = await adminAgent
        .patch(`/api/v1/admin/seo/${pkgSeoId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          metaTitle: `Updated SEO Title ${suffix}`,
          ogTitle: `OG Title ${suffix}`,
          ogDescription: 'Open Graph description override.',
          robotsDirective: 'index,follow'
        });
      assert.equal(patchRes.statusCode, 200);
      assert.equal(patchRes.body.data.seo.metaTitle, `Updated SEO Title ${suffix}`);
      assert.equal(patchRes.body.data.seo.ogTitle, `OG Title ${suffix}`);
      assert.equal(patchRes.body.data.publishWarning, null);
    } finally {
      envConfig.isVercel = prevIsVercel;
      if (pkgId) await prisma.package.deleteMany({ where: { id: pkgId } });
      if (pkgSeoId) await prisma.seoMeta.deleteMany({ where: { id: pkgSeoId } });
    }
  });

  it('validates redirect self-loops, 2-step loops, chains, pagination, and PATCH edits', async () => {
    const suffix = Date.now();
    const createdIds = [];

    try {
      // Self-loop rejected
      const selfLoop = await adminAgent
        .post('/api/v1/admin/seo/redirects')
        .set('X-CSRF-Token', adminCsrf)
        .send({ fromPath: `/loop-${suffix}`, toPath: `/loop-${suffix}/`, statusCode: 301 });
      assert.equal(selfLoop.statusCode, 400);

      // Valid rule A -> B (without leading slash on fromPath -> normalized)
      const r1 = await adminAgent
        .post('/api/v1/admin/seo/redirects')
        .set('X-CSRF-Token', adminCsrf)
        .send({ fromPath: `chain-a-${suffix}`, toPath: `/chain-b-${suffix}`, statusCode: 301, note: 'Step 1' });
      assert.equal(r1.statusCode, 201);
      assert.equal(r1.body.data.redirect.fromPath, `/chain-a-${suffix}`);
      createdIds.push(r1.body.data.redirect.id);

      // 2-step loop B -> A rejected
      const twoStepLoop = await adminAgent
        .post('/api/v1/admin/seo/redirects')
        .set('X-CSRF-Token', adminCsrf)
        .send({ fromPath: `/chain-b-${suffix}`, toPath: `/chain-a-${suffix}`, statusCode: 301 });
      assert.equal(twoStepLoop.statusCode, 400);
      assert.equal(twoStepLoop.body.error.code, 'REDIRECT_LOOP');

      // Chain C -> A returns chainWarning
      const r2 = await adminAgent
        .post('/api/v1/admin/seo/redirects')
        .set('X-CSRF-Token', adminCsrf)
        .send({ fromPath: `/chain-c-${suffix}`, toPath: `/chain-a-${suffix}`, statusCode: 301 });
      assert.equal(r2.statusCode, 201);
      assert.ok(r2.body.data.chainWarning, 'Expected chainWarning when pointing to another redirect source');
      createdIds.push(r2.body.data.redirect.id);

      // PATCH updates rule in place
      const patchRedir = await adminAgent
        .patch(`/api/v1/admin/seo/redirects/${r2.body.data.redirect.id}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ toPath: `/chain-b-${suffix}`, statusCode: 302, isActive: false, note: 'Paused & flattened' });
      assert.equal(patchRedir.statusCode, 200);
      assert.equal(patchRedir.body.data.redirect.statusCode, 302);
      assert.equal(patchRedir.body.data.redirect.isActive, false);

      // Search & pagination work across redirects
      const listRes = await adminAgent.get(`/api/v1/admin/seo/redirects?q=chain-&page=1&limit=10`);
      assert.equal(listRes.statusCode, 200);
      assert.ok(listRes.body.meta.total >= 2);
    } finally {
      if (createdIds.length > 0) {
        await prisma.redirectRule.deleteMany({ where: { id: { in: createdIds } } });
      }
    }
  });
});
