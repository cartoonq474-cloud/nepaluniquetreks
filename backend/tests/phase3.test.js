'use strict';

process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const fs = require('fs');
const path = require('path');
const { createApp } = require('../src/app');
const { prisma, pgPool } = require('../src/db/prisma');
const { removeStaticDirSafe } = require('../src/services/publishService');
const { removePackageFromListingPages } = require('../src/services/packageCatalogSync');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

const app = createApp();

describe('Phase 3 CMS Content Modules: Packages, Destinations, Blogs, Pages, Reviews & SEO', () => {
  let adminAgent;
  let adminCsrf;
  const suffix = Date.now();
  let createdPackageId;
  let createdBlogId;
  let duplicatedBlogId;
  let createdReviewId;
  let createdRedirectId;
  const listingPaths = [
    path.join(ROOT_DIR, 'nepal-trekking-packages', 'index.html'),
    path.join(ROOT_DIR, 'nepal-trekking-packages.html'),
    path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'),
    path.join(ROOT_DIR, 'nepal-tour-packages.html'),
    path.join(ROOT_DIR, 'sitemap.xml')
  ];
  const suiteSnapshots = new Map(listingPaths.map((f) => [f, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null]));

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
    if (createdReviewId) await prisma.review.deleteMany({ where: { id: createdReviewId } });
    if (createdPackageId) {
      await prisma.package.deleteMany({ where: { id: createdPackageId } });
      removeStaticDirSafe(path.join(ROOT_DIR, 'trek', `test-trek-${suffix}`));
      removePackageFromListingPages(`test-trek-${suffix}`);
    }
    if (createdBlogId) {
      await prisma.blogPost.deleteMany({ where: { id: createdBlogId } });
      removeStaticDirSafe(path.join(ROOT_DIR, 'blog', `test-blog-${suffix}`));
    }
    if (duplicatedBlogId) {
      await prisma.blogPost.deleteMany({ where: { id: duplicatedBlogId } });
      removeStaticDirSafe(path.join(ROOT_DIR, 'blog', `test-blog-${suffix}-copy`));
    }
    if (createdRedirectId) await prisma.redirectRule.deleteMany({ where: { id: createdRedirectId } });
    for (const [filePath, orig] of suiteSnapshots.entries()) {
      if (orig !== null && fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') !== orig) {
        fs.writeFileSync(filePath, orig, 'utf8');
      }
    }
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('creates, updates, publishes, and queries a Package with itinerary & SEO', async () => {
    const createRes = await adminAgent
      .post('/api/v1/admin/packages')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        slug: `test-trek-${suffix}`,
        trekKey: `test_trek_${suffix}`,
        type: 'TREK',
        title: `Test Everest Ridge Trek ${suffix}`,
        durationDays: 10,
        maxAltitudeM: 4500,
        startingPriceUsd: 950,
        highlightsJson: ['Panoramic Himalayan sunrise', 'Authentic Sherpa villages'],
        itineraryDays: [
          { dayNumber: 1, title: 'Arrival in Kathmandu', altitudeM: 1400, descriptionHtml: '<p>Welcome to Nepal.</p>' }
        ],
        seo: { metaTitle: `Test Everest Ridge Trek ${suffix}`, metaDescription: 'A test trek description exceeding fifty characters for SEO audit verification.' }
      });

    assert.equal(createRes.statusCode, 201);
    createdPackageId = createRes.body.data.package.id;

    const patchRes = await adminAgent
      .patch(`/api/v1/admin/packages/${createdPackageId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        tripFactsJson: [{ category: 'DURATION', value: '10 Days', subtitle: 'Tea house trek' }],
        inclusionsJson: [{ title: 'Airport Transfers', text: 'Private car pickup and drop-off.' }],
        exclusionsJson: [{ title: 'International Flights', text: 'Flights to/from Nepal.' }],
        groupPricingJson: {
          intro: 'Group tier pricing.',
          tiers: [{ label: '2-4 People', price: 'USD 920', note: 'Small Group' }],
          sidebarTiers: [{ label: '2-4 People', price: 'USD 920 / person' }],
          sidebarBullets: ['Licensed Sherpa Guide']
        },
        packingListJson: {
          intro: 'Pack warm layers.',
          categories: [{ title: 'Clothing', items: [{ label: 'Down Jacket', desc: 'Warm parka', qty: '1 pc' }] }]
        },
        readBeforeBookJson: {
          title: 'Read Before You Book',
          items: [{ id: 'permits', title: 'Permits', contentHtml: '<p>TIMS and National Park permits required.</p>' }]
        },
        routeMapUrl: 'images/everes-base-camp-trek-map.jpg',
        galleries: [
          { slot: 'HERO_MAIN', sortOrder: 0, imageUrl: 'images/hero-himalayas.webp', altText: 'Main Ridge' },
          { slot: 'HERO_TILE_1', sortOrder: 1, imageUrl: 'images/hero-himalayas.webp', altText: 'Tile 1' },
          { slot: 'HERO_TILE_2', sortOrder: 2, imageUrl: 'images/hero-himalayas.webp', altText: 'Tile 2' },
          { slot: 'HERO_TILE_3', sortOrder: 3, imageUrl: 'images/hero-himalayas.webp', altText: 'Tile 3' },
          { slot: 'HERO_TILE_4', sortOrder: 4, imageUrl: 'images/hero-himalayas.webp', altText: 'Tile 4' }
        ],
        recommendedPackageIds: [99999999],
        faqs: [{ category: 'GENERAL', question: 'Do I need a guide?', answerHtml: '<p>Yes, included.</p>', sortOrder: 0 }]
      });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.body.data.package.inclusionsJson.length, 1);

    const dupDayRes = await adminAgent
      .patch(`/api/v1/admin/packages/${createdPackageId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        itineraryDays: [
          { dayNumber: 1, title: 'Day 1A' },
          { dayNumber: 1, title: 'Day 1B' }
        ]
      });
    assert.equal(dupDayRes.statusCode, 400);
    assert.match(dupDayRes.body.error.message, /Duplicate itinerary day number/);

    const getRes = await adminAgent.get(`/api/v1/admin/packages/${createdPackageId}`);
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.body.data.package.faqs.length, 1);
    assert.equal(getRes.body.data.package.galleries.length, 5);
    assert.equal(getRes.body.data.package.packingListJson.categories.length, 1);

    const pubRes = await adminAgent
      .post(`/api/v1/admin/packages/${createdPackageId}/publish`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(pubRes.statusCode, 200);
    assert.equal(pubRes.body.data.package.status, 'PUBLISHED');

    const catalogRes = await request(app).get('/api/v1/public/packages');
    assert.equal(catalogRes.statusCode, 200);
    assert.ok(catalogRes.body.data.packages.some((p) => p.id === createdPackageId));
  });

  it('creates, updates, duplicates, lists, and publishes a BlogPost with sanitized sections, SEO, and HTML render', async () => {
    const optRes = await adminAgent.get('/api/v1/admin/blogs/options');
    assert.equal(optRes.statusCode, 200);
    assert.ok(Array.isArray(optRes.body.data.articles), 'Expected /blogs/options to return articles array');
    assert.ok(optRes.body.data.articles.length >= 1, 'Expected at least 1 article in /blogs/options');
    const pickedRelatedIds = optRes.body.data.articles
      .filter((a) => a.status === 'PUBLISHED')
      .slice(0, 2)
      .map((a) => a.id);

    const createRes = await adminAgent
      .post('/api/v1/admin/blogs')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        slug: `test-blog-${suffix}`,
        title: `Test Trekking Guide ${suffix}`,
        h1: `Test Trekking Guide ${suffix}`,
        lead: 'Practical high altitude preparation guide.',
        quickAnswerJson: {
          title: 'Quick Summary',
          content: '<p>Acclimatize gradually.</p><script>alert(1)</script>',
          ctaText: 'Ask our guides',
          relatedArticles: {
            enabled: true,
            eyebrow: 'Continue Your Journey',
            heading: `Custom Related Heading ${suffix}`,
            subtitle: 'Curated related articles subtitle.',
            ctaLabel: 'See All Articles',
            postIds: pickedRelatedIds
          }
        },
        sectionsJson: [
          { id: 'intro', h2: 'Introduction', content: '<p>Safe ascent matters.</p><script>alert(1)</script>' }
        ],
        faqJson: [
          { category: 'general', q: 'Do I need permits?', a: '<p>Yes, TIMS and park permits.</p>' }
        ],
        seo: {
          metaTitle: `Test Trekking Guide ${suffix} — Nepal Unique Treks`,
          metaDescription: 'Comprehensive Himalayan trekking preparation guide covering acclimatization, permits, and packing tips.',
          keywords: 'nepal trekking, acclimatization, permits',
          ogTitle: `Test Trekking Guide ${suffix}`
        }
      });

    assert.equal(createRes.statusCode, 201);
    createdBlogId = createRes.body.data.post.id;
    const savedSec = createRes.body.data.post.sectionsJson[0].content;
    assert.ok(!savedSec.includes('<script>'));
    assert.ok(!createRes.body.data.post.quickAnswerJson.content.includes('<script>'));
    assert.deepEqual(createRes.body.data.post.quickAnswerJson.relatedArticles.postIds, pickedRelatedIds);
    assert.ok(createRes.body.data.post.wordCount >= 10);

    const listRes = await adminAgent.get(`/api/v1/admin/blogs?q=test-blog-${suffix}&sort=updated_desc`);
    assert.equal(listRes.statusCode, 200);
    assert.ok(listRes.body.data.summary && typeof listRes.body.data.summary.total === 'number');
    const listed = listRes.body.data.posts.find((p) => p.id === createdBlogId);
    assert.ok(listed);
    assert.equal(listed.sectionsCount, 1);
    assert.equal(listed.faqCount, 1);
    assert.equal(listed.hasQuickAnswer, true);
    assert.equal(listed.hasSeoMeta, true);

    const dupRes = await adminAgent
      .post(`/api/v1/admin/blogs/${createdBlogId}/duplicate`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(dupRes.statusCode, 201);
    duplicatedBlogId = dupRes.body.data.post.id;
    assert.equal(dupRes.body.data.post.status, 'DRAFT');

    const pubRes = await adminAgent
      .post(`/api/v1/admin/blogs/${createdBlogId}/publish`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(pubRes.statusCode, 200);
    assert.equal(pubRes.body.data.post.status, 'PUBLISHED');

    const renderRes = await adminAgent
      .post(`/api/v1/admin/publish/blog/${createdBlogId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(renderRes.statusCode, 200);
    assert.equal(renderRes.body.data.route, `/blog/test-blog-${suffix}/`);
    assert.equal(renderRes.body.data.validation.valid, true);
    const renderedHtml = fs.readFileSync(path.join(ROOT_DIR, 'blog', `test-blog-${suffix}`, 'index.html'), 'utf8');
    assert.ok(renderedHtml.includes(`Custom Related Heading ${suffix}`), 'Expected custom Related Articles heading in rendered HTML');
    assert.ok(renderedHtml.includes('See All Articles'), 'Expected custom Related Articles CTA label in rendered HTML');

    const authCreateRes = await adminAgent
      .post('/api/v1/admin/blogs/authors')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        slug: `test-author-${suffix}`,
        name: 'Test Sherpa Guide',
        roleTitle: 'Senior Mountain Leader',
        experience: '12+ Yrs',
        bio: 'Experienced Himalayan guide.'
      });
    assert.equal(authCreateRes.statusCode, 201);
    const authorId = authCreateRes.body.data.author.id;

    const authPatchRes = await adminAgent
      .patch(`/api/v1/admin/blogs/authors/${authorId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ bio: 'Updated Himalayan guide bio.' });
    assert.equal(authPatchRes.statusCode, 200);
    assert.equal(authPatchRes.body.data.author.bio, 'Updated Himalayan guide bio.');

    const authDelRes = await adminAgent
      .delete(`/api/v1/admin/blogs/authors/${authorId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(authDelRes.statusCode, 200);

    const { extractSectionsFromHtml } = require('../src/services/sectionCmsEngine');
    const agencyHtml = fs.readFileSync(path.join(ROOT_DIR, 'blog', 'best-trekking-agency-in-nepal', 'index.html'), 'utf8');
    const agencySecs = extractSectionsFromHtml(agencyHtml, {});
    assert.ok(agencySecs.some((s) => /Best Trekking Agency in Nepal/i.test(s.label)), 'Expected hero section');
    assert.ok(agencySecs.some((s) => s.paragraphs.length >= 6), 'Expected main blog content section with article prose paragraphs');
    assert.ok(agencySecs.some((s) => s.domId === 'author-bio'), 'Expected #author-bio section');
    assert.ok(agencySecs.some((s) => /Related Articles/i.test(s.label)), 'Expected Related Articles section');
  });

  it('moderates Reviews and audits SEO + Redirects', async () => {
    const revRes = await request(app)
      .post('/api/v1/public/reviews')
      .send({
        authorName: 'Mark Trekker',
        authorCountry: 'UK',
        rating: 5,
        body: 'Outstanding logistics and caring Sherpa guides throughout the journey!'
      });
    assert.equal(revRes.statusCode, 201);
    createdReviewId = revRes.body.data.review.id;

    const approveRes = await adminAgent
      .patch(`/api/v1/admin/reviews/${createdReviewId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'APPROVED', isFeaturedHome: true });
    assert.equal(approveRes.statusCode, 200);

    const redirRes = await adminAgent
      .post('/api/v1/admin/seo/redirects')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        fromPath: `/legacy-${suffix}`,
        toPath: `/trek/test-trek-${suffix}/`,
        statusCode: 301
      });
    assert.equal(redirRes.statusCode, 201);
    createdRedirectId = redirRes.body.data.redirect.id;

    const auditRes = await adminAgent.get('/api/v1/admin/seo/audit');
    assert.equal(auditRes.statusCode, 200);
    assert.ok(typeof auditRes.body.data.totalRecords === 'number');
  });

  it('hydrates /everest-region-treks sections for the Destination Visual Hub Builder API', async () => {
    const listRes = await adminAgent.get('/api/v1/admin/destinations');
    assert.equal(listRes.statusCode, 200);
    const everest = (listRes.body.data.destinations || []).find((d) => d.slug === 'everest-region-treks');
    assert.ok(everest, 'Seeded everest-region-treks destination should exist');
    assert.equal(everest.hasLiveHtml, true);

    const detailRes = await adminAgent.get(`/api/v1/admin/destinations/${everest.id}`);
    assert.equal(detailRes.statusCode, 200);
    const dest = detailRes.body.data.destination;
    assert.ok(dest.permitInfoJson && dest.permitInfoJson.hero);
    assert.equal(dest.permitInfoJson.filterSection.cards.length, 7);
    assert.ok(dest.permitInfoJson.treksSection.cards.length >= 10);
    assert.ok(Array.isArray(dest.faqJson) && dest.faqJson.length >= 8);
  });

  it('maps Prisma constraint and timeout errors cleanly instead of generic 500s', () => {
    const { errorHandler } = require('../src/middleware/errorHandler');
    const runErr = (err) => {
      let statusOut = 0;
      let bodyOut = null;
      const res = {
        headersSent: false,
        status(code) { statusOut = code; return this; },
        json(payload) { bodyOut = payload; return this; }
      };
      errorHandler(err, {}, res, () => {});
      return { statusOut, bodyOut };
    };

    const p2000 = runErr({ code: 'P2000', meta: { column_name: 'canonicalUrl' } });
    assert.equal(p2000.statusOut, 400);
    assert.equal(p2000.bodyOut.error.code, 'VALIDATION_ERROR');

    const p2003 = runErr({ code: 'P2003', meta: { field_name: 'destinationId' } });
    assert.equal(p2003.statusOut, 400);
    assert.equal(p2003.bodyOut.error.code, 'INVALID_REFERENCE');

    const p2028 = runErr({ code: 'P2028' });
    assert.equal(p2028.statusOut, 503);
    assert.equal(p2028.bodyOut.error.code, 'TRANSACTION_TIMEOUT');

    const p1001 = runErr({ code: 'P1001' });
    assert.equal(p1001.statusOut, 503);
    assert.equal(p1001.bodyOut.error.code, 'DATABASE_UNAVAILABLE');
  });

  it('publishes a Package in simulated Vercel read-only FS mode without ENOENT warning and serves it via SSR fallback', async () => {
    const envConfig = require('../src/config/env');
    const prevIsVercel = envConfig.isVercel;
    envConfig.isVercel = true;
    const vercelSlug = `vercel-ssr-trek-${suffix}`;
    let vercelPkgId = null;

    try {
      const createRes = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: vercelSlug,
          trekKey: `vercel_ssr_${suffix}`,
          type: 'TREK',
          title: `Vercel SSR Ridge Trek ${suffix}`,
          durationDays: 8,
          maxAltitudeM: 4100,
          startingPriceUsd: 890,
          status: 'PUBLISHED',
          highlightsJson: ['Serverless SSR fallback verified'],
          itineraryDays: [
            { dayNumber: 1, title: 'Arrival in Kathmandu', altitudeM: 1400, descriptionHtml: '<p>Airport transfer.</p>' }
          ],
          faqs: [{ category: 'GENERAL', question: 'Does SSR render this?', answerHtml: '<p>Yes, live from PostgreSQL.</p>', sortOrder: 0 }],
          seo: { metaTitle: `Vercel SSR Ridge Trek ${suffix}`, metaDescription: 'Serverless SSR trek page rendered live from PostgreSQL without disk writes.' }
        });

      assert.equal(createRes.statusCode, 201);
      vercelPkgId = createRes.body.data.package.id;
      assert.equal(createRes.body.data.publishWarning, null);
      assert.equal(createRes.body.data.staticSynced, false);
      assert.equal(createRes.body.data.publishedRoute, `/trek/${vercelSlug}/`);

      const renderRes = await adminAgent
        .post(`/api/v1/admin/publish/package/${vercelPkgId}`)
        .set('X-CSRF-Token', adminCsrf);
      assert.equal(renderRes.statusCode, 200);
      assert.equal(renderRes.body.data.readOnlyFs, true);
      assert.equal(renderRes.body.data.staticSynced, false);

      const ssrRes = await request(app).get(`/trek/${vercelSlug}`);
      assert.equal(ssrRes.statusCode, 200);
      assert.match(ssrRes.text, new RegExp(`Vercel SSR Ridge Trek ${suffix}`));
    } finally {
      envConfig.isVercel = prevIsVercel;
      if (vercelPkgId) {
        await prisma.package.deleteMany({ where: { id: vercelPkgId } });
      }
    }
  });

  it('routes newly created/updated packages onto /nepal-trekking-packages or /nepal-tour-packages by category', async () => {
    const optRes = await adminAgent.get('/api/v1/admin/packages/options');
    assert.equal(optRes.statusCode, 200);
    const categories = optRes.body.data.categories || [];
    const baseCampCat = categories.find((c) => c.slug === 'base-camp');
    const culturalCat = categories.find((c) => c.slug === 'cultural-tours');
    assert.ok(baseCampCat && baseCampCat.listingPage === 'trekking', 'Expected base-camp category to route to trekking');
    assert.ok(culturalCat && culturalCat.listingPage === 'tour', 'Expected cultural-tours category to route to tour');

    const catSlug = `cat-routing-pkg-${suffix}`;
    let catPkgId = null;
    const filesToRestore = [
      path.join(ROOT_DIR, 'nepal-trekking-packages', 'index.html'),
      path.join(ROOT_DIR, 'nepal-trekking-packages.html'),
      path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'),
      path.join(ROOT_DIR, 'nepal-tour-packages.html'),
      path.join(ROOT_DIR, 'sitemap.xml')
    ];
    const snapshots = new Map(filesToRestore.map((f) => [f, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null]));

    try {
      // 1. Create published package in a Trekking category
      const createRes = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: catSlug,
          trekKey: `cat_routing_${suffix}`,
          type: 'TREK',
          categoryId: baseCampCat.id,
          title: `Category Routing Package ${suffix}`,
          durationDays: 10,
          maxAltitudeM: 4300,
          startingPriceUsd: 1150,
          status: 'PUBLISHED',
          heroSummary: 'Testing automatic card placement by package category.',
          highlightsJson: ['Automatic catalog card sync'],
          itineraryDays: [{ dayNumber: 1, title: 'Arrival', altitudeM: 1400, descriptionHtml: '<p>Welcome.</p>' }],
          faqs: [{ category: 'GENERAL', question: 'Included?', answerHtml: '<p>Yes.</p>', sortOrder: 0 }],
          seo: { metaTitle: `Category Routing Package ${suffix}`, metaDescription: 'Testing category routing on listing pages.' }
        });

      assert.equal(createRes.statusCode, 201);
      catPkgId = createRes.body.data.package.id;
      assert.equal(createRes.body.data.listingPage, 'trekking');

      const trekHtml = fs.readFileSync(path.join(ROOT_DIR, 'nepal-trekking-packages', 'index.html'), 'utf8');
      const tourHtml = fs.readFileSync(path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'), 'utf8');
      assert.ok(trekHtml.includes(`data-slug="${catSlug}"`), 'Expected new trekking package card in nepal-trekking-packages/index.html');
      assert.ok(!tourHtml.includes(`data-slug="${catSlug}"`), 'Did not expect trekking package card in nepal-tour-packages/index.html');

      const pubTrekRes = await request(app).get('/api/v1/public/packages?listingPage=trekking');
      assert.equal(pubTrekRes.statusCode, 200);
      assert.ok(pubTrekRes.body.data.packages.some((p) => p.slug === catSlug && p.filterCategory === 'base-camp'));

      // 2. Recategorize to a Tour category -> moves card from /nepal-trekking-packages to /nepal-tour-packages
      const patchRes = await adminAgent
        .patch(`/api/v1/admin/packages/${catPkgId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          type: 'TOUR',
          categoryId: culturalCat.id
        });
      assert.equal(patchRes.statusCode, 200);
      assert.equal(patchRes.body.data.listingPage, 'tour');

      const trekHtmlAfter = fs.readFileSync(path.join(ROOT_DIR, 'nepal-trekking-packages', 'index.html'), 'utf8');
      const tourHtmlAfter = fs.readFileSync(path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'), 'utf8');
      assert.ok(!trekHtmlAfter.includes(`data-slug="${catSlug}"`), 'Expected card removed from nepal-trekking-packages after category change');
      assert.ok(tourHtmlAfter.includes(`data-slug="${catSlug}"`), 'Expected card added to nepal-tour-packages after category change');

      const pubTourRes = await request(app).get('/api/v1/public/packages?listingPage=tour');
      assert.equal(pubTourRes.statusCode, 200);
      assert.ok(pubTourRes.body.data.packages.some((p) => p.slug === catSlug && p.filterCategory === 'cultural'));

      // 3. Delete package -> removes card from tour listing page
      const delRes = await adminAgent
        .delete(`/api/v1/admin/packages/${catPkgId}`)
        .set('X-CSRF-Token', adminCsrf);
      assert.equal(delRes.statusCode, 200);
      catPkgId = null;

      const tourHtmlDeleted = fs.readFileSync(path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'), 'utf8');
      assert.ok(!tourHtmlDeleted.includes(`data-slug="${catSlug}"`), 'Expected card removed after delete');
    } finally {
      if (catPkgId) {
        await prisma.package.deleteMany({ where: { id: catPkgId } });
      }
      removeStaticDirSafe(path.join(ROOT_DIR, 'trek', catSlug));
      removeStaticDirSafe(path.join(ROOT_DIR, 'tour', catSlug));
      removePackageFromListingPages(catSlug);
      for (const [filePath, orig] of snapshots.entries()) {
        if (orig !== null && fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') !== orig) {
          fs.writeFileSync(filePath, orig, 'utf8');
        }
      }
    }
  });

  it('serves live updated titles from PostgreSQL ahead of stale static HTML on packages, destinations, and CMS pages', async () => {
    const envConfig = require('../src/config/env');
    const prevIsVercel = envConfig.isVercel;
    envConfig.isVercel = true;
    const staleSlug = `stale-static-trek-${suffix}`;
    const staleDir = path.join(ROOT_DIR, 'trek', staleSlug);
    const staleFile = path.join(staleDir, 'index.html');
    let pkgId = null;

    // Also snapshot a CMS page title to restore after test
    const origAbout = await prisma.page.findUnique({ where: { slug: 'about-us' }, include: { seo: true } });

    try {
      // Simulate a pre-existing committed static HTML file with an old title
      fs.mkdirSync(staleDir, { recursive: true });
      fs.writeFileSync(
        staleFile,
        '<!DOCTYPE html><html><head><title>Old Stale Static Title</title></head><body><h1>Old Stale Static Title</h1></body></html>',
        'utf8'
      );

      const createRes = await adminAgent
        .post('/api/v1/admin/packages')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          slug: staleSlug,
          trekKey: `stale_static_${suffix}`,
          type: 'TREK',
          title: `Fresh Live DB Title ${suffix}`,
          durationDays: 12,
          maxAltitudeM: 4600,
          startingPriceUsd: 1290,
          status: 'PUBLISHED',
          highlightsJson: ['Live DB SSR overrides stale static HTML'],
          itineraryDays: [{ dayNumber: 1, title: 'Kathmandu', altitudeM: 1400, descriptionHtml: '<p>Day 1</p>' }],
          faqs: [{ category: 'GENERAL', question: 'Live?', answerHtml: '<p>Yes.</p>', sortOrder: 0 }],
          seo: { metaTitle: `Fresh Live DB Title ${suffix} — Igloo Himalaya Treks`, metaDescription: 'Fresh live DB meta description.' }
        });
      assert.equal(createRes.statusCode, 201);
      pkgId = createRes.body.data.package.id;

      // Verify GET /trek/:slug serves the live DB title instead of the stale static HTML file on disk
      const liveRes = await request(app).get(`/trek/${staleSlug}/`);
      assert.equal(liveRes.statusCode, 200);
      assert.ok(liveRes.text.includes(`Fresh Live DB Title ${suffix}`), 'Expected live DB title in SSR HTML');
      assert.ok(!liveRes.text.includes('Old Stale Static Title'), 'Should not serve stale static HTML title');

      // Update package title via PATCH and confirm SSR reflects the new title immediately
      const patchRes = await adminAgent
        .patch(`/api/v1/admin/packages/${pkgId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          title: `Renamed Live DB Title ${suffix}`,
          seo: { metaTitle: `Renamed Live DB Title ${suffix} — Igloo Himalaya Treks` }
        });
      assert.equal(patchRes.statusCode, 200);

      const liveRenamedRes = await request(app).get(`/trek/${staleSlug}`);
      assert.equal(liveRenamedRes.statusCode, 200);
      assert.ok(liveRenamedRes.text.includes(`Renamed Live DB Title ${suffix}`), 'Expected renamed DB title immediately');

      // Verify CMS Page live SSR serves updated title in simulated Vercel mode without touching disk
      if (origAbout && origAbout.status === 'PUBLISHED') {
        const tempPageTitle = `About Igloo Live Test ${suffix}`;
        await adminAgent
          .patch('/api/v1/admin/pages/about-us')
          .set('X-CSRF-Token', adminCsrf)
          .send({
            title: tempPageTitle,
            sectionsJson: { ...(origAbout.sectionsJson || {}), hero: { ...((origAbout.sectionsJson && origAbout.sectionsJson.hero) || {}), title: tempPageTitle } },
            seo: { metaTitle: tempPageTitle }
          });
        const aboutRes = await request(app).get('/about-us/');
        assert.equal(aboutRes.statusCode, 200);
        assert.ok(aboutRes.text.includes(tempPageTitle), 'Expected updated About Us title in live SSR HTML');
      }
    } finally {
      envConfig.isVercel = prevIsVercel;
      if (pkgId) {
        await prisma.package.deleteMany({ where: { id: pkgId } });
      }
      if (origAbout) {
        await prisma.page.update({
          where: { slug: 'about-us' },
          data: { title: origAbout.title, sectionsJson: origAbout.sectionsJson }
        });
        if (origAbout.seoId && origAbout.seo) {
          await prisma.seoMeta.update({
            where: { id: origAbout.seoId },
            data: { metaTitle: origAbout.seo.metaTitle }
          });
        }
      }
      removeStaticDirSafe(staleDir);
    }
  });
});
