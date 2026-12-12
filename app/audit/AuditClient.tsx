'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AGENT_LABEL, AgentCard, STATUS_LABEL } from '@/components/AgentCard';
import { AgentIcon } from '@/components/AgentIcon';
import { SampleBadge } from '@/components/SampleBadge';
import { STAMP_LABEL, VerdictBanner } from '@/components/VerdictBanner';
import { DEMO_CASES } from '@/data/demo-cases';
import { FACILITIES, getFacility } from '@/lib/tools/facilities';
import { AGENTS, MATERIALS, type AgentName, type AgentResult, type AuditEvent, type Verdict } from '@/lib/types';

interface Facts { collectorId: string; material: string; weightKg: number; claimedAt: string; destinationFacilityId: string }

/** Reads an NDJSON response one event at a time. */
async function readEvents(res: Response, on: (e: AuditEvent) => void) {
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? `Request failed (${res.status})`);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const line of lines) if (line.trim()) on(JSON.parse(line));
  }
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}</div>;
}

const localNow = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function AuditClient() {
  const caseId = useSearchParams().get('case');
  const demo = caseId ? DEMO_CASES.find((c) => c.id === caseId) : undefined;

  const [facts, setFacts] = useState<Facts | null>(demo?.input ?? null);
  const [photoUrl, setPhotoUrl] = useState<string>();
  const [results, setResults] = useState<Partial<Record<AgentName, AgentResult>>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const run = useCallback(async (request: () => Promise<Response>, signal?: AbortSignal) => {
    setResults({}); setVerdict(null); setError(null); setPhotoUrl(undefined); setRunning(true);
    try {
      await readEvents(await request(), (e) => {
        if (signal?.aborted) return;
        if (e.type === 'claim') setPhotoUrl(e.photoUrl);
        else if (e.type === 'agent') setResults((r) => ({ ...r, [e.result.agent]: e.result }));
        else if (e.type === 'verdict') setVerdict(e.verdict);
        else setError(e.message);
      });
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (!signal?.aborted) setRunning(false);
    }
  }, []);

  useEffect(() => {
    if (!demo) return;
    const ctrl = new AbortController();
    setFacts(demo.input);
    run(() => fetch(`/api/demo/${demo.id}`, { signal: ctrl.signal }), ctrl.signal);
    return () => ctrl.abort();
  }, [demo, run]);

  if (caseId && !demo) return <p>There is no demo case called “{caseId}”. <Link href="/">See the cases</Link>.</p>;

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    form.set('claimedAt', new Date(String(form.get('claimedAt'))).toISOString());
    setFacts({
      collectorId: String(form.get('collectorId')), material: String(form.get('material')), weightKg: Number(form.get('weightKg')),
      claimedAt: String(form.get('claimedAt')), destinationFacilityId: String(form.get('destinationFacilityId')),
    });
    await run(() => fetch('/api/audit', { method: 'POST', body: form }));
  }

  const started = running || verdict || error || Object.keys(results).length > 0;
  const done = Object.keys(results).length;
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">{demo ? 'Demo case' : 'Live audit'} <SampleBadge /></p>
        <h1>{demo ? demo.title : 'Audit a claim'}</h1>
        {demo && <p className="lede">{demo.story}</p>}
      </header>

      {!demo && (
        <form className="panel claim-form" onSubmit={submit}>
          <p>Every field holds a sample claim. Add a photo of collected waste and press Audit. The photo is stored with the claim.</p>
          <Field id="photo" label="Photo"><input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></Field>
          <Field id="collectorId" label="Collector ID"><input id="collectorId" name="collectorId" defaultValue="sample-amina" required maxLength={64} /></Field>
          <Field id="material" label="Material">
            <select id="material" name="material" defaultValue="PET">{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select>
          </Field>
          <Field id="weightKg" label="Weight (kg)"><input id="weightKg" name="weightKg" type="number" min="0.1" max="2000" step="0.1" defaultValue="10" required /></Field>
          <Field id="lat" label="Latitude"><input id="lat" name="lat" type="number" step="any" min="-90" max="90" defaultValue="-1.2526" required /></Field>
          <Field id="lng" label="Longitude"><input id="lng" name="lng" type="number" step="any" min="-180" max="180" defaultValue="36.8812" required /></Field>
          <Field id="claimedAt" label="Collected at"><input id="claimedAt" name="claimedAt" type="datetime-local" defaultValue={localNow()} required /></Field>
          <Field id="destinationFacilityId" label="Destination">
            <select id="destinationFacilityId" name="destinationFacilityId" defaultValue="rec-kariobangi">
              {FACILITIES.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
          <button type="submit" className="button" disabled={running}>{running ? 'Auditing…' : 'Audit this claim'}</button>
        </form>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      {started && (
        <>
          <ol className="pipeline" aria-label={`${done} of 5 agents reported${verdict ? ', verdict reached' : ''}`}>
            {AGENTS.map((a) => {
              const r = results[a];
              return (
                <li key={a} className={r?.status ?? 'pending'}>
                  <span className="node"><AgentIcon name={a} /></span>
                  <span className="node-label">{AGENT_LABEL[a]}</span>
                  <span className="node-status">{r ? STATUS_LABEL[r.status] : 'Checking'}</span>
                </li>
              );
            })}
            <li className={`final ${verdict?.decision ?? 'pending'}`}>
              <span className="node">⚖</span>
              <span className="node-label">Policy</span>
              <span className="node-status">{verdict ? STAMP_LABEL[verdict.decision] : 'Waiting'}</span>
            </li>
          </ol>

          <div className="audit">
            <aside className="panel facts" aria-label="The claim">
              <div className={`photo-frame ${verdict ? 'decided' : 'scanning'}`}>
                {photoUrl ? <img src={photoUrl} alt="The photo submitted with this claim" /> : <div className="photo-placeholder">Loading photo…</div>}
                {!verdict && <span className="scanline" aria-hidden="true" />}
                {verdict && <span className={`stamp ${verdict.decision}`} aria-hidden="true">{STAMP_LABEL[verdict.decision]}</span>}
              </div>
              {facts && (
                <dl>
                  <dt>Collector</dt><dd>{facts.collectorId}</dd>
                  <dt>Material</dt><dd>{facts.material}</dd>
                  <dt>Weight</dt><dd>{facts.weightKg} kg</dd>
                  <dt>Collected</dt><dd>{new Date(facts.claimedAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' })}</dd>
                  <dt>Destination</dt><dd>{getFacility(facts.destinationFacilityId)?.name ?? `${facts.destinationFacilityId} (not registered)`}</dd>
                </dl>
              )}
            </aside>
            <div className="agents">
              {AGENTS.map((a) => <AgentCard key={a} name={a} result={results[a]} />)}
            </div>
          </div>
          {verdict && <VerdictBanner verdict={verdict} />}
          {verdict && (
            <p className="after">
              {demo ? <Link href="/">Try another case</Link> : <Link href="/review">See the review queue</Link>} · <Link href="/docs">Send claims from your own app</Link>
            </p>
          )}
        </>
      )}
    </>
  );
}
