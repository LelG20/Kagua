import type { ClaimInput, Decision } from '@/lib/types';

// SAMPLE DATA. Collectors, weights, dates and places are invented for the demo; photos are
// openly licensed Wikimedia Commons images (see CREDITS.md). Expected decisions are what the
// spec's rules should produce, written down before the evaluation was run.
export interface DemoCase {
  id: string;
  title: string;
  expected: Decision;
  input: Omit<ClaimInput, 'photo' | 'photoMime'>;
  photoFile: string; // relative to data/photos
  story: string;
}

const KARIOBANGI = { lat: -1.2526, lng: 36.8812 };
const INDUSTRIAL = { lat: -1.3086, lng: 36.8507 };
const RUIRU = { lat: -1.1466, lng: 36.961 };

export const DEMO_CASES: DemoCase[] = [
  {
    id: 'genuine', title: 'Genuine can delivery', expected: 'approve', photoFile: 'cans-sacks.jpg',
    input: { collectorId: 'sample-wanjiru', material: 'metal', weightKg: 60, ...INDUSTRIAL, claimedAt: '2026-12-09T09:30:00Z', destinationFacilityId: 'rec-industrial-area' },
    story: 'Wanjiru delivers sacks of crushed drink cans to a registered scrap recycler. Every check agrees.',
  },
  {
    id: 'reused-photo', title: 'Reused photo', expected: 'reject', photoFile: 'derived/reused-pet-sorting.jpg',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 30, ...KARIOBANGI, claimedAt: '2026-12-09T11:00:00Z', destinationFacilityId: 'rec-kariobangi' },
    story: 'The same photo was already paid out to another collector last month, re-saved to look new.',
  },
  {
    id: 'edited-photo', title: 'Edited, stale photo', expected: 'review', photoFile: 'derived/edited-hdpe-bales.jpg',
    input: { collectorId: 'sample-wanjiru', material: 'HDPE', weightKg: 500, ...KARIOBANGI, claimedAt: '2026-12-09T10:00:00Z', destinationFacilityId: 'rec-kariobangi' },
    story: 'The photo was opened in editing software and taken a month before the claim.',
  },
  {
    id: 'inflated-weight', title: 'Inflated weight', expected: 'reject', photoFile: 'cans-sacks.jpg',
    input: { collectorId: 'sample-baraka', material: 'metal', weightKg: 500, ...INDUSTRIAL, claimedAt: '2026-12-09T12:00:00Z', destinationFacilityId: 'rec-industrial-area' },
    story: 'A handful of sacks of cans claimed as half a tonne.',
  },
  {
    id: 'cement-kiln', title: 'Burnt, not recycled', expected: 'reject', photoFile: 'pet-bales.jpg',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 1500, lat: -1.456, lng: 36.978, claimedAt: '2026-12-09T13:00:00Z', destinationFacilityId: 'kiln-athi', destinationNote: 'Co-processing' },
    story: 'Real bales, real weight, but they went to a cement kiln to be burnt and were claimed as recycling.',
  },
  {
    id: 'backdated-spike', title: 'Backdated spike', expected: 'review', photoFile: 'metal-scrap.jpg',
    input: { collectorId: 'sample-otieno', material: 'metal', weightKg: 100, ...INDUSTRIAL, claimedAt: '2026-11-20T09:00:00Z', destinationFacilityId: 'rec-industrial-area' },
    story: 'A collector enrolled on 1 December claims a November delivery ten times their usual load.',
  },
];

export const EVAL_CASES: DemoCase[] = [
  { id: 'genuine-hdpe', title: 'Genuine HDPE bales', expected: 'approve', photoFile: 'hdpe-bales.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'HDPE', weightKg: 400, ...KARIOBANGI, claimedAt: '2026-12-09T10:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'genuine-carton', title: 'Genuine cardboard truck', expected: 'approve', photoFile: 'carton-bales.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'carton', weightKg: 2000, ...INDUSTRIAL, claimedAt: '2026-12-09T14:00:00Z', destinationFacilityId: 'rec-industrial-area' } },
  { id: 'genuine-metal', title: 'Genuine scrap metal', expected: 'approve', photoFile: 'metal-scrap.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'metal', weightKg: 300, ...INDUSTRIAL, claimedAt: '2026-12-09T15:00:00Z', destinationFacilityId: 'rec-industrial-area' } },
  { id: 'genuine-pet-bales', title: 'Genuine PET bales', expected: 'approve', photoFile: 'pet-bales.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 1200, ...RUIRU, claimedAt: '2026-12-09T09:00:00Z', destinationFacilityId: 'rec-ruiru' } },
  { id: 'genuine-bodaboda', title: 'Genuine boda boda load', expected: 'approve', photoFile: 'pet-bodaboda.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 15, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'not-waste', title: 'Photo of a cat', expected: 'reject', photoFile: 'not-waste-cat.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 10, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'incinerator', title: 'Sent to an incinerator', expected: 'reject', photoFile: 'cans-sacks.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'metal', weightKg: 30, lat: -1.319, lng: 36.902, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'inc-embakasi' } },
  { id: 'landfill', title: 'Dumped at landfill', expected: 'reject', photoFile: 'carton-bales.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'carton', weightKg: 2000, lat: -1.2486, lng: 36.9046, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'landfill-dandora' } },
  { id: 'unregistered-facility', title: 'Unregistered destination', expected: 'reject', photoFile: 'cans-sacks.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'metal', weightKg: 30, ...INDUSTRIAL, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-unknown' } },
  { id: 'material-mismatch', title: 'Cardboard claimed as PET', expected: 'reject', photoFile: 'carton-bales.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'PET', weightKg: 1000, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'mixed-as-pet', title: 'Mixed cans and bottles claimed as PET', expected: 'reject', photoFile: 'pet-bag-2.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 5, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'exact-reuse', title: 'Exact reused photo', expected: 'reject', photoFile: 'pet-sorting.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'PET', weightKg: 25, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'stale-photo', title: 'Photo taken weeks earlier', expected: 'review', photoFile: 'derived/stale-pet-bales.jpg', story: '',
    input: { collectorId: 'sample-baraka', material: 'PET', weightKg: 1000, ...RUIRU, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-ruiru' } },
  { id: 'wrong-recycler', title: 'Recycler does not take this material', expected: 'review', photoFile: 'metal-scrap.jpg', story: '',
    input: { collectorId: 'sample-wanjiru', material: 'metal', weightKg: 300, ...KARIOBANGI, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-kariobangi' } },
  { id: 'unenrolled', title: 'Unenrolled collector', expected: 'review', photoFile: 'cans-sacks.jpg', story: '',
    input: { collectorId: 'sample-unknown', material: 'metal', weightKg: 40, ...INDUSTRIAL, claimedAt: '2026-12-09T08:00:00Z', destinationFacilityId: 'rec-industrial-area' } },
  { id: 'impossible-travel', title: 'Two places ten minutes apart', expected: 'review', photoFile: 'pet-bodaboda.jpg', story: '',
    input: { collectorId: 'sample-amina', material: 'PET', weightKg: 10, ...RUIRU, claimedAt: '2026-12-08T08:10:00Z', destinationFacilityId: 'rec-ruiru' } },
];
