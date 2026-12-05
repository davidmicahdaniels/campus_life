// Needs no login. Asks the real backend whether each documented endpoint exists, by reading the status code:
//   401 or 403 = the route exists and wants a token;  404 "Route not found" = the server does not have it yet.
//   node scripts/route-check.mjs [baseUrl]        (or: npm run check:routes)
// Exits 1 when a documented route is missing, so it can gate a release.
const base = (process.argv[2] || process.env.API_BASE || 'https://campus-life-backend-k2rd.onrender.com/api/v1').replace(/\/$/, '');
const ID = '00000000-0000-0000-0000-000000000000';
const ROUTES = [
  ['health', 'GET', '/health', true],
  ['students', 'GET', '/students/me'], ['students', 'GET', `/students/${ID}`], ['verification', 'GET', '/verification/me'],
  ['dashboard', 'GET', '/dashboard'], ['announcements', 'GET', '/announcements'], ['directory', 'GET', '/directory'],
  ['notifications', 'GET', '/notifications'], ['notifications', 'GET', '/notifications/unread-count'],
  ['marketplace', 'GET', '/marketplace'], ['marketplace', 'GET', '/marketplace/mine'],
  ['events', 'GET', '/events'], ['events', 'GET', '/events/mine'],
  ['services', 'GET', '/services'], ['food vendors', 'GET', '/food-vendors'], ['food vendors', 'GET', '/food-vendors/search'],
  ['accommodations', 'GET', '/accommodations'], ['roommates', 'GET', '/roommates'], ['roommates', 'GET', '/roommates/mine'],
  ['opportunities', 'GET', '/opportunities'],
  ['study groups', 'GET', '/study-groups'], ['study groups', 'GET', `/study-groups/${ID}`], ['study groups', 'GET', `/study-groups/${ID}/members`],
  ['organizations', 'GET', '/organizations'], ['organizations', 'GET', `/organizations/${ID}`], ['organizations', 'GET', `/organizations/${ID}/members`],
  ['vendors', 'GET', '/vendors'], ['vendors', 'GET', `/vendors/${ID}`],
  ['community', 'GET', '/posts'], ['community', 'GET', `/posts/${ID}`], ['community', 'GET', `/posts/${ID}/comments`],
  ['messages', 'GET', '/conversations'], ['messages', 'GET', `/conversations/${ID}`], ['messages', 'GET', `/conversations/${ID}/messages`],
  ['admin', 'GET', '/admin/dashboard'], ['admin', 'GET', '/admin/users'], ['admin', 'GET', '/admin/verifications'],
  ['admin', 'GET', '/admin/reports'], ['admin', 'GET', '/admin/moderation'], ['admin', 'GET', '/admin/announcements'], ['admin', 'GET', '/admin/directory'],
];
async function probe(method, path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(base + path, { method, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(70000) });
      if (res.status === 502 || res.status === 503) { await new Promise((r) => setTimeout(r, 4000)); continue; } // the server is waking up
      let json = null; try { json = await res.json(); } catch {}
      return { status: res.status, message: json?.message || '' };
    } catch (e) { if (attempt === 2) return { status: 0, message: e.message }; }
  }
  return { status: 503, message: 'still waking up' };
}
console.log(`Base: ${base}`);
const missing = []; const byGroup = {};
for (const [group, method, path] of ROUTES) {
  const r = await probe(method, path);
  const exists = r.status !== 404 && r.status !== 0 && r.status !== 503;
  (byGroup[group] ||= []).push(exists);
  if (!exists) missing.push(`${method} ${path} -> ${r.status} ${r.message}`);
  console.log(`${exists ? 'ok     ' : 'MISSING'} ${method.padEnd(6)} ${path}  (${r.status})`);
}
console.log('\nBy module:');
for (const [g, v] of Object.entries(byGroup)) console.log(`  ${v.every(Boolean) ? 'ok     ' : v.some(Boolean) ? 'partial' : 'MISSING'}  ${g} (${v.filter(Boolean).length}/${v.length})`);
if (missing.length) { console.log(`\n${missing.length} documented route(s) are not on the server:`); missing.forEach((m) => console.log('  ' + m)); process.exit(1); }
console.log('\nEvery documented route exists on the server.');
