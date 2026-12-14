'use strict';

process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('node:child_process');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { createApp } = require('../src/app');
const { prisma, pgPool } = require('../src/db/prisma');
const { syncPackageListingPagesForPackage } = require('../src/services/packageCatalogSync');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const app = createApp();

describe('Phase 5 Performance Optimizations & Regression Guardrails', () => {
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

  it('does not eagerly load cheerio when requiring backend/src/app', () => {
    const out = execFileSync(
      process.execPath,
      [
        '-e',
        "require('./backend/src/app'); const hasCheerio = Boolean(require.cache[require.resolve('cheerio')]); console.log(JSON.stringify({ hasCheerio }));"
      ],
      { cwd: ROOT_DIR, encoding: 'utf8' }
    );
    const lines = out.trim().split(/\r?\n/);
    const parsed = JSON.parse(lines[lines.length - 1]);
    assert.equal(parsed.hasCheerio, false, 'cheerio should not be loaded at app boot');
  });

  it('serves compressed gzip responses for admin assets and JSON APIs', async () => {
    const cssRes = await request(app)
      .get('/admin/css/admin.css')
      .set('Accept-Encoding', 'gzip');
    assert.equal(cssRes.statusCode, 200);
    assert.equal(cssRes.headers['content-encoding'], 'gzip');

    const apiRes = await adminAgent
      .get('/api/v1/admin/dashboard/summary')
      .set('Accept-Encoding', 'gzip');
    assert.equal(apiRes.statusCode, 200);
  });

  it('omits heavy sectionsJson on GET /admin/pages list while hydrating GET /admin/pages/:slug', async () => {
    const listRes = await adminAgent.get('/api/v1/admin/pages');
    assert.equal(listRes.statusCode, 200);
    const pages = listRes.body.data.pages || [];
    assert.ok(pages.length >= 1, 'Expected seeded CMS pages');
    for (const pg of pages) {
      assert.equal(pg.sectionsJson, undefined, `List item ${pg.slug} should omit sectionsJson`);
    }

    const detailRes = await adminAgent.get('/api/v1/admin/pages/home');
    assert.equal(detailRes.statusCode, 200);
    assert.ok(detailRes.body.data.page.sectionsJson && detailRes.body.data.page.sectionsJson.hero);
  });

  it('invalidates auth cache immediately on user deactivation and role permission updates', async () => {
    const rolesRes = await adminAgent.get('/api/v1/admin/roles');
    assert.equal(rolesRes.statusCode, 200);
    const salesRole = rolesRes.body.data.roles.find((r) => r.name === 'SALES_STAFF');
    assert.ok(salesRole, 'Expected SALES_STAFF role');
    const origPerms = [...salesRole.permissionKeys];

    const staffEmail = `perf-auth-${Date.now()}@igloohimalayatreks.com`;
    const staffPassword = 'PerfAuthTest!2026';
    let staffId = null;

    try {
      const createRes = await adminAgent
        .post('/api/v1/admin/users')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          email: staffEmail,
          fullName: 'Perf Auth Tester',
          password: staffPassword,
          roleId: salesRole.id,
          isActive: true
        });
      assert.equal(createRes.statusCode, 201);
      staffId = createRes.body.data.user.id;

      const staffAgent = request.agent(app);
      const staffLogin = await staffAgent
        .post('/api/v1/admin/auth/login')
        .send({ email: staffEmail, password: staffPassword });
      assert.equal(staffLogin.statusCode, 200);

      // Warm auth cache
      assert.equal((await staffAgent.get('/api/v1/admin/inquiries')).statusCode, 200);
      assert.equal((await staffAgent.get('/api/v1/admin/inquiries')).statusCode, 200);

      // Revoke inquiries:read permission and verify immediate 403
      const nextPerms = origPerms.filter((k) => k !== 'inquiries:read');
      const permPatch = await adminAgent
        .patch(`/api/v1/admin/roles/${salesRole.id}/permissions`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ permissionKeys: nextPerms });
      assert.equal(permPatch.statusCode, 200);

      const afterRevoke = await staffAgent.get('/api/v1/admin/inquiries');
      assert.equal(afterRevoke.statusCode, 403);

      // Deactivate user and verify immediate 401
      const deactRes = await adminAgent
        .patch(`/api/v1/admin/users/${staffId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ isActive: false });
      assert.equal(deactRes.statusCode, 200);

      const afterDeact = await staffAgent.get('/api/v1/admin/auth/me');
      assert.equal(afterDeact.statusCode, 401);
    } finally {
      await adminAgent
        .patch(`/api/v1/admin/roles/${salesRole.id}/permissions`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ permissionKeys: origPerms })
        .catch(() => {});
      if (staffId) {
        await prisma.auditLog.deleteMany({ where: { userId: staffId } });
        await prisma.user.deleteMany({ where: { id: staffId } });
      }
    }
  });

  it('returns accurate GET /admin/media/status counts and consistent folder/usage totals', async () => {
    const res = await adminAgent.get('/api/v1/admin/media/status');
    assert.equal(res.statusCode, 200);
    const { folders, summary } = res.body.data;

    assert.ok(Array.isArray(folders));
    assert.ok(summary.totalAssets >= 0);
    assert.equal(summary.imageCount + summary.videoCount, summary.totalAssets);
    assert.equal(summary.unusedCount + summary.referencedCount, summary.totalAssets);
    const folderTotal = folders.reduce((acc, f) => acc + f.count, 0);
    assert.equal(folderTotal, summary.totalAssets);
  });

  it('skips reading opposite listing files when previousListingPage matches current listingPage', (t) => {
    const readPaths = [];
    const origRead = fs.readFileSync;
    t.mock.method(fs, 'readFileSync', (filePath, ...rest) => {
      readPaths.push(String(filePath).replace(/\\/g, '/'));
      return origRead.call(fs, filePath, ...rest);
    });
    t.mock.method(fs, 'writeFileSync', () => {});

    const samplePkg = {
      id: 999999,
      slug: 'sample-perf-trek',
      type: 'TREK',
      status: 'PUBLISHED',
      title: 'Sample Perf Trek',
      durationDays: 10,
      startingPriceUsd: 950,
      maxAltitudeM: 4200,
      difficulty: 'MODERATE',
      heroSummary: 'Sample summary',
      galleries: []
    };

    const result = syncPackageListingPagesForPackage(samplePkg, {
      previousSlug: null,
      previousListingPage: 'trekking'
    });

    assert.equal(result.listingPage, 'trekking');
    assert.equal(readPaths.some((p) => p.endsWith('nepal-tour-packages.html')), false);
    assert.equal(readPaths.some((p) => p.endsWith('nepal-tour-packages/index.html')), false);
    assert.equal(readPaths.some((p) => p.endsWith('nepal-trekking-packages.html')), true);
  });

  it('updates package details cleanly via PATCH /admin/packages/:id without regressions', async () => {
    const suffix = Date.now();
    const slug = `perf-draft-pkg-${suffix}`;
    let pkgId = null;

    try {
      const createRes = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug,
          trekKey: `perf_draft_${suffix}`,
          type: 'TREK',
          title: `Perf Draft Trek ${suffix}`,
          durationDays: 6,
          maxAltitudeM: 3800,
          startingPriceUsd: 690,
          status: 'DRAFT',
          heroSummary: 'Draft summary.',
          itineraryDays: [{ dayNumber: 1, title: 'Arrival', altitudeM: 1400, descriptionHtml: '<p>Welcome.</p>' }],
          faqs: [{ category: 'GENERAL', question: 'Ready?', answerHtml: '<p>Yes.</p>', sortOrder: 0 }]
        });
      assert.equal(createRes.statusCode, 201);
      pkgId = createRes.body.data.package.id;

      const patchRes = await adminAgent
        .patch(`/api/v1/admin/packages/${pkgId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          overviewHtml: '<p>Updated draft overview.</p>',
          itineraryDays: [{ dayNumber: 1, title: 'Arrival Updated', altitudeM: 1400, descriptionHtml: '<p>Updated.</p>' }]
        });
      assert.equal(patchRes.statusCode, 200);
      assert.equal(patchRes.body.data.package.overviewHtml, '<p>Updated draft overview.</p>');
    } finally {
      if (pkgId) {
        await prisma.package.deleteMany({ where: { id: pkgId } });
      }
    }
  });
});
