/**
 * A signed-in person never sees the marketing home page or the sign-in and register pages,
 * and a signed-out person never reaches a signed-in page.
 *   npx vite --port 5199 &  node scripts/auth-redirect-e2e.cjs      (demo mode)
 */
const { chromium } = require('playwright');
const APP = process.env.APP_URL || 'http://localhost:5199';
let fail = 0;
const check = (name, cond, extra = '') => { if (!cond) fail++; console.log(' ', cond ? 'ok  ' : 'FAIL', name, cond ? '' : extra); };

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const at = async (u) => { await p.goto(APP + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(600); return new URL(p.url()).pathname; };

  check('signed out: home page stays on /', (await at('/')) === '/');
  check('signed out: home page offers Log in', /log in/i.test(await p.locator('body').innerText()));
  for (const u of ['/dashboard', '/marketplace', '/events']) check(`signed out: ${u} goes to /login`, (await at(u)) === '/login');
  check('signed out: /admin goes to /admin/login', (await at('/admin')) === '/admin/login');

  await at('/login');
  await p.fill('input[type=email]', 'student@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]');
  await p.waitForTimeout(1500);
  check('sign-in lands on /dashboard', new URL(p.url()).pathname === '/dashboard', p.url());
  for (const u of ['/', '/login', '/register', '/forgot-password', '/onboarding']) check(`signed in: ${u} goes to /dashboard`, (await at(u)) === '/dashboard');
  await at('/dashboard');
  check('signed in: dashboard has no Log in or Create account', !/\blog in\b|create (an )?account/i.test(await p.locator('body').innerText()));
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  check('signed in: refresh stays on /dashboard', new URL(p.url()).pathname === '/dashboard');
  check('no page errors', errs.length === 0, errs[0]);
  await br.close(); process.exit(fail ? 1 : 0);
})();
