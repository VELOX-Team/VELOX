import { test, expect } from '@playwright/test';

const ROUTES = [
  ['home', '.hero'],
  ['catalog', 'h2'],
  ['car-f296', 'h1'],
  ['compare', 'h2'],
  ['favs', 'h2'],
  ['login', '.auth'],
  ['signup', '.auth'],
  ['profile', '.auth'],
  ['admin', '.auth'],
  ['media', '.hero'],
];

test.describe('VELOX smoke test (Supabase blocked, fallback catalogue)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/*.supabase.co/**', (route) => route.abort());
  });

  for (const [route, selector] of ROUTES) {
    test(`#${route} renders without uncaught errors`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`#${route}`);
      await expect(page.locator('header .logo')).toBeVisible();
      await expect(page.locator(selector).first()).toBeVisible();
      await expect(page.locator('#boot-error')).toBeHidden();
      expect(errors, `uncaught errors on #${route}`).toEqual([]);
    });
  }

  test('fallback cars are visible when the backend is unreachable', async ({ page }) => {
    await page.goto('#catalog');
    await expect(page.getByRole('heading', { name: 'Ferrari 296 GTB' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Porsche 911' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'McLaren 720S' })).toBeVisible();
  });

  test('desktop and mobile screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('#home');
    await expect(page.locator('.hero')).toBeVisible();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: 'tests/screenshots/home-desktop.png', fullPage: true });

    await page.goto('#catalog');
    await expect(page.getByRole('heading', { name: 'Ferrari 296 GTB' })).toBeVisible();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: 'tests/screenshots/catalog-desktop.png', fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('#home');
    await expect(page.locator('.hero')).toBeVisible();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: 'tests/screenshots/home-mobile.png', fullPage: true });

    await page.goto('#catalog');
    await expect(page.getByRole('heading', { name: 'Ferrari 296 GTB' })).toBeVisible();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: 'tests/screenshots/catalog-mobile.png', fullPage: true });
  });

  test('white-screen guard appears when the main JS asset is blocked', async ({ page }) => {
    await page.route('**/assets/*.js', (route) => route.abort());
    await page.goto('');
    await expect(page.locator('#boot-error')).toBeVisible({ timeout: 12000 });
    await expect(page.locator('#boot-error')).toContainText('بارگذاری سایت انجام نشد');
  });
});
