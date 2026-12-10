import Link from 'next/link';
import { SampleBadge } from '@/components/SampleBadge';
import { DEMO_CASES } from '@/data/demo-cases';

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Kagua checks a recycling claim before anyone gets paid.</h1>
        <p>
          Since 2024, Kenya&apos;s Extended Producer Responsibility rules make brands pay for the packaging they put on the market to be
          collected and recycled. That money flows on claims: a photo, a weight, a place, a time and a destination. Reused photos, inflated
          weights and plastic burnt in cement kilns all look the same on paper.
        </p>
        <p>
          <strong>Kagua</strong> (Swahili: <em>inspect</em>) sends each claim to five specialist agents (material, photo forensics, weight,
          destination and collector history), then a fixed policy decides: <strong>approve</strong>, <strong>reject</strong> or{' '}
          <strong>send to a person</strong>. Every decision comes with its evidence, in English and Swahili.
        </p>
        <p><Link className="button" href="/audit">Audit your own claim</Link></p>
      </section>

      <section aria-labelledby="cases">
        <h2 id="cases">Six cases to try <SampleBadge /></h2>
        <ul className="cases">
          {DEMO_CASES.map((c) => (
            <li key={c.id} className="card">
              <h3>{c.title}</h3>
              <p>{c.story}</p>
              <Link href={`/audit?case=${c.id}`} aria-label={`Run this case: ${c.title}`}>Run this case →</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
