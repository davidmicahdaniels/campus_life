/**
 * In-browser mock of the Express API (/api/v1). Mirrors the agreed contract: envelope, status codes,
 * ownership/role checks and validation. Switch off with VITE_USE_MOCK_API=false.
 */
import { db } from './db';
import { match } from './router';
import { HttpError, rolesOf } from './helpers';
import './routes_core';
import './routes_features';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));

export async function handleMockRequest({ method, path, query = {}, body, token }) {
  await sleep(90 + Math.random() * 160);
  try {
    const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
    const { route, params } = match(method, clean);
    const authId = token?.startsWith('mock.') ? token.slice(5) : null;
    const me = authId ? db.profiles.find((p) => p.auth_user_id === authId) : null;
    if (route.opts.auth !== 'none') {
      if (!authId) throw new HttpError(401, 'Authentication required');
      if (!me && !route.opts.noProfile) throw new HttpError(403, 'Complete your profile to continue');
      if (me && me.status !== 'active') throw new HttpError(403, me.status === 'banned' ? 'Your account has been banned.' : 'Your account is suspended. Contact support.');
    }
    const roles = me ? rolesOf(me.id) : [];
    if (route.opts.auth === 'admin' && !roles.includes('admin')) throw new HttpError(403, 'Administrator access required');
    const out = route.handler({ params, query: clone(query), body: clone(body), me, roles, authId });
    return { status: out.status, json: { success: true, message: out.message, data: clone(out.data), meta: out.meta ?? null } };
  } catch (e) {
    if (e instanceof HttpError) return { status: e.status, json: { success: false, message: e.message, ...(e.errors ? { errors: e.errors } : {}) } };
    console.error('[mock-api]', e);
    return { status: 500, json: { success: false, message: 'Unexpected server error' } };
  }
}
export { resetMockDb } from './db';
