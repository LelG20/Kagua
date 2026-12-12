import Link from 'next/link';
import { AGENT_LABEL } from '@/components/AgentCard';
import { AgentIcon } from '@/components/AgentIcon';
import { SampleBadge } from '@/components/SampleBadge';
import { DEMO_CASES } from '@/data/demo-cases';
import { AGENTS } from '@/lib/types';

const CASE_TAG: Record<string, string> = {
  genuine: 'Control case', 'reused-photo': 'Photo reuse', 'edited-photo': 'Tampering',
  'inflated-weight': 'Weight inflation', 'cement-kiln': 'Fake recycling', 'backdated-spike': 'Backdating',
};

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Extended Producer Responsibility · Kenya</p>
          <h1>Every recycling claim, <em>inspected</em> before it is paid.</h1>
          <p className="hero-lede">
            Since 2024, Kenyan brands must pay for the packaging they sell to be collected and recycled. That money moves on claims: a photo,
            a weight, a place, a destination. Reused photos, inflated weights and plastic burnt in cement kilns all look the same on paper.
            Kagua sends every claim to five AI specialists, and a fixed policy decides.
          </p>
          <div className="cta-row">
            <Link className="button" href="/audit?case=genuine">Watch an audit</Link>
            <Link className="button ghost" href="/audit">Audit your own photo</Link>
          </div>
          <ul className="facts-strip" aria-label="At a glance">
            <li><strong>5</strong> specialist agents</li>
            <li><strong>3</strong> outcomes, never a silent reject</li>
            <li><strong>2</strong> languages for every verdict</li>
          </ul>
        </div>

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
        </figure>
      </section>

      <section className="how" aria-labelledby="how">
        <h2 id="how" className="section-title">How Kagua decides</h2>
        <ol className="steps">
          <li>
            <span className="step-n">01</span>
            <h3>A claim arrives</h3>
            <p>A photo, the weight, where and when it was collected, and where it was delivered. From an app, a buying centre or the API.</p>
          </li>
          <li>
            <span className="step-n">02</span>
            <h3>Five specialists investigate</h3>
            <p>In parallel: two read the photo with Gemini, three check fingerprints, metadata, the facility registry and the collector&apos;s history. Each returns evidence, not just a score.</p>
          </li>
          <li>
            <span className="step-n">03</span>
            <h3>A fixed policy decides</h3>
            <p>Any confident <b className="t-fail">fail</b> rejects. Any credible <b className="t-warn">doubt</b> goes to a person. Only a clean sweep <b className="t-ok">approves</b>. The model never decides alone, and text written on a photo is ignored.</p>
          </li>
        </ol>
      </section>

      <section aria-labelledby="cases">
        <h2 id="cases" className="section-title">Six claims to put through it <SampleBadge /></h2>
        <ul className="cases">
          {DEMO_CASES.map((c) => (
            <li key={c.id} className="case">
              <div className="case-photo"><img src={`/api/demo/${c.id}/photo`} alt="" loading="lazy" /></div>
              <div className="case-body">
                <p className="case-tag">{CASE_TAG[c.id]}</p>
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
