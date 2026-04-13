import { test, expect } from '@playwright/test';

test.describe('Land Registration Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000/login');
  });

  test('should display login page with Aadhaar OTP option', async ({ page }) => {
    await expect(page.getByText('Login to Land Registry')).toBeVisible();
    await expect(page.getByText('Login with Aadhaar OTP')).toBeVisible();
  });
});

test.describe('Public Verification Portal', () => {
  test('should display landing page', async ({ page }) => {
    await page.goto('http://localhost:3000/');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Verify Land' })).toBeVisible();
  });

  test('should show error for non-existent parcel', async ({ page }) => {
    await page.goto('http://localhost:3000/verify');
    await page.getByPlaceholder('Enter survey number').fill('INVALID-123');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByText('Parcel not found')).toBeVisible();
  });
});

test.describe('QR Code Verification', () => {
  test('should handle invalid QR code', async ({ page }) => {
    await page.goto('http://localhost:3000/qr/INVALID');
    await expect(page.getByText(/not found/i)).toBeVisible({ timeout: 10000 });
  });
});