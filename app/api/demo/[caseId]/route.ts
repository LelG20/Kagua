import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DEMO_CASES } from '@/data/demo-cases';
import { auditClaim } from '@/lib/audit';
import { getDemoCache, hitRateLimit, insertClaim, setDemoCache } from '@/lib/db';
import { clientIp, ndjsonResponse } from '@/lib/ndjson';
import { dHash } from '@/lib/tools/phash';
import type { AuditEvent } from '@/lib/types';

export const maxDuration = 60;
const REPLAY_GAP_MS = 300;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET(req: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const c = DEMO_CASES.find((d) => d.id === caseId);
  if (!c) return Response.json({ error: 'Unknown demo case' }, { status: 404 });

  const cached = await getDemoCache(caseId);
  if (cached) {
    return ndjsonResponse(async (emit) => {
      for (const [i, e] of cached.entries()) {
        if (i) await sleep(REPLAY_GAP_MS);
        emit(e);
      }
    });
  }

  if (await hitRateLimit(clientIp(req))) {
    return Response.json({ error: 'Too many audits from this address. Try again within the hour.' }, { status: 429 });
  }
  return ndjsonResponse(async (emit) => {
    const photo = await readFile(path.join(process.cwd(), 'data/photos', c.photoFile));
    const claim = await insertClaim({ ...c.input, photo, photoMime: 'image/jpeg', photoHash: await dHash(photo), demoCase: caseId });
    const events: AuditEvent[] = [];
    const record = (e: AuditEvent) => { events.push(e); emit(e); };
    record({ type: 'claim', claimId: claim.id, photoUrl: `/api/photo/${claim.id}` });
    await auditClaim(claim, photo, record);
    // A run where a model was down is a degraded run: show it, but never freeze it as the demo.
    const degraded = events.some((e) => e.type === 'agent' && e.result.finding.includes(' unavailable: '));
    if (!degraded) await setDemoCache(caseId, events);
  });
}
