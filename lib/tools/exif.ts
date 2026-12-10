import exifr from 'exifr';

export const EDITOR_PATTERN = /photoshop|gimp|snapseed|lightroom|picsart|canva/i;

export interface PhotoMeta { takenAt?: Date; lat?: number; lng?: number; software?: string }

/** Reads capture time, GPS and editing software. Any parse problem means "no metadata". */
export async function readPhotoMeta(img: Buffer): Promise<PhotoMeta> {
  try {
    const m = await exifr.parse(img, { gps: true });
    if (!m) return {};
    const out: PhotoMeta = {};
    const t = m.DateTimeOriginal ?? m.CreateDate;
    if (t instanceof Date && !isNaN(t.getTime())) out.takenAt = t;
    if (typeof m.latitude === 'number' && typeof m.longitude === 'number') { out.lat = m.latitude; out.lng = m.longitude; }
    if (typeof m.Software === 'string') out.software = m.Software;
    return out;
  } catch {
    return {};
  }
}
