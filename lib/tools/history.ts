export interface ClaimPoint { claimedAt: string; weightKg: number; lat: number; lng: number }

const MAX_KMH = 60;

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function analyzeHistory(past: ClaimPoint[], current: ClaimPoint, enrolledAt: string) {
  const t = Date.parse(current.claimedAt);
  const backdated = t < Date.parse(enrolledAt);
  const spikeRatio = past.length < 3 ? null : current.weightKg / median(past.map((p) => p.weightKg));
  let impossibleTravel = false;
  if (past.length) {
    const nearest = past.reduce((a, b) => (Math.abs(Date.parse(b.claimedAt) - t) < Math.abs(Date.parse(a.claimedAt) - t) ? b : a));
    const km = haversineKm(nearest, current);
    const hours = Math.abs(Date.parse(nearest.claimedAt) - t) / 3.6e6;
    impossibleTravel = km >= 1 && (hours === 0 || km / hours > MAX_KMH);
  }
  return { backdated, spikeRatio, impossibleTravel };
}
