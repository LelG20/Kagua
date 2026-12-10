import { z } from 'zod';
import { VISION_MODEL } from '@/lib/models';
import { checkWeight } from '@/lib/tools/weights';
import { askAboutPhoto, result, type AgentContext } from './common';

const schema = z.object({
  sacks: z.number().int().min(0).describe('Full sacks or bags of material'),
  bales: z.number().int().min(0).describe('Compressed, strapped bales'),
  looseItems: z.number().int().min(0).describe('Small single items (bottles, cans) lying outside any sack; never a whole pile'),
  bulkPileKg: z.number().min(0).describe('Best estimate in kg of material lying in a loose bulk pile, heap, skip or truck bed; 0 if none'),
});

export async function runWeight({ claim, photo, model = VISION_MODEL }: AgentContext) {
  const seen = await askAboutPhoto(model, 'WEIGHT_TASK',
    'Count what is visible: full sacks or bags of material, compressed bales, and small loose items outside any sack. ' +
      'If material lies in a loose bulk pile, skip or truck bed instead, give your best estimate of that pile\'s weight in kg as bulkPileKg (otherwise 0) and do not count it as an item. Count only what you can actually see.',
    schema, photo, claim.photoMime);
  if (seen.sacks + seen.bales + seen.looseItems + seen.bulkPileKg === 0) {
    // Nothing countable or estimable (a close-up, a blurry photo) means the weight is unchecked, not inflated.
    return result('weight', 'warn', 0.6, 'Could not count or estimate the load, so the weight is unchecked',
      ['Visible: no countable sacks, bales, items or bulk pile']);
  }
  const w = checkWeight(claim.material, claim.weightKg, seen);
  const ev = [`Visible: ${seen.sacks} sack(s), ${seen.bales} bale(s), ${seen.looseItems} loose item(s)${seen.bulkPileKg ? `, a bulk pile of ≈ ${seen.bulkPileKg} kg` : ''}`,
    `Plausible maximum ≈ ${w.maxPlausibleKg} kg for ${claim.material}`, `Claimed ${claim.weightKg} kg (${w.ratio.toFixed(1)}× the maximum)`];
  if (w.status === 'fail') return result('weight', 'fail', 0.8, `Claimed ${claim.weightKg} kg is ${w.ratio.toFixed(1)}× what the photo can hold`, ev);
  if (w.status === 'warn') return result('weight', 'warn', 0.6, `Claimed weight is slightly above what the photo shows`, ev);
  return result('weight', 'ok', 0.8, 'Weight is plausible for what is visible', ev);
}
