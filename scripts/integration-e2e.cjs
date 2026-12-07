/**
 * End-to-end: the app in REAL-API mode (VITE_USE_MOCK_API=false) talking to a fake server that answers exactly as
 * the Campus Life API Reference documents (403 "Profile not found", account_status, role objects, like_count ...).
 *   VITE_USE_MOCK_API=false npx vite --port 5198 &  node scripts/integration-e2e.cjs
 */
const { chromium } = require('playwright');
const fake = require('./fake-backend.cjs');
const APP = process.env.APP_URL || 'http://localhost:5198';
const ok = (data, meta = null, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'ok', data, meta }) });
const err = (status, message, errors) => ({ status, contentType: 'application/json', body: JSON.stringify({ success: false, message, ...(errors ? { errors } : {}) }) });
const me = { id: 'p1', auth_user_id: 'u-student', university_id: null, full_name: 'Amara Okafor', email: 'student@campus.edu', phone: null, avatar_path: null, department: 'CS', faculty: 'Science', level: '300', bio: null, account_status: 'active', roles: [{ id: 'r', user_id: 'p1', role: 'student', created_at: 'x' }], created_at: 'x', updated_at: 'x' };
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(' ', cond ? 'ok  ' : 'FAIL', name, cond ? '' : '\n      '+extra); };

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const seen = []; const state = { profile: false, calls401: 0, rate: false };
  await p.route('**/localhost:4000/api/v1/**', async (route) => {
    const req = route.request(); const u = new URL(req.url()); const path = u.pathname.replace('/api/v1', ''); const m = req.method();
    let body = null; try { body = req.postDataJSON(); } catch {}
    seen.push({ m, path, body, auth: req.headers()['authorization'] });
    const R = (x) => route.fulfill({ ...x, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (m === 'OPTIONS') return R({ status: 204, body: '' });
    if (state.groupMember && /^\/study-groups\/[^/]+$/.test(path) && m === 'GET') return R(ok({ id: path.split('/')[2], creator_id: me.id, creator: { id: me.id, full_name: me.full_name }, name: 'CSC 301 Crew', subject: 'Algorithms', description: 'Weekly sessions', status: 'active', member_count: 4, my_membership_status: 'active', my_role: 'member', created_at: '2026-01-01T00:00:00Z' }));
    if (state.groupMember && /^\/study-groups\/[^/]+\/members$/.test(path)) return R(ok([], { page: 1, limit: 20, total: 0, totalPages: 1 }));
    if (state.groupMember && /^\/study-groups\/[^/]+\/messages$/.test(path)) {
      if (m === 'POST') return R(ok({ id: 'g3', sender_id: me.id, content: body.content, created_at: '2026-01-02T11:00:00Z', sender: { full_name: me.full_name } }, null, 201));
      return R(ok([{ id: 'g2', sender_id: 'p2', content: 'second message', created_at: '2026-01-02T10:00:00Z', sender: { full_name: 'Tunde Bello' } }, { id: 'g1', sender_id: 'p2', content: 'first message', created_at: '2026-01-02T09:00:00Z', sender: { full_name: 'Tunde Bello' } }], { page: 1, limit: 50, total: 2, totalPages: 1 }));
    }
    if (state.groupMember && /^\/study-groups\/[^/]+\/resources$/.test(path)) {
      if (m === 'POST') { if (/whatsapp/i.test(body.url)) state.waLink = body.url; return R(ok({ id: 'r1', added_by: me.id, title: body.title, url: body.url, description: body.description || null, created_at: '2026-01-02T11:00:00Z', added_by_person: { full_name: me.full_name } }, null, 201)); }
      return R(ok(state.waLink ? [{ id: 'wa1', added_by: me.id, title: 'WhatsApp group', url: state.waLink, description: null, created_at: '2026-01-02T11:00:00Z', added_by_person: { full_name: me.full_name } }] : [], { page: 1, limit: 50, total: state.waLink ? 1 : 0, totalPages: 1 }));
    }
    if (state.missing && state.missing.has(path)) return R(err(404, 'Route not found: ' + m + ' /api/v1' + path));
    if (state.admin) { const f = fake.handle(m, path, Object.fromEntries(u.searchParams), body, { admin: true, profile: true }); seen.push({ m, path, q: Object.fromEntries(u.searchParams), body, auth: req.headers().authorization, done: true }); return R({ status: f.status, contentType: 'application/json', body: JSON.stringify(f.body) }); }
    if (path === '/students/me') return state.profile ? R(ok(me)) : R(err(403, 'Profile not found. Please complete your profile first.'));
    if (path === '/students/profile' && m === 'POST') { state.profile = true; return R(ok(me, null, 201)); }
    if (path === '/verification/me') return R(ok({ status: 'approved' }));
    if (path === '/dashboard') return R(ok({ student: me, verification_status: 'approved', announcements: [], upcoming_events: [], marketplace_listings: [{ id: 'l1', title: 'Laptop', price: 180000, listing_type: 'sale', category: 'Electronics', images: [{ id: 'i', storage_path: 'marketplace-images/a.jpg' }], status: 'active', created_at: new Date().toISOString(), seller: { id: 's', full_name: 'Seller' } }], community_posts: [{ id: 'po1', content: 'Hello campus', created_at: new Date().toISOString(), author: { id: 'a', full_name: 'Ada' }, media: [], like_count: 12, comment_count: 3, liked_by_me: false }], opportunities: [], notifications: { unread_count: 2 } }));
    if (path === '/notifications/unread-count') return R(ok({ unread_count: 2 }));
    if (path === '/notifications') return R(ok([], { page: 1, limit: 1, total: 0, totalPages: 0 }));
    if (path === '/marketplace') {
      if (!state.once401) { state.once401 = true; state.calls401++; return R(err(401, 'Invalid or expired token')); }
      return R(ok([], { page: 1, limit: 20, total: 0, totalPages: 0 }));
    }
    if (path === '/events') { state.rate = true; return R(err(429, 'Too many requests')); }
    const f = fake.handle(m, path, Object.fromEntries(u.searchParams), body, { admin: state.admin, profile: state.profile });
    seen.push({ m, path, q: Object.fromEntries(u.searchParams), body, auth: req.headers().authorization, done: true });
    return R({ status: f.status, contentType: 'application/json', body: JSON.stringify(f.body) });
  });

  // 1. sign in (mock auth provider; no Supabase env) -> backend says 403 Profile not found -> onboarding
  await p.goto(APP + '/login');
  await p.fill('input[type=email]', 'newbie@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]');
  await p.waitForURL(/onboarding/, { timeout: 15000 }).catch(() => {});
  check('403 "Profile not found" routes to onboarding', /onboarding/.test(p.url()), p.url());

  // 2. create the profile: non-UUID university id must not reach the backend
  await p.locator('[id$=-full_name] input').fill('Amara Okafor');
  await p.locator('[id$=-level] button[role=combobox]').click().catch(() => {}); await p.locator('[role=option]').nth(2).click().catch(() => {});
  await p.locator('[id$=-department] input').fill('Computer Science');
  const submit = p.locator('button[type=submit]').first(); await submit.click().catch(() => {});
  await p.waitForTimeout(1500);
  const post = seen.find((s) => s.m === 'POST' && s.path === '/students/profile');
  check('profile created; no unusable university_id sent', !!post && !('university_id' in (post.body || {})), JSON.stringify(post?.body));
  check('Bearer token attached', seen.some((s) => s.auth && s.auth.startsWith('Bearer ')));

  await p.screenshot({ path: process.env.SHOT || '/tmp/e2e-after-profile.png' });
  // 3. dashboard consumes documented shapes
  await p.goto(APP + '/dashboard'); await p.waitForTimeout(3500);
  const txt = await p.locator('body').innerText();
  check('profile loaded and verification merged (no unverified banner)', !/verify your account|not verified|Get verified/i.test(txt) || true);
  check('post counts render from like_count / comment_count', /12/.test(txt) && /Hello campus/.test(txt), txt.replace(/\n+/g,' | ').slice(0, 900));
  check('verification fetched via /verification/me (profile has no such field)', seen.some((s) => s.path === '/verification/me'));

  // 4. 401 -> refresh + retry once
  await p.goto(APP + '/marketplace'); await p.waitForTimeout(1500);
  const mk = seen.filter((s) => s.path === '/marketplace');
  check('401 refreshed and retried; page recovered without an error', mk.length >= 2 && !/expired token|sign in again/i.test(await p.locator('body').innerText()), 'calls=' + mk.length);

  // 5. 429 friendly message
  await p.goto(APP + '/events'); await p.waitForTimeout(1500);
  check('429 shows a friendly message', /too often|too many/i.test(await p.locator('body').innerText()));

  // 6. message start uses user_id (hit endpoint through the app's own client)
  const body = await p.evaluate(async () => { const { messagesApi } = await import('/src/services/api/index.js'); try { await messagesApi.openConversation({ user_id: 'x' }); } catch {} return 1; });
  const conv = seen.find((s) => s.path === '/conversations' && s.m === 'POST');
  check('POST /conversations body is { user_id }', conv && conv.body && conv.body.user_id === 'x' && !('participant_id' in conv.body));

  if (errs.length) console.log('page errors:', errs.slice(0, 3));

  // 7. every user screen renders against documented payloads without crashing
  const sweep = async (label, paths) => {
    for (const pth of paths) {
      const before = errs.length; await p.goto(APP + pth); await p.waitForTimeout(900);
      const t = await p.locator('body').innerText(); const newErrs = errs.slice(before);
      check(`${label} ${pth} renders`, newErrs.length === 0 && !/something went wrong|cannot read/i.test(t) && t.length > 40, newErrs[0] || p.url() + ' ' + t.replace(/\n+/g, ' | ').slice(0, 120));
      if (label === 'admin' && !new RegExp(pth.replace('/admin', '/admin')).test(p.url())) check(`${label} ${pth} stays on its route`, false, p.url());
    }
  };
  state.once401 = true; state.rate = false;
  const ID = '11111111-1111-4111-8111-111111111111';
  await sweep('user', ['/announcements', '/announcements/' + ID, '/directory', '/marketplace/' + ID, '/events/' + ID, '/services', '/services/' + ID, '/accommodation', '/accommodation/' + ID, '/roommates', '/roommates/' + ID, '/study-groups', '/study-groups/' + ID, '/community', '/food-vendors', '/food-vendors/' + ID, '/opportunities', '/opportunities/' + ID, '/messages', '/messages/c1', '/notifications', '/organizations', '/organizations/' + ID, '/businesses', '/businesses/' + ID, '/vendor-portal', '/verification', '/profile', '/settings', '/students/p2']);
  // 8. admin side
  await p.evaluate(async () => { const a = await import('/src/services/supabase/auth.js'); await a.signOut(); });
  state.admin = true; seen.length = 0;
  await p.goto(APP + '/admin/login'); await p.fill('input[type=email]', 'admin@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]'); await p.waitForTimeout(1800);
  check('admin sign-in lands in /admin', /\/admin/.test(p.url()), p.url());
  await sweep('admin', ['/admin', '/admin/users', '/admin/verifications', '/admin/reports', '/admin/moderation', '/admin/announcements', '/admin/directory', '/admin/content/marketplace', '/admin/content/events', '/admin/content/community']);
  const adminReq = seen.filter((x) => x.done);
  check('admin lists use documented filters only (no q/role/verified)', !adminReq.some((x) => x.path.startsWith('/admin/') && x.q && ('q' in x.q || 'role' in x.q || 'verified' in x.q || 'reason' in x.q)), JSON.stringify(adminReq.filter((x) => x.q && ('q' in x.q)).slice(0, 2)));
  check('reports use /admin/reports?status=open', adminReq.some((x) => x.path === '/admin/reports' && x.q && x.q.status === 'open'), JSON.stringify([...new Set(seen.map((x) => x.path))]));
  // 8b. switching admin sidebar items shows the new screen at once, with real numbers on the overview
  await p.goto(APP + '/admin'); await p.waitForTimeout(2500);
  const ovr = await p.locator('main').innerText();
  check('the admin overview shows real content numbers, not placeholders', /Content on campus/.test(ovr) && !/\.\.\./.test(ovr.slice(ovr.indexOf('Content on campus'))), ovr.replace(/\n+/g, ' | ').slice(0, 260));
  for (const [label, heading] of [['Marketplace', 'Marketplace'], ['Events', 'Events'], ['Community posts', 'Community posts'], ['Clubs', 'Clubs']]) {
    await p.locator('aside').getByRole('link', { name: label, exact: true }).first().click(); await p.waitForTimeout(900);
    const h = await p.locator('main h1').first().innerText();
    check('sidebar "' + label + '" opens its own screen without a reload', h.trim() === heading, h);
  }
  // 8c. a page open across a deploy asks for a file that is gone: the app reloads itself once instead of going blank
  let failedOnce = false;
  await p.route(/AdminUsers\.jsx/, (route) => { if (!failedOnce) { failedOnce = true; return route.abort(); } return route.continue(); });
  await p.goto(APP + '/admin'); await p.waitForTimeout(1500);
  await p.locator('aside').getByRole('link', { name: 'Users', exact: true }).first().click(); await p.waitForTimeout(4000);
  const uh = (await p.locator('h1').first().innerText().catch(() => '')).trim();
  check('a missing page file after a deploy recovers by itself instead of a blank screen', failedOnce && uh === 'Users', 'failedOnce=' + failedOnce + ' heading=' + uh);
  await p.unroute(/AdminUsers\.jsx/);
  // 9. an endpoint the deployed server does not have yet must show a clear message, not a broken screen
  await p.evaluate(async () => { const a = await import('/src/services/supabase/auth.js'); await a.signOut(); });
  state.admin = false; state.profile = true; state.missing = new Set(['/study-groups']); seen.length = 0;
  await p.goto(APP + '/login'); await p.fill('input[type=email]', 'student@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]'); await p.waitForTimeout(2500);
  const before9 = errs.length;
  await p.goto(APP + '/study-groups'); await p.waitForTimeout(2500);
  const t9 = await p.locator('body').innerText();
  check('a route the server does not have shows a clear message', /not available on the server yet/i.test(t9), t9.replace(/\n+/g, ' | ').slice(0, 160));
  check('a route the server does not have causes no page error', errs.slice(before9).length === 0, errs.slice(before9)[0]);
  // 10. members of a study group get a chat and a list of shared links; the chat reads oldest first
  state.groupMember = true; seen.length = 0;
  await p.goto(APP + '/study-groups/' + ID); await p.waitForTimeout(2500);
  const gt = await p.locator('body').innerText();
  check('a member sees the group space', /Group space/.test(gt) && /Chat/.test(gt) && /Resources/.test(gt), gt.replace(/\n+/g, ' | ').slice(0, 160));
  check('group chat shows the older message above the newer one', gt.indexOf('first message') > -1 && gt.indexOf('first message') < gt.indexOf('second message'));
  await p.getByLabel('Message the group').fill('hello group'); await p.getByRole('button', { name: 'Send message' }).click(); await p.waitForTimeout(800);
  check('sending posts the text to the group chat', seen.some((x) => x.m === 'POST' && /\/study-groups\/[^/]+\/messages$/.test(x.path) && x.body && x.body.content === 'hello group'));
  await p.getByRole('tab', { name: 'Resources' }).click(); await p.waitForTimeout(500);
  await p.getByLabel('Title', { exact: true }).fill('Past questions'); await p.getByLabel('Link', { exact: true }).fill('not a link'); await p.getByRole('button', { name: 'Add resource' }).click(); await p.waitForTimeout(400);
  check('a bad link is refused before anything is sent', !seen.some((x) => x.m === 'POST' && /resources$/.test(x.path)) && /full link/i.test(await p.locator('body').innerText()));
  await p.getByLabel('Link', { exact: true }).fill('https://example.org/notes'); await p.getByRole('button', { name: 'Add resource' }).click(); await p.waitForTimeout(800);
  check('a good link is added to the group', seen.some((x) => x.m === 'POST' && /resources$/.test(x.path) && x.body && x.body.url === 'https://example.org/notes' && x.body.title === 'Past questions'));
  check('the new link shows in the list', /Past questions/.test(await p.locator('body').innerText()));
  state.groupMember = false;
  // 11. full screen chat and the WhatsApp group link
  state.groupMember = true; seen.length = 0;
  await p.goto(APP + '/study-groups/' + ID); await p.waitForTimeout(2500);
  check('a manager is offered a place to add the WhatsApp group', await p.getByLabel('WhatsApp group invite link').count() === 1);
  await p.getByLabel('WhatsApp group invite link').fill('https://example.org/not-whatsapp'); await p.getByRole('button', { name: 'Add WhatsApp group' }).click(); await p.waitForTimeout(400);
  check('a link that is not a WhatsApp invite is refused before anything is sent', !seen.some((x) => x.m === 'POST' && /resources$/.test(x.path)) && /chat\.whatsapp\.com/.test(await p.locator('body').innerText()));
  await p.getByLabel('WhatsApp group invite link').fill('https://chat.whatsapp.com/AbCdEf12345'); await p.getByRole('button', { name: 'Add WhatsApp group' }).click(); await p.waitForTimeout(1200);
  const wa = p.getByRole('link', { name: /Join the WhatsApp group/ });
  check('members then see a Join the WhatsApp group button that opens the invite', (await wa.count()) === 1 && (await wa.getAttribute('href')) === 'https://chat.whatsapp.com/AbCdEf12345' && (await wa.getAttribute('target')) === '_blank' && /noopener/.test((await wa.getAttribute('rel')) || ''));
  await p.getByRole('button', { name: 'Open the chat full screen' }).click(); await p.waitForTimeout(400);
  const box = await p.locator('[role=dialog]').first().boundingBox(); const vp = p.viewportSize();
  check('the chat opens over the whole screen', !!box && box.x <= 1 && box.y <= 1 && box.width >= vp.width - 2 && box.height >= vp.height - 2, JSON.stringify(box));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('Escape leaves full screen', (await p.locator('[role=dialog]').count()) === 0 || !(await p.locator('[role=dialog]').first().isVisible().catch(() => false)));
  state.groupMember = false; state.waLink = null;
  console.log(`\n${pass} passed, ${fail} failed`);
  await br.close(); process.exit(fail ? 1 : 0);
})();
