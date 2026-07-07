-- Quiver database schema. Run once in Supabase → SQL Editor.
-- (Same schema as documented in README.md.)

create table jobs (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  search_name text,
  created_at timestamptz default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id) on delete cascade,
  building_name text,
  street_address text,
  suburb text,
  precinct text,
  floor_level text,
  area_sqm text,
  face_rent text,
  incentive text,
  effective_rent text,
  lease_term text,
  car_parking text,
  availability_date text,
  fitout_condition text,
  end_of_trip text,
  nabers_rating text,
  building_grade text,
  agent_name text,
  agent_contact text,
  source_url text,
  tr_notes text,
  prompt_version text,
  confidence_flags jsonb,
  extracted_at timestamptz default now()
);

-- NOTE: no row-level security yet — acceptable for solo use.
-- Before inviting the team, enable RLS on both tables and add policies.
