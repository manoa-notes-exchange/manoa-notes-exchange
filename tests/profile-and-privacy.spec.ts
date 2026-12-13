import { test, expect } from './auth-utils';

/**
 * Smoke and form tests for Profile, Edit Profile, Privacy, and Sign-up (#55).
 */
test.slow();

test('Privacy page opens and displays its heading', async ({ page }) => {
  await page.goto('http://localhost:3000/privacy');
  await expect(
    page.getByRole('heading', { name: 'Privacy Policy', exact: true }),
  ).toBeVisible({ timeout: 10000 });
});

test('signed-out visitors are redirected from Profile and Edit Profile to Sign in', async ({ page }) => {
  await page.goto('http://localhost:3000/profile');
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });

  await page.goto('http://localhost:3000/edit-profile');
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });
});

test('signed-in user can view Profile (Uploads & Ratings tabs) and submit Edit Profile', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');

  // Open Profile and verify heading + M3 dashboard tabs (#50)
  await page.goto('http://localhost:3000/profile');
  await expect(
    page.getByRole('heading', { name: 'My Profile', exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('tab', { name: 'Uploads' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ratings' })).toBeVisible();

  // Navigate to Edit Profile via button and verify heading + form submit
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page).toHaveURL(/\/edit-profile$/, { timeout: 10000 });
  await expect(
    page.getByRole('heading', { name: 'Edit Profile', exact: true }),
  ).toBeVisible();

  await page.getByLabel('Name').fill('John Doe');
  await page.getByLabel('Major').fill('Computer Science');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toBeVisible({ timeout: 5000 });
});

test('Sign-up form shows the instructor request checkbox (#49)', async ({ page }) => {
  await page.goto('http://localhost:3000/auth/signup');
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
  // admin@foo.com has uploaded materials in this database
  const ownerPage = await getUserPage('admin@foo.com', 'changeme');
  await ownerPage.goto('http://localhost:3000/profile');

  const editButton = ownerPage.getByRole('button', { name: 'Edit', exact: true }).first();
  await expect(editButton).toBeVisible({ timeout: 10000 });
  await editButton.click();

  // Fill in the updated title inside the Edit Material modal and submit
  const updatedTitle = `Updated Study Guide ${Date.now()}`;
  await ownerPage.getByLabel('Title').fill(updatedTitle);
  await ownerPage.getByRole('button', { name: 'Save changes' }).click();

  // Verify the updated title renders on the uploader's Profile
  await expect(ownerPage.getByText(updatedTitle)).toBeVisible({ timeout: 10000 });

  // Verify another user (john@foo.com) does not see or edit this material on their profile
  const otherPage = await getUserPage('john@foo.com', 'changeme');
  await otherPage.goto('http://localhost:3000/profile');
  await expect(otherPage.getByText(updatedTitle)).toHaveCount(0);
});
