import { neon } from '@neondatabase/serverless';
import { hamming, SIMILAR_MAX } from '@/lib/tools/phash';
import type { AgentResult, AuditEvent, ClaimInput, Decision, Material, PhotoMime, StoredClaim, Verdict } from '@/lib/types';

export const sql = neon(process.env.DATABASE_URL!);

type Row = Record<string, unknown>;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString());
const toBytea = (b: Buffer) => '\\x' + b.toString('hex');
const fromBytea = (v: unknown) =>
  Buffer.isBuffer(v) ? v : v instanceof Uint8Array ? Buffer.from(v) : Buffer.from(String(v).replace(/^\\x/, ''), 'hex');

// Claim ids are uuids; anything else is not found rather than a Postgres error.
const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

const CLAIM_COLS = 'id, collector_id, material, weight_kg, lat, lng, claimed_at, destination_facility_id, destination_note, photo_mime, photo_hash, device_lat, device_lng, device_accuracy_m, created_at, collection_point_id';

function toClaim(r: Row): StoredClaim {
  return {
    id: String(r.id),
    collectorId: String(r.collector_id),
    material: r.material as Material,
    weightKg: Number(r.weight_kg),
    lat: Number(r.lat),
    lng: Number(r.lng),
    claimedAt: iso(r.claimed_at),
    destinationFacilityId: String(r.destination_facility_id),
    ...(r.destination_note ? { destinationNote: String(r.destination_note) } : {}),
    photoMime: r.photo_mime as PhotoMime,
    photoHash: String(r.photo_hash),
    ...(r.device_lat != null ? { device: { lat: Number(r.device_lat), lng: Number(r.device_lng), accuracyM: Number(r.device_accuracy_m) } } : {}),
    ...(r.created_at ? { submittedAt: iso(r.created_at) } : {}),
    ...(r.collection_point_id ? { collectionPointId: String(r.collection_point_id) } : {}),
  };
}

export async function upsertCollector(id: string, displayName: string, enrolledAt: string): Promise<void> {
  await sql`insert into collectors (id, display_name, enrolled_at) values (${id}, ${displayName}, ${enrolledAt})
    on conflict (id) do update set display_name = excluded.display_name, enrolled_at = excluded.enrolled_at`;
}

export async function getCollector(id: string): Promise<{ id: string; displayName: string; enrolledAt: string } | null> {
  const [r] = await sql`select id, display_name, enrolled_at from collectors where id = ${id}`;
  return r ? { id: r.id, displayName: r.display_name, enrolledAt: iso(r.enrolled_at) } : null;
}

export async function insertClaim(c: ClaimInput & { photoHash: string; demoCase?: string; isSample?: boolean }): Promise<StoredClaim> {
  const rows = await sql.query(
    `insert into claims (collector_id, material, weight_kg, lat, lng, claimed_at, destination_facility_id, destination_note,
       photo, photo_mime, photo_hash, demo_case, is_sample, device_lat, device_lng, device_accuracy_m, collection_point_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9::bytea,$10,$11,$12,$13,$14,$15,$16,$17) returning ${CLAIM_COLS}`,
    [c.collectorId, c.material, c.weightKg, c.lat, c.lng, c.claimedAt, c.destinationFacilityId, c.destinationNote ?? null,
     toBytea(c.photo), c.photoMime, c.photoHash, c.demoCase ?? null, c.isSample ?? true,
     c.device?.lat ?? null, c.device?.lng ?? null, c.device?.accuracyM ?? null, c.collectionPointId ?? null],
  );
  return toClaim(rows[0]);
}

export async function pastClaims(collectorId: string, excludeId: string) {
  const rows = await sql`select claimed_at, weight_kg, lat, lng from claims
    where collector_id = ${collectorId} and id <> ${excludeId} and demo_case is null order by claimed_at`;
  return rows.map((r) => ({ claimedAt: iso(r.claimed_at), weightKg: Number(r.weight_kg), lat: Number(r.lat), lng: Number(r.lng) }));
}

