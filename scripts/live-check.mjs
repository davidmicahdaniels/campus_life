// Run against the REAL backend once you have a token:
//   API_TOKEN=<supabase access_token> node scripts/live-check.mjs [baseUrl]
// Checks /health, the response envelope and the documented keys of each module, then prints a report you can paste back.
const base = (process.argv[2] || process.env.API_BASE || 'https://campus-life-backend-k2rd.onrender.com/api/v1').replace(/\/$/, '');
const token = process.env.API_TOKEN;
const SPEC = {
  '/students/me': ['id', 'full_name', 'email', 'account_status', 'roles'],
  '/verification/me': ['status'],
  '/dashboard': ['student', 'verification_status', 'announcements', 'notifications'],
  '/announcements': ['id', 'title', 'priority', 'status', 'author'],
  '/directory': ['id', 'name', 'latitude', 'longitude'],
  '/notifications': [],
  '/notifications/unread-count': [],
  '/marketplace': ['id', 'title', 'listing_type', 'price', 'status', 'images', 'seller'],
  '/events': ['id', 'title', 'start_date', 'capacity', 'organizer', 'registered_count', 'spots_left'],
  '/services': ['id', 'title', 'category', 'provider'],
  '/food-vendors': ['id', 'business_name', 'owner'],
  '/accommodations': ['id', 'title', 'rent', 'available_rooms', 'images', 'owner'],
  '/roommates': ['id', 'budget', 'status', 'student'],
  '/opportunities': ['id', 'title', 'opportunity_type', 'publisher'],
  '/study-groups': ['id', 'name', 'member_count', 'creator'],
  '/organizations': ['id', 'name', 'member_count', 'creator'],
  '/vendors': ['id', 'business_name', 'verification_status'],
  '/posts': ['id', 'content', 'author', 'like_count', 'comment_count', 'liked_by_me'],
  '/conversations': ['id', 'participants', 'other_participant'],
  '/admin/dashboard': ['users', 'pending_verifications', 'open_reports'],
  '/admin/users': ['id', 'full_name', 'account_status', 'roles'],
  '/admin/verifications': ['id', 'status', 'student'],
  '/admin/reports': ['id', 'content_type', 'reason', 'status'],
  '/admin/moderation': ['id', 'action', 'admin'],
};
const t0 = Date.now();
async function get(path, auth = true) {
  const res = await fetch(base + path, { headers: { Accept: 'application/json', ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(70000) });
  let json = null; try { json = await res.json(); } catch {}
  return { status: res.status, json };
}
console.log(`Base: ${base}`);
const h = await get('/health', false).catch((e) => ({ status: 0, json: { message: e.message } }));
console.log(`/health -> ${h.status} ${h.json?.data?.status ?? h.json?.message ?? ''} (${Date.now() - t0} ms; first call can be slow while the server wakes)`);
if (!token) { console.log('No API_TOKEN set: stopping after /health.'); process.exit(h.status === 200 ? 0 : 1); }
let bad = 0;
for (const [path, keys] of Object.entries(SPEC)) {
  const r = await get(path).catch((e) => ({ status: 0, json: { message: e.message } }));
  const j = r.json; const problems = [];
  if (r.status !== 200) problems.push(`HTTP ${r.status} ${j?.message ?? ''}`);
  else {
    if (!j || j.success !== true || !('data' in j)) problems.push('envelope is not { success, message, data, meta }');
    const row = Array.isArray(j?.data) ? j.data[0] : j?.data;
    if (Array.isArray(j?.data) && !(j.meta && 'totalPages' in j.meta)) problems.push('list without meta.totalPages');
    if (row) { const miss = keys.filter((k) => !(k in row)); if (miss.length) problems.push('missing: ' + miss.join(', ')); }
    else if (Array.isArray(j?.data)) problems.push('(empty list, shape not checked)');
    if (path === '/notifications' || path === '/notifications/unread-count') console.log(`  ${path} sample:`, JSON.stringify(row ?? j?.data).slice(0, 300));
  }
  if (problems.some((p) => !p.startsWith('('))) bad++;
  console.log(problems.length ? (problems.every((p) => p.startsWith('(')) ? '  ~   ' : '  FAIL') : '  ok  ', path, problems.join(' | '));
}
console.log(`\n${bad} endpoint(s) differ from the reference`);
process.exit(bad ? 1 : 0);
