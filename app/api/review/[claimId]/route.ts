import { z } from 'zod';
import { getAudit, setReview } from '@/lib/db';

const body = z.object({ decision: z.enum(['approve', 'reject']) });

// shortcut: no reviewer login, so anyone can review the sample queue; add auth before any real claims.
export async function POST(req: Request, { params }: { params: Promise<{ claimId: string }> }) {
  const { claimId } = await params;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'decision must be "approve" or "reject"' }, { status: 400 });
  const audit = await getAudit(claimId);
  if (!audit) return Response.json({ error: 'Unknown claim' }, { status: 404 });
  if (audit.verdict.decision !== 'review') return Response.json({ error: 'This claim was not sent to review' }, { status: 409 });
  await setReview(claimId, parsed.data.decision);
  return Response.json({ ok: true });
}
