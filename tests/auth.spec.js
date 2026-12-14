import { test, expect } from '@playwright/test';
import { createBackend, mockSupabase } from './mock-supabase.js';

test.describe('Login form', () => {
  test('accepts browser-autofill values (set without React events) and shows busy feedback', async ({ page }) => {
    const backend = createBackend();
    backend.signedIn = false;
    backend.delay = 500;
    await mockSupabase(page, backend);

    await page.goto('#login');
    await page.evaluate(() => {
      document.getElementById('li-id').value = 'Owner@Example.com';
      document.getElementById('li-pw').value = 'Secret123';
    });

    const submit = page.locator('.auth button[type=submit]');
    await submit.click();
    await expect(submit).toContainText('در حال ورود');
    await expect(page.locator('header .su.on')).toBeVisible({ timeout: 10000 });

    expect(backend.logins.length).toBe(1);
    expect(backend.logins[0].email).toBe('owner@example.com');
    expect(backend.logins[0].password).toBe('Secret123');
  });

  test('empty login shows a Persian error', async ({ page }) => {
    const backend = createBackend();
    backend.signedIn = false;
    await mockSupabase(page, backend);
    await page.goto('#login');
    await page.locator('.auth button[type=submit]').click();
    await expect(page.locator('.err')).toContainText('ایمیل و رمز عبور را وارد کنید');
  });
});
