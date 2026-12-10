import type { Decision, Verdict } from '@/lib/types';

export const DECISION_LABEL: Record<Decision, string> = { approve: 'Approve', reject: 'Reject', review: 'Send to human review' };

export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  return (
    <section className={`verdict ${verdict.decision}`} aria-live="polite">
      <h2>Verdict: {DECISION_LABEL[verdict.decision]}</h2>
      <p>{verdict.summaryEn}</p>
      <p lang="sw"><span className="lang">Kiswahili:</span> {verdict.summarySw}</p>
      {verdict.reasons.length > 0 && (
        <details>
          <summary>Why ({verdict.reasons.length})</summary>
          <ul>{verdict.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
