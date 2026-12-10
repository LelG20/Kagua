import type { AgentName, AgentResult } from '@/lib/types';

export const AGENT_LABEL: Record<AgentName, string> = {
  material: 'Material', forensics: 'Photo forensics', weight: 'Weight', destination: 'Destination', history: 'Collector history',
};
const STATUS_LABEL = { ok: 'Pass', warn: 'Check', fail: 'Fail' } as const;

export function AgentCard({ name, result }: { name: AgentName; result?: AgentResult }) {
  return (
    <section className={`card agent ${result?.status ?? 'pending'}`} aria-label={AGENT_LABEL[name]} aria-live="polite" aria-busy={!result}>
      <header>
        <h3>{AGENT_LABEL[name]}</h3>
        <span className="status">
          {result ? `${STATUS_LABEL[result.status]} · ${Math.round(result.confidence * 100)}%` : 'Checking…'}
        </span>
      </header>
      {result && (
        <>
          <p className="finding">{result.finding}</p>
          {result.evidence.length > 0 && <ul className="evidence">{result.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        </>
      )}
    </section>
  );
}
