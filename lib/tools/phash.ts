import sharp from 'sharp';

/** Hashes at most this many bits apart are treated as the same photo. */
export const SIMILAR_MAX = 6;

/** 64-bit difference hash (9x8 greyscale, compare horizontal neighbours) as 16 hex chars. */
export async function dHash(img: Buffer): Promise<string> {
  const px = await sharp(img).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
  let bits = 0n;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) bits = (bits << 1n) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1n : 0n);
  return bits.toString(16).padStart(16, '0');
}

export function hamming(a: string, b: string): number {
  let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0;
  for (; x; x &= x - 1n) n++;
  return n;
}
