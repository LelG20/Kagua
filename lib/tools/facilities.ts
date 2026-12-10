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
