// The room computer's Resume.pdf viewer: pages load and the PDF downloads.
import { test, expect } from '@playwright/test';

test('resume PDF files are served', async ({ request }) => {
  const pdf = await request.get('/resume/Dylan_Clement_Butelho_Master_Resume.pdf');
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  const page1 = await request.get('/resume/page-1.png');
  expect(page1.status()).toBe(200);
});

test('text resume has a PDF download link', async ({ page }) => {
  await page.goto('/?static=1');
  const link = page.locator('a[download="Dylan_Clement_Butelho_Master_Resume.pdf"]');
  await expect(link).toHaveAttribute('href', '/resume/Dylan_Clement_Butelho_Master_Resume.pdf');
});

test('content exposes the resume files to the viewer', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__islandBooted === true || !!window.__islandFallback, null, { timeout: 30000 });
  const r = await page.evaluate(() => window.RESUME_FILES);
  expect(r.pages).toHaveLength(6);
  expect(r.pdf).toBe('/resume/Dylan_Clement_Butelho_Master_Resume.pdf');
});
