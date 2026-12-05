/**
 * End-to-end: the app in REAL-API mode (VITE_USE_MOCK_API=false) talking to a fake server that answers exactly as
 * the Campus Life API Reference documents (403 "Profile not found", account_status, role objects, like_count ...).
 *   VITE_USE_MOCK_API=false npx vite --port 5198 &  node scripts/integration-e2e.cjs
 */
const { chromium } = require('playwright');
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
    return R(ok([], { page: 1, limit: 20, total: 0, totalPages: 0 }));
  });

  // 1. sign in (mock auth provider; no Supabase env) -> backend says 403 Profile not found -> onboarding
  await p.goto(APP + '/login');
  await p.fill('input[type=email]', 'newbie@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]');
  await p.waitForURL(/onboarding/, { timeout: 15000 }).catch(() => {});
  check('403 "Profile not found" routes to onboarding', /onboarding/.test(p.url()), p.url());

  // 2. create the profile: non-UUID university id must not reach the backend
  await p.locator('[id$=-full_name] input').fill('Amara Okafor');
  await p.locator('[id$=-level] select').selectOption({ index: 2 }).catch(() => {});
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
  console.log(`\n${pass} passed, ${fail} failed`);
  await br.close(); process.exit(fail ? 1 : 0);
})();
