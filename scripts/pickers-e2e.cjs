/**
 * The project's own select and date picker replace the browser's: no native select or date input anywhere,
 * and both work by mouse and keyboard.
 *   npx vite --port 5199 &  node scripts/pickers-e2e.cjs      (demo mode)
 */
const { chromium } = require('playwright');
const APP = process.env.APP_URL || 'http://localhost:5199';
let fail = 0;
const check = (name, cond, extra = '') => { if (!cond) fail++; console.log(' ', cond ? 'ok  ' : 'FAIL', name, cond ? '' : extra); };
const ROUTES = ['/profile', '/marketplace', '/events', '/services', '/accommodation', '/roommates', '/study-groups', '/directory', '/food-vendors', '/announcements', '/opportunities', '/businesses'];
const NATIVE = 'select, input[type=date], input[type=time], input[type=datetime-local]';

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(APP + '/login', { waitUntil: 'networkidle' });
  await p.fill('input[type=email]', 'student@campus.edu'); await p.fill('input[type=password]', 'Password123!'); await p.click('button[type=submit]'); await p.waitForTimeout(1500);

  for (const r of ROUTES) { await p.goto(APP + r, { waitUntil: 'networkidle' }); await p.waitForTimeout(300); check(`${r} has no native select or date input`, (await p.locator(NATIVE).count()) === 0, `found ${await p.locator(NATIVE).count()}`); }

  await p.goto(APP + '/marketplace', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
  const box = p.locator('[role=combobox]').first();
  check('a dropdown is shown as a combobox', await box.count() === 1);
  await box.click();
  check('clicking opens the list', await p.locator('[role=listbox]').count() === 1);
  const n = await p.locator('[role=option]').count();
  check('the list has options', n > 1, String(n));
  await p.locator('[role=option]').nth(1).click();
  check('choosing an option closes the list', await p.locator('[role=listbox]').count() === 0);
  await p.waitForTimeout(600); // let the page settle on the chosen value before reading it
  const after = (await box.innerText()).trim();
  await box.focus(); await p.keyboard.press('ArrowDown');
  check('ArrowDown opens the list from the keyboard', await p.locator('[role=listbox]').count() === 1);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  check('arrow keys and Enter pick an option', (await box.innerText()).trim() !== after);
  await box.click(); await p.keyboard.press('Escape');
  check('Escape closes the list', await p.locator('[role=listbox]').count() === 0);
  await box.click(); await p.mouse.click(5, 5);
  check('clicking outside closes the list', await p.locator('[role=listbox]').count() === 0);

  await p.goto(APP + '/opportunities', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
  const create = p.getByRole('button', { name: /post|create|new|add/i }).first();
  if (await create.count()) {
    await create.click(); await p.waitForTimeout(500);
    const dateBtn = p.locator('button[aria-haspopup=dialog]').first();
    if (await dateBtn.count()) {
      await dateBtn.click();
      check('date button opens a calendar', await p.locator('[role=dialog][aria-label="Choose a date"]').count() === 1);
      await p.locator('[role=dialog] button[aria-label*="15 "]').first().click();
      check('picking a day shows it on the button', /15/.test(await dateBtn.innerText()), await dateBtn.innerText());
      check('the calendar closes after picking', await p.locator('[role=dialog][aria-label="Choose a date"]').count() === 0);
    } else check('the form has a date field', false, 'no date button found');
  } else check('the opportunities page has a create button', false);

  check('no page errors', errs.length === 0, errs[0]);
  await br.close(); process.exit(fail ? 1 : 0);
})();
