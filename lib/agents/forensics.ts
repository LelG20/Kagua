import { similarPhotos } from '@/lib/db';
import { EDITOR_PATTERN, readPhotoMeta } from '@/lib/tools/exif';
import { getCollectionPoint } from '@/lib/tools/facilities';
import { haversineKm } from '@/lib/tools/history';
import type { StoredClaim } from '@/lib/types';
import { result, type AgentContext } from './common';

const STALE_DAYS = 7;
const GPS_MAX_KM = 5;
const DEVICE_MAX_KM = 2;
// A fix vaguer than this (IP or cell-tower guesses on a laptop) says nothing about a 2 km question.
const DEVICE_USELESS_KM = 5;
// Sent long after collection, a distant phone is expected (the collector went home), so it is only noted.
const DEVICE_SAME_VISIT_HOURS = 6;

type Issue = { conf: number; finding: string; ev: string };

/** Compares where the sender's phone was with the place they picked. A signal, not proof: a client can fake it. */
export function checkDevice(claim: StoredClaim, now = Date.now()): { issue?: Issue; note: string } {
  const d = claim.device;
  if (!d) return { note: 'Device location not shared' };
  const accKm = d.accuracyM / 1000;
  const where = `Device ${d.lat.toFixed(4)}, ${d.lng.toFixed(4)} (±${Math.round(d.accuracyM)} m)`;
  if (accKm > DEVICE_USELESS_KM) return { note: `${where}: too imprecise to compare` };
  const km = haversineKm(d, claim);
  const kmText = km < 10 ? km.toFixed(1) : String(Math.round(km));
  const place = (claim.collectionPointId && getCollectionPoint(claim.collectionPointId)?.name) || 'the claimed place';
  if (km <= DEVICE_MAX_KM + accKm) return { note: `${where}: ${kmText} km from ${place} when sent` };
  const hoursLater = ((claim.submittedAt ? Date.parse(claim.submittedAt) : now) - Date.parse(claim.claimedAt)) / 3_600_000;
  const sameVisit = hoursLater <= DEVICE_SAME_VISIT_HOURS;
  return {
    issue: {
      conf: sameVisit ? 0.6 : 0.35,
      finding: sameVisit
        ? `The sender's phone was ${kmText} km from ${place} when the claim was sent`
        : `Sent ${Math.round(hoursLater)} h after collection from ${kmText} km away`,
      ev: where,
    },
    note: where,
  };
}

export async function runForensics({ claim, photo }: AgentContext) {
  const [matches, meta] = await Promise.all([similarPhotos(claim.photoHash, claim.id), readPhotoMeta(photo)]);
  if (matches.length)
    return result('forensics', 'fail', 0.95, 'This photo was already used in an earlier claim',
      matches.slice(0, 3).map((m) => `Matches claim ${m.claimId} (fingerprint distance ${m.distance}/64)`));
  const device = checkDevice(claim);
  const issues: Issue[] = device.issue ? [device.issue] : [];
  const noMeta = !meta.takenAt && meta.lat === undefined && !meta.software;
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
  if (!issues.length) {
    if (noMeta) return result('forensics', 'warn', 0.3, 'No photo metadata (common for messaging apps)',
      ['No EXIF capture time, GPS or software tag', device.note]);
    return result('forensics', 'ok', 0.8, 'Photo is original and consistent with the claim',
      [`No earlier claim uses this photo`, meta.takenAt ? `Captured ${meta.takenAt.toISOString()}` : 'No capture time', device.note]);
  }
  issues.sort((a, b) => b.conf - a.conf);
  return result('forensics', 'warn', issues[0].conf, issues.map((i) => i.finding).join('; '),
    [...issues.map((i) => i.ev), ...(noMeta ? ['No EXIF capture time, GPS or software tag'] : [])]);
}
