/**
 * The ONE shared API client (architecture §5). Every feature *Api.js file calls this.
 * - attaches the Supabase access token as `Authorization: Bearer <token>`
 * - JSON headers, query-string building, envelope parsing
 * - consistent ApiError (status, message, field errors)
 * - when VITE_USE_MOCK_API=true the request is served by the in-browser mock server instead of fetch()
 */
import { CONFIG } from '../../constants/config';
import { getAccessToken } from '../supabase/auth';

export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
  /** Map server validation errors to { field: message } for forms. */
  get fieldErrors() {
    return Object.fromEntries((this.errors || []).map((e) => [e.field, e.message]));
  }
}

let unauthorizedHandler = null;
export const onUnauthorized = (fn) => { unauthorizedHandler = fn; };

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
  const res = await fetch(`${CONFIG.apiBaseUrl}${path}${buildQuery(query)}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, json };
}

async function request(method, path, { query, body } = {}) {
  const token = await getAccessToken();
  let out;
  try {
    out = await transport(method, path, { query, body, token });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'Network error — please check your connection and try again.');
  }
  const { status, json } = out;
  if (status >= 200 && status < 300 && json?.success !== false) return json ?? { success: true, data: null, meta: null };
  if (status === 401 && unauthorizedHandler) unauthorizedHandler();
  throw new ApiError(status, json?.message || `Request failed (${status})`, json?.errors || []);
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body = {}) => request('POST', path, { body }),
  patch: (path, body = {}) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
};

/** Convenience: unwrap `.data` (most callers only need it; list callers also read `.meta`). */
export const unwrap = (p) => p.then((r) => r.data);
