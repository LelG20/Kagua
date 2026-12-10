import type { Material, Status } from '@/lib/types';

// Upper-end ESTIMATES (not measured data) for a standard 50 kg woven polypropylene sack stuffed with
// the material, and for a hand-tied bale. Bulky light materials (PET bottles) fill a sack long before
// its rated load; dense ones (glass, metal) hit the sack's rating. Used only to flag implausible claims.
export const KG_PER_SACK: Record<Material, number> = { PET: 12, HDPE: 15, PP: 15, carton: 20, metal: 40, glass: 50, mixed: 15 };
export const KG_PER_BALE: Record<Material, number> = { PET: 250, HDPE: 300, PP: 300, carton: 400, metal: 500, glass: 600, mixed: 300 };
const KG_PER_LOOSE_ITEM = 0.5;

export function checkWeight(
  material: Material,
  claimedKg: number,
  seen: { sacks: number; bales: number; looseItems: number; bulkPileKg?: number },
): { maxPlausibleKg: number; ratio: number; status: Status } {
  const maxPlausibleKg = Math.max(1, seen.sacks * KG_PER_SACK[material] + seen.bales * KG_PER_BALE[material] + seen.looseItems * KG_PER_LOOSE_ITEM + (seen.bulkPileKg ?? 0));
  const ratio = claimedKg / maxPlausibleKg;
  return { maxPlausibleKg, ratio, status: ratio <= 1 ? 'ok' : ratio <= 1.5 ? 'warn' : 'fail' };
}
