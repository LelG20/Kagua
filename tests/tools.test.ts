import { describe, expect, test } from 'vitest';
import sharp from 'sharp';
import { dHash, hamming, SIMILAR_MAX } from '@/lib/tools/phash';
import { EDITOR_PATTERN, readPhotoMeta } from '@/lib/tools/exif';
import { checkWeight } from '@/lib/tools/weights';
import { FACILITIES, getFacility } from '@/lib/tools/facilities';
import { analyzeHistory } from '@/lib/tools/history';

const W = 200, H = 150;
function gradient(): Promise<Buffer> {
  const px = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    px[i] = (x * 255) / W; px[i + 1] = (y * 255) / H; px[i + 2] = 128;
  }
  return sharp(px, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}
function noise(seed = 7): Promise<Buffer> {
  const px = Buffer.alloc(W * H * 3);
  let s = seed;
  for (let i = 0; i < px.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; px[i] = s & 255; }
  return sharp(px, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}

describe('dHash', () => {
  test('identical images hash identically', async () => {
    const g = await gradient();
    expect(hamming(await dHash(g), await dHash(g))).toBe(0);
  });
  test('re-encoded copy stays within SIMILAR_MAX', async () => {
    const g = await gradient();
    const re = await sharp(g).jpeg({ quality: 70 }).toBuffer();
    expect(hamming(await dHash(g), await dHash(re))).toBeLessThanOrEqual(SIMILAR_MAX);
  });
  test('different images are far apart', async () => {
    expect(hamming(await dHash(await gradient()), await dHash(await noise()))).toBeGreaterThan(20);
  });
  test('hash is 16 hex chars', async () => {
    expect(await dHash(await gradient())).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('readPhotoMeta', () => {
  test('no EXIF gives empty object', async () => {
    expect(await readPhotoMeta(await gradient())).toEqual({});
  });
  test('garbage bytes give empty object', async () => {
    expect(await readPhotoMeta(Buffer.from('not an image'))).toEqual({});
  });
  test('reads editing software and capture time', async () => {
    const img = await sharp(await gradient())
      .withExif({ IFD0: { Software: 'Adobe Photoshop 25.0' }, IFD2: { DateTimeOriginal: '2026:11:01 10:00:00' } })
      .jpeg().toBuffer();
    const meta = await readPhotoMeta(img);
    expect(meta.software).toMatch(EDITOR_PATTERN);
    expect(meta.takenAt?.getUTCFullYear()).toBe(2026);
  });
});

describe('checkWeight', () => {
  const oneSack = { sacks: 1, bales: 0, looseItems: 0 };
  test('80 kg from one PET sack fails', () => {
    expect(checkWeight('PET', 80, oneSack).status).toBe('fail');
  });
  test('10 kg from one PET sack is ok', () => {
    expect(checkWeight('PET', 10, oneSack).status).toBe('ok');
  });
  test('1.3x over is a warning', () => {
    expect(checkWeight('PET', 12 * 1.3, oneSack).status).toBe('warn');
  });
  test('a bulk pile counts by its estimated weight', () => {
    expect(checkWeight('metal', 100, { sacks: 0, bales: 0, looseItems: 1, bulkPileKg: 3000 }).status).toBe('ok');
    expect(checkWeight('metal', 5000, { sacks: 0, bales: 0, looseItems: 0, bulkPileKg: 3000 }).status).toBe('fail');
  });
  test('nothing visible still allows 1 kg', () => {
    expect(checkWeight('PET', 1, { sacks: 0, bales: 0, looseItems: 0 }).maxPlausibleKg).toBe(1);
  });
});

describe('facilities', () => {
  test('athi kiln is a cement kiln', () => {
    expect(getFacility('kiln-athi')!.type).toBe('cement_kiln');
  });
  test('unknown id is undefined', () => {
    expect(getFacility('nope')).toBeUndefined();
  });
  test('every facility is labelled as sample', () => {
    for (const f of FACILITIES) expect(f.name).toMatch(/^Sample /);
  });
});

describe('analyzeHistory', () => {
  const at = (d: string, w = 10, lat = -1.25, lng = 36.88) => ({ claimedAt: d, weightKg: w, lat, lng });
  const past = [at('2026-11-01T08:00:00Z'), at('2026-11-05T08:00:00Z'), at('2026-11-09T08:00:00Z')];
  test('claim before enrolment is backdated', () => {
    expect(analyzeHistory([], at('2026-05-01T08:00:00Z'), '2026-06-01T00:00:00Z').backdated).toBe(true);
  });
  test('10x median is a spike of 10', () => {
    expect(analyzeHistory(past, at('2026-11-20T08:00:00Z', 100), '2026-06-01T00:00:00Z').spikeRatio).toBe(10);
  });
  test('fewer than 3 past claims gives no spike ratio', () => {
    expect(analyzeHistory(past.slice(0, 2), at('2026-11-20T08:00:00Z', 100), '2026-06-01T00:00:00Z').spikeRatio).toBeNull();
  });
  test('30 km in 10 minutes is impossible travel', () => {
    const p = [at('2026-11-20T08:00:00Z', 10, -1.25, 36.88)];
    const cur = at('2026-11-20T08:10:00Z', 10, -1.25, 37.15); // ~30 km east
    expect(analyzeHistory(p, cur, '2026-06-01T00:00:00Z').impossibleTravel).toBe(true);
  });
  test('same place same day is fine', () => {
    const r = analyzeHistory(past, at('2026-11-09T12:00:00Z'), '2026-06-01T00:00:00Z');
    expect(r).toEqual({ backdated: false, spikeRatio: 1, impossibleTravel: false });
  });
});
