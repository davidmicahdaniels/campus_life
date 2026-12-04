import { db, uid, now, save } from './db';
import { bus } from './bus';

export class HttpError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors; }
}
export const fail = (status, message, errors) => { throw new HttpError(status, message, errors); };
export const res = (data = null, { message = 'Request successful', meta = null, status = 200 } = {}) => ({ __res: true, status, message, data, meta });
export const created = (data, message = 'Created successfully') => res(data, { message, status: 201 });

export function paginate(list, query = {}) {
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, parseInt(query.page, 10) || 1));
  return { items: list.slice((page - 1) * limit, page * limit), meta: { page, limit, total, totalPages } };
}
export const list = (items, query, message) => { const p = paginate(items, query); return res(p.items, { meta: p.meta, message }); };

export const byNewest = (k = 'created_at') => (a, b) => new Date(b[k]) - new Date(a[k]);
export const matches = (text, q) => !q || String(text || '').toLowerCase().includes(String(q).toLowerCase());

/** Declarative body validation → 422 in the standard envelope. */
export function validateBody(body, schema) {
  const errors = [];
  const clean = {};
  for (const [field, rule] of Object.entries(schema)) {
    const label = rule.label || field.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
    let v = body?.[field];
    if (typeof v === 'string') v = v.trim();
    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length && rule.required);
    if (empty) { if (rule.required) errors.push({ field, message: `${label} is required` }); else if (v !== undefined) clean[field] = v === '' ? null : v; continue; }
    if (rule.type === 'number') { v = Number(v); if (Number.isNaN(v)) { errors.push({ field, message: `${label} must be a number` }); continue; } if (rule.min !== undefined && v < rule.min) { errors.push({ field, message: `${label} must be at least ${rule.min}` }); continue; } if (rule.max !== undefined && v > rule.max) { errors.push({ field, message: `${label} must be at most ${rule.max}` }); continue; } }
    if (rule.type === 'date' && Number.isNaN(Date.parse(v))) { errors.push({ field, message: `${label} must be a valid date` }); continue; }
    if (typeof v === 'string') { if (rule.min && v.length < rule.min) { errors.push({ field, message: `${label} must be at least ${rule.min} characters` }); continue; } if (rule.max && v.length > rule.max) { errors.push({ field, message: `${label} must be at most ${rule.max} characters` }); continue; } }
    if (rule.in && !rule.in.includes(v)) { errors.push({ field, message: `${label} must be one of: ${rule.in.join(', ')}` }); continue; }
    if (rule.type === 'array' && !Array.isArray(v)) { errors.push({ field, message: `${label} must be a list` }); continue; }
    clean[field] = v;
  }
  if (errors.length) fail(422, 'Validation failed', errors);
  return clean;
}

export const rolesOf = (profileId) => db.user_roles.filter((r) => r.user_id === profileId).map((r) => r.role);
export const profileById = (id) => db.profiles.find((p) => p.id === id);
export const verificationStatusOf = (id) => {
  const reqs = db.verification_requests.filter((v) => v.student_id === id).sort(byNewest());
  if (profileById(id)?.is_verified) return 'approved';
  return reqs[0]?.status || 'none';
};
/** Public mini-profile embedded in other resources (privacy: no email/phone). */
export const person = (id) => {
  const p = profileById(id);
  if (!p) return null;
  return { id: p.id, full_name: p.full_name, avatar_path: p.avatar_path, department: p.department, level: p.level, is_verified: verificationStatusOf(id) === 'approved' };
};

/** Create a notification (respecting preferences) and push it through the mock realtime bus. */
export function notify(userId, type, title, message, reference_id = null, reference_type = null) {
  if (!userId) return null;
  const pref = db.notification_preferences.find((p) => p.user_id === userId && p.notification_type === type);
  if (pref && pref.enabled === false) return null;
  const row = { id: uid(), user_id: userId, title, message, type, reference_id, reference_type, is_read: false, created_at: now() };
  db.notifications.push(row);
  save();
  bus.emit('notifications', { type: 'INSERT', row });
  return row;
}

export const isAdminCtx = (ctx) => ctx.roles.includes('admin');
export function ownerOrAdmin(ctx, ownerId) { if (ownerId !== ctx.me.id && !isAdminCtx(ctx)) fail(403, 'You do not have permission to modify this resource'); }
export const visibleTo = (ctx, row, ownerKey, okStatuses) => (row.status === undefined || okStatuses.includes(row.status) || (ctx.me && (row[ownerKey] === ctx.me.id || isAdminCtx(ctx))));
export const find = (table, id, label = 'Resource') => db[table].find((r) => r.id === id) || fail(404, `${label} not found`);
