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
/** GET /verification/me is a flat request (or { status: 'not_submitted' }); the screen reads { status, request, history }. */
export const normalizeMyVerification = (d) => {
  if (!d || typeof d !== 'object' || 'request' in d) return d;
  const none = !d.status || d.status === 'not_submitted';
  const req = none ? null : normalizeVerification(d);
  return { status: none ? 'none' : d.status, request: req, history: req ? [req] : [] };
};

/** `/verification/me` is `{ status: 'not_submitted' }` when empty. */
export const verificationStatusOf = (v) => (!v?.status || v.status === 'not_submitted' ? 'none' : v.status);

/** Notification field names are still "to confirm" in the reference; accept the likely variants. */
export const normalizeNotification = (n) => (n && typeof n === 'object' ? {
  ...n,
  is_read: n.is_read ?? n.read ?? (n.read_at != null || n.isRead === true),
  reference_id: n.reference_id ?? n.referenceId ?? n.related_id ?? null,
} : n);
export const normalizeUnread = (d) => (d && typeof d === 'object' ? { ...d, unread_count: d.unread_count ?? d.unreadCount ?? d.count ?? d.unread ?? 0 } : (typeof d === 'number' ? { unread_count: d } : d));
export const normalizeMessage = (x) => (x && typeof x === 'object' && x.content !== undefined ? { ...x, edited_at: x.edited_at ?? (x.updated_at && x.updated_at !== x.created_at ? x.updated_at : null) } : x);

/** Vendor verification: backend says approved, the UI says verified. */
export const normalizeVendor = (v) => (v && typeof v === 'object' && v.verification_status === 'approved' ? { ...v, verification_status: 'verified' } : v);
export const vendorQueryToApi = (q) => (q && q.verification_status === 'verified' ? { ...q, verification_status: 'approved' } : q);

/* ---------- reports & moderation ---------- */
const TYPE_TO_API = { listing: 'marketplace_listing', service: 'service_listing', roommate: 'roommate_listing' };
const TYPE_FROM_API = Object.fromEntries(Object.entries(TYPE_TO_API).map(([k, v]) => [v, k]));
export const contentTypeToApi = (t) => TYPE_TO_API[t] ?? t;
export const contentTypeFromApi = (t) => TYPE_FROM_API[t] ?? t;
const humanize = (s) => String(s || '').replace(/[_-]/g, ' ');

export function normalizeReport(r) {
  if (!r || typeof r !== 'object') return r;
  const type = contentTypeFromApi(r.content_type);
  return {
    ...r,
    content_type: type,
    // the documented report carries only ids; give the drawer something honest to show and a link target
    content: r.content ?? { exists: true, title: `${humanize(type)} · ${String(r.content_id || r.reported_user?.id || '').slice(0, 8)}`, status: null },
    actions: r.actions,
    action_count: r._count?.actions,
  };
}
export function normalizeModeration(m) {
  if (!m || typeof m !== 'object') return m;
  const rep = m.report;
  return { ...m, target: m.target ?? (rep ? { type: contentTypeFromApi(rep.content_type) || 'report', exists: true, title: rep.status ? `report ${rep.status}` : '' } : null) };
}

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

/* ---------- query strings ---------- */
const BASE = ['page', 'limit'];
// documented list filters per endpoint; anything else is dropped so the API never sees an unknown parameter
const QUERY_WHITELIST = {
  '/marketplace': ['category', 'listing_type', 'condition', 'min_price', 'max_price', 'search', 'sort'],
  '/marketplace/mine': ['status'],
  '/events': ['search', 'when', 'from', 'to', 'sort'],
  '/events/my-registrations': ['status'],
  '/services': ['category', 'search', 'min_price', 'max_price', 'sort'],
  '/services/mine': ['status'],
  '/food-vendors': ['location', 'sort'],
  '/food-vendors/search': ['q'],
  '/accommodations': ['search', 'room_type', 'min_rent', 'max_rent', 'status', 'sort'],
  '/roommates': ['location', 'search', 'min_budget', 'max_budget', 'sort'],
  '/opportunities': ['type', 'search', 'include_expired', 'sort'],
  '/opportunities/mine': ['status'],
  '/study-groups': ['search', 'subject', 'sort'],
  '/study-groups/mine': ['membership_status'],
  '/organizations': ['search', 'sort'],
  '/organizations/mine': ['role'],
  '/vendors': ['search', 'category', 'verification_status', 'sort'],
  '/posts': ['author_id'],
  '/announcements': ['priority'],
  '/directory': ['category'],
  '/directory/search': ['q', 'category'],
  '/admin/users': ['status', 'search'],
  '/admin/verifications': ['status'],
  '/admin/reports': ['status', 'content_type'],
  '/admin/moderation': ['action', 'report_id'],
};
const SEARCH_AS_Q = new Set(['/food-vendors/search', '/directory/search']);
const MAP_STATUS = {
  accommodations: { available: 'active', hidden: 'archived' },
  roommates: { open: 'active', closed: 'archived' },
  'study-groups': { open: 'active', closed: 'archived' },
  opportunities: { active: 'published' },
  marketplace: { rented: 'sold', exchanged: 'sold' },
};
const resourceOf = (path) => path.split('/')[1];
const REVERSE = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]));

