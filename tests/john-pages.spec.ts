import { test, expect } from './auth-utils';

test.slow();
test('can authenticate a specific user', async ({ getUserPage }) => {

  // Call the getUserPage fixture with users signin info to get authenticated session for user
  const customUserPage = await getUserPage('john@foo.com', 'changeme');

  // Navigate to the home page and wait for post-login indicator
  await customUserPage.goto('http://localhost:3000/');
  await expect(
    customUserPage.getByRole('button', { name: 'john@foo.com' })
  ).toBeVisible({ timeout: 10000 });
  await expect(
    customUserPage.getByRole('heading', { name: 'Welcome back to Mānoa Notes Exchange!' })
  ).toBeVisible();
  await expect(
    customUserPage.getByRole('button', { name: 'Go to My Home Page' })
  ).toHaveAttribute('href', '/home');
  await expect(
    customUserPage.getByRole('searchbox', { name: 'Search by department and course number' })
  ).toBeVisible();
  await expect(
    customUserPage.locator('.landing-hero-copy').getByRole('button', { name: 'Sign in' })
  ).toHaveCount(0);
  await expect(
    customUserPage.locator('.landing-hero-copy').getByRole('button', { name: 'Sign up' })
  ).toHaveCount(0);

  // Check the shared navbar from #2. Search inside the navbar only,
  // because the footer also has a 'Manoa Notes Exchange' link.
  const navbar = customUserPage.getByRole('navigation');
  await expect(
    navbar.getByRole('link', { name: 'Manoa Notes Exchange' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    navbar.getByRole('link', { name: 'My Home' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    navbar.getByRole('link', { name: 'Search Courses' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    navbar.getByRole('link', { name: 'Upload' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    navbar.getByRole('link', { name: 'Profile' })
  ).toBeVisible({ timeout: 5000 });

  // A regular user should not see the Admin link
  await expect(
    navbar.getByRole('link', { name: 'Admin' })
  ).toHaveCount(0);

});
