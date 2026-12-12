import type { Decision, Verdict } from '@/lib/types';

export const DECISION_LABEL: Record<Decision, string> = { approve: 'Approve', reject: 'Reject', review: 'Send to human review' };
export const STAMP_LABEL: Record<Decision, string> = { approve: 'Approved', reject: 'Rejected', review: 'Human review' };

export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  return (
    <section className={`verdict ${verdict.decision}`} aria-live="polite">
      <p className="eyebrow">Lead auditor · fixed policy</p>
      <h2>Verdict: {DECISION_LABEL[verdict.decision]}</h2>
      <div className="verdict-langs">
        <div><p className="lang">English</p><p>{verdict.summaryEn}</p></div>
        <div lang="sw"><p className="lang">Kiswahili</p><p>{verdict.summarySw}</p></div>
      </div>
      {verdict.reasons.length > 0 && (
        <details>
          <summary>Why ({verdict.reasons.length} {verdict.reasons.length === 1 ? 'reason' : 'reasons'})</summary>
          <ul>{verdict.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
