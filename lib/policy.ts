import type { AgentResult, Decision } from '@/lib/types';

const REJECT_CONFIDENCE = 0.7;
const REVIEW_WARN_CONFIDENCE = 0.5;

/** The decision is code, never a model: a model can explain a verdict but cannot change it. */
export function decide(results: AgentResult[]): { decision: Decision; reasons: string[] } {
  const triggers = results
    .filter((r) => r.status === 'fail' || (r.status === 'warn' && r.confidence >= REVIEW_WARN_CONFIDENCE))
    .sort((a, b) => (a.status === b.status ? b.confidence - a.confidence : a.status === 'fail' ? -1 : 1));
  const reasons = triggers.map((r) => r.finding);
  if (results.length === 0) return { decision: 'review', reasons: ['No agent evidence available'] };
  if (triggers.some((r) => r.status === 'fail' && r.confidence >= REJECT_CONFIDENCE)) return { decision: 'reject', reasons };
  return { decision: triggers.length ? 'review' : 'approve', reasons };
}
