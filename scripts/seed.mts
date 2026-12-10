// Seeds SAMPLE collectors and their earlier (approved) claims, so history and photo-reuse checks
// have something to compare against. Idempotent: wipes and rebuilds the seeded rows.
// Run: NODE_USE_ENV_PROXY=1 npx tsx scripts/seed.mts
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const { insertClaim, saveAudit, sql, upsertCollector } = await import('../lib/db');
const { dHash } = await import('../lib/tools/phash');

const COLLECTORS = [
  ['sample-amina', 'Amina (sample)', '2026-06-01T00:00:00Z'],
  ['sample-baraka', 'Baraka (sample)', '2026-01-15T00:00:00Z'],
  ['sample-wanjiru', 'Wanjiru (sample)', '2026-03-01T00:00:00Z'],
  ['sample-otieno', 'Otieno (sample)', '2026-12-01T00:00:00Z'],
] as const;

/** A small unique placeholder image standing in for an earlier claim's photo. */
async function placeholder(seed: number): Promise<Buffer> {
  const px = Buffer.alloc(64 * 48 * 3);
  let s = seed * 9973 + 1;
  for (let i = 0; i < px.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; px[i] = s & 255; }
  return sharp(px, { raw: { width: 64, height: 48, channels: 3 } }).jpeg().toBuffer();
}

const KARIOBANGI = { lat: -1.2526, lng: 36.8812 }, INDUSTRIAL = { lat: -1.3086, lng: 36.8507 };
const HISTORY = [
  // Amina: steady ~10 kg PET deliveries; 28 Nov used the photo that the "reused photo" case later recycles.
  ...['2026-11-20', '2026-11-23', '2026-11-25', '2026-11-28', '2026-11-30', '2026-12-02', '2026-12-05', '2026-12-08'].map((d, i) => ({
    collectorId: 'sample-amina', material: 'PET' as const, weightKg: [9, 11, 10, 11, 8, 12, 10, 9][i], ...KARIOBANGI,
    claimedAt: `${d}T08:00:00Z`, destinationFacilityId: 'rec-kariobangi', photoFile: d === '2026-11-28' ? 'data/photos/pet-sorting.jpg' : null,
  })),
  // Otieno: enrolled 1 Dec, three small metal deliveries.
  ...['2026-12-02', '2026-12-04', '2026-12-06'].map((d) => ({
    collectorId: 'sample-otieno', material: 'metal' as const, weightKg: 10, ...INDUSTRIAL,
    claimedAt: `${d}T09:00:00Z`, destinationFacilityId: 'rec-industrial-area', photoFile: null,
  })),
];

const ids = COLLECTORS.map((c) => c[0]);
await sql`delete from claims where collector_id = any(${ids}) and demo_case is null`;
for (const [id, name, enrolled] of COLLECTORS) await upsertCollector(id, name, enrolled);
let n = 0;
for (const h of HISTORY) {
  const photo = h.photoFile ? readFileSync(h.photoFile) : await placeholder(++n);
  const claim = await insertClaim({ ...h, photo, photoMime: 'image/jpeg', photoHash: await dHash(photo), isSample: true });
  await saveAudit(claim.id, [], { decision: 'approve', reasons: [], summaryEn: 'Seeded sample history.', summarySw: 'Historia ya mfano.' });
}
console.log(`seeded ${COLLECTORS.length} collectors, ${HISTORY.length} past claims`);
