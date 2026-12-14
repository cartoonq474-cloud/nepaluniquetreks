'use strict';

const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const env = require('../config/env');

const globalForDb = global;

const prisma =
  globalForDb.__nutPrisma ||
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error']
  });

function buildPoolConfig(rawUrl) {
  let isLocal = true;
  let cleanedUrl = rawUrl;
  try {
    const parsed = new URL(rawUrl);
    isLocal = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname.toLowerCase());
    if (!isLocal && parsed.searchParams.has('sslmode') && !parsed.searchParams.has('uselibpqcompat')) {
      parsed.searchParams.set('uselibpqcompat', 'true');
      cleanedUrl = parsed.toString();
    }
  } catch (_err) {
    isLocal = true;
  }
  return {
    connectionString: cleanedUrl,
    max: env.isVercel ? 3 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } })
  };
}

const pgPool =
  globalForDb.__nutPgPool ||
  new Pool(buildPoolConfig(env.databaseUrl));

if (!globalForDb.__nutPgPoolErrorBound) {
  pgPool.on('error', (err) => {
    console.error('[PgPoolError]', err.message);
  });
  globalForDb.__nutPgPoolErrorBound = true;
}

globalForDb.__nutPrisma = prisma;
globalForDb.__nutPgPool = pgPool;

module.exports = {
  prisma,
  pgPool
};
