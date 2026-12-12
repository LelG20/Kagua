import type { AgentName, AgentResult } from '@/lib/types';
import { AgentIcon } from './AgentIcon';

export const AGENT_LABEL: Record<AgentName, string> = {
  material: 'Material', forensics: 'Photo forensics', weight: 'Weight', destination: 'Destination', history: 'Collector history',
};
export const AGENT_ROLE: Record<AgentName, string> = {
  material: 'What is actually in the photo?',
  forensics: 'Is the photo new, unedited and from here?',
  weight: 'Could this load weigh what is claimed?',
  destination: 'Was it recycled, or burnt or dumped?',
  history: 'Does it fit this collector’s pattern?',
};
export const STATUS_LABEL = { ok: 'Pass', warn: 'Check', fail: 'Fail' } as const;

export function AgentCard({ name, result }: { name: AgentName; result?: AgentResult }) {
  const state = result?.status ?? 'pending';
  return (
    <section className={`agent ${state}`} aria-label={AGENT_LABEL[name]} aria-live="polite" aria-busy={!result}>
      <div className="agent-head">
        <span className="agent-badge"><AgentIcon name={name} /></span>
        <div>
          <h3>{AGENT_LABEL[name]}</h3>
          <p className="agent-role">{AGENT_ROLE[name]}</p>
        </div>
        <span className="pill">
          {result ? <>{STATUS_LABEL[result.status]}<span className="pill-conf"> · {Math.round(result.confidence * 100)}%</span></> : 'Checking…'}
        </span>
      </div>
      {result ? (
        <div className="agent-body">
          <p className="finding">{result.finding}</p>
          {result.evidence.length > 0 && <ul className="evidence">{result.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        </div>
      ) : (
        <div className="agent-body skeleton" aria-hidden="true"><span /><span /></div>
      )}
    </section>
  );
}
