import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { AuditEvent, Verdict } from '@/lib/types';

const db = vi.hoisted(() => ({
  hitRateLimit: vi.fn(async () => false),
  insertClaim: vi.fn(async (c: any) => ({ ...c, id: 'claim-1', photo: undefined })),
  getDemoCache: vi.fn(async (): Promise<AuditEvent[] | null> => null),
  setDemoCache: vi.fn(async () => {}),
  getPhoto: vi.fn(async () => null as { bytes: Buffer; mime: string } | null),
  getAudit: vi.fn(async () => null as any),
  setReview: vi.fn(async () => {}),
}));
vi.mock('@/lib/db', () => db);

const verdict: Verdict = { decision: 'approve', reasons: [], summaryEn: 'ok', summarySw: 'sawa' };
const auditClaim = vi.hoisted(() => vi.fn());
vi.mock('@/lib/audit', () => ({ auditClaim }));

const audit = await import('@/app/api/audit/route');
const demo = await import('@/app/api/demo/[caseId]/route');
const photoRoute = await import('@/app/api/photo/[claimId]/route');
const demoPhoto = await import('@/app/api/demo/[caseId]/photo/route');
const review = await import('@/app/api/review/[claimId]/route');
const places = await import('@/app/api/places/route');

const JPEG = readFileSync('data/photos/cans-sacks.jpg');
const fields = {
  collectorId: 'sample-amina', material: 'PET', weightKg: '35', lat: '-1.2526', lng: '36.8812',
  claimedAt: '2026-12-09T09:30:00Z', destinationFacilityId: 'rec-kariobangi',
};

function form(over: Record<string, string | null> = {}, photo: Blob | null = new Blob([JPEG], { type: 'image/jpeg' })) {
  const f = new FormData();
  for (const [k, v] of Object.entries({ ...fields, ...over })) if (v !== null) f.set(k, v);
  if (photo) f.set('photo', photo, 'photo.jpg');
  return new Request('http://x/api/audit', { method: 'POST', body: f, headers: { 'x-forwarded-for': '1.2.3.4' } });
}

const lines = async (res: Response) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l));

beforeEach(() => {
  vi.clearAllMocks();
  auditClaim.mockImplementation(async (_c, _p, emit) => {
    emit({ type: 'agent', result: { agent: 'material', status: 'ok', confidence: 0.9, finding: 'PET', evidence: [] } });
    emit({ type: 'verdict', verdict });
    return verdict;
  });
});

describe('POST /api/audit validation', () => {
  test.each([
    ['a 12 MB photo', form({}, new Blob([new Uint8Array(12 * 1024 * 1024)], { type: 'image/jpeg' })), 'Photo must be 4 MB or smaller'],
    ['a PDF', form({}, new Blob(['%PDF-1.4 hello'], { type: 'application/pdf' })), 'Photo must be JPEG, PNG or WebP'],
    ['a PDF that claims to be a JPEG', form({}, new Blob(['%PDF-1.4 hello'], { type: 'image/jpeg' })), 'Photo must be JPEG, PNG or WebP'],
    ['no photo', form({}, null), 'A photo is required'],
    ['weight -5', form({ weightKg: '-5' }), 'weightKg'],
    ['weight 5000', form({ weightKg: '5000' }), 'weightKg'],
    ['no collectorId', form({ collectorId: null }), 'collectorId'],
    ['an unknown material', form({ material: 'uranium' }), 'material'],
    ['a bad date', form({ claimedAt: 'yesterday' }), 'claimedAt'],
    ['device latitude without longitude', form({ deviceLat: '-1.25' }), 'deviceLat'],
  ])('%s → 400 and nothing stored', async (_name, req, message) => {
    const res = await audit.POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(message);
    expect(db.insertClaim).not.toHaveBeenCalled();
    expect(auditClaim).not.toHaveBeenCalled();
  });
});

