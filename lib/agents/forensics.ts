import { similarPhotos } from '@/lib/db';
import { EDITOR_PATTERN, readPhotoMeta } from '@/lib/tools/exif';
import { haversineKm } from '@/lib/tools/history';
import { result, type AgentContext } from './common';

const STALE_DAYS = 7;
const GPS_MAX_KM = 5;

export async function runForensics({ claim, photo }: AgentContext) {
  const [matches, meta] = await Promise.all([similarPhotos(claim.photoHash, claim.id), readPhotoMeta(photo)]);
  if (matches.length)
    return result('forensics', 'fail', 0.95, 'This photo was already used in an earlier claim',
      matches.slice(0, 3).map((m) => `Matches claim ${m.claimId} (fingerprint distance ${m.distance}/64)`));
  if (!meta.takenAt && meta.lat === undefined && !meta.software)
    return result('forensics', 'warn', 0.3, 'No photo metadata (common for messaging apps)', ['No EXIF capture time, GPS or software tag']);
  const issues: { conf: number; finding: string; ev: string }[] = [];
  if (meta.software && EDITOR_PATTERN.test(meta.software))
    issues.push({ conf: 0.7, finding: `Photo was saved by editing software (${meta.software})`, ev: `EXIF Software: ${meta.software}` });
  if (meta.takenAt) {
    const days = (Date.parse(claim.claimedAt) - meta.takenAt.getTime()) / 86_400_000;
    if (days > STALE_DAYS)
      issues.push({ conf: 0.8, finding: `Photo was taken ${Math.round(days)} days before the claim`, ev: `EXIF capture time: ${meta.takenAt.toISOString()}` });
  }
  if (meta.lat !== undefined && meta.lng !== undefined) {
    const km = haversineKm({ lat: meta.lat, lng: meta.lng }, claim);
    if (km > GPS_MAX_KM) issues.push({ conf: 0.7, finding: `Photo was taken ${Math.round(km)} km from the claimed location`, ev: `EXIF GPS: ${meta.lat.toFixed(4)}, ${meta.lng.toFixed(4)}` });
  }
  if (!issues.length) return result('forensics', 'ok', 0.8, 'Photo is original and consistent with the claim',
    [`No earlier claim uses this photo`, meta.takenAt ? `Captured ${meta.takenAt.toISOString()}` : 'No capture time']);
  issues.sort((a, b) => b.conf - a.conf);
  return result('forensics', 'warn', issues[0].conf, issues.map((i) => i.finding).join('; '), issues.map((i) => i.ev));
}
