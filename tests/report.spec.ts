import { test, expect } from './auth-utils';

/**
 * Report tests (#48).
 * john reports the first ICS 314 material, and the admin sees it on the Reports tab.
 * Reporting again keeps the first report, so this can run any number of times.
 * Nothing is removed here, so the seed data stays the same.
 */
test.slow();

const openIcs314 = async (page: import('@playwright/test').Page) => {
  await page.goto('http://localhost:3000/search?department=ICS');
  const card = page.locator('.card', {
    has: page.getByRole('heading', { name: 'ICS 314', exact: true }),
  });
  await card.getByText('View materials').click();
  await expect(page).toHaveURL(/\/courses\/\d+$/, { timeout: 10000 });
};

test('john can report a material and the admin sees it', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await openIcs314(page);

  const material = page.getByTestId('material-card').first();
  const title = (await material.locator('.resource-title').innerText()).trim();
  const reported = material.getByTestId('reported-note');

  if (await reported.count() === 0) {
    // The card can show before its buttons work (hydration), so retry the first click.
    const form = material.getByTestId('report-form');
    await expect(async () => {
      if (await form.count() === 0) {
        await material.getByRole('button', { name: `Report ${title}` }).click();
      }
      await expect(form).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15000 });

    await expect(form.getByRole('button', { name: 'Send report' })).toBeDisabled();
    await form.getByRole('combobox').selectOption('Spam or off-topic');
    await form.getByRole('button', { name: 'Send report' }).click();
  }
  await expect(reported).toBeVisible({ timeout: 10000 });

  const adminPage = await getUserPage('admin@foo.com', 'changeme');
  await adminPage.goto('http://localhost:3000/admin');
  await expect(
    adminPage.locator('tr', { hasText: title }).filter({ hasText: 'john@foo.com' }),
  ).toBeVisible({ timeout: 10000 });
});

test('a signed-out visitor who sends a report is sent to Sign in', async ({ page }) => {
  await openIcs314(page);
  const material = page.getByTestId('material-card').first();
  const title = (await material.locator('.resource-title').innerText()).trim();
  const form = material.getByTestId('report-form');
  await expect(async () => {
    if (await form.count() === 0) {
      await material.getByRole('button', { name: `Report ${title}` }).click();
    }
    await expect(form).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  await form.getByRole('combobox').selectOption('Copied exam');
  await form.getByRole('button', { name: 'Send report' }).click();
  await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 });
});
