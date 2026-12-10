import { auditClaim } from '@/lib/audit';
import { hitRateLimit, insertClaim } from '@/lib/db';
import { clientIp, ndjsonResponse } from '@/lib/ndjson';
import { dHash } from '@/lib/tools/phash';
import { checkPhoto, parseClaimForm } from '@/lib/validate';

export const maxDuration = 60;

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: 'Send the claim as multipart form data' }, { status: 400 });
  const parsed = parseClaimForm(form);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const photo = Buffer.from(await parsed.photo.arrayBuffer());
  const checked = checkPhoto(photo);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
  if (await hitRateLimit(clientIp(req))) {
    return Response.json({ error: 'Too many audits from this address. Try again within the hour.' }, { status: 429 });
  }

  const claim = await insertClaim({ ...parsed.input, photo, photoMime: checked.mime, photoHash: await dHash(photo), isSample: false });
  return ndjsonResponse(async (emit) => {
    emit({ type: 'claim', claimId: claim.id, photoUrl: `/api/photo/${claim.id}` });
    await auditClaim(claim, photo, emit);
  });
}
