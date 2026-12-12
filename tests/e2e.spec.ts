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

test('submitting the form streams a verdict, and "Audit another claim" brings the form back', async ({ page }) => {
  const agents = ['material', 'forensics', 'weight', 'destination', 'history'];
  const events = [
    { type: 'claim', claimId: 'c1', photoUrl: '/api/demo/genuine/photo' },
    ...agents.map((agent) => ({ type: 'agent', result: { agent, status: 'ok', confidence: 0.9, finding: `${agent} fine`, evidence: [] } })),
    { type: 'verdict', verdict: { decision: 'approve', reasons: [], summaryEn: 'Approved.', summarySw: 'Imeidhinishwa.' } },
  ];
  await page.route('/api/audit', (route) =>
    route.fulfill({ contentType: 'application/x-ndjson', body: events.map((e) => JSON.stringify(e)).join('\n') + '\n' }));
  await page.goto('/audit');
  await page.getByLabel('Photo', { exact: true }).setInputFiles('data/photos/hdpe-bales.jpg');
  await page.getByRole('button', { name: /Audit this claim/ }).click();
  await expect(page.getByRole('heading', { name: /^Verdict: Approve/ })).toBeVisible();
  await expect(page.getByLabel('Collector ID', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Audit another claim' }).click();
  await expect(page.getByLabel('Collector ID', { exact: true })).toBeVisible();
});
