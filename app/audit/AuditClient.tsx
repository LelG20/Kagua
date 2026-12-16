'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AGENT_LABEL, AGENT_ROLE, AgentCard, STATUS_LABEL } from '@/components/AgentCard';
import { AgentIcon } from '@/components/AgentIcon';
import { SampleBadge } from '@/components/SampleBadge';
import { STAMP_LABEL, VerdictBanner } from '@/components/VerdictBanner';
import { DEMO_CASES } from '@/data/demo-cases';
import { COLLECTION_POINTS, FACILITIES, getCollectionPoint, getFacility } from '@/lib/tools/facilities';
import { haversineKm } from '@/lib/tools/history';
import { AGENTS, MATERIALS, type AgentName, type AgentResult, type AuditEvent, type Verdict } from '@/lib/types';

interface Facts { collectorId: string; material: string; weightKg: number; claimedAt: string; destinationFacilityId: string; collectionPointId?: string }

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

const FACILITY_TYPE = { recycler: 'Registered recycler', cement_kiln: 'Cement kiln', landfill: 'Landfill', incinerator: 'Incinerator' } as const;

interface Device { lat: number; lng: number; accuracyM: number }
const fmtKm = (km: number) => (km < 10 ? km.toFixed(1) : String(Math.round(km)));

/** The phone's location, or null if the sender says no or it takes too long. A recent fix is reused. */
function whereAmI(): Promise<Device | null> {
  return new Promise((done) => {
    if (!navigator.geolocation) return done(null);
    const t = setTimeout(() => done(null), 12_000); // also covers a permission prompt left unanswered
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(t); done({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }); },
      () => { clearTimeout(t); done(null); },
      { timeout: 10_000, maximumAge: 60_000, enableHighAccuracy: true },
    );
  });
}

