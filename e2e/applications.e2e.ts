import { expect, test, type Page } from '@playwright/test';

const STORAGE_KEY = 'job-applications';

// Each test gets a new browser context, so saved data starts empty.

function savedText(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
}

async function fillForm(page: Page, company: string, role: string) {
  await page.getByLabel('Company').fill(company);
  await page.getByLabel('Role').fill(role);
  await page.getByLabel('Applied date').fill('2026-01-15');
}

test('adding a job keeps it after a refresh', async ({ page }) => {
  await page.goto('/');
  await fillForm(page, 'Acme', 'Engineer');
  await page.getByRole('button', { name: 'Add application' }).click();

  const list = page.getByRole('list');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('Acme');
  await expect(list).toContainText('Engineer');

  await page.reload();

  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('Acme');
  await expect(list).toContainText('Engineer');
});

test('a company of only spaces is rejected', async ({ page }) => {
  await page.goto('/');
  await fillForm(page, '   ', 'Engineer');
  await page.getByRole('button', { name: 'Add application' }).click();

  await expect(page.getByRole('alert')).toHaveText('Enter a company and a role.');
  await expect(page.getByText('No applications yet.')).toBeVisible();
  expect(await savedText(page)).toBeNull();
});

test('broken saved data shows an error and is not changed', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => localStorage.setItem(key, 'broken'), STORAGE_KEY);
  await page.reload();

  await expect(
    page.getByRole('alert').filter({ hasText: 'Could not load your applications.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add application' })).toBeDisabled();
  await expect(page.getByText('Applications unavailable.')).toBeVisible();
  expect(await savedText(page)).toBe('broken');

  // Submit anyway. requestSubmit() bypasses the disabled button, so this
  // checks that the submit handler itself refuses to save.
  await fillForm(page, 'Acme', 'Engineer');
  await page.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(await savedText(page)).toBe('broken');

  await page.reload();

  await expect(
    page.getByRole('alert').filter({ hasText: 'Could not load your applications.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add application' })).toBeDisabled();
  expect(await savedText(page)).toBe('broken');
});
