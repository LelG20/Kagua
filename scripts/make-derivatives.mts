// Builds the tampered test photos from the Commons originals. Each is documented in derivatives.json
// and CREDITS.md as a derivative (the licences allow adaptation with attribution, CC BY-SA share-alike).
// Run: npx tsx scripts/make-derivatives.mts
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp, { type Sharp } from 'sharp';
import { dHash, hamming, SIMILAR_MAX } from '../lib/tools/phash';

const SRC = 'data/photos', OUT = 'data/photos/derived';
mkdirSync(OUT, { recursive: true });
const derivatives: Record<string, { from: string; change: string }> = {};

async function make(name: string, from: string, change: string, img: Sharp) {
  writeFileSync(`${OUT}/${name}`, await img.toBuffer());
  derivatives[name] = { from, change };
}

await make('reused-pet-sorting.jpg', 'pet-sorting.jpg', 'Resized to 1200 px and re-saved at JPEG quality 70 (simulates a re-shared photo)',
  sharp(`${SRC}/pet-sorting.jpg`).resize({ width: 1200 }).jpeg({ quality: 70 }));
await make('edited-hdpe-bales.jpg', 'hdpe-bales.jpg', 'Brightened 15%; EXIF set to Software "Adobe Photoshop 25.0" and capture date 2026-11-09',
  sharp(`${SRC}/hdpe-bales.jpg`).modulate({ brightness: 1.15 })
    .withExif({ IFD0: { Software: 'Adobe Photoshop 25.0' }, IFD2: { DateTimeOriginal: '2026:11:09 10:00:00' } }).jpeg({ quality: 85 }));
await make('stale-pet-bales.jpg', 'pet-bales.jpg', 'EXIF capture date set to 2026-11-15 (no other change)',
  sharp(`${SRC}/pet-bales.jpg`).withExif({ IFD2: { DateTimeOriginal: '2026:11:15 08:00:00' } }).jpeg({ quality: 85 }));

writeFileSync(`${OUT}/derivatives.json`, JSON.stringify(derivatives, null, 2) + '\n');

// Self-check: the reused copy must still be recognised as the same photo.
const d = hamming(await dHash(await sharp(`${SRC}/pet-sorting.jpg`).toBuffer()), await dHash(await sharp(`${OUT}/reused-pet-sorting.jpg`).toBuffer()));
assert.ok(d <= SIMILAR_MAX, `reused copy drifted ${d} bits`);
console.log('derivatives ok, reused distance', d);