/** Returns { path, query } in the documented form. Real backend only. */
export function adaptQuery(path, query, { mock }) {
  if (mock || !query) return { path, query };
  let q = { ...query }; let p = path;
  const res = resourceOf(p);
  // the UI's single search box is `q`; documented endpoints call it `search` (or use a dedicated /search route)
  if (q.q !== undefined) {
    if (p === '/directory' || p === '/food-vendors') { if (q.q) p = `${p}/search`; else delete q.q; }
    else if (QUERY_WHITELIST[p]?.includes('search')) { if (q.q) q.search = q.q; delete q.q; }
  }
  if (p === '/opportunities') {
    if (q.opportunity_type) q.type = q.opportunity_type;
    if (q.open === 'false') q.include_expired = 'true';
    delete q.opportunity_type; delete q.open;
  }
  if (p === '/vendors' && q.verified === 'true') q.verification_status = 'approved';
  if (p === '/vendors' && q.verification_status === 'verified') q.verification_status = 'approved';
  if (p === '/accommodations' && q.sort === 'distance') delete q.sort;
  if (p === '/events' && q.sort && !['soonest', 'latest'].includes(q.sort)) delete q.sort;
  if (q.status && MAP_STATUS[res]?.[q.status]) q.status = MAP_STATUS[res][q.status];
  const list = QUERY_WHITELIST[p];
  if (list) q = Object.fromEntries(Object.entries(q).filter(([k]) => BASE.includes(k) || list.includes(k)));
  if (SEARCH_AS_Q.has(p) && q.q === undefined) q.q = query.q ?? '';
  return { path: p, query: q };
}

