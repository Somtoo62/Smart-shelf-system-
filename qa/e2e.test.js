// End-to-end tests: browser -> dashboard -> REST API -> server logic (WBS 1.5.1)
// Owner: Peter Adepoju. Run: start the server (npm start in server/), then here:
//   npm install && npx playwright install chromium && npm run e2e
// Env: BASE_URL (default http://localhost:3000), ADMIN_PASSWORD, STAFF_PASSWORD
const { chromium } = require('playwright');
const assert = require('assert');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const ADMIN = process.env.ADMIN_PASSWORD || 'admin123';
const STAFF = process.env.STAFF_PASSWORD || 'staff123';
const send = (slot, weight) => fetch(`${BASE}/api/readings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slot, weight }) }).then(r => r.json());
const results = [];
async function test(id, name, fn) {
  const t0 = Date.now();
  try { const note = await fn(); results.push({ id, name, ok: true, note: note || '', ms: Date.now() - t0 }); console.log(`PASS ${id} ${name}${note ? ' - ' + note : ''}`); }
  catch (e) { results.push({ id, name, ok: false, note: e.message }); console.log(`FAIL ${id} ${name} - ${e.message}`); }
}
async function login(page, user, pass) {
  await page.goto(`${BASE}/index.html`);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(`${BASE}/index.html`);
  await page.fill('#user', user); await page.fill('#pass', pass); await page.click('#loginBtn');
  await page.waitForSelector('#appView:not([hidden])');
}
const countOf = (page, slot) => page.evaluate(s => {
  const card = [...document.querySelectorAll('.slot')].find(c => c.querySelector('h3').textContent.startsWith(`Slot ${s}:`));
  return card ? card.querySelector('.count').firstChild.textContent.trim() : null;
}, slot);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await test('E1', 'Wrong password is refused', async () => {
    await page.goto(`${BASE}/index.html`); await page.evaluate(() => sessionStorage.clear()); await page.goto(`${BASE}/index.html`);
    await page.fill('#user', 'staff'); await page.fill('#pass', 'wrong'); await page.click('#loginBtn');
    await page.waitForFunction(() => document.getElementById('loginErr').textContent.length > 0);
  });

  await test('E2', 'Staff dashboard shows all 3 slots after login', async () => {
    await send(1, 600); await send(2, 720); await send(3, 2080);
    await login(page, 'staff', STAFF);
    await page.waitForFunction(() => document.querySelectorAll('.slot').length === 3);
    assert.strictEqual(await countOf(page, 1), '12');
  });

  await test('T6', 'Removal visible on dashboard within 5 s (10 runs)', async () => {
    const times = [];
    let w = 600;
    for (let i = 0; i < 10; i++) {
      w -= 50; const expected = String(w / 50);
      const t0 = Date.now();
      await send(1, w);
      await page.waitForFunction(([e]) => {
        const card = [...document.querySelectorAll('.slot')].find(c => c.querySelector('h3').textContent.startsWith('Slot 1:'));
        return card && card.querySelector('.count').firstChild.textContent.trim() === e;
      }, [expected], { timeout: 5000 });
      times.push(Date.now() - t0);
    }
    const max = Math.max(...times), avg = Math.round(times.reduce((a, b) => a + b) / times.length);
    assert.ok(max < 5000);
    return `avg ${avg} ms, max ${max} ms (server+dashboard path)`;
  });

  await test('T3', 'Low-stock and empty alerts appear on the dashboard', async () => {
    await send(1, 100);                                   // 2 left -> low
    await page.waitForFunction(() => [...document.querySelectorAll('#alerts td')].some(td => /is low/.test(td.textContent)), null, { timeout: 5000 });
    await send(1, 0);                                     // empty
    await page.waitForFunction(() => [...document.querySelectorAll('#alerts td')].some(td => /is empty/.test(td.textContent)), null, { timeout: 5000 });
  });

  await test('T8', 'Restock list shows units needed', async () => {
    await page.waitForFunction(() => [...document.querySelectorAll('#restock tr')].some(tr => tr.textContent.includes('Lays') && tr.textContent.includes('20')), null, { timeout: 5000 });
  });

  await test('T4', 'Mismatched item shows a warning badge and clears when removed', async () => {
    await send(1, 600);
    await page.waitForFunction(() => document.querySelectorAll('.slot .badge.ok').length >= 1, null, { timeout: 5000 });
    await send(1, 720);                                   // 120 g item on a 50 g slot
    await page.waitForFunction(() => document.querySelectorAll('.slot .badge.mismatch').length === 1, null, { timeout: 5000 });
    assert.strictEqual(await countOf(page, 1), '12');    // count not corrupted
    await send(1, 600);
    await page.waitForFunction(() => document.querySelectorAll('.slot .badge.mismatch').length === 0, null, { timeout: 5000 });
  });

  await test('E3', 'Staff can mark an alert as done', async () => {
    await send(3, 0);
    await page.waitForSelector('#alerts button[data-ack]', { timeout: 5000 });
    const before = await page.locator('#alerts button[data-ack]').count();
    await page.locator('#alerts button[data-ack]').first().click();
    await page.waitForFunction(b => document.querySelectorAll('#alerts button[data-ack]').length < b, before, { timeout: 5000 });
    await send(3, 2080);
  });

  await test('T5a', 'Staff account cannot use the admin page', async () => {
    await page.goto(`${BASE}/admin.html`);
    await page.waitForSelector('text=Admin only');
    const status = await page.evaluate(async () => (await fetch('/api/slots/1', { method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${sessionStorage.getItem('token')}` }, body: JSON.stringify({ product: 'Hacked' }) })).status);
    assert.strictEqual(status, 403);
    return 'page blocked and API returns 403';
  });

  await test('T5b', 'Admin changes a slot product and staff view shows it', async () => {
    await login(page, 'admin', ADMIN);
    await page.goto(`${BASE}/admin.html`);
    await page.waitForSelector('[data-slot="2"][data-key="product"]');
    await page.fill('[data-slot="2"][data-key="product"]', 'Doritos Cool Ranch 120 g');
    await page.click('[data-save="2"]');
    await page.waitForFunction(() => /saved/.test(document.getElementById('msg').textContent));
    await page.goto(`${BASE}/index.html`);
    await page.waitForFunction(() => [...document.querySelectorAll('.slot h3')].some(h => h.textContent.includes('Cool Ranch')), null, { timeout: 5000 });
  });

  await test('E4', 'Log out returns to the login form', async () => {
    await page.click('#logout');
    await page.waitForSelector('#loginView:not([hidden])');
  });

  await browser.close();
  const passed = results.filter(r => r.ok).length;
  console.log(`\n${passed}/${results.length} end-to-end tests passed`);
  require('fs').writeFileSync('e2e-results.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  process.exit(passed === results.length ? 0 : 1);
})();
