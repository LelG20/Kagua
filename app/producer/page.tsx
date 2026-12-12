import { connection } from 'next/server';
import { Suspense } from 'react';
import { SampleBadge } from '@/components/SampleBadge';
import { producerTotals } from '@/lib/db';

// SAMPLE DATA: an invented quarterly collection obligation for one producer.
const PRODUCER_TARGET_KG = 5000;
const kg = (n: number) => `${n.toLocaleString('en-KE', { maximumFractionDigits: 0 })} kg`;

export default function ProducerPage() {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">EPR obligation <SampleBadge /></p>
        <h1>Producer view</h1>
        <p className="lede">
          What a brand can count towards its EPR obligation: only claims Kagua approved, or that a person approved after review.
        </p>
      </header>
      <Suspense fallback={<p>Loading totals…</p>}>
        <Totals />
      </Suspense>
    </>
  );
}

async function Totals() {
  await connection();
  const rows = await producerTotals();
  const total = rows.reduce((s, r) => s + r.kg, 0);
  const pct = Math.min(100, Math.round((total / PRODUCER_TARGET_KG) * 100));
  return (
    <>
      <section className="card">
        <h2>{kg(total)} verified of a {kg(PRODUCER_TARGET_KG)} sample target ({pct}%)</h2>
        <progress value={Math.min(total, PRODUCER_TARGET_KG)} max={PRODUCER_TARGET_KG} aria-label="Verified collection against target" />
      </section>
      <table>
        <caption>Verified collection by material</caption>
        <thead><tr><th scope="col">Material</th><th scope="col">Weight</th><th scope="col">Claims</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={3}>No verified claims yet.</td></tr>}
          {rows.map((r) => <tr key={r.material}><th scope="row">{r.material}</th><td>{kg(r.kg)}</td><td>{r.claims}</td></tr>)}
        </tbody>
      </table>
    </>
  );
}
