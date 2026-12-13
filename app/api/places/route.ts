import { hitRateLimit } from '@/lib/db';
import { clientIp } from '@/lib/ndjson';
import { placeLocation, placesConfigured, suggestPlaces } from '@/lib/tools/places';

// Typing sends a request every few letters, so this allows far more than the 10 audits an hour.
const SEARCHES_PER_HOUR = 300;

/** GET ?q=text&session=token[&near=lat,lng] for suggestions; GET ?id=placeId&session=token for the chosen place's location. */
export async function GET(req: Request) {
  if (!placesConfigured()) return Response.json({ error: 'Place search is not set up on this server' }, { status: 503 });
  const p = new URL(req.url).searchParams;
  const session = p.get('session') ?? '';
  const q = (p.get('q') ?? '').trim();
  const id = p.get('id') ?? '';
  if (!/^[\w-]{8,64}$/.test(session)) return Response.json({ error: 'session must be 8-64 letters, digits, - or _' }, { status: 400 });
  if (id ? !/^[\w-]{10,300}$/.test(id) : q.length < 2 || q.length > 120)
    return Response.json({ error: 'Send q (2-120 characters) or a place id' }, { status: 400 });
  if (await hitRateLimit(`places:${clientIp(req)}`, SEARCHES_PER_HOUR))
    return Response.json({ error: 'Too many place searches from this address. Try again within the hour.' }, { status: 429 });

  const [lat, lng] = (p.get('near') ?? '').split(',').map(Number);
  const near = Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
  try {
    return Response.json(id ? await placeLocation(id, session) : { suggestions: await suggestPlaces(q, session, near) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Place search failed' }, { status: 502 });
  }
}
