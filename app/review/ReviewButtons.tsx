'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ReviewButtons({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'saving' | string>('idle');

  async function decide(decision: 'approve' | 'reject') {
    setState('saving');
    const res = await fetch(`/api/review/${claimId}`, { method: 'POST', body: JSON.stringify({ decision }) });
    if (!res.ok) return setState((await res.json().catch(() => null))?.error ?? 'Could not save the decision');
    router.refresh();
  }

  return (
    <div className="review-buttons">
      <button onClick={() => decide('approve')} disabled={state === 'saving'}>Approve</button>
      <button onClick={() => decide('reject')} disabled={state === 'saving'} className="danger">Reject</button>
      <span role="status">{state === 'saving' ? 'Saving…' : state === 'idle' ? '' : state}</span>
    </div>
  );
}