/* ---------- request bodies ---------- */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HOURS_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const hoursToText = (h) => {
  if (!h || typeof h !== 'object') return h;
  const parts = HOURS_ORDER.filter((d) => h[d] && h[d] !== 'closed').map((d) => `${d[0].toUpperCase()}${d.slice(1)} ${h[d]}`);
  return parts.join(', ').slice(0, 300);
};
/** Fixes the frontend body to the documented contract before it is sent. */
export function adaptRequest(method, path, body, { mock }) {
  if (body === undefined || body === null) return body;
  if (!mock && method === 'POST' && path === '/admin/reports') {
    // documented: content_type enum, content_id, free-text reason (5-1000). The form has a reason category + details.
    const { details, reason, content_type, ...rest } = body;
    const text = [humanize(reason).replace(/^\w/, (c) => c.toUpperCase()), details && String(details).trim()].filter(Boolean).join(': ');
    return { ...rest, content_type: contentTypeToApi(content_type), reason: text.length >= 5 ? text : `${text} report`.trim() };
  }
  if (!mock && method === 'PATCH' && /^\/admin\/users\/[^/]+\/status$/.test(path)) return { status: body.status }; // `reason` is not part of the contract
  if (!mock && typeof body === 'object') {
    const b = { ...body };
    const res = resourceOf(path);
    if (b.status && MAP_STATUS[res]?.[b.status]) b.status = MAP_STATUS[res][b.status];
    if (typeof b.deadline === 'string' && DATE_ONLY.test(b.deadline)) b.deadline = `${b.deadline}T23:59:00.000Z`;
    if (b.deadline === '') b.deadline = null;
    if (typeof b.move_in_date === 'string' && DATE_ONLY.test(b.move_in_date)) b.move_in_date = `${b.move_in_date}T00:00:00.000Z`;
    if (b.opening_hours && typeof b.opening_hours === 'object') b.opening_hours = hoursToText(b.opening_hours);
    if (res === 'marketplace' && b.condition && !['new', 'used'].includes(b.condition)) b.condition = 'used';
    if (b.capacity === '' ) b.capacity = null;
    body = b;
  }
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
const reverseStatus = (res, mock) => (r) => {
  if (mock || !r || typeof r !== 'object') return r;
  const rev = MAP_STATUS[res] && REVERSE(MAP_STATUS[res]);
  return rev && rev[r.status] ? { ...r, status: rev[r.status] } : r;
};
export const normalizeRoommate = (r) => (r && typeof r === 'object' ? { ...r, title: r.title ?? (r.preferred_location ? `Looking for a roommate near ${r.preferred_location}` : 'Roommate request'), student_id: r.student_id ?? r.student?.id } : r);
export function adaptResponse(method, path, json, { mock = true } = {}) {
  if (!json || json.data === undefined || json.data === null) return json;
  let fn = null;
  const res = resourceOf(path);
  if (!mock && MAP_STATUS[res] && res !== 'marketplace' && !/\/(join|leave|register|members)/.test(path)) {
    const rs = reverseStatus(res, mock); const extra = res === 'roommates' ? normalizeRoommate : (x) => x;
    json = { ...json, data: mapRows(json.data, (x) => extra(rs(x))) };
  }
  if (m(path, /^\/students\/(me|profile)$/)) fn = normalizeProfile;
  else if (m(path, /^\/admin\/users(\/[^/]+)?$/)) fn = normalizeProfile;
  else if (m(path, /^\/admin\/reports(\/[^/]+)?$/) && method !== 'POST') fn = normalizeReport;
  else if (path === '/admin/moderation') fn = normalizeModeration;
  else if (m(path, /^\/posts(\/[^/]+)?$/)) fn = normalizePost;
  else if (m(path, /^\/posts\/[^/]+\/like$/)) fn = (d) => ({ ...d, likes_count: d.likes_count ?? d.like_count });
  else if (m(path, /^\/(marketplace(\/mine)?|accommodations(\/mine)?)(\/[^/]+)?$/) && !m(path, /\/status$/)) fn = normalizeImages;
  else if (m(path, /^\/study-groups(\/mine|\/[^/]+)?$/) && !m(path, /\/(join|leave)$/)) fn = normalizeGroup;
  else if (m(path, /^\/study-groups\/[^/]+\/members$/) || m(path, /^\/organizations\/[^/]+\/members$/)) fn = normalizeMember;
  else if (m(path, /^\/organizations(\/mine|\/[^/]+)?$/) && !m(path, /\/(join|leave)$/)) fn = normalizeOrg;
  else if (m(path, /^\/conversations(\/[^/]+)?$/)) fn = normalizeConversation;
  else if (path === '/verification/me') fn = normalizeMyVerification;
  else if (m(path, /^\/(verification|admin\/verifications(\/[^/]+)?)$/)) fn = normalizeVerification;
  else if (path === '/notifications') fn = normalizeNotification;
  else if (path === '/notifications/unread-count') fn = normalizeUnread;
  else if (m(path, /^\/conversations\/[^/]+\/messages$/) || m(path, /^\/messages\/[^/]+$/)) fn = normalizeMessage;
  else if (m(path, /^\/vendors(\/me|\/[^/]+)?$/) && method === 'GET') fn = normalizeVendor;
  else if (path === '/dashboard') {
    fn = (d) => ({ ...d, verification_status: d.verification_status === 'not_submitted' ? 'none' : d.verification_status, community_posts: mapRows(d.community_posts, normalizePost), marketplace_listings: mapRows(d.marketplace_listings, normalizeImages) });
  }
  const out = fn ? { ...json, data: mapRows(json.data, fn) } : json;
  // The server returns a page of messages newest first; a chat reads oldest first.
  if (!mock && method === 'GET' && (m(path, /^\/conversations\/[^/]+\/messages$/) || m(path, /^\/(study-groups|organizations)\/[^/]+\/messages$/)) && Array.isArray(out.data)) return { ...out, data: [...out.data].reverse() };
  return out;
}
