import { readFileSync } from 'node:fs';
import { afterAll, expect, test } from 'vitest';
import { DEMO_CASES } from '@/data/demo-cases';

// Real model + real database. Run on purpose only: LIVE=1 NODE_USE_ENV_PROXY=1 npx vitest run tests/live.test.ts
test.skipIf(!process.env.LIVE)('genuine PET claim is audited end to end by real models', async () => {
  const { insertClaim, sql } = await import('@/lib/db');
  const { auditClaim } = await import('@/lib/audit');
  const { dHash } = await import('@/lib/tools/phash');
  const c = DEMO_CASES.find((d) => d.id === 'genuine')!;
  const photo = readFileSync(`data/photos/${c.photoFile}`);
  const claim = await insertClaim({ ...c.input, photo, photoMime: 'image/jpeg', photoHash: await dHash(photo), demoCase: 'live-test' });
  afterAll(() => sql`delete from claims where demo_case = 'live-test'`);
  const events: unknown[] = [];
  const verdict = await auditClaim(claim, photo, (e) => events.push(e));
  console.log(JSON.stringify(events, null, 1));
  const material = events.find((e: any) => e.type === 'agent' && e.result.agent === 'material') as any;
  expect(material.result.finding).not.toMatch(/unavailable/);
  expect(material.result.evidence.join(' ')).toMatch(/metal/);
  expect(['approve', 'review', 'reject']).toContain(verdict.decision);
}, 60_000);
