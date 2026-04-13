import { test, expect } from '@playwright/test';

test.describe('Public Verification Portal', () => {
  test('should display landing page', async ({ page }) => {
    await page.goto('http://localhost:3000/');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Verify Land' })).toBeVisible();
  });

  test('should show search input on verify page', async ({ page }) => {
    await page.goto('http://localhost:3000/verify');
    await expect(page.getByPlaceholder('Enter survey number')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
  });

  test('should show error for non-existent parcel', async ({ page }) => {
    await page.goto('http://localhost:3000/verify');
    await page.getByPlaceholder('Enter survey number').fill('INVALID-123');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByText('Parcel not found')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('QR Code Verification', () => {
  test('should handle invalid QR code', async ({ page }) => {
    await page.goto('http://localhost:3000/qr/INVALID');
    await expect(page.getByText(/not found|error/i)).toBeVisible({ timeout: 10000 });
  });
});