import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
  getAudit, getCollector, getPhoto, hitRateLimit, insertClaim, pastClaims, producerTotals,
  reviewQueue, saveAudit, setReview, similarPhotos, sql, upsertCollector,
} from '@/lib/db';
import type { ClaimInput, StoredClaim, Verdict } from '@/lib/types';

const live = !!process.env.DATABASE_URL;
const COLLECTOR = `test_${Date.now()}`;
const IP = `test-ip-${Date.now()}`;

const base: ClaimInput = {
  collectorId: COLLECTOR, material: 'PET', weightKg: 10, lat: -1.25, lng: 36.88,
  claimedAt: '2026-11-20T08:00:00Z', destinationFacilityId: 'rec-kariobangi',
  photo: Buffer.from([1, 2, 3]), photoMime: 'image/jpeg',
};
const verdict: Verdict = { decision: 'review', reasons: ['odd'], summaryEn: 'Check it', summarySw: 'Kagua' };

describe.skipIf(!live)('db', () => {
  let a: StoredClaim, b: StoredClaim;

  beforeAll(async () => {
    await upsertCollector(COLLECTOR, 'Test Collector', '2026-06-01T00:00:00Z');
    a = await insertClaim({ ...base, photoHash: '00000000000000ff' });
    b = await insertClaim({ ...base, weightKg: 12, claimedAt: '2026-11-21T08:00:00Z', photoHash: '00000000000000fe' });
  });
  afterAll(async () => {
    await sql`delete from claims where collector_id = ${COLLECTOR}`;
    await sql`delete from collectors where id = ${COLLECTOR}`;
    await sql`delete from rate_limits where ip = ${IP}`;
  });

  test('collector round-trips', async () => {
    expect(await getCollector(COLLECTOR)).toMatchObject({ id: COLLECTOR, displayName: 'Test Collector' });
    expect(await getCollector('nobody-here')).toBeNull();
  });
  test('pastClaims excludes the current claim', async () => {
    const past = await pastClaims(COLLECTOR, b.id);
    expect(past).toHaveLength(1);
    expect(past[0]).toMatchObject({ weightKg: 10, lat: -1.25, lng: 36.88 });
  });
  test('similarPhotos finds a near-identical hash', async () => {
    expect(await similarPhotos('00000000000000fe', b.id)).toContainEqual({ claimId: a.id, distance: 1 });
  });
  test('similarPhotos ignores demo and eval claims', async () => {
    const d = await insertClaim({ ...base, photoHash: '00000000000000fc', demoCase: 'test-demo' });
    expect((await similarPhotos('00000000000000fc', b.id)).map((m) => m.claimId)).not.toContain(d.id);
  });
  test('a claim from an unknown collector is stored, for the history agent to flag', async () => {
    const u = await insertClaim({ ...base, collectorId: `${COLLECTOR}-unknown`, photoHash: '00000000000000aa' });
    expect(u.collectorId).toBe(`${COLLECTOR}-unknown`);
    await sql`delete from claims where id = ${u.id}`;
  });
  test('a malformed claim id is simply not found', async () => {
    expect(await getPhoto('not-a-uuid')).toBeNull();
    expect(await getAudit("1' or '1'='1")).toBeNull();
  });
  test('photo bytes round-trip', async () => {
    expect(await getPhoto(a.id)).toEqual({ bytes: Buffer.from([1, 2, 3]), mime: 'image/jpeg' });
  });
  test('audit round-trips and feeds the review queue', async () => {
    await saveAudit(a.id, [], verdict);
    expect((await getAudit(a.id))!.verdict).toEqual(verdict);
    expect((await reviewQueue()).map((q) => q.claim.id)).toContain(a.id);
    await setReview(a.id, 'approve');
    expect((await reviewQueue()).map((q) => q.claim.id)).not.toContain(a.id);
    expect((await getAudit(a.id))!.reviewedDecision).toBe('approve');
    expect((await producerTotals()).find((t) => t.material === 'PET')!.kg).toBeGreaterThanOrEqual(10);
  });
  test('rate limit trips on the 11th hit', async () => {
    for (let i = 0; i < 10; i++) expect(await hitRateLimit(IP)).toBe(false);
    expect(await hitRateLimit(IP)).toBe(true);
  });
});
