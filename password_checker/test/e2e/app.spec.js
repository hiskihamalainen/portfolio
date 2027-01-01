import { test, expect } from '@playwright/test';

// The real service is never called in tests.
const API = 'https://api.pwnedpasswords.com/range/*';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const field = (page) => page.getByLabel('Password', { exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the MFA option changes the length rule', async ({ page }) => {
  await field(page).fill('eight ch');
  const rule = page.locator('[data-rule=length]');
  await expect(rule).toHaveClass('fail');
  await page.getByLabel('Used only with multi-factor').check();
  await expect(rule).toHaveClass('pass');
});

test('generate fills a password that passes', async ({ page }) => {
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.getByText('Passes the basic checks')).toBeVisible();
});

test('a breached password is reported', async ({ page }) => {
  await page.route(API, (route) => route.fulfill({
    headers: cors, body: '1E4C9B93F3F0682250B6CF8331B7EE68FD8:42',
  }));
  await field(page).fill('password');
  await page.getByRole('button', { name: 'Check data breaches' }).click();
  await expect(page.getByRole('status')).toContainText('42 times');
});

test('a network failure is reported', async ({ page }) => {
  await page.route(API, (route) => route.abort());
  await field(page).fill('password');
  await page.getByRole('button', { name: 'Check data breaches' }).click();
  await expect(page.getByRole('status')).toContainText('could not be completed');
});

test('the password is not stored in the browser', async ({ page }) => {
  await field(page).fill('a very secret sentence');
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});
