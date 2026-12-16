import type { Material } from '@/lib/types';

export interface Facility {
  id: string;
  name: string;
  type: 'recycler' | 'cement_kiln' | 'landfill' | 'incinerator';
  accepts: Material[];
  lat: number;
  lng: number;
}

// SAMPLE DATA: fictional facilities near Nairobi. A real deployment would load the registry
// of licensed facilities from NEMA / the producer responsibility organisations.
export const FACILITIES: Facility[] = [
  { id: 'rec-kariobangi', name: 'Sample Recycler A, Kariobangi', type: 'recycler', accepts: ['PET', 'HDPE', 'PP'], lat: -1.2526, lng: 36.8812 },
  { id: 'rec-industrial-area', name: 'Sample Recycler B, Industrial Area', type: 'recycler', accepts: ['carton', 'metal', 'glass'], lat: -1.3086, lng: 36.8507 },
  { id: 'rec-ruiru', name: 'Sample Recycler C, Ruiru', type: 'recycler', accepts: ['PET', 'HDPE', 'PP', 'carton', 'mixed'], lat: -1.1466, lng: 36.9610 },
  { id: 'kiln-athi', name: 'Sample Cement Works, Athi River', type: 'cement_kiln', accepts: ['PET', 'HDPE', 'PP', 'mixed'], lat: -1.4560, lng: 36.9780 },
  { id: 'landfill-dandora', name: 'Sample Disposal Site, Dandora', type: 'landfill', accepts: ['PET', 'HDPE', 'PP', 'carton', 'metal', 'glass', 'mixed'], lat: -1.2486, lng: 36.9046 },
  { id: 'inc-embakasi', name: 'Sample Incinerator, Embakasi', type: 'incinerator', accepts: ['PET', 'HDPE', 'PP', 'carton', 'mixed'], lat: -1.3190, lng: 36.9020 },
];

export const getFacility = (id: string): Facility | undefined => FACILITIES.find((f) => f.id === id);

export interface CollectionPoint { id: string; name: string; lat: number; lng: number }

// SAMPLE DATA: fictional collection centres. NEMA registers collection points and centres (EPR FAQ 2026, Q27);
// a real deployment would load that register, or the producer responsibility organisation's own list.
export const COLLECTION_POINTS: CollectionPoint[] = [
  { id: 'cp-kariobangi', name: 'Sample Collection Centre, Kariobangi North', lat: -1.2526, lng: 36.8812 },
  { id: 'cp-gikomba', name: 'Sample Buy-back Centre, Gikomba', lat: -1.2841, lng: 36.8371 },
  { id: 'cp-industrial-area', name: 'Sample Collection Point, Industrial Area', lat: -1.3086, lng: 36.8507 },
  { id: 'cp-dandora', name: 'Sample Collection Point, Dandora', lat: -1.2560, lng: 36.8990 },
  { id: 'cp-kibera', name: 'Sample Collection Centre, Kibera', lat: -1.3133, lng: 36.7880 },
  { id: 'cp-kawangware', name: 'Sample Collection Point, Kawangware', lat: -1.2850, lng: 36.7450 },
  { id: 'cp-ruiru', name: 'Sample Collection Centre, Ruiru', lat: -1.1466, lng: 36.9610 },
  { id: 'cp-kongowea', name: 'Sample Buy-back Centre, Kongowea, Mombasa', lat: -4.0300, lng: 39.6800 },
];

export const getCollectionPoint = (id: string): CollectionPoint | undefined => COLLECTION_POINTS.find((c) => c.id === id);
