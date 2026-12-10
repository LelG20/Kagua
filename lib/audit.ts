import type { LanguageModel } from 'ai';
import { saveAudit } from '@/lib/db';
import { decide } from '@/lib/policy';
import type { AgentName, AgentResult, AuditEvent, StoredClaim, Verdict } from '@/lib/types';
import { result, type AgentContext } from '@/lib/agents/common';
import { runMaterial } from '@/lib/agents/material';
import { runForensics } from '@/lib/agents/forensics';
import { runWeight } from '@/lib/agents/weight';
import { runDestination } from '@/lib/agents/destination';
import { runHistory } from '@/lib/agents/history';
import { summarize } from '@/lib/agents/lead';

const AGENT_TIMEOUT_MS = 30_000;
const SPECIALISTS: [AgentName, (ctx: AgentContext) => Promise<AgentResult>][] = [
  ['material', runMaterial], ['forensics', runForensics], ['weight', runWeight], ['destination', runDestination], ['history', runHistory],
];

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<T>((_, rej) => { t = setTimeout(() => rej(new Error(`timed out after ${ms / 1000}s`)), ms); })])
    .finally(() => clearTimeout(t));
}

/** Runs the specialists in parallel, emits each result as it lands, then the policy verdict. */
export async function auditClaim(claim: StoredClaim, photo: Buffer, emit: (e: AuditEvent) => void, opts: { model?: LanguageModel } = {}): Promise<Verdict> {
  const results = await Promise.all(SPECIALISTS.map(async ([name, run]) => {
    let r: AgentResult;
    try {
      r = await withTimeout(run({ claim, photo, model: opts.model }), AGENT_TIMEOUT_MS);
    } catch (e) {
      // A missing check must never count as a pass: unavailable agents send the claim to a person.
      r = result(name, 'warn', 0.6, `${name} unavailable: ${e instanceof Error ? e.message : String(e)}`);
    }
    emit({ type: 'agent', result: r });
    return r;
  }));
  const { decision, reasons } = decide(results);
  const verdict = await withTimeout(summarize(results, decision, reasons, opts.model), 15_000)
    .catch(() => ({ decision, reasons, summaryEn: reasons.join('; ') || 'All checks passed.', summarySw: reasons.join('; ') || 'Ukaguzi wote umepita.' }));
  emit({ type: 'verdict', verdict });
  await saveAudit(claim.id, results, verdict);
  return verdict;
}
