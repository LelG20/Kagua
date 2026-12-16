create table if not exists collectors (id text primary key, display_name text not null, enrolled_at timestamptz not null, is_sample boolean not null default true);
create table if not exists claims (id uuid primary key default gen_random_uuid(), collector_id text not null, material text not null, weight_kg numeric not null, lat double precision not null, lng double precision not null, claimed_at timestamptz not null, destination_facility_id text not null, destination_note text, photo bytea not null, photo_mime text not null, photo_hash text not null, demo_case text, is_sample boolean not null default true, created_at timestamptz not null default now());
create index if not exists claims_collector_idx on claims (collector_id);
create table if not exists audits (claim_id uuid primary key references claims(id) on delete cascade, results jsonb not null, verdict jsonb not null, decision text not null, reviewed_decision text, reviewed_at timestamptz);
create table if not exists demo_cache (case_id text primary key, events jsonb not null, created_at timestamptz not null default now());
create table if not exists rate_limits (ip text not null, window_start timestamptz not null, count int not null, primary key (ip, window_start));
-- An unknown collector is an audit finding (history agent), not an input error, so no foreign key.
alter table claims drop constraint if exists claims_collector_id_fkey;
-- Where the sender's device was when the claim was sent (optional, compared with the claimed place by the forensics agent).
alter table claims add column if not exists collection_point_id text;
alter table claims add column if not exists device_lat double precision, add column if not exists device_lng double precision, add column if not exists device_accuracy_m real;