describe('POST /api/audit', () => {
  test('the 11th request in an hour → 429', async () => {
    db.hitRateLimit.mockResolvedValueOnce(true);
    const res = await audit.POST(form());
    expect(res.status).toBe(429);
    expect(db.hitRateLimit).toHaveBeenCalledWith('1.2.3.4');
    expect(db.insertClaim).not.toHaveBeenCalled();
  });

  test('a valid form streams NDJSON ending in the verdict', async () => {
    const res = await audit.POST(form());
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/x-ndjson');
    const events = await lines(res);
    expect(events[0]).toEqual({ type: 'claim', claimId: 'claim-1', photoUrl: '/api/photo/claim-1' });
    expect(events.at(-1)).toEqual({ type: 'verdict', verdict });
    const stored = db.insertClaim.mock.calls[0][0];
    expect(stored).toMatchObject({ collectorId: 'sample-amina', weightKg: 35, photoMime: 'image/jpeg', isSample: false });
    expect(stored.photoHash).toMatch(/^[0-9a-f]{16}$/);
  });

  test('device location is stored with the claim when sent', async () => {
    await lines(await audit.POST(form({ deviceLat: '-1.2601', deviceLng: '36.8900', deviceAccuracyM: '25' })));
    expect(db.insertClaim.mock.calls[0][0].device).toEqual({ lat: -1.2601, lng: 36.89, accuracyM: 25 });
  });

  test('a failure mid-audit ends the stream with an error event', async () => {
    auditClaim.mockRejectedValueOnce(new Error('db down'));
    const events = await lines(await audit.POST(form()));
    expect(events.at(-1)).toEqual({ type: 'error', message: 'The audit could not finish. Please try again.' });
  });
});

describe('GET /api/demo/[caseId]', () => {
  const ctx = (caseId: string) => ({ params: Promise.resolve({ caseId }) });

  test('an unknown case → 404', async () => {
    expect((await demo.GET(new Request('http://x'), ctx('nope'))).status).toBe(404);
  });

  test('demo replay uses cache', async () => {
    vi.useFakeTimers();
    const cached: AuditEvent[] = [{ type: 'claim', claimId: 'c', photoUrl: '/api/photo/c' }, { type: 'verdict', verdict }];
    db.getDemoCache.mockResolvedValueOnce(cached);
    const res = await demo.GET(new Request('http://x'), ctx('genuine'));
    const body = res.text();
    await vi.advanceTimersByTimeAsync(1000);
    vi.useRealTimers();
    expect((await body).trim().split('\n').map((l) => JSON.parse(l))).toEqual(cached);
    expect(auditClaim).not.toHaveBeenCalled();
    expect(db.insertClaim).not.toHaveBeenCalled();
    expect(db.hitRateLimit).not.toHaveBeenCalled();
  });

  test('a cache miss runs the case live and caches it', async () => {
    const events = await lines(await demo.GET(new Request('http://x'), ctx('genuine')));
    expect(events.at(-1)).toEqual({ type: 'verdict', verdict });
    expect(db.insertClaim.mock.calls[0][0]).toMatchObject({ demoCase: 'genuine', collectorId: 'sample-wanjiru' });
    expect(db.setDemoCache).toHaveBeenCalledWith('genuine', events);
  });

  test('a run with an unavailable agent is not cached', async () => {
    auditClaim.mockImplementationOnce(async (_c, _p, emit) => {
      emit({ type: 'agent', result: { agent: 'material', status: 'warn', confidence: 0.6, finding: 'material unavailable: 429', evidence: [] } });
      emit({ type: 'verdict', verdict });
      return verdict;
    });
    await lines(await demo.GET(new Request('http://x'), ctx('genuine')));
    expect(db.setDemoCache).not.toHaveBeenCalled();
  });
});

describe('GET /api/photo/[claimId]', () => {
  const ctx = { params: Promise.resolve({ claimId: 'claim-1' }) };
  test('serves the stored bytes, cached forever', async () => {
    db.getPhoto.mockResolvedValueOnce({ bytes: JPEG, mime: 'image/jpeg' });
    const res = await photoRoute.GET(new Request('http://x'), ctx);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(Buffer.from(await res.arrayBuffer()).equals(JPEG)).toBe(true);
  });
  test('missing → 404', async () => {
    expect((await photoRoute.GET(new Request('http://x'), ctx)).status).toBe(404);
  });
});

describe('GET /api/demo/[caseId]/photo', () => {
  const ctx = (caseId: string) => ({ params: Promise.resolve({ caseId }) });
  test('serves the case photo as JPEG', async () => {
    const res = await demoPhoto.GET(new Request('http://x'), ctx('genuine'));
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(Buffer.from(await res.arrayBuffer()).equals(readFileSync('data/photos/hdpe-bales.jpg'))).toBe(true);
  });
  test('an unknown case → 404', async () => {
    expect((await demoPhoto.GET(new Request('http://x'), ctx('nope'))).status).toBe(404);
  });
});

