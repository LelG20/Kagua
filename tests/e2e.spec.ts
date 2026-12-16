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
  for (const label of ['Collector ID', 'Material', 'Weight (kg)', 'Photo', 'Collection centre', 'Destination']) {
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

test('"Find the centre nearest me" picks the nearest registered centre, and the device location is sent with the claim', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -1.2850, longitude: 36.8400, accuracy: 30 }); // about 0.4 km from the Gikomba sample centre
  let sent: string | null = null;
  await page.route('/api/audit', (route) => { sent = route.request().postData(); return route.fulfill({ status: 400, json: { error: 'stop here' } }); });

  await page.goto('/audit');
  await page.getByRole('button', { name: /Find the centre nearest me/ }).click();
  await expect(page.getByLabel('Collection centre', { exact: true })).toHaveValue('cp-gikomba');
  await expect(page.getByText(/0\.\d km from you now/)).toBeVisible();

  await page.getByLabel('Photo', { exact: true }).setInputFiles('data/photos/hdpe-bales.jpg');
  await page.getByRole('button', { name: /Audit this claim/ }).click();
  await expect(page.getByText('stop here')).toBeVisible();
  for (const field of ['name="collectionPointId"\r\n\r\ncp-gikomba', 'name="deviceLat"\r\n\r\n-1.285', 'name="deviceAccuracyM"\r\n\r\n30'])
    expect(sent).toContain(field);
});

test('a centre far from the phone is flagged before sending', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -4.0300, longitude: 39.6800, accuracy: 30 }); // in Mombasa
  await page.goto('/audit');
  const centre = page.getByLabel('Collection centre', { exact: true });
  await centre.focus();
  await expect(page.getByText(/far from this centre/)).toBeVisible();
  await expect(centre.locator('option').first()).toHaveText(/Kongowea, Mombasa · 0\.0 km/);
});
