import { test, expect } from '@playwright/test';
import { createBackend, mockSupabase, PNG } from './mock-supabase.js';

test.describe('Admin page with a mocked Supabase backend', () => {
  test('guest is asked to sign in', async ({ page }) => {
    const backend = createBackend();
    backend.signedIn = false;
    await mockSupabase(page, backend);
    await page.goto('#admin');
    await expect(page.locator('h2').filter({ hasText: 'برای مدیریت' })).toBeVisible();
    await expect(page.locator('.auth').getByRole('button', { name: 'ورود', exact: true })).toBeVisible();
  });

  test('signed-in non-admin sees access denied', async ({ page }) => {
    const backend = createBackend();
    backend.isAdmin = false;
    await mockSupabase(page, backend);
    await page.goto('#admin');
    await expect(page.locator('h2').filter({ hasText: 'دسترسی' })).toBeVisible();
    await expect(page.getByText('ندارید')).toBeVisible();
  });

  test('form validation shows Persian field errors and normalizes Persian digits', async ({ page }) => {
    const backend = createBackend();
    await mockSupabase(page, backend);
    await page.goto('#admin');
    await page.getByRole('button', { name: 'خودروی جدید' }).click();

    await page.locator('#ad-price').fill('۱۲۳۴۵');
    await expect(page.locator('#ad-price')).toHaveValue('12345');

    await page.getByRole('button', { name: 'ذخیره', exact: true }).click();
    await expect(page.locator('.err').filter({ hasText: 'شناسه باید' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'نام خودرو' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'برند را وارد کنید' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'قدرت باید' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'شتاب ۰ تا ۱۰۰' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'حداکثر سرعت' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'سال ساخت' })).toBeVisible();
    await expect(page.locator('.err').filter({ hasText: 'پیشرانه را وارد کنید' })).toBeVisible();
  });

  test('duplicate id shows the 23505 Persian message', async ({ page }) => {
    const backend = createBackend();
    await mockSupabase(page, backend);
    await page.goto('#admin');
    await page.getByRole('button', { name: 'خودروی جدید' }).click();
    await page.locator('#ad-id').fill('f296');
    await page.locator('#ad-name').fill('Duplicate Car');
    await page.locator('#ad-brand').fill('Test');
    await page.locator('#ad-price').fill('100000');
    await page.locator('#ad-hp').fill('500');
    await page.locator('#ad-zero_to_100').fill('3.5');
    await page.locator('#ad-top_speed').fill('300');
    await page.locator('#ad-year').fill('2024');
    await page.locator('#ad-seats').fill('2');
    await page.locator('#ad-engine').fill('V8');
    await page.getByRole('button', { name: 'ذخیره', exact: true }).click();
    await expect(page.locator('.adm-note').filter({ hasText: 'شناسه‌ی خودرو تکراری است' })).toBeVisible();
  });

  test('full admin flow: create, upload, cover, delete photo, hide/publish, delete car', async ({ page }) => {
    const backend = createBackend();
    await mockSupabase(page, backend);

    await page.goto('#admin');
    await expect(page.locator('.adm-row').filter({ hasText: 'Ferrari 296 GTB' })).toBeVisible();

    /* --- create --- */
    await page.getByRole('button', { name: 'خودروی جدید' }).click();
    await page.locator('#ad-id').fill('test-roadster');
    await page.locator('#ad-name').fill('Test Roadster');
    await page.locator('#ad-brand').fill('Test');
    await page.locator('#ad-category').selectOption('اسپرت');
    await page.locator('#ad-price').fill('99000');
    await page.locator('#ad-hp').fill('600');
    await page.locator('#ad-zero_to_100').fill('3.1');
    await page.locator('#ad-top_speed').fill('320');
    await page.locator('#ad-year').fill('2025');
    await page.locator('#ad-seats').fill('2');
    await page.locator('#ad-engine').fill('V8 توئین‌توربو');
    await page.locator('#ad-tagline').fill('Test tagline');
    await page.locator('#ad-description').fill('توضیح آزمایشی برای خودرو.');
    await page.getByRole('button', { name: 'ذخیره', exact: true }).click();

    await expect(page.locator('h2').filter({ hasText: 'ویرایش' })).toBeVisible();
    await expect(page.locator('.adm-media')).toBeVisible();
    expect(backend.cars.some((c) => c.id === 'test-roadster')).toBe(true);

    /* --- upload two photos --- */
    const photoInput = page.locator('.adm-media .adm-add input[type=file]').first();
    await photoInput.setInputFiles({ name: '01.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('.adm-photo')).toHaveCount(1);
    await photoInput.setInputFiles({ name: '02.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('.adm-photo')).toHaveCount(2);
    expect(backend.uploads.length).toBeGreaterThanOrEqual(2);

    const rowAfterUpload = backend.cars.find((c) => c.id === 'test-roadster');
    const firstPath = rowAfterUpload.photos[0];
    const secondPath = rowAfterUpload.photos[1];
    expect(firstPath).not.toBe(secondPath);

    /* --- make the second photo the cover --- */
    await page.locator('.adm-photo').nth(1).locator('button[title="تصویر اصلی"]').click();
    await expect(page.locator('.adm-photo').first().locator('.adm-cover')).toBeVisible();
    const order = () => backend.cars.find((c) => c.id === 'test-roadster').photos;
    await expect.poll(order).toEqual([secondPath, firstPath]);

    /* --- delete the first (cover) photo --- */
    await page.locator('.adm-photo').first().locator('button[title="حذف"]').click();
    await expect(page.locator('.adm-photo')).toHaveCount(1);
    await expect.poll(() => order().length).toBe(1);

    /* --- hide the car, verify it disappears from the public catalogue --- */
    await page.getByRole('button', { name: 'بازگشت به فهرست' }).click();
    const testRow = page.locator('.adm-row').filter({ hasText: 'Test Roadster' });
    await expect(testRow).toBeVisible();
    await testRow.getByRole('button', { name: 'خروج از انتشار' }).click();
    await expect(testRow.getByText('پیش‌نویس')).toBeVisible();

    await page.goto('#catalog');
    await expect(page.getByText('Test Roadster')).toHaveCount(0);
    await expect(page.getByText('Ferrari 296 GTB').first()).toBeVisible();

    /* --- publish again --- */
    await page.goto('#admin');
    const testRow2 = page.locator('.adm-row').filter({ hasText: 'Test Roadster' });
    await testRow2.getByRole('button', { name: 'انتشار', exact: true }).click();
    await expect(testRow2.getByText('منتشرشده')).toBeVisible();

    await page.goto('#catalog');
    await expect(page.getByText('Test Roadster').first()).toBeVisible();

    /* --- delete the car --- */
    await page.goto('#admin');
    const testRow3 = page.locator('.adm-row').filter({ hasText: 'Test Roadster' });
    page.once('dialog', (d) => d.accept());
    await testRow3.getByRole('button', { name: 'حذف', exact: true }).click();
    await expect(page.locator('.adm-row').filter({ hasText: 'Test Roadster' })).toHaveCount(0);
    await expect.poll(() => backend.cars.some((c) => c.id === 'test-roadster')).toBe(false);
  });
});