describe('POST /api/review/[claimId]', () => {
  const ctx = { params: Promise.resolve({ claimId: 'claim-1' }) };
  const post = (body: unknown) => review.POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), ctx);

  test('records a decision on a claim waiting for review', async () => {
    db.getAudit.mockResolvedValueOnce({ verdict: { ...verdict, decision: 'review' } });
    expect((await post({ decision: 'reject' })).status).toBe(200);
    expect(db.setReview).toHaveBeenCalledWith('claim-1', 'reject');
  });
  test('a bad decision → 400', async () => {
    expect((await post({ decision: 'maybe' })).status).toBe(400);
    expect(db.setReview).not.toHaveBeenCalled();
  });
  test('an unknown claim → 404', async () => {
    expect((await post({ decision: 'approve' })).status).toBe(404);
  });
  test('a claim that was not sent to review → 409', async () => {
    db.getAudit.mockResolvedValueOnce({ verdict });
    expect((await post({ decision: 'approve' })).status).toBe(409);
    expect(db.setReview).not.toHaveBeenCalled();
  });
});

describe('GET /api/places', () => {
  const get = (q: string) => places.GET(new Request(`http://x/api/places?${q}`, { headers: { 'x-forwarded-for': '1.2.3.4' } }));
  const google = vi.fn();
  beforeEach(() => { vi.stubEnv('GOOGLE_MAPS_API_KEY', 'test-key'); vi.stubGlobal('fetch', google); google.mockReset(); });

  test('without a Maps key → 503', async () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', '');
    expect((await get('q=gikomba&session=abcdefgh')).status).toBe(503);
  });

  test.each([['no session', 'q=gikomba'], ['a one-letter query', 'q=g&session=abcdefgh'], ['a place id with a slash', 'id=abc/../../x&session=abcdefgh']])(
    '%s → 400 without calling Google', async (_n, q) => {
      expect((await get(q)).status).toBe(400);
      expect(google).not.toHaveBeenCalled();
    });

  test('suggestions are limited to Kenya, biased near the sender, and mapped to main and secondary text', async () => {
    google.mockResolvedValueOnce(Response.json({ suggestions: [
      { placePrediction: { placeId: 'ChIJgikomba01', text: { text: 'Gikomba Market, Nairobi' },
        structuredFormat: { mainText: { text: 'Gikomba Market' }, secondaryText: { text: 'Nairobi, Kenya' } } } },
      { queryPrediction: { text: { text: 'gikomba hotels' } } },
    ] }));
    const res = await get('q=gikomba&session=abcdefgh&near=-1.28,36.83');
    expect(await res.json()).toEqual({ suggestions: [{ placeId: 'ChIJgikomba01', main: 'Gikomba Market', secondary: 'Nairobi, Kenya' }] });
    const [url, init] = google.mock.calls[0];
    expect(url).toBe('https://places.googleapis.com/v1/places:autocomplete');
    expect(init.headers['X-Goog-Api-Key']).toBe('test-key');
    expect(JSON.parse(init.body)).toMatchObject({ input: 'gikomba', sessionToken: 'abcdefgh', includedRegionCodes: ['ke'],
      locationBias: { circle: { center: { latitude: -1.28, longitude: 36.83 } } } });
    expect(db.hitRateLimit).toHaveBeenCalledWith('places:1.2.3.4', 300);
  });

  test('a place id returns its location, asking Google only for Essentials fields', async () => {
    google.mockResolvedValueOnce(Response.json({ id: 'ChIJgikomba01', formattedAddress: 'Gikomba, Nairobi', location: { latitude: -1.2841, longitude: 36.8371 } }));
    expect(await (await get('id=ChIJgikomba01&session=abcdefgh')).json())
      .toEqual({ placeId: 'ChIJgikomba01', address: 'Gikomba, Nairobi', lat: -1.2841, lng: 36.8371 });
    expect(google.mock.calls[0][1].headers['X-Goog-FieldMask']).toBe('id,formattedAddress,location');
  });

  test('a Google error → 502, and too many searches → 429', async () => {
    google.mockResolvedValueOnce(new Response('quota', { status: 429 }));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    expect((await get('q=gikomba&session=abcdefgh')).status).toBe(502);
    db.hitRateLimit.mockResolvedValueOnce(true);
    expect((await get('q=gikomba&session=abcdefgh')).status).toBe(429);
  });
});
