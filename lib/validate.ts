import { z } from 'zod';
import { MATERIALS, type ClaimInput, type PhotoMime } from '@/lib/types';

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** The real image type from the file's first bytes; the declared type is the client's word, not proof. */
export function sniffMime(b: Buffer): PhotoMime | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const fieldsSchema = z.object({
  collectorId: z.string().trim().min(1).max(64),
  material: z.enum(MATERIALS as [ClaimInput['material'], ...ClaimInput['material'][]]),
  weightKg: z.coerce.number().gt(0).max(2000),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  claimedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Not a date').transform((s) => new Date(s).toISOString()),
  destinationFacilityId: z.string().trim().min(1).max(64),
  destinationNote: z.string().trim().max(500).optional(),
  deviceLat: z.coerce.number().min(-90).max(90).optional(),
  deviceLng: z.coerce.number().min(-180).max(180).optional(),
  deviceAccuracyM: z.coerce.number().min(0).max(100_000).optional(),
})
  .refine((d) => new Set([d.deviceLat, d.deviceLng, d.deviceAccuracyM].map((v) => v === undefined)).size === 1,
    { message: 'Send deviceLat, deviceLng and deviceAccuracyM together', path: ['deviceLat'] })
  .transform(({ deviceLat, deviceLng, deviceAccuracyM, ...rest }) =>
    deviceLat === undefined ? rest : { ...rest, device: { lat: deviceLat, lng: deviceLng!, accuracyM: deviceAccuracyM! } });

type Parsed = { ok: true; input: Omit<ClaimInput, 'photo' | 'photoMime'>; photo: File } | { ok: false; error: string };

/** Checks the form's fields and the photo's size; the photo's bytes are checked by `checkPhoto`. */
export function parseClaimForm(form: FormData): Parsed {
  const photo = form.get('photo');
  if (!(photo instanceof File) || photo.size === 0) return { ok: false, error: 'A photo is required' };
  if (photo.size > MAX_PHOTO_BYTES) return { ok: false, error: 'Photo must be 4 MB or smaller' };
  const raw = Object.fromEntries([...form.entries()].filter(([k, v]) => k !== 'photo' && typeof v === 'string' && v !== ''));
  const r = fieldsSchema.safeParse(raw);
  if (!r.success) {
    const i = r.error.issues[0];
    return { ok: false, error: `${i.path.join('.')}: ${i.message}` };
  }
  return { ok: true, input: r.data, photo };
}

export function checkPhoto(bytes: Buffer): { ok: true; mime: PhotoMime } | { ok: false; error: string } {
  const mime = sniffMime(bytes);
  return mime ? { ok: true, mime } : { ok: false, error: 'Photo must be JPEG, PNG or WebP' };
}
