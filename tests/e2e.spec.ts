import { expect, test } from '@playwright/test';

test('home shows the six demo cases and the sample-data badge', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Run this case/ })).toHaveCount(6);
  await expect(page.getByText('Sample data').first()).toBeVisible();
});

test('the cement-kiln case is rejected and the destination card says why', async ({ page }) => {
  await page.goto('/audit?case=cement-kiln');
  await expect(page.getByRole('heading', { name: /Reject/ })).toBeVisible({ timeout: 75_000 });
  await expect(page.getByRole('region', { name: 'Destination' })).toContainText('cement_kiln');
});

test('the submit form is labelled', async ({ page }) => {
  await page.goto('/audit');
  for (const label of ['Collector ID', 'Material', 'Weight (kg)', 'Photo', 'Destination']) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible();
  }
});

test('the API docs describe the audit endpoint', async ({ page }) => {
  await page.goto('/docs');
  await expect(page.getByText('POST /api/audit').first()).toBeVisible();
});
