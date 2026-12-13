// Google Places API (New), called from the server so the key never reaches the browser.
// A session token ties a run of suggestions to the one lookup that ends it, which Google bills as a single session.
const BASE = 'https://places.googleapis.com/v1';

export interface PlaceSuggestion { placeId: string; main: string; secondary: string }
export interface PlaceLocation { placeId: string; address: string; lat: number; lng: number }

export const placesConfigured = () => Boolean(process.env.GOOGLE_MAPS_API_KEY);

async function google(path: string, init: RequestInit & { fieldMask?: string } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY ?? '',
      ...(init.fieldMask ? { 'X-Goog-FieldMask': init.fieldMask } : {}),
    },
  });
  if (!res.ok) throw new Error(`Places API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

interface Prediction { placeId: string; text?: { text: string }; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } }

/** Places in Kenya matching what was typed, nearest first when the sender's location is known. */
export async function suggestPlaces(input: string, sessionToken: string, near?: { lat: number; lng: number }): Promise<PlaceSuggestion[]> {
  const data = await google('/places:autocomplete', {
    method: 'POST',
    body: JSON.stringify({
      input, sessionToken, includedRegionCodes: ['ke'], languageCode: 'en',
      ...(near ? { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 30_000 } } } : {}),
    }),
  });
  return ((data.suggestions ?? []) as { placePrediction?: Prediction }[])
    .flatMap((s) => (s.placePrediction ? [s.placePrediction] : []))
    .map((p) => ({
      placeId: p.placeId,
      main: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
      secondary: p.structuredFormat?.secondaryText?.text ?? '',
    }));
}

/** The chosen place's coordinates. Only Essentials fields, the cheapest tier. */
export async function placeLocation(placeId: string, sessionToken: string): Promise<PlaceLocation> {
  const p = await google(`/places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`, { fieldMask: 'id,formattedAddress,location' });
  if (typeof p.location?.latitude !== 'number') throw new Error('Places API returned no location');
  return { placeId: p.id ?? placeId, address: p.formattedAddress ?? '', lat: p.location.latitude, lng: p.location.longitude };
}
