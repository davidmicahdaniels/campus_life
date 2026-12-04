import { fail, HttpError } from './helpers';

const routes = [];
/** opts.auth: 'none' | 'user' (default) | 'admin';  opts.noProfile: allow authenticated user without an app profile yet */
export function route(method, pattern, handler, opts = {}) {
  const segs = pattern.split('/').filter(Boolean);
  routes.push({ method, pattern, segs, handler, opts: { auth: 'user', ...opts }, params: segs.filter((s) => s[0] === ':').length });
}
const sorted = () => routes.sort((a, b) => a.params - b.params);

export function match(method, path) {
  const parts = path.split('/').filter(Boolean);
  for (const r of sorted()) {
    if (r.method !== method || r.segs.length !== parts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < parts.length; i += 1) {
      if (r.segs[i][0] === ':') params[r.segs[i].slice(1)] = decodeURIComponent(parts[i]);
      else if (r.segs[i] !== parts[i]) { ok = false; break; }
    }
    if (ok) return { route: r, params };
  }
  const pathExists = routes.some((r) => r.segs.length === parts.length && r.segs.every((s, i) => s[0] === ':' || s === parts[i]));
  if (pathExists) fail(405, 'Method not allowed');
  fail(404, `Route ${method} /api/v1${path} not found`);
}
export { HttpError };
