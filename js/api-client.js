/**
 * Nepal Unique Treks — Shared Frontend API Client
 * Uses relative `/api/v1` by default (proxied in Vite dev, direct in Express/Vercel prod).
 */

export const API_BASE =
  (typeof window !== 'undefined' && window.__NUT_API_BASE__) || '/api/v1';

const RETRYABLE_STATIC_STATUSES = new Set([404, 405, 502, 503, 504]);

function getCandidateUrls(path) {
  if (path.startsWith('http')) return [path];
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const urls = [`${API_BASE}${normalizedPath}`];

  if (typeof window !== 'undefined' && !window.__NUT_API_BASE__) {
    const { protocol, hostname, port } = window.location;
    const isLocalHost =
      protocol === 'file:' ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]';

    if (isLocalHost && port !== '4000') {
      const preferredHost = hostname === 'localhost' ? 'localhost' : '127.0.0.1';
      const alternateHost = preferredHost === 'localhost' ? '127.0.0.1' : 'localhost';
      urls.push(`http://${preferredHost}:4000/api/v1${normalizedPath}`);
      urls.push(`http://${alternateHost}:4000/api/v1${normalizedPath}`);
    }
  }

  return Array.from(new Set(urls));
}

async function fetchJsonWithTimeout(url, options, timeoutMs) {
  const { headers = {}, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...headers
      },
      signal: controller.signal
    });

    const rawText = await res.text().catch(() => '');
    let json = null;
    try {
      json = rawText ? JSON.parse(rawText) : null;
    } catch (_parseErr) {
      json = null;
    }

    if (!res.ok || !json || json.success === false) {
      const msg =
        (json && json.error && json.error.message) ||
        (!json && res.ok
          ? 'Unexpected non-JSON response from API endpoint.'
          : `Request failed (${res.status})`);
      const err = new Error(msg);
      err.status = res.status;
      err.code =
        (json && json.error && json.error.code) ||
        (!json ? 'NON_JSON_RESPONSE' : 'API_ERROR');
      err.details = json && json.error && json.error.details;
      err.retryableStatic = RETRYABLE_STATIC_STATUSES.has(res.status) || !json;
      throw err;
    }

    return json.data !== undefined ? json.data : json;
  } catch (err) {
    if (!err.status && err.name !== 'AbortError') {
      err.retryableStatic = true;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Performs a JSON API request with timeout, structured error extraction,
 * and automatic local backend port fallback when running static previews.
 * @param {string} path Relative path under /api/v1 (e.g. '/public/inquiries')
 * @param {RequestInit & { timeoutMs?: number }} [options]
 */
export async function apiRequest(path, options = {}) {
  const { timeoutMs = 15000, ...rest } = options;
  const candidates = getCandidateUrls(path);
  let lastError = null;

  for (let i = 0; i < candidates.length; i++) {
    try {
      return await fetchJsonWithTimeout(candidates[i], rest, timeoutMs);
    } catch (err) {
      lastError = err;
      const hasNext = i < candidates.length - 1;
      if (hasNext && err && err.retryableStatic) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('API request failed');
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