export async function similarPhotos(hash: string, excludeId: string): Promise<{ claimId: string; distance: number }[]> {
  // shortcut: full scan of hashes, fine below ~100k claims; move to a BK-tree or pg extension beyond that
  // Demo and eval runs are compared only against real/seeded history, never against each other.
  const rows = await sql`select id, photo_hash from claims where id <> ${excludeId} and demo_case is null`;
  return rows
    .map((r) => ({ claimId: String(r.id), distance: hamming(hash, String(r.photo_hash)) }))
    .filter((m) => m.distance <= SIMILAR_MAX)
    .sort((a, b) => a.distance - b.distance);
}

export async function getPhoto(claimId: string): Promise<{ bytes: Buffer; mime: string } | null> {
  if (!isUuid(claimId)) return null;
  const [r] = await sql`select photo, photo_mime from claims where id = ${claimId}`;
  return r ? { bytes: fromBytea(r.photo), mime: String(r.photo_mime) } : null;
}

export async function getClaim(claimId: string): Promise<StoredClaim | null> {
  if (!isUuid(claimId)) return null;
  const [r] = await sql.query(`select ${CLAIM_COLS} from claims where id = $1`, [claimId]);
  return r ? toClaim(r) : null;
}

export async function saveAudit(claimId: string, results: AgentResult[], verdict: Verdict): Promise<void> {
  await sql`insert into audits (claim_id, results, verdict, decision)
    values (${claimId}, ${JSON.stringify(results)}::jsonb, ${JSON.stringify(verdict)}::jsonb, ${verdict.decision})
    on conflict (claim_id) do update set results = excluded.results, verdict = excluded.verdict, decision = excluded.decision`;
}

export async function getAudit(claimId: string) {
  if (!isUuid(claimId)) return null;
  const [r] = await sql.query(
    `select ${CLAIM_COLS.split(', ').map((c) => 'c.' + c).join(', ')}, a.results, a.verdict, a.reviewed_decision
     from audits a join claims c on c.id = a.claim_id where a.claim_id = $1`, [claimId]);
  if (!r) return null;
  return {
    claim: toClaim(r),
    results: r.results as AgentResult[],
    verdict: r.verdict as Verdict,
    reviewedDecision: (r.reviewed_decision as Decision | null) ?? null,
  };
}

export async function reviewQueue(): Promise<{ claim: StoredClaim; verdict: Verdict }[]> {
  const rows = await sql.query(
    `select ${CLAIM_COLS.split(', ').map((c) => 'c.' + c).join(', ')}, a.verdict
     from audits a join claims c on c.id = a.claim_id
     where a.decision = 'review' and a.reviewed_decision is null order by c.created_at desc limit 100`);
  return rows.map((r) => ({ claim: toClaim(r), verdict: r.verdict as Verdict }));
}

export async function setReview(claimId: string, decision: 'approve' | 'reject'): Promise<void> {
  await sql`update audits set reviewed_decision = ${decision}, reviewed_at = now() where claim_id = ${claimId}`;
}

export async function producerTotals(): Promise<{ material: Material; kg: number; claims: number }[]> {
  const rows = await sql`select c.material, sum(c.weight_kg) as kg, count(*) as n
    from audits a join claims c on c.id = a.claim_id
    where coalesce(a.reviewed_decision, a.decision) = 'approve' group by c.material order by kg desc`;
  return rows.map((r) => ({ material: r.material as Material, kg: Number(r.kg), claims: Number(r.n) }));
}

export async function getDemoCache(caseId: string): Promise<AuditEvent[] | null> {
  const [r] = await sql`select events from demo_cache where case_id = ${caseId}`;
  return r ? (r.events as AuditEvent[]) : null;
}

export async function setDemoCache(caseId: string, events: AuditEvent[]): Promise<void> {
  await sql`insert into demo_cache (case_id, events) values (${caseId}, ${JSON.stringify(events)}::jsonb)
    on conflict (case_id) do update set events = excluded.events, created_at = now()`;
}

/** True when this IP is over `max` live audits in the current UTC hour. */
export async function hitRateLimit(ip: string, max = 10): Promise<boolean> {
  const [r] = await sql`insert into rate_limits (ip, window_start, count) values (${ip}, date_trunc('hour', now()), 1)
    on conflict (ip, window_start) do update set count = rate_limits.count + 1 returning count`;
  return Number(r.count) > max;
}
