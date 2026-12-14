'use strict';

const { prisma } = require('../db/prisma');
const { AppError } = require('../utils/http');

const AUTH_CACHE_TTL_MS = 15 * 1000;
const AUTH_CACHE_MAX_SIZE = 200;
const authUserCache = new Map();

function invalidateUserAuthCache(userId) {
  if (userId !== undefined && userId !== null) {
    authUserCache.delete(Number(userId));
  }
}

function clearAuthCache() {
  authUserCache.clear();
}

async function loadUserAuthRecord(userId) {
  const key = Number(userId);
  const now = Date.now();
  const cached = authUserCache.get(key);
  if (cached && now < cached.expiresAt) {
    return cached.value;
  }

  const user = await prisma.user.findUnique({
    where: { id: key },
    select: {
      id: true,
      email: true,
      fullName: true,
      title: true,
      phone: true,
      isActive: true,
      lastLoginAt: true,
      role: {
        select: {
          id: true,
          name: true,
          displayName: true,
          permissions: {
            select: {
              permission: {
                select: { key: true }
              }
            }
          }
        }
      }
    }
  });

  if (!user || !user.isActive) {
    authUserCache.delete(key);
    return null;
  }

  const permissionSet = new Set(
    (user.role && user.role.permissions ? user.role.permissions : []).map((rp) => rp.permission.key)
  );
  const value = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    title: user.title,
    phone: user.phone,
    lastLoginAt: user.lastLoginAt,
    role: {
      id: user.role.id,
      name: user.role.name,
      displayName: user.role.displayName
    },
    permissionSet,
    permissions: Array.from(permissionSet)
  };

  if (authUserCache.size >= AUTH_CACHE_MAX_SIZE) {
    const oldestKey = authUserCache.keys().next().value;
    if (oldestKey !== undefined) authUserCache.delete(oldestKey);
  }
  authUserCache.set(key, { value, expiresAt: now + AUTH_CACHE_TTL_MS });
  return value;
}

/**
 * Loads the authenticated user, role, and permission keys (with a short 15s TTL cache
 * invalidated immediately on user/role mutations).
 */
async function requireAuth(req, res, next) {
  try {
    const userId = req.session && req.session.userId;
    if (!userId) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required. Please sign in.'));
    }

    const record = await loadUserAuthRecord(userId);
    if (!record) {
      if (req.session) {
        req.session.destroy(() => {});
      }
      return next(new AppError(401, 'ACCOUNT_INACTIVE', 'Session expired or account deactivated.'));
    }

    req.currentUser = {
      id: record.id,
      email: record.email,
      fullName: record.fullName,
      title: record.title,
      phone: record.phone,
      lastLoginAt: record.lastLoginAt,
      role: record.role,
      permissions: record.permissions,
      hasPermission: (key) => record.permissionSet.has(key)
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    }
    if (!req.currentUser.hasPermission(permissionKey)) {
      return next(
        new AppError(403, 'FORBIDDEN', `Missing required permission: ${permissionKey}`)
      );
    }
    return next();
  };
}

function requireAnyPermission(permissionKeys) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    }
    const allowed = permissionKeys.some((key) => req.currentUser.hasPermission(key));
    if (!allowed) {
      return next(
        new AppError(403, 'FORBIDDEN', `Missing one of required permissions: ${permissionKeys.join(', ')}`)
      );
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requirePermission,
  requireAnyPermission,
  invalidateUserAuthCache,
  clearAuthCache
};
