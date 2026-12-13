import Link from 'next/link';
import { AGENT_LABEL, AGENT_ROLE } from '@/components/AgentCard';
import { AgentIcon } from '@/components/AgentIcon';
import { SampleBadge } from '@/components/SampleBadge';
import { DEMO_CASES } from '@/data/demo-cases';
import results from '@/eval/results.json';
import { AGENTS, type AgentName } from '@/lib/types';

const CASE_TAG: Record<string, string> = {
  genuine: 'Control case', 'reused-photo': 'Photo reuse', 'edited-photo': 'Tampering',
  'inflated-weight': 'Weight inflation', 'cement-kiln': 'Fake recycling', 'backdated-spike': 'Backdating',
};

const AGENT_DETAIL: Record<AgentName, string> = {
  material: 'Gemini describes what is in the photo before it names the material, so a pile of cans is not waved through as PET bottles.',
  forensics: 'Perceptual fingerprints catch a photo that was already paid out, even re-saved. Metadata catches editing software and stale capture dates.',
  weight: 'Counts sacks, bales and loose items, estimates bulk piles, and asks whether the claimed weight could fit in what is visible.',
  destination: 'Checks the delivery point against a registry of facilities. A cement kiln, a landfill or an incinerator is not recycling.',
  history: 'Compares the claim with the collector’s own past: when they enrolled, their usual load, and travel that would be impossible.',
};

// Bubble positions around the hero ribbon, as % of the art box.
const BUBBLES = [
  { id: 'genuine', x: 72, y: 8, s: 74 }, { id: 'reused-photo', x: 18, y: 18, s: 54 }, { id: 'cement-kiln', x: 86, y: 44, s: 60 },
  { id: 'inflated-weight', x: 40, y: 58, s: 82 }, { id: 'backdated-spike', x: 8, y: 66, s: 50 }, { id: 'edited-photo', x: 70, y: 76, s: 64 },
];

