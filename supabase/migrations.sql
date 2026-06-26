-- =====================================================================
-- AI Career Assistant — database schema
-- =====================================================================
-- Run this in the Supabase SQL editor (or via the Supabase CLI).
-- Safe to re-run: uses IF NOT EXISTS / DROP POLICY IF EXISTS guards.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- profiles: one row per auth user
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  full_name  text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- resume_documents: every resume the user provides (uploaded or pasted),
-- together with file metadata and the extracted plain text.
-- ---------------------------------------------------------------------
create table if not exists resume_documents (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  source     text not null check (source in ('upload', 'manual')),
  file_name  text,
  file_type  text,           -- mime type, e.g. application/pdf
  file_size  integer,        -- bytes
  content    text not null,  -- extracted / pasted resume text
  created_at timestamptz not null default now()
);

create index if not exists resume_documents_user_id_idx
  on resume_documents (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- analyses: full AI analysis output for a resume.
-- ---------------------------------------------------------------------
create table if not exists analyses (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  document_id     uuid references resume_documents (id) on delete set null,
  resume_text     text not null,
  ats_score       integer not null,
  feedback        jsonb not null default '[]'::jsonb,   -- string[]
  missing_skills  jsonb not null default '[]'::jsonb,   -- string[]
  keywords        jsonb not null default '[]'::jsonb,   -- string[]
  professional_bio text,
  resume_summary  text,
  cover_letter    text,
  linkedin_about  text,
  created_at      timestamptz not null default now()
);

create index if not exists analyses_user_id_idx
  on analyses (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- job_matches: resume <-> job description matching results.
-- ---------------------------------------------------------------------
create table if not exists job_matches (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  document_id     uuid references resume_documents (id) on delete set null,
  resume_text     text not null,
  job_description text not null,
  match_score     integer not null,
  matched_skills  jsonb not null default '[]'::jsonb,   -- string[]
  missing_skills  jsonb not null default '[]'::jsonb,   -- string[]
  skill_gaps      jsonb not null default '[]'::jsonb,   -- { skill, importance, suggestion }[]
  recommendations jsonb not null default '[]'::jsonb,   -- string[]
  summary         text,
  created_at      timestamptz not null default now()
);

create index if not exists job_matches_user_id_idx
  on job_matches (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table profiles         enable row level security;
alter table resume_documents enable row level security;
alter table analyses         enable row level security;
alter table job_matches      enable row level security;

-- profiles
drop policy if exists "Users can view own profile" on profiles;
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on profiles;
create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Generic owner policies for the content tables
do $$
declare
  t text;
begin
  foreach t in array array['resume_documents', 'analyses', 'job_matches']
  loop
    execute format('drop policy if exists "Users can view own %1$s" on %1$s', t);
    execute format(
      'create policy "Users can view own %1$s" on %1$s for select using (auth.uid() = user_id)', t);

    execute format('drop policy if exists "Users can insert own %1$s" on %1$s', t);
    execute format(
      'create policy "Users can insert own %1$s" on %1$s for insert with check (auth.uid() = user_id)', t);

    execute format('drop policy if exists "Users can delete own %1$s" on %1$s', t);
    execute format(
      'create policy "Users can delete own %1$s" on %1$s for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Auto-create a profile row when a new auth user signs up.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
