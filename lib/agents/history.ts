import { getCollector, pastClaims } from '@/lib/db';
import { analyzeHistory } from '@/lib/tools/history';
import { result, type AgentContext } from './common';

// Patterns are suspicious, never proof: every history finding is a warning that sends the claim to a person.
export async function runHistory({ claim }: AgentContext) {
  const collector = await getCollector(claim.collectorId);
  if (!collector) return result('history', 'warn', 0.6, 'Collector is not enrolled', [`Collector id: ${claim.collectorId}`]);
  const past = await pastClaims(claim.collectorId, claim.id);
  const h = analyzeHistory(past, claim, collector.enrolledAt);
  const issues: [number, string][] = [];
  if (h.backdated) issues.push([0.8, `Claim is dated before the collector enrolled (${collector.enrolledAt.slice(0, 10)})`]);
  if (h.spikeRatio !== null && h.spikeRatio >= 5) issues.push([0.7, `Weight is ${h.spikeRatio.toFixed(1)}× this collector's usual load`]);
  if (h.impossibleTravel) issues.push([0.7, 'Claim location implies travel faster than 60 km/h from the previous claim']);
  const ev = [`${past.length} earlier claim(s)`, `Enrolled ${collector.enrolledAt.slice(0, 10)}`,
    h.spikeRatio === null ? 'Too little history for a baseline' : `Load vs usual: ${h.spikeRatio.toFixed(1)}×`];
  if (!issues.length) return result('history', 'ok', 0.7, 'Consistent with this collector\'s history', ev);
  issues.sort((a, b) => b[0] - a[0]);
  return result('history', 'warn', issues[0][0], issues.map((i) => i[1]).join('; '), ev);
}
