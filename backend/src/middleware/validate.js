'use strict';

const { AppError } = require('../utils/http');

function formatZodIssues(zodError, prefixMessage) {
  const issues = Array.isArray(zodError && zodError.issues) ? zodError.issues : [];
  if (issues.length === 0) return prefixMessage;
  const formatted = issues.slice(0, 5).map((issue) => {
    const pathStr = Array.isArray(issue.path) && issue.path.length > 0
      ? issue.path.map((seg) => (typeof seg === 'number' ? `[${seg}]` : seg)).join('.').replace(/\.\[/g, '[')
      : 'payload';
    return `${pathStr}: ${issue.message}`;
  });
  const suffix = issues.length > 5 ? ` (+${issues.length - 5} more)` : '';
  return `${prefixMessage} (${formatted.join('; ')}${suffix})`;
}

function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    try {
      if (params) {
        const parsedParams = params.safeParse(req.params);
        if (!parsedParams.success) {
          return next(new AppError(400, 'VALIDATION_ERROR', formatZodIssues(parsedParams.error, 'Invalid route parameters'), parsedParams.error.flatten()));
        }
        req.params = parsedParams.data;
      }
      if (query) {
        const parsedQuery = query.safeParse(req.query);
        if (!parsedQuery.success) {
          return next(new AppError(400, 'VALIDATION_ERROR', formatZodIssues(parsedQuery.error, 'Invalid query parameters'), parsedQuery.error.flatten()));
        }
        // Express 5 defines req.query as a getter; redefine cleanly so parsed defaults apply
        Object.defineProperty(req, 'query', {
          value: parsedQuery.data,
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
      if (body) {
        const parsedBody = body.safeParse(req.body);
        if (!parsedBody.success) {
          return next(new AppError(400, 'VALIDATION_ERROR', formatZodIssues(parsedBody.error, 'Invalid request payload'), parsedBody.error.flatten()));
        }
        req.body = parsedBody.data;
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  validate
};
