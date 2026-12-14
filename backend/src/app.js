'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const compression = require('compression');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const helmet = require('helmet');
const cors = require('cors');

const env = require('./config/env');
const { pgPool } = require('./db/prisma');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { redirectMiddleware } = require('./middleware/redirectMiddleware');
const { sendPublicHtmlFile, sendPublicHtmlString } = require('./services/liveHtmlService');

let cachedPublishService = null;
function getPublishService() {
  if (!cachedPublishService) {
    cachedPublishService = require('./services/publishService');
  }
  return cachedPublishService;
}

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');

function lazyRoute(loader) {
  let router = null;
  return (req, res, next) => {
    if (!router) {
      router = loader();
    }
    return router(req, res, next);
  };
}

function createApp() {
  const app = express();

  if (env.isProd || env.isVercel) {
    app.set('trust proxy', 1);
  }

  app.use(compression());

  // Security headers (disable HTTPS-only HSTS and upgrade-insecure-requests in local HTTP dev)
  app.use(
    helmet({
      hsts: env.isProd,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          scriptSrcAttr: ["'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://www.nepaluniquetreks.com'],
          mediaSrc: ["'self'", 'https://res.cloudinary.com', 'data:'],
          connectSrc: env.isProd
            ? ["'self'", 'https://api.cloudinary.com', 'https://formsubmit.co', 'https://api.web3forms.com']
            : ["'self'", 'http://localhost:*', 'http://127.0.0.1:*', 'https://api.cloudinary.com', 'https://formsubmit.co', 'https://api.web3forms.com'],
          formAction: ["'self'", 'https://formsubmit.co'],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: env.isProd ? [] : null
        }
      }
    })
  );

  // Strict CORS allowlist (permit any localhost / 127.0.0.1 port during local dev & preview)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin)) return callback(null, true);
        if (!env.isProd && /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: false, limit: '15mb' }));

  // PostgreSQL-backed session store (scoped strictly to /api/v1/admin routes)
  const PgStore = connectPgSimple(session);
  const adminSessionMiddleware = session({
    name: 'nut_cms_sid',
    store: new PgStore({
      pool: pgPool,
      tableName: 'session',
      createTableIfMissing: false,
      disableTouch: true
    }),
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: 'lax',
      maxAge: env.sessionMaxAgeMs
    }
  });
  app.use('/api/v1/admin', adminSessionMiddleware);

  // REST API v1 (lazy-loaded per route group to minimize serverless cold start)
  app.use('/api/v1/health', lazyRoute(() => require('./routes/healthRoutes')));
  app.use('/api/v1/public/inquiries', lazyRoute(() => require('./routes/publicInquiryRoutes')));
  app.use('/api/v1/public/settings', lazyRoute(() => require('./routes/publicSettingsRoutes')));
  app.use('/api/v1/public', lazyRoute(() => require('./routes/publicCommunityRoutes')));
  app.use('/api/v1/public', lazyRoute(() => require('./routes/publicCatalogRoutes')));
  app.use('/api/v1/admin/auth', lazyRoute(() => require('./routes/authRoutes')));
  app.use('/api/v1/admin/dashboard', lazyRoute(() => require('./routes/adminDashboardRoutes')));
  app.use('/api/v1/admin/inquiries', lazyRoute(() => require('./routes/adminInquiriesRoutes')));
  app.use('/api/v1/admin/media', lazyRoute(() => require('./routes/adminMediaRoutes')));
  app.use('/api/v1/admin/settings', lazyRoute(() => require('./routes/adminSettingsRoutes')));
  app.use('/api/v1/admin/packages', lazyRoute(() => require('./routes/adminPackagesRoutes')));
  app.use('/api/v1/admin/destinations', lazyRoute(() => require('./routes/adminDestinationsRoutes')));
  app.use('/api/v1/admin/blogs', lazyRoute(() => require('./routes/adminBlogsRoutes')));
  app.use('/api/v1/admin/pages', lazyRoute(() => require('./routes/adminPagesRoutes')));
  app.use('/api/v1/admin/reviews', lazyRoute(() => require('./routes/adminReviewsRoutes')));
  app.use('/api/v1/admin/seo', lazyRoute(() => require('./routes/adminSeoRoutes')));
  app.use('/api/v1/admin/publish', lazyRoute(() => require('./routes/adminPublishRoutes')));
  app.use('/api/v1/admin', lazyRoute(() => require('./routes/adminCommunityRoutes')));
  app.use('/api/v1/admin', lazyRoute(() => require('./routes/adminUsersRoutes')));

  // Serve Admin Dashboard static UI if installed (redirect: false avoids /admin -> /admin/ loop with Vercel trailingSlash: false)
  app.use('/admin', express.static(ADMIN_DIR, { index: 'index.html', redirect: false }));
  app.get(['/admin', '/admin/{*splat}'], (_req, res) => {
    const adminIndex = path.join(ADMIN_DIR, 'index.html');
    if (fs.existsSync(adminIndex)) {
      return res.sendFile(adminIndex);
    }
    return res.status(404).json({
      success: false,
      error: {
        code: 'ADMIN_UI_NOT_INSTALLED',
        message: 'Admin UI is not installed yet. Admin API is active at /api/v1/admin/*'
      }
    });
  });

  // Dynamic 301/302 redirects managed in PostgreSQL
  app.use(redirectMiddleware);

  // Serve Public Static Site (with cleanUrls parity to vercel.json + live CMS settings)
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/admin')) {
      return next();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }

    try {
      const decodedPath = decodeURI(req.path);
      const normalized = path.normalize(path.join(ROOT_DIR, decodedPath));
      if (!normalized.startsWith(ROOT_DIR)) {
        return res.status(403).send('Forbidden');
      }

      // Never expose internal backend/config folders as public static assets
      const rel = path.relative(ROOT_DIR, normalized).replace(/\\/g, '/');
      if (
        rel.startsWith('backend/') ||
        rel.startsWith('api/') ||
        rel.startsWith('.env') ||
        rel === 'backend' ||
        rel === 'api'
      ) {
        return res.status(404).send('Not Found');
      }

      if (decodedPath === '/sitemap.xml') {
        try {
          const { xml } = await getPublishService().buildSitemapXmlContent();
          res.setHeader('Content-Type', 'application/xml; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          return res.status(200).send(xml);
        } catch (_err) {
          // fall back to static sitemap.xml if database is unavailable
        }
      }

      // Live DB-driven SSR for CMS-managed pages so Dashboard edits reflect immediately in production
      try {
        if (decodedPath === '/' || decodedPath === '/index.html') {
          const renderedHome = await getPublishService().renderPublishedPageHtmlBySlug('home');
          if (renderedHome && renderedHome.html) {
            return await sendPublicHtmlString(res, renderedHome.html);
          }
        }

        const pkgMatch = decodedPath.match(/^\/(trek|tour)\/([a-z0-9-]+)\/?$/);
        if (pkgMatch) {
          const renderedPkg = await getPublishService().renderPublishedPackageHtmlBySlug(pkgMatch[2], pkgMatch[1]);
          if (renderedPkg && renderedPkg.html) {
            return await sendPublicHtmlString(res, renderedPkg.html);
          }
        }

        const blogMatch = decodedPath.match(/^\/blog\/([a-z0-9-]+)\/?$/);
        if (blogMatch) {
          const renderedBlog = await getPublishService().renderPublishedBlogHtmlBySlug(blogMatch[1]);
          if (renderedBlog && renderedBlog.html) {
            return await sendPublicHtmlString(res, renderedBlog.html);
          }
        }

        const rootSlugMatch = decodedPath.match(/^\/([a-z0-9-]+)(?:\.html|\/)?$/);
        if (rootSlugMatch && rootSlugMatch[1] !== 'index') {
          const slug = rootSlugMatch[1];
          const renderedDest = await getPublishService().renderPublishedDestinationHtmlBySlug(slug);
          if (renderedDest && renderedDest.html) {
            return await sendPublicHtmlString(res, renderedDest.html);
          }
          const renderedPage = await getPublishService().renderPublishedPageHtmlBySlug(slug, {
            preferFolderIndex: decodedPath.endsWith('/')
          });
          if (renderedPage && renderedPage.html) {
            return await sendPublicHtmlString(res, renderedPage.html);
          }
        }
      } catch (_ssrErr) {
        // fall through to static HTML if dynamic SSR encounters an unexpected read error
      }

      if (fs.existsSync(normalized) && fs.statSync(normalized).isFile()) {
        if (normalized.endsWith('.html')) {
          return await sendPublicHtmlFile(res, normalized);
        }
        return res.sendFile(normalized);
      }

      if (fs.existsSync(normalized) && fs.statSync(normalized).isDirectory()) {
        const idx = path.join(normalized, 'index.html');
        if (fs.existsSync(idx)) return await sendPublicHtmlFile(res, idx);
      }

      const cleanHtml = normalized.replace(/[/\\]+$/, '') + '.html';
      if (fs.existsSync(cleanHtml) && fs.statSync(cleanHtml).isFile()) {
        return await sendPublicHtmlFile(res, cleanHtml);
      }

      return next();
    } catch (err) {
      return next(err);
    }
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp
};
