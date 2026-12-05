/**
 * The ONE shared API client (architecture §5). Every feature *Api.js file calls this.
 * - attaches the Supabase access token as `Authorization: Bearer <token>`
 * - JSON headers, query-string building, envelope parsing
 * - consistent ApiError (status, message, field errors)
 * - when VITE_USE_MOCK_API=true the request is served by the in-browser mock server instead of fetch()
 */
import { CONFIG } from '../../constants/config';
import { getAccessToken, refreshAccessToken } from '../supabase/auth';
import { adaptRequest, adaptResponse, adaptQuery } from './adapters';

export class ApiError extends Error {
  constructor(status, message, errors = [], unavailable = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    /** True when the server has no such route at all (a deployment gap), not a missing record. */
    this.unavailable = unavailable;
  }
  /** Map server validation errors to { field: message } for forms. */
  get fieldErrors() {
    return Object.fromEntries((this.errors || []).map((e) => [e.field, e.message]));
  }
}

let unauthorizedHandler = null;
export const onUnauthorized = (fn) => { unauthorizedHandler = fn; };
let inactiveHandler = null;
/** Called when any request returns 403 "Your account is not active" (suspended or deleted). */
export const onAccountInactive = (fn) => { inactiveHandler = fn; };

export function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '' || v === 'all') return;
    sp.append(k, v);
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

let mockHandler = null;
async function transport(method, path, { query, body, token }) {
  if (CONFIG.useMockApi) {
    if (!mockHandler) mockHandler = (await import('./mock/server')).handleMockRequest;
    return mockHandler({ method, path, query, body, token });
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${CONFIG.apiBaseUrl}${path}${buildQuery(query)}`, {
    signal: ctl.signal,
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } finally { clearTimeout(timer); }
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, json };
}

/* ---- slow-server signal: the free-tier backend can take 30-60s to wake up ---- */
const slowListeners = new Set();
let pending = 0; let slow = false;
export const onSlowRequest = (fn) => { slowListeners.add(fn); return () => slowListeners.delete(fn); };
const setSlow = (v) => { if (slow !== v) { slow = v; slowListeners.forEach((f) => f(v)); } };

export const REQUEST_TIMEOUT_MS = 65000;
const SLOW_AFTER_MS = 4000;
const RETRYABLE = new Set([502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isTransient = (e) => e instanceof ApiError && e.status === 0;

async function once(method, path, { query, body }, token) {
  try {
    const a = adaptQuery(path, query, { mock: CONFIG.useMockApi });
    return await transport(method, a.path, { query: a.query, body: adaptRequest(method, path, body, { mock: CONFIG.useMockApi }), token });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, e?.name === 'AbortError' ? 'The server is taking too long to respond. Please try again.' : 'Network error — please check your connection and try again.');
  }
}

async function request(method, path, { query, body } = {}) {
  pending += 1;
  const slowTimer = setTimeout(() => pending > 0 && setSlow(true), SLOW_AFTER_MS);
  try {
    let token = await getAccessToken();
    let out;
    try { out = await once(method, path, { query, body }, token); }
    catch (e) {
      // Cold start / dropped connection: retry once (GET and other calls fail before reaching the server).
      if (!isTransient(e) || method !== 'GET') throw e;
      await sleep(1500);
      out = await once(method, path, { query, body }, token);
    }
    // Expired token: refresh the session and retry exactly once, then give up.
    if (out.status === 401 && !CONFIG.useMockApi) {
      const fresh = await refreshAccessToken().catch(() => null);
      if (fresh) { token = fresh; out = await once(method, path, { query, body }, token); }
    }
    // Gateway errors while the server wakes up: one retry.
    if (method === 'GET' && RETRYABLE.has(out.status)) { await sleep(2500); out = await once(method, path, { query, body }, token); }
    const { status } = out; const json = adaptResponse(method, path, out.json, { mock: CONFIG.useMockApi });
    if (status >= 200 && status < 300 && json?.success !== false) return json ?? { success: true, data: null, meta: null };
    if (status === 401 && unauthorizedHandler) unauthorizedHandler();
    if (status === 403 && /not active/i.test(json?.message || '') && inactiveHandler) inactiveHandler(json.message);
    // The deployed server answers "Route not found: GET /api/v1/..." for an endpoint it does not have yet.
    const missingRoute = status === 404 && /^route not found/i.test(json?.message || '');
    const message = status === 429 ? 'You are doing that too often. Please wait a moment and try again.'
      : missingRoute ? 'This feature is not available on the server yet.'
      : (json?.message || `Request failed (${status})`);
    throw new ApiError(status, message, json?.errors || [], missingRoute);
  } finally {
    pending -= 1; clearTimeout(slowTimer); if (pending === 0) setSlow(false);
  }
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body = {}) => request('POST', path, { body }),
  patch: (path, body = {}) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
};

/** Convenience: unwrap `.data` (most callers only need it; list callers also read `.meta`). */
export const unwrap = (p) => p.then((r) => r.data);
