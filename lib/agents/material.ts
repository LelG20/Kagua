import { z } from 'zod';
import { VISION_MODEL } from '@/lib/models';
import { MATERIALS } from '@/lib/types';
import { askAboutPhoto, result, type AgentContext } from './common';

// Field order matters: the model describes the items before it commits to a label.
const schema = z.object({
  notes: z.string().describe('What the individual items are (e.g. plastic bottles, drink cans, cardboard, jerrycans) and what holds them'),
  material: z.enum(['PET', 'HDPE', 'PP', 'carton', 'metal', 'glass', 'mixed', 'not_waste'])
    .describe('PET = clear drink bottles; metal = cans or scrap; carton = cardboard or paper; mixed = an unsorted mix'),
  contaminationPct: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
});

export async function runMaterial({ claim, photo, model = VISION_MODEL }: AgentContext) {
  const a = await askAboutPhoto(model, 'MATERIAL_TASK',
    `Identify the main recyclable material in this photo. Choose one of ${MATERIALS.join(', ')}; use "mixed" for an unsorted mix and "not_waste" if the photo does not show collected waste or recyclables. Estimate the percentage of the load that is contamination (food, soil, other materials). Give your confidence from 0 to 1.`,
    schema, photo, claim.photoMime);
  const ev = [`Seen: ${a.material} (confidence ${a.confidence})`, `Contamination ≈ ${a.contaminationPct}%`, `Inspector notes: ${a.notes}`];
  if (a.material === 'not_waste') return result('material', 'fail', Math.min(a.confidence, 0.9), 'Photo does not show collected recyclables', ev);
  if (a.material !== claim.material) return result('material', 'fail', Math.min(a.confidence, 0.9), `Claimed ${claim.material} but photo shows ${a.material}`, ev);
  if (a.contaminationPct > 30) return result('material', 'warn', 0.6, `Load looks ${a.contaminationPct}% contaminated`, ev);
  return result('material', 'ok', a.confidence, `Material matches: ${claim.material}`, ev);
}
