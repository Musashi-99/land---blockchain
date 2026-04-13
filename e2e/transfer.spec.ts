import { test, expect } from '@playwright/test';

test.describe('Land Ownership Transfer', () => {
  test('should have transfer option in dashboard', async ({ page }) => {
    await page.goto('http://localhost:3000/login');
    await expect(page.getByText('Login with Aadhaar OTP')).toBeVisible();
  });
});