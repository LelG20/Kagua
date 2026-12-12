import { connection } from 'next/server';
import { Suspense } from 'react';
import { SampleBadge } from '@/components/SampleBadge';
import { reviewQueue } from '@/lib/db';
import { getFacility } from '@/lib/tools/facilities';
import { ReviewButtons } from './ReviewButtons';

export default function ReviewPage() {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">Human in the loop <SampleBadge /></p>
        <h1>Review queue</h1>
        <p className="lede">Kagua never rejects an uncertain claim on its own. These were sent to a person, with the reasons.</p>
      </header>
      <Suspense fallback={<p>Loading the queue…</p>}>
        <Queue />
      </Suspense>
    </>
  );
}

async function Queue() {
  await connection();
  const queue = await reviewQueue();
  if (queue.length === 0) return <p>Nothing is waiting for review.</p>;
  return (
    <ul className="queue">
      {queue.map(({ claim, verdict }) => (
        <li key={claim.id} className="card queue-item">
          <img src={`/api/photo/${claim.id}`} alt={`Photo for ${claim.collectorId}'s claim`} loading="lazy" />
          <div>
            <h2>{claim.weightKg} kg of {claim.material} from {claim.collectorId}</h2>
            <p className="muted">
              {new Date(claim.claimedAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })} · to{' '}
              {getFacility(claim.destinationFacilityId)?.name ?? claim.destinationFacilityId}
            </p>
            <p>{verdict.summaryEn}</p>
            <ul>{verdict.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            <ReviewButtons claimId={claim.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}
