import { test, expect } from '@playwright/test';

// Set E2E_OFFLINE_FONTS=1 on machines without internet (fonts fall back to system fonts).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    localStorage.setItem('dylan-island-v1', JSON.stringify({ tm: 'day', wx: 'clear', skyTip: 1 }));
  });
  if (process.env.E2E_OFFLINE_FONTS) {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  }
});

test('island boots with security headers, no JS errors and no CSP violations', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const res = await page.goto('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  // The portfolio page is the landing view; "Visit my island" opens the how-to-play guide.
  await expect(page.locator('#site')).toBeVisible();
  await page.click('#sPlay');
  await expect(page.locator('#welcome')).toBeVisible();
  await expect(page.locator('#welCtl')).toContainText(/Joystick|W A S D/);
  await page.click('#welPlay');
  await expect(page.locator('#welcome')).toBeHidden();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(errors).toEqual([]);
});

test('sound panel: music and effects can be switched off and a track picked', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  await page.click('#sPlay');
  await page.click('#welPlay');
  await page.click('#bSound');
  await expect(page.locator('#audov')).toBeVisible();
  await page.click('[data-trk="piano"]');
  await page.click('[data-mus="0"]');
  await page.click('[data-snd="0"]');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dylan-island-v1')));
  expect(saved.track).toBe('piano');
  expect(saved.music).toBe(false);
  expect(saved.sound).toBe(false);
});

test('quick view: resume content, dark mode persists, project sheet opens', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  const site = page.locator('#site');
  await expect(site).toBeVisible();
  await expect(site).toContainText('PROFESSIONAL SUMMARY');
  await expect(site).toContainText('iConsult Collaborative');
  await expect(site.locator('.code-ribbon')).toHaveCount(2);

  await page.click('#sTheme');
  await expect(page.locator('html')).toHaveClass(/qv-dark/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('dylan-island-v1')).siteTheme)).toBe('dark');

  await page.click('[data-proj="ledgerbull"]');
  await expect(page.locator('#modal')).toBeVisible();
  await expect(page.locator('#mTitle')).toHaveText('LedgerBull');
  await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toBeHidden();
  await expect(site).toBeVisible();
});

test('text resume works without the 3D engine', async ({ page }) => {
  await page.goto('/?static=1');
  await expect(page.locator('html')).toHaveClass(/static-mode/);
  await expect(page.locator('#resume h1')).toHaveText('Dylan Clement Butelho');
  await expect(page.locator('#resume h2')).toHaveCount(7);
  expect(await page.evaluate(() => window.__islandBooted)).toBeFalsy();
  await page.goto('/resume');
  await expect(page).toHaveURL(/static=1/);
});

test('health check and 404 page', async ({ request, page }) => {
  const health = await request.get('/api/health');
  expect(health.ok()).toBeTruthy();
  expect((await health.json()).status).toBe('ok');
  const res = await page.goto('/this-page-does-not-exist');
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Lost at sea');
});

test('portfolio nav: three-line menu on small screens, links on wide screens', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  const narrow = page.viewportSize().width <= 760;
  if (!narrow) {
    await expect(page.locator('#sBurger')).toBeHidden();
    await expect(page.locator('.s-links a[data-to="experience"]')).toBeVisible();
    return;
  }
  await expect(page.locator('#sBurger')).toBeVisible();
  await page.click('#sBurger');
  await expect(page.locator('#sMenu')).toBeVisible();
  await page.click('#sMenu a[data-to="experience"]');
  await expect(page.locator('#sMenu')).toBeHidden();
  await expect(page.locator('#s-experience')).toContainText('iConsult Collaborative');
  await expect(page.locator('#s-experience li')).toHaveCount(0);
});

test('portfolio sections show 3 cards, and Show more opens one section at a time', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  const visible = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null).length, sel);
  expect(await visible('#s-projects .pc')).toBe(3);
  expect(await visible('#s-skills .sk-g .skc')).toBe(3);
  await page.click('#s-skills .s-more');
  expect(await visible('#s-skills .sk-g .skc')).toBeGreaterThan(3);
  await page.click('#s-projects .s-more');
  expect(await visible('#s-projects .pc')).toBeGreaterThan(3);
  expect(await visible('#s-skills .sk-g .skc')).toBe(3);
});

test('wardrobe: option rows lay out with no overlapping buttons', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  await page.click('#sPlay');
  await page.click('#welPlay');
  await page.click('#bWard');
  await expect(page.locator('#wardrobe')).toBeVisible();
  const overlaps = await page.evaluate(() => {
    const r = [...document.querySelectorAll('#wOpts button')].map((b) => b.getBoundingClientRect());
    let n = 0;
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
      const a = r[i], b = r[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) n++;
    }
    return n;
  });
  expect(overlaps).toBe(0);
  await page.click('#wOpts [data-k="sh"][data-v="1"]');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dylan-island-v1')));
  expect(saved.look.sh).toBe(1);
});

test('hero: "Visit my island" button has the pointing arrow and opens the guide', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  await expect(page.locator('#sPlay')).toHaveText(/Visit my island/);
  await expect(page.locator('.play-wrap .play-arrow')).toBeVisible();
  await page.click('#sPlay');
  await expect(page.locator('#welcome')).toBeVisible();
});

test('portfolio sections use their own card themes', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__islandBooted === true)).toBe(true);
  await expect(page.locator('#s-experience .ticket')).toHaveCount(3);
  await expect(page.locator('#s-experience .ticket.res')).toContainText('Your team?');
  await expect(page.locator('#s-projects .pc-win').first()).toBeVisible();
  await expect(page.locator('#s-education .bus-top').first()).toBeVisible();
  await expect(page.locator('#s-certs .edu.cert').first()).toBeVisible();
  await expect(page.locator('#s-contact .ct.ct-chalk')).toBeVisible();
  await page.click('#s-experience .ticket.res [data-to="contact"]');
  await expect.poll(() => page.evaluate(() => { const s = document.getElementById('site'), c = document.getElementById('s-contact'); return Math.abs(s.scrollTop - (c.offsetTop - 70)) < 200; })).toBe(true);
});
