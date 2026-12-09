import { test, expect } from './auth-utils';

/**
 * Rating tests (#47).
 * john rates ICS 314 (rating again just updates his one rating, so this can run
 * any number of times), and a signed-out visitor who tries to rate is sent to Sign in.
 */
test.slow();

const openIcs314 = async (page: import('@playwright/test').Page) => {
  await page.goto('http://localhost:3000/search');
  const card = page.locator('.card', {
    has: page.getByRole('heading', { name: 'ICS 314', exact: true }),
  });
  await card.getByText('View materials').click();
  await expect(page).toHaveURL(/\/courses\/\d+$/, { timeout: 10000 });
};

test('john can rate a course and sees his rating', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await openIcs314(page);

  const courseRating = page.getByTestId('rate-course');
  await courseRating.getByRole('button', { name: 'Rate this course 4 out of 5' }).click();

  // The control switches to "Your rating" with 4 stars picked, and there's at least one rating.
  await expect(courseRating.getByText('Your rating:')).toBeVisible({ timeout: 10000 });
  await expect(courseRating.getByRole('button', { name: 'Rate this course 4 out of 5' }))
    .toHaveAttribute('aria-pressed', 'true');
  await expect(courseRating.getByText(/\d+ ratings?/)).toBeVisible();
});

test('a signed-out visitor who tries to rate is sent to Sign in', async ({ page }) => {
  await openIcs314(page);
  await page.getByTestId('rate-course').getByRole('button', { name: 'Rate this course 5 out of 5' }).click();
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });
});