function ClaimForm({ onSubmit }: { onSubmit: (form: FormData) => void }) {
  const [preview, setPreview] = useState<string>();
  const [photoName, setPhotoName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [cpId, setCpId] = useState('cp-kariobangi');
  const [device, setDevice] = useState<Device | null>(null);
  const [locating, setLocating] = useState(false);
  const asked = useRef(false);
  const [destId, setDestId] = useState('rec-kariobangi');
  const dest = getFacility(destId);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    setDragging(false);
    setPhotoName(file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : '');
    setPreview(file ? URL.createObjectURL(file) : undefined);
  }

  // Centres nearest the sender first, once their location is known.
  const centres = COLLECTION_POINTS.map((c) => ({ ...c, km: device ? haversineKm(device, c) : null }))
    .sort((a, b) => (a.km ?? 0) - (b.km ?? 0));

  async function locate() {
    setLocating(true);
    const d = await whereAmI();
    setLocating(false);
    if (!d) return;
    setDevice(d);
    setCpId(COLLECTION_POINTS.reduce((best, c) => (haversineKm(d, c) < haversineKm(d, best) ? c : best)).id);
  }

  /** Asked once, when the sender opens the list: it sorts centres by distance and lets the form show how far they are. */
  async function askOnce() {
    if (asked.current) return;
    asked.current = true;
    const d = await whereAmI();
    if (d) setDevice(d);
  }

  async function send(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    const d = await whereAmI(); // fresh at sending time: this is what the forensics agent compares
    if (d) {
      setDevice(d);
      form.set('deviceLat', String(d.lat)); form.set('deviceLng', String(d.lng)); form.set('deviceAccuracyM', String(Math.round(d.accuracyM)));
    }
    onSubmit(form);
  }

  const km = centres.find((c) => c.id === cpId)?.km ?? null;
  const near = km !== null && device && km <= 2 + device.accuracyM / 1000;

  return (
    <div className="intake">
      <form className="docket" onSubmit={send}>
        <div className="docket-photo">
          <div className="step-label"><span aria-hidden="true">01</span><label htmlFor="photo">Photo</label></div>
          <div className={`dropzone${dragging ? ' dragging' : ''}${preview ? ' has-photo' : ''}`}
            onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDrop={() => setDragging(false)}>
            {preview ? (
              <>
                <img src={preview} alt="" />
                <span className="corners" aria-hidden="true" />
                <span className="dz-caption">{photoName} · click or drop to replace</span>
              </>
            ) : (
              <div className="dz-empty" aria-hidden="true">
                <svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 16V9a3 3 0 0 1 3-3h7M32 6h7a3 3 0 0 1 3 3v7M42 32v7a3 3 0 0 1-3 3h-7M16 42H9a3 3 0 0 1-3-3v-7" />
                  <circle cx="24" cy="24" r="7" /><path d="M24 13v4M24 31v4M13 24h4M31 24h4" />
                </svg>
                <strong>Drop a photo of the collected waste</strong>
                <span>or click to choose · JPEG, PNG or WebP up to 4 MB</span>
              </div>
            )}
            <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={pick} />
          </div>
        </div>

        <div className="docket-fields">
          <fieldset>
            <legend className="step-label"><span aria-hidden="true">02</span>What was collected</legend>
            <div className="row">
              <Field id="collectorId" label="Collector ID"><input id="collectorId" name="collectorId" defaultValue="sample-amina" required maxLength={64} /></Field>
              <Field id="material" label="Material">
                <select id="material" name="material" defaultValue="PET">{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select>
              </Field>
              <Field id="weightKg" label="Weight (kg)"><input id="weightKg" name="weightKg" type="number" min="0.1" max="2000" step="0.1" defaultValue="10" required /></Field>
            </div>
          </fieldset>

          <fieldset>
            <legend className="step-label"><span aria-hidden="true">03</span>Where and when</legend>
            <Field id="collectionPointId" label="Collection centre">
              <select id="collectionPointId" name="collectionPointId" value={cpId} onChange={(e) => setCpId(e.target.value)} onFocus={askOnce}>
                {centres.map((c) => <option key={c.id} value={c.id}>{c.name}{c.km !== null ? ` · ${fmtKm(c.km)} km` : ''}</option>)}
              </select>
            </Field>
            <div className="place-tools">
              <button type="button" className="link-button" onClick={locate} disabled={locating}>
                {locating ? 'Finding you…' : '⌖ Find the centre nearest me'}
              </button>
              {km !== null && (
                <p className="dest-note"><span className={`dot ${near ? 'ok' : 'warn'}`} />
                  {fmtKm(km)} km from you now{near ? '' : ' · far from this centre, so a person may check the claim'}
                </p>
              )}
            </div>
            <div className="row">
              <Field id="claimedAt" label="Collected at"><input id="claimedAt" name="claimedAt" type="datetime-local" defaultValue={localNow()} required /></Field>
            </div>
          </fieldset>

          <fieldset>
            <legend className="step-label"><span aria-hidden="true">04</span>Where it went</legend>
            <Field id="destinationFacilityId" label="Destination">
              <select id="destinationFacilityId" name="destinationFacilityId" value={destId} onChange={(e) => setDestId(e.target.value)}>
                {FACILITIES.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </Field>
            {dest && <p className="dest-note"><span className={`dot ${dest.type === 'recycler' ? 'ok' : 'fail'}`} />{FACILITY_TYPE[dest.type]} · takes {dest.accepts.join(', ')}</p>}
          </fieldset>

          <div className="submit-row">
            <button type="submit" className="button big">Audit this claim <span aria-hidden="true">→</span></button>
            <p className="muted">Every field holds a sample claim. The photo is stored with it. Takes about 20 seconds.
              When you send, Kagua asks for your device&apos;s location and compares it with the centre you chose; it is kept with the claim as evidence.</p>
          </div>
        </div>
      </form>

      <aside className="crew" aria-label="Who will inspect it">
        <p className="eyebrow">The inspection panel</p>
        <ol>
          {AGENTS.map((a) => (
            <li key={a}>
              <span className="agent-badge"><AgentIcon name={a} /></span>
              <div><strong>{AGENT_LABEL[a]}</strong><span>{AGENT_ROLE[a]}</span></div>
            </li>
          ))}
          <li className="crew-policy">
            <span className="agent-badge">⚖</span>
            <div><strong>Fixed policy</strong><span>A confident fail rejects. Any doubt goes to a person.</span></div>
          </li>
        </ol>
      </aside>
    </div>
  );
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

  async function submit(form: FormData) {
    form.set('claimedAt', new Date(String(form.get('claimedAt'))).toISOString());
    setFacts({
      collectorId: String(form.get('collectorId')), material: String(form.get('material')), weightKg: Number(form.get('weightKg')),
      claimedAt: String(form.get('claimedAt')), destinationFacilityId: String(form.get('destinationFacilityId')),
      collectionPointId: String(form.get('collectionPointId')),
    });
    await run(() => fetch('/api/audit', { method: 'POST', body: form }));
  }

  function reset() {
    setResults({}); setVerdict(null); setError(null); setFacts(null); setPhotoUrl(undefined);
  }

  const started = running || verdict || error || Object.keys(results).length > 0;
  const done = Object.keys(results).length;
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">{demo ? 'Demo case' : 'Live audit'} <SampleBadge /></p>
        <h1>{demo ? demo.title : 'Audit a claim'}</h1>
        <p className="lede">{demo ? demo.story : 'Five specialists inspect the photo and the paperwork in parallel. A fixed policy turns their findings into a verdict, in English and Kiswahili.'}</p>
      </header>

      {!demo && !running && !verdict && <ClaimForm onSubmit={submit} />}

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
                  {facts.collectionPointId && <><dt>Centre</dt><dd>{getCollectionPoint(facts.collectionPointId)?.name ?? facts.collectionPointId}</dd></>}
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
              {demo ? <Link href="/">Try another case</Link> : <button type="button" className="button ghost" onClick={reset}>Audit another claim</button>}{' '}
              · <Link href="/review">See the review queue</Link> · <Link href="/docs">Send claims from your own app</Link>
            </p>
          )}
        </>
      )}
    </>
  );
}