const held = results.filter((r) => r.set === 'eval');
const correct = held.filter((r) => r.expected === r.actual).length;
const fraudApproved = held.filter((r) => r.expected !== 'approve' && r.actual === 'approve').length;
const genuineRejected = held.filter((r) => r.expected === 'approve' && r.actual === 'reject').length;
const toReview = held.filter((r) => r.expected !== r.actual && r.actual === 'review').length;

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="dot-live" aria-hidden="true" />AI auditor · EPR Kenya</p>
          <h1>Every recycling claim, inspected before a shilling is <em>paid</em>.</h1>
          <div className="cta-row">
            <Link className="btn-pill" href="/audit?case=genuine"><span className="btn-pill-icon" aria-hidden="true">▸</span>Watch an audit</Link>
            <Link className="btn-pill ghost" href="/audit">Audit your own photo</Link>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <svg className="ribbon" viewBox="0 0 600 520" fill="none">
            <defs>
              <linearGradient id="rb1" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#b5f46b" stopOpacity="0" />
                <stop offset="0.45" stopColor="#4fae4a" stopOpacity="0.55" />
                <stop offset="1" stopColor="#c8ff7a" />
              </linearGradient>
              <linearGradient id="rb2" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#1f6b3c" stopOpacity="0" />
                <stop offset="0.6" stopColor="#6fd05a" stopOpacity="0.7" />
                <stop offset="1" stopColor="#d6ff8f" />
              </linearGradient>
            </defs>
            <path className="band b1" d="M-20 300 C 120 300, 200 140, 330 140 S 520 120, 600 60" stroke="url(#rb1)" strokeWidth="78" />
            <path className="band b2" d="M-20 470 C 140 470, 220 320, 350 310 S 540 280, 610 230" stroke="url(#rb2)" strokeWidth="78" />
          </svg>
          {BUBBLES.map((b, i) => (
            <img key={b.id} className="bubble" src={`/api/demo/${b.id}/photo`} alt=""
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.s, height: b.s, animationDelay: `${i * -1.3}s` }} />
          ))}
        </div>
      </section>

      <section className="essence" data-reveal aria-labelledby="why">
        <p className="eyebrow" id="why"><span className="dot-live" aria-hidden="true" />Why it matters</p>
        <p className="essence-text">
          Since 2024, Kenyan brands must pay for the packaging they sell to be collected and recycled. That money moves on claims: a photo,
          a weight, a place, a destination. <span>Reused photos, inflated weights and plastic burnt in cement kilns all look the same on paper.</span>
        </p>
      </section>

      <section className="showcase" data-reveal aria-label="One claim, replayed">
        <figure className="console" aria-hidden="true">
          <div className="console-photo">
            <img src="/api/demo/genuine/photo" alt="" />
            <span className="scanline" />
            <span className="stamp approve">Approved</span>
          </div>
          <div className="console-meta"><span>Claim</span> 900 kg HDPE · Kariobangi · sample-wanjiru</div>
          <ol className="console-rows">
            {AGENTS.map((a, i) => (
              <li key={a} style={{ '--i': i } as React.CSSProperties}>
                <AgentIcon name={a} /> {AGENT_LABEL[a]}
                <span className="row-status"><span className="wait">checking</span><span className="done">{a === 'forensics' ? 'check' : 'pass'}</span></span>
              </li>
            ))}
          </ol>
          <svg className="sticker" viewBox="0 0 120 120">
            <defs><path id="ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
            <circle cx="60" cy="60" r="58" />
            <text><textPath href="#ring" textLength="272" lengthAdjust="spacingAndGlyphs">kagua · inspect · kagua · inspect ·</textPath></text>
            <text x="60" y="68" textAnchor="middle" className="sticker-mark">kg</text>
          </svg>
        </figure>
        <div className="showcase-copy">
          <h2 className="section-title">One claim, <em>five</em> specialists</h2>
          <p className="lede">
            Kagua sends every claim to five AI specialists at once. Each returns evidence, not just a score, and a fixed policy turns
            their findings into a verdict in English and Kiswahili.
          </p>
          <Link className="btn-pill" href="/audit?case=genuine"><span className="btn-pill-icon" aria-hidden="true">▸</span>Replay this claim</Link>
        </div>
      </section>

      <section className="how" data-reveal aria-labelledby="how">
        <p className="eyebrow"><span className="dot-live" aria-hidden="true" />How it decides</p>
        <div className="accordion">
          <h2 id="how" className="visually-hidden">How Kagua decides</h2>
          <details name="how" open>
            <summary><span>A claim arrives</span><Chevron /></summary>
            <p>A photo, the weight, where and when it was collected, and where it was delivered. From a collector&apos;s phone, a buying centre or the API.</p>
          </details>
          <details name="how">
            <summary><span>Five specialists investigate</span><Chevron /></summary>
            <p>In parallel: two read the photo with Gemini, three check fingerprints, metadata, the facility registry and the collector&apos;s history.</p>
          </details>
          <details name="how">
            <summary><span>A fixed policy decides</span><Chevron /></summary>
            <p>Any confident <b className="t-fail">fail</b> rejects. Any credible <b className="t-warn">doubt</b> goes to a person. Only a clean sweep <b className="t-ok">approves</b>. The model never decides alone, and text written on a photo is ignored.</p>
          </details>
        </div>
      </section>

      <section className="panel-stack" data-reveal aria-labelledby="panel">
        <h2 id="panel" className="section-title">The inspection <em>panel</em></h2>
        <div className="marquee" aria-hidden="true">
          <div><span>evidence, not just a score / evidence, not just a score / evidence, not just a score / </span><span>evidence, not just a score / evidence, not just a score / evidence, not just a score / </span></div>
          <div><span>never a silent reject / never a silent reject / never a silent reject / never a silent reject / </span><span>never a silent reject / never a silent reject / never a silent reject / never a silent reject / </span></div>
        </div>
        <ul className="stack">
          {AGENTS.map((a, i) => (
            <li key={a} tabIndex={0} style={{ '--i': i } as React.CSSProperties}>
              <h3><AgentIcon name={a} /> {AGENT_LABEL[a]} <span>· {AGENT_ROLE[a]}</span></h3>
              <p>{AGENT_DETAIL[a]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="evidence-band" data-reveal aria-labelledby="tested">
        <div className="band-inner">
          <h2 id="tested" className="section-title">Tested on claims it had <em>never seen</em></h2>
          <div className="band-grid">
            <p className="outline-num" aria-label={`${correct} of ${held.length} held-out claims decided correctly`}>
              {correct}<span>/</span>{held.length}
            </p>
            <ul className="band-facts">
              <li><strong>{fraudApproved}</strong> fraudulent claims approved</li>
              <li><strong>{genuineRejected}</strong> genuine claims rejected</li>
              <li><strong>{toReview}</strong> {toReview === 1 ? "miss" : "misses"}, sent to a person instead</li>
            </ul>
          </div>
          <p className="band-note">
            {held.length} labelled claims written down before any run and never used while building, one run each with Gemini Flash-Lite.
            A small sample: read it as a sanity check, not a benchmark.
          </p>
        </div>
      </section>

      <section aria-labelledby="cases" data-reveal>
        <h2 id="cases" className="section-title">Six claims to put <em>through it</em> <SampleBadge /></h2>
        <ul className="cases">
          {DEMO_CASES.map((c) => (
            <li key={c.id} className="case">
              <div className="case-photo">
                <img src={`/api/demo/${c.id}/photo`} alt="" loading="lazy" />
                <p className="case-tag">{CASE_TAG[c.id]}</p>
              </div>
              <div className="case-body">
                <h3>{c.title}</h3>
                <p>{c.story}</p>
                <Link href={`/audit?case=${c.id}`} aria-label={`Run this case: ${c.title}`} className="case-link">Run this case <span aria-hidden="true">→</span></Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Chevron() {
  return (
    <svg className="chev" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}
