import { FACILITIES } from '@/lib/tools/facilities';
import { MATERIALS } from '@/lib/types';

const CURL = `curl -N "$KAGUA_URL/api/audit" \\
  -F photo=@sacks.jpg \\
  -F collectorId=sample-amina \\
  -F material=PET \\
  -F weightKg=35 \\
  -F lat=-1.2526 -F lng=36.8812 \\
  -F claimedAt=2026-12-09T09:30:00Z \\
  -F destinationFacilityId=rec-kariobangi`;

const STREAM = `{"type":"claim","claimId":"3f0c…","photoUrl":"/api/photo/3f0c…"}
{"type":"agent","result":{"agent":"destination","status":"ok","confidence":0.9,"finding":"Delivered to a registered recycler that takes PET","evidence":["…"]}}
{"type":"agent","result":{"agent":"material","status":"ok","confidence":0.9,"finding":"Material matches: PET","evidence":["…"]}}
…three more agent lines…
{"type":"verdict","verdict":{"decision":"approve","reasons":[],"summaryEn":"…","summarySw":"…"}}`;

export default function DocsPage() {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">For developers</p>
        <h1>API</h1>
        <p className="lede">A collection app, a producer scheme or a buying centre can send claims straight to Kagua.</p>
      </header>

      <h2><code>POST /api/audit</code></h2>
      <p>Send the claim as <code>multipart/form-data</code>. The response streams <code>application/x-ndjson</code>: one JSON event per line, agents in the order they finish, the verdict last.</p>
      <table>
        <thead><tr><th scope="col">Field</th><th scope="col">Rules</th></tr></thead>
        <tbody>
          <tr><th scope="row"><code>photo</code></th><td>JPEG, PNG or WebP (checked from the file&apos;s bytes), at most 4 MB</td></tr>
          <tr><th scope="row"><code>collectorId</code></th><td>Text, up to 64 characters</td></tr>
          <tr><th scope="row"><code>material</code></th><td>One of {MATERIALS.map((m) => <code key={m}>{m} </code>)}</td></tr>
          <tr><th scope="row"><code>weightKg</code></th><td>Above 0, at most 2000</td></tr>
          <tr><th scope="row"><code>lat</code>, <code>lng</code></th><td>Where the waste was collected</td></tr>
          <tr><th scope="row"><code>claimedAt</code></th><td>ISO 8601 date and time</td></tr>
          <tr><th scope="row"><code>destinationFacilityId</code></th><td>One of {FACILITIES.map((f) => <code key={f.id}>{f.id} </code>)} (sample registry)</td></tr>
          <tr><th scope="row"><code>destinationNote</code></th><td>Optional, up to 500 characters</td></tr>
          <tr><th scope="row"><code>deviceLat</code>, <code>deviceLng</code>, <code>deviceAccuracyM</code></th><td>Optional, all three together: where the sender&apos;s device was when it sent the claim. The forensics agent compares it with <code>lat</code>, <code>lng</code>. A client can fake it, so it adds doubt when far away but never proves a claim.</td></tr>
        </tbody>
      </table>
      <pre><code>{CURL}</code></pre>
      <pre><code>{STREAM}</code></pre>
      <p>Errors: <code>400 {'{"error": "…"}'}</code> for an invalid claim (nothing is stored); <code>429</code> after 10 audits per address per hour. If the audit fails part-way, the stream ends with <code>{'{"type":"error","message":"…"}'}</code>. An agent whose model is unavailable reports a warning, so the claim goes to a person instead of passing.</p>

      <h2><code>GET /api/places</code></h2>
      <p>The form&apos;s place search, backed by Google Places (Kenya only). <code>?q=text&amp;session=token</code> returns suggestions; <code>?id=placeId&amp;session=token</code> returns that place&apos;s <code>lat</code> and <code>lng</code>. Use one random session token per search, ending with the lookup. Limited to 300 requests per address per hour; <code>503</code> when the server has no Maps key.</p>

      <h2><code>GET /api/demo/:caseId</code></h2>
      <p>Replays one of the six demo cases in the same event format.</p>

      <h2><code>POST /api/review/:claimId</code></h2>
      <p>Body <code>{'{"decision": "approve" | "reject"}'}</code>, for claims Kagua sent to review.</p>
    </>
  );
}
