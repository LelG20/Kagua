// Runs every demo and eval case through the live auditor and writes eval/results.{md,json}.
// Usage: NODE_USE_ENV_PROXY=1 npx tsx scripts/eval.mts
import { config } from 'dotenv';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

config({ path: '.env.local', quiet: true });
const { DEMO_CASES, EVAL_CASES } = await import('../data/demo-cases');
const { insertClaim, sql } = await import('../lib/db');
const { auditClaim } = await import('../lib/audit');
const { dHash } = await import('../lib/tools/phash');
const { VISION_MODEL, TEXT_MODEL } = await import('../lib/models');
type AuditEvent = import('../lib/types').AuditEvent;
type AgentResult = import('../lib/types').AgentResult;

// Free-tier Gemini allows only a few requests a minute; each case makes three.
const GAP_MS = 40_000;
const RETRY_WAIT_MS = 75_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const modelId = (m: unknown) => (m as { modelId: string }).modelId;

const cases = [...EVAL_CASES.map((c) => ({ ...c, set: 'eval' as const })), ...DEMO_CASES.map((c) => ({ ...c, set: 'demo' as const }))];
await sql`delete from claims where demo_case like 'eval-%'`;

interface Row { id: string; set: 'eval' | 'demo'; title: string; expected: string; actual: string; degraded: boolean; attempts: number; agents: Record<string, string>; findings: string[] }
const rows: Row[] = [];
for (const [i, c] of cases.entries()) {
  const photo = readFileSync(`data/photos/${c.photoFile}`);
  let results: AgentResult[] = [];
  let decision = '';
  let attempts = 0;
  do {
    if (attempts) { console.log('  model unavailable, retrying'); await sleep(RETRY_WAIT_MS); }
    attempts++;
    const claim = await insertClaim({ ...c.input, photo, photoMime: 'image/jpeg', photoHash: await dHash(photo), demoCase: `eval-${c.id}` });
    const events: AuditEvent[] = [];
    decision = (await auditClaim(claim, photo, (e) => events.push(e))).decision;
    results = events.flatMap((e) => (e.type === 'agent' ? [e.result] : []));
  } while (results.some((r) => r.finding.includes(' unavailable: ')) && attempts < 2);
  const degraded = results.some((r) => r.finding.includes(' unavailable: '));
  rows.push({
    id: c.id, set: c.set, title: c.title, expected: c.expected, actual: decision, degraded, attempts,
    agents: Object.fromEntries(results.map((r) => [r.agent, r.status])),
    findings: results.filter((r) => r.status !== 'ok').map((r) => `${r.agent} (${r.status} ${r.confidence}): ${r.finding}`),
  });
  console.log(`${i + 1}/${cases.length} ${c.set} ${c.id}: expected ${c.expected}, got ${decision}${degraded ? ' (DEGRADED)' : ''}`);
  if (i < cases.length - 1) await sleep(GAP_MS);
}
// Eval claims are test fixtures: keep them out of the review queue and producer totals.
await sql`delete from claims where demo_case like 'eval-%'`;

const DECISIONS = ['approve', 'review', 'reject'];
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : 'n/a');
function section(title: string, rs: typeof rows) {
  const ok = rs.filter((r) => r.expected === r.actual).length;
  const lines = [
    `## ${title}`, '',
    `- Cases: ${rs.length}`,
    `- Correct decision: **${ok} of ${rs.length} (${pct(ok, rs.length)})**`,
    `- Sent to human review: ${rs.filter((r) => r.actual === 'review').length} of ${rs.length} (${pct(rs.filter((r) => r.actual === 'review').length, rs.length)})`,
    `- Fraud that was approved (the costly error): ${rs.filter((r) => r.expected !== 'approve' && r.actual === 'approve').length}`,
    `- Genuine claims rejected outright: ${rs.filter((r) => r.expected === 'approve' && r.actual === 'reject').length}`,
    `- Runs where a model was unavailable: ${rs.filter((r) => r.degraded).length}`, '',
    '| Expected ↓ / Actual → | approve | review | reject |', '|---|---|---|---|',
    ...DECISIONS.map((e) => `| ${e} | ${DECISIONS.map((a) => rs.filter((r) => r.expected === e && r.actual === a).length).join(' | ')} |`), '',
  ];
  return lines;
}
const agentNames = ['material', 'forensics', 'weight', 'destination', 'history'];
const mismatches = rows.filter((r) => r.expected !== r.actual);
const md = [
  '# Kagua evaluation', '',
  `Run on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC with \`${modelId(VISION_MODEL)}\` (vision) and \`${modelId(TEXT_MODEL)}\` (text), one run per case, no retries except when a model was unavailable.`, '',
  'Expected decisions were written down in `data/demo-cases.ts` before any run. **Held-out cases** were never run while the agents were being built.',
  'The six **demo cases** were run during development and shaped three fixes (see "Changes made after seeing results"), so their score is not evidence of generalisation.', '',
  ...section('Held-out cases', rows.filter((r) => r.set === 'eval')),
  ...section('Demo cases (seen during development)', rows.filter((r) => r.set === 'demo')),
  '## Agent signals (all cases)', '',
  '| Agent | fail | warn | ok |', '|---|---|---|---|',
  ...agentNames.map((a) => `| ${a} | ${['fail', 'warn', 'ok'].map((s) => rows.filter((r) => r.agents[a] === s).length).join(' | ')} |`), '',
  '## Mismatches', '',
  ...(mismatches.length ? mismatches.flatMap((r) => [`### ${r.id} (${r.set}): expected ${r.expected}, got ${r.actual}`, '', ...r.findings.map((f) => `- ${f}`), '']) : ['None.', '']),
  '## Changes made after seeing results', '',
  'All made while running the six demo cases, before this evaluation:', '',
  '- The material agent describes the items before choosing a label (schema field order). A model had labelled drink cans as PET.',
  '- The weight agent estimates the weight of a bulk pile, and a load it cannot count or estimate is a warning (weight unchecked) instead of a 1 kg limit that failed a genuine claim.',
  '- Vision moved from `gemini-3.5-flash` to Flash-Lite because the free tier allows only 20 Flash requests a day.', '',
  'No threshold in `lib/policy.ts` was changed.', '',
  '## All cases', '',
  '| Case | Set | Expected | Actual | material | forensics | weight | destination | history |', '|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.id} | ${r.set} | ${r.expected} | ${r.actual}${r.expected === r.actual ? '' : ' ✗'} | ${agentNames.map((a) => r.agents[a] ?? '-').join(' | ')} |`), '',
];
mkdirSync('eval', { recursive: true });
writeFileSync('eval/results.json', JSON.stringify(rows, null, 2) + '\n');
writeFileSync('eval/results.md', md.join('\n'));
console.log('wrote eval/results.md');
