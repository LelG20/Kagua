import { z } from 'zod';
import { VISION_MODEL } from '@/lib/models';
import { checkWeight } from '@/lib/tools/weights';
import { askAboutPhoto, result, type AgentContext } from './common';

const schema = z.object({ sacks: z.number().int().min(0), bales: z.number().int().min(0), looseItems: z.number().int().min(0) });

export async function runWeight({ claim, photo, model = VISION_MODEL }: AgentContext) {
  const seen = await askAboutPhoto(model, 'WEIGHT_TASK',
    'Count what is visible: full sacks or bags of material, compressed bales, and loose items outside any sack. Count only what you can actually see.',
    schema, photo, claim.photoMime);
  const w = checkWeight(claim.material, claim.weightKg, seen);
  const ev = [`Visible: ${seen.sacks} sack(s), ${seen.bales} bale(s), ${seen.looseItems} loose item(s)`,
    `Plausible maximum ≈ ${w.maxPlausibleKg} kg for ${claim.material}`, `Claimed ${claim.weightKg} kg (${w.ratio.toFixed(1)}× the maximum)`];
  if (w.status === 'fail') return result('weight', 'fail', 0.8, `Claimed ${claim.weightKg} kg is ${w.ratio.toFixed(1)}× what the photo can hold`, ev);
  if (w.status === 'warn') return result('weight', 'warn', 0.6, `Claimed weight is slightly above what the photo shows`, ev);
  return result('weight', 'ok', 0.8, 'Weight is plausible for what is visible', ev);
}
