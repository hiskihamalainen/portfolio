import { test, expect } from '@playwright/test';

const submit = async (page, address) => {
  await page.goto('/');
  await page.getByLabel('Website address').fill(address);
  await page.getByRole('button', { name: 'Scan' }).click();
};

test('the real server refuses a local address', async ({ page }) => {
  await submit(page, '127.0.0.1');
  await expect(page.getByRole('status')).toContainText('not allowed');
});

test('findings are shown as text, not as HTML', async ({ page }) => {
  await page.route('**/api/scan', (route) => route.fulfill({ json: {
    url: 'https://example.com/', status: 200,
    findings: [{ id: 'cookie', level: 'warn', title: '<img src=x>', detail: 'Missing Secure.', fix: '' }],
  } }));
  await submit(page, 'example.com');
  await expect(page.getByText('<img src=x>')).toBeVisible();
  await expect(page.locator('#findings img')).toHaveCount(0);
});
