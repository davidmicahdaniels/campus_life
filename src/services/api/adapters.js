/**
 * Adapter between the documented backend (Campus Life API Reference) and the shapes the UI components read.
 * Every normaliser is tolerant: it accepts the documented shape AND the mock/UI shape, so it is safe in both modes.
 * Pages never see backend field names; if the backend renames something, change it here only.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID.test(v);

const arr = (d) => (Array.isArray(d) ? d : null);
const mapRows = (data, fn) => (arr(data) ? data.map(fn) : data && typeof data === 'object' ? fn(data) : data);

export const rolesToStrings = (roles) => (Array.isArray(roles) ? roles.map((r) => (typeof r === 'string' ? r : r?.role)).filter(Boolean) : []);
export const pathsOf = (list) => (Array.isArray(list) ? list.map((i) => (typeof i === 'string' ? i : i?.storage_path)).filter(Boolean) : list);

export function normalizeProfile(p) {
  if (!p || typeof p !== 'object') return p;
  const status = p.status ?? p.account_status;
  const out = { ...p, status, account_status: p.account_status ?? status, roles: rolesToStrings(p.roles) };
  if (p.verification_status !== undefined) out.is_verified = p.is_verified ?? p.verification_status === 'approved';
  return out;
}

export const normalizeImages = (r) => (r && typeof r === 'object' ? { ...r, ...(r.images !== undefined ? { images: pathsOf(r.images) } : {}) } : r);

export const normalizePost = (p) => (p && typeof p === 'object' ? {
  ...p,
  likes_count: p.likes_count ?? p.like_count ?? 0,
  comments_count: p.comments_count ?? p.comment_count ?? 0,
  ...(p.media !== undefined ? { media: pathsOf(p.media) } : {}),
} : p);

export const normalizeGroup = (g) => {
  if (!g || typeof g !== 'object') return g;
  const status = g.my_membership_status;
  return {
    ...g,
    members_count: g.members_count ?? g.member_count ?? 0,
    creator_id: g.creator_id ?? g.creator?.id,
    my_membership: g.my_membership ?? (status ? { status, role: g.my_role } : null),
  };
};
export const normalizeOrg = (o) => {
  if (!o || typeof o !== 'object') return o;
  const status = o.my_membership_status;
  return {
    ...o,
    members_count: o.members_count ?? o.member_count ?? 0,
    created_by: o.created_by ?? o.creator?.id,
    my_membership: o.my_membership ?? (o.my_role || status ? { role: o.my_role, status } : null),
  };
};
export const normalizeMember = (m) => (m && typeof m === 'object' && m.student ? {
  ...m,
  id: m.id ?? m.student.id,
  role: m.role ?? (m.is_creator ? 'creator' : 'member'),
} : m);

export const normalizeConversation = (c) => (c && typeof c === 'object' ? { ...c, participant: c.participant ?? c.other_participant ?? c.participants?.[0] } : c);

const BUCKET_VERIF = 'verification-documents';
export const verificationPath = (p) => (p && !p.startsWith(`${BUCKET_VERIF}/`) ? `${BUCKET_VERIF}/${p}` : p);
export const normalizeVerification = (v) => (v && typeof v === 'object' && v.document_path ? { ...v, document_path: verificationPath(v.document_path) } : v);

/** `/verification/me` is `{ status: 'not_submitted' }` when empty. */
export const verificationStatusOf = (v) => v?.status ?? 'not_submitted';

/* ---------- admin dashboard: documented shape -> the richer shape the screen renders ---------- */
export function normalizeAdminDashboard(d, { pending = [], reports = [] } = {}) {
  if (!d || d.totals) return d; // mock shape already
  const u = d.users || {};
  return {
    limited: true, // the documented endpoint has no activity series or content breakdown
    totals: {
      users: u.total ?? 0, suspended_users: u.suspended ?? 0, deleted_users: u.deleted ?? 0, active_users: u.active ?? 0,
      verified_users: null, pending_verifications: d.pending_verifications ?? 0, open_reports: d.open_reports ?? 0,
    },
    activity: null, content_breakdown: null,
    recent_verifications: pending, recent_reports: reports,
  };
}

/* ---------- request bodies ---------- */
/** Fixes the frontend body to the documented contract before it is sent. */
export function adaptRequest(method, path, body, { mock }) {
  if (body === undefined || body === null) return body;
  if (method === 'POST' && path === '/verification' && body.document_path) {
    return { ...body, document_path: body.document_path.replace(new RegExp(`^${BUCKET_VERIF}/`), '') };
  }
  if (method === 'POST' && path === '/students/profile' && !mock && body.university_id && !isUuid(body.university_id)) {
    const { university_id, ...rest } = body; // unknown ids return 400; the field is optional
    return rest;
  }
  return body;
}

/* ---------- responses ---------- */
const m = (path, re) => re.test(path);
export function adaptResponse(method, path, json) {
  if (!json || json.data === undefined || json.data === null) return json;
  let fn = null;
  if (m(path, /^\/students\/(me|profile)$/)) fn = normalizeProfile;
  else if (m(path, /^\/admin\/users(\/[^/]+)?$/)) fn = normalizeProfile;
  else if (m(path, /^\/posts(\/[^/]+)?$/)) fn = normalizePost;
  else if (m(path, /^\/posts\/[^/]+\/like$/)) fn = (d) => ({ ...d, likes_count: d.likes_count ?? d.like_count });
  else if (m(path, /^\/(marketplace(\/mine)?|accommodations(\/mine)?)(\/[^/]+)?$/) && !m(path, /\/status$/)) fn = normalizeImages;
  else if (m(path, /^\/study-groups(\/mine|\/[^/]+)?$/) && !m(path, /\/(join|leave)$/)) fn = normalizeGroup;
  else if (m(path, /^\/study-groups\/[^/]+\/members$/) || m(path, /^\/organizations\/[^/]+\/members$/)) fn = normalizeMember;
  else if (m(path, /^\/organizations(\/mine|\/[^/]+)?$/) && !m(path, /\/(join|leave)$/)) fn = normalizeOrg;
  else if (m(path, /^\/conversations(\/[^/]+)?$/)) fn = normalizeConversation;
  else if (m(path, /^\/(verification\/me|verification|admin\/verifications(\/[^/]+)?)$/)) fn = normalizeVerification;
  else if (path === '/dashboard') {
    fn = (d) => ({ ...d, community_posts: mapRows(d.community_posts, normalizePost), marketplace_listings: mapRows(d.marketplace_listings, normalizeImages) });
  }
  return fn ? { ...json, data: mapRows(json.data, fn) } : json;
}
