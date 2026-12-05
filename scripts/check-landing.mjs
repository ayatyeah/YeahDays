import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: process.env.E2E_BASE || 'http://localhost:3100' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/welcome');
  await page.locator('#hero-title').waitFor();
  mkdirSync('artifacts/landing-prime', { recursive: true });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `artifacts/landing-prime/welcome-${width}.png` });
  }
  await page.getByRole('button', { name: 'Try one question' }).click();
  await page.getByRole('button', { name: /Amazon S3: objects/ }).click();
  await page.getByRole('button', { name: 'Make it stick' }).click();
  await page.getByRole('textbox').fill('Photos in object storage, orders in a database.');
  await page.getByText('Compare with an example').click();
  await page.getByRole('link', { name: 'Create your own pathway' }).click();
  await page.waitForURL(url => url.searchParams.get('callbackUrl') === '/learn/new');
  assert.equal(new URL(page.url()).searchParams.get('callbackUrl'), '/learn/new');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
