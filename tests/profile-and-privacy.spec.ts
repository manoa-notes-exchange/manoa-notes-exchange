import { test, expect } from './auth-utils';

const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
const PROFILE_IMAGE_URL = new URL('/manoa-notes-icon.png', BASE_URL).toString();

/**
 * Smoke and form tests for Profile, Edit Profile, Privacy, and Sign-up (#55).
 */
test.slow();

test('Privacy page opens and displays its heading', async ({ page }) => {
  await page.goto(`${BASE_URL}/privacy`);
  await expect(
    page.getByRole('heading', { name: 'Privacy Policy', exact: true }),
  ).toBeVisible({ timeout: 10000 });
});

test('signed-out visitors are redirected from Profile and Edit Profile to Sign in', async ({ page }) => {
  await page.goto(`${BASE_URL}/profile`);
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });

  await page.goto(`${BASE_URL}/edit-profile`);
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });
});

test('signed-in user can update and view their profile details', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');

  await page.goto(`${BASE_URL}/profile`);
  await expect(
    page.getByRole('heading', { name: 'My Profile', exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('tab', { name: 'Uploads' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ratings' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page).toHaveURL(/\/edit-profile$/, { timeout: 10000 });
  await expect(
    page.getByRole('heading', { name: 'Edit Profile', exact: true }),
  ).toBeVisible();

  await page.getByLabel('Name').fill('John Doe');
  await page.getByLabel('Profile picture URL').fill(PROFILE_IMAGE_URL);
  await page.getByLabel('Major').fill('Computer Science');
  await expect(page.getByLabel('Email')).toHaveValue('john@foo.com');
  await expect(page.getByLabel('Email')).toHaveAttribute('readonly', '');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/profile$/, { timeout: 10000 });
  await expect(page.getByRole('heading', { name: 'John Doe' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'john@foo.com' })).toBeVisible();
  await expect(page.getByText('Computer Science', { exact: true })).toBeVisible();
  await expect(page.locator('.profile-card-avatar img'))
    .toHaveAttribute('src', PROFILE_IMAGE_URL);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'John Doe' })).toBeVisible();
  await expect(page.getByText('Computer Science', { exact: true })).toBeVisible();
});

test('Sign-up form shows the instructor request checkbox (#49)', async ({ page }) => {
  await page.goto(`${BASE_URL}/auth/signup`);
  await expect(
    page.getByRole('heading', { name: 'Sign up', exact: true }),
  ).toBeVisible({ timeout: 10000 });

  const instructorCheckbox = page.getByLabel('I teach at UH');
  await expect(instructorCheckbox).not.toBeChecked();
  await instructorCheckbox.check();
  await expect(instructorCheckbox).toBeChecked();
  await expect(
    page.getByText(/This sends a request to an administrator\./),
  ).toBeVisible();
});

test('uploader can edit their own uploaded material, and another user cannot edit it (#64)', async ({ getUserPage }) => {
  // john@foo.com has uploaded materials in the seed data (#64)
  const ownerPage = await getUserPage('john@foo.com', 'changeme');
  await ownerPage.goto('http://localhost:3000/profile');

  const editButton = ownerPage.getByRole('button', { name: 'Edit', exact: true }).first();
  await expect(editButton).toBeVisible({ timeout: 10000 });
  await editButton.click();

  // Fill in the updated title inside the Edit Material modal and submit
  const updatedTitle = `Updated Study Guide ${Date.now()}`;
  await ownerPage.getByLabel('Title').fill(updatedTitle);
  await ownerPage.getByRole('button', { name: 'Save changes' }).click();

  // Verify the updated title renders on the uploader's Profile
  await expect(ownerPage.locator('.profile-upload-title', { hasText: updatedTitle })).toBeVisible({ timeout: 10000 });

  // Verify another user (admin@foo.com) does not see or edit this material on their profile
  const otherPage = await getUserPage('admin@foo.com', 'changeme');
  await otherPage.goto('http://localhost:3000/profile');
  await expect(otherPage.getByText(updatedTitle)).toHaveCount(0);
});
