import { getFacility } from '@/lib/tools/facilities';
import { result, type AgentContext } from './common';

export async function runDestination({ claim }: AgentContext) {
  const f = getFacility(claim.destinationFacilityId);
  if (!f) return result('destination', 'fail', 0.9, 'Destination is not a registered facility', [`Facility id: ${claim.destinationFacilityId}`]);
  const ev = [`${f.name} (${f.type})`, `Accepts: ${f.accepts.join(', ')}`, ...(claim.destinationNote ? [`Note: ${claim.destinationNote}`] : [])];
  if (f.type !== 'recycler') return result('destination', 'fail', 0.9, `Destination is a ${f.type}, not recycling`, ev);
  if (!f.accepts.includes(claim.material)) return result('destination', 'warn', 0.6, `${f.name} does not normally take ${claim.material}`, ev);
  return result('destination', 'ok', 0.9, `Delivered to a registered recycler that takes ${claim.material}`, ev);
}
