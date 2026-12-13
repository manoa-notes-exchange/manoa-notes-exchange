import { test, expect } from '@playwright/test';

/**
 * Sign-up tests (#57, #56).
 * Capital letters in a hawaii.edu address are accepted, other domains are
 * refused, and an email that's already registered gets a message instead of
 * failing silently. Each run uses a new address, so it can run any number of times.
 */
test.slow();

const fillSignUp = async (page: import('@playwright/test').Page, email: string) => {
  await page.goto('http://localhost:3000/auth/signup');
  await page.locator('#signUpEmail').fill(email);
  await page.locator('#signUpPassword').fill('changeme');
  await page.locator('#confirmPassword').fill('changeme');
  await page.locator('form').getByRole('button', { name: 'Create account' }).click();
};

test('a hawaii.edu address with capital letters can sign up', async ({ page }) => {
  const email = `Signup.Test${Date.now()}@Hawaii.edu`;
  await fillSignUp(page, email);
  await expect(page).toHaveURL(/\/home/, { timeout: 15000 });
});

test('an address outside hawaii.edu is refused', async ({ page }) => {
  await fillSignUp(page, `someone${Date.now()}@gmail.com`);
  await expect(page.getByText('Email must be a hawaii.edu address')).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/signup/);
});

test('signing up again with a registered email shows a message', async ({ page, browser }) => {
  const email = `repeat.test${Date.now()}@hawaii.edu`;
  await fillSignUp(page, email);
  await expect(page).toHaveURL(/\/home/, { timeout: 15000 });

  // A second visitor tries the same address, with different capital letters.
  const other = await browser.newPage();
  await fillSignUp(other, email.toUpperCase());
  await expect(
    other.getByText('That email already has an account. Try signing in instead.'),
  ).toBeVisible({ timeout: 10000 });
  await expect(other).toHaveURL(/\/auth\/signup/);
  await other.close();
});
