'use strict';

const { AppError, sendError } = require('../utils/http');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return sendError(res, 404, 'NOT_FOUND', `API endpoint not found: ${req.method} ${req.originalUrl}`);
  }
  return next();
}

function errorHandler(err, req, res, _next) {
  if (res.headersSent) {
    return _next(err);
  }

  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  // Prisma known request errors
  if (err && err.code === 'P2000') {
    const col = err.meta && err.meta.column_name ? ` (${err.meta.column_name})` : '';
    return sendError(res, 400, 'VALIDATION_ERROR', `One of the submitted fields exceeds the maximum allowed length${col}.`);
  }
  if (err && err.code === 'P2002') {
    const target = err.meta && err.meta.target ? err.meta.target : undefined;
    return sendError(res, 409, 'CONFLICT', 'A record with that unique value already exists.', { target });
  }
  if (err && err.code === 'P2003') {
    const field = err.meta && err.meta.field_name ? ` (${err.meta.field_name})` : '';
    return sendError(res, 400, 'INVALID_REFERENCE', `A referenced record does not exist or was deleted${field}.`);
  }
  if (err && err.code === 'P2020') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'A numeric value is out of range for the database field.');
  }
  if (err && err.code === 'P2025') {
    return sendError(res, 404, 'NOT_FOUND', 'Requested record was not found.');
  }
  if (err && err.code === 'P2028') {
    return sendError(res, 503, 'TRANSACTION_TIMEOUT', 'Database transaction timed out while saving. Please retry.');
  }
  if (
    err &&
    (['P1001', 'P1002', 'P1008', 'P1017'].includes(err.code) ||
      err.name === 'PrismaClientInitializationError')
  ) {
    return sendError(res, 503, 'DATABASE_UNAVAILABLE', 'Database connection was interrupted or unavailable. Please retry in a moment.');
  }

  if (err && err.type === 'entity.too.large') {
    return sendError(
      res,
      413,
      'PAYLOAD_TOO_LARGE',
      'Request payload is too large (max 15MB). Upload images via Media Library instead of pasting raw image files.'
    );
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body.');
  }

  if (err instanceof URIError) {
    return sendError(res, 400, 'INVALID_URI', 'Malformed request URL.');
  }

  if (!env.isTest) {
    console.error('[ServerError]', err);
  }

  return sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    env.isProd ? 'An unexpected server error occurred.' : (err.message || 'Internal Server Error')
  );
}

module.exports = {
  notFoundHandler,
  errorHandler
};
