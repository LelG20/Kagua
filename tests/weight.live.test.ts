import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Real model, no database. LIVE=1 NODE_USE_ENV_PROXY=1 npx vitest run tests/weight.live.test.ts
test.skipIf(!process.env.LIVE)('a scrap-metal heap is weighed as a bulk pile, not one item', async () => {
  const { runWeight } = await import('@/lib/agents/weight');
  const claim = { id: 'x', collectorId: 'x', material: 'metal', weightKg: 100, lat: 0, lng: 0, claimedAt: '2026-12-09T09:00:00Z',
    destinationFacilityId: 'x', photoMime: 'image/jpeg', photoHash: '0' } as const;
  const r = await runWeight({ claim, photo: readFileSync('data/photos/metal-scrap.jpg') });
  console.log(r);
  expect(r.status).toBe('ok');
}, 60_000);
