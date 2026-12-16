export type Material = 'PET' | 'HDPE' | 'PP' | 'carton' | 'metal' | 'glass' | 'mixed';
export const MATERIALS: Material[] = ['PET', 'HDPE', 'PP', 'carton', 'metal', 'glass', 'mixed'];
export type AgentName = 'material' | 'forensics' | 'weight' | 'destination' | 'history';
export const AGENTS: AgentName[] = ['material', 'forensics', 'weight', 'destination', 'history'];
export type Status = 'ok' | 'warn' | 'fail';
export interface AgentResult { agent: AgentName; status: Status; confidence: number; finding: string; evidence: string[] }
export type Decision = 'approve' | 'reject' | 'review';
export interface Verdict { decision: Decision; reasons: string[]; summaryEn: string; summarySw: string }
export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';
export interface ClaimInput {
  collectorId: string;
  material: Material;
  weightKg: number;
  lat: number;
  lng: number;
  /** A registered collection centre; when set, lat and lng are the registry's location for it. */
  collectionPointId?: string;
  claimedAt: string; // ISO
  destinationFacilityId: string;
  destinationNote?: string;
  /** Where the sender's device was when the claim was sent, if they allowed it. A signal, not proof: a client can fake it. */
  device?: { lat: number; lng: number; accuracyM: number };
  photo: Buffer;
  photoMime: PhotoMime;
}
export interface StoredClaim extends Omit<ClaimInput, 'photo'> { id: string; photoHash: string; submittedAt?: string }
export type AuditEvent =
  | { type: 'claim'; claimId: string; photoUrl: string }
  | { type: 'agent'; result: AgentResult }
  | { type: 'verdict'; verdict: Verdict }
  | { type: 'error'; message: string };
