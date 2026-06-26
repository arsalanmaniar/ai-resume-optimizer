-- =====================================================================
-- AI Career Assistant — SaaS foundation (Batch 2)
-- =====================================================================
-- Run AFTER supabase/migrations.sql (which creates profiles / resume_documents
-- / analyses / job_matches). Safe to re-run: IF NOT EXISTS / on conflict guards.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Shared updated_at trigger function
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- subscription_plans: plan catalogue (limits; null = unlimited)
-- ---------------------------------------------------------------------
create table if not exists subscription_plans (
  id                        text primary key,            -- 'free' | 'pro'
  name                      text not null,
  price_cents               integer not null default 0,
  limit_analyses            integer,                     -- null = unlimited
  limit_job_matches         integer,
  limit_interview_sessions  integer,
  limit_skill_roadmaps      integer,
  features                  jsonb not null default '[]'::jsonb,
  created_at                timestamptz not null default now()
);

insert into subscription_plans
  (id, name, price_cents, limit_analyses, limit_job_matches, limit_interview_sessions, limit_skill_roadmaps, features)
values
  ('free', 'Free', 0, 3, 3, 2, 2,
   '["3 resume analyses / month","3 job matches / month","2 interview sessions / month","2 skill roadmaps / month","PDF export","Dark mode"]'::jsonb),
  ('pro', 'Pro', 1900, null, null, null, null,
   '["Unlimited resume analyses","Unlimited job matches","Unlimited interview prep","Unlimited skill roadmaps","Priority AI model","PDF export","Resume builder"]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  price_cents = excluded.price_cents,
  limit_analyses = excluded.limit_analyses,
  limit_job_matches = excluded.limit_job_matches,
  limit_interview_sessions = excluded.limit_interview_sessions,
  limit_skill_roadmaps = excluded.limit_skill_roadmaps,
  features = excluded.features;

-- profiles.plan (FK to subscription_plans). Guarded so it no-ops if profiles
-- doesn't exist yet (run the base migration first).
alter table if exists profiles
  add column if not exists plan text not null default 'free'
  references subscription_plans (id);

-- ---------------------------------------------------------------------
-- user_usage: per-user, per-month usage counters (monthly reset by period)
-- ---------------------------------------------------------------------
create table if not exists user_usage (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users (id) on delete cascade,
  period_start             date not null,               -- first day of the month (UTC)
  analyses_count           integer not null default 0,
  job_matches_count        integer not null default 0,
  interview_sessions_count integer not null default 0,
  skill_roadmaps_count     integer not null default 0,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (user_id, period_start)
);
create index if not exists user_usage_user_idx on user_usage (user_id, period_start desc);

-- ---------------------------------------------------------------------
-- interview_sessions
-- ---------------------------------------------------------------------
create table if not exists interview_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  job_title        text not null,
  company_name     text,
  experience_level text not null,
  questions        jsonb not null default '[]'::jsonb,  -- {category,question,ideal_answer,difficulty,follow_ups}[]
  tips             jsonb not null default '[]'::jsonb,  -- string[]
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists interview_sessions_user_idx on interview_sessions (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- job_recommendations
-- ---------------------------------------------------------------------
create table if not exists job_recommendations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  document_id     uuid references resume_documents (id) on delete set null,
  resume_text     text not null,
  recommendations jsonb not null default '[]'::jsonb,   -- {title,match_percentage,career_path,required_skills,salary_range,demand_level,next_steps}[]
  summary         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists job_recommendations_user_idx on job_recommendations (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- skill_roadmaps
-- ---------------------------------------------------------------------
create table if not exists skill_roadmaps (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  document_id        uuid references resume_documents (id) on delete set null,
  target_role        text not null,
  resume_text        text not null,
  current_assessment text,
  skill_gaps         jsonb not null default '[]'::jsonb,
  stages             jsonb not null default '[]'::jsonb,   -- learning stages w/ milestones
  resources          jsonb not null default '[]'::jsonb,
  career_progression jsonb not null default '[]'::jsonb,
  estimated_weeks    integer,
  summary            text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists skill_roadmaps_user_idx on skill_roadmaps (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- resume_drafts
-- ---------------------------------------------------------------------
create table if not exists resume_drafts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null default 'Untitled Resume',
  template   text not null default 'classic',
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resume_drafts_user_idx on resume_drafts (user_id, updated_at desc);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['user_usage','interview_sessions','job_recommendations','skill_roadmaps','resume_drafts']
  loop
    execute format('drop trigger if exists set_updated_at on %s', t);
    execute format('create trigger set_updated_at before update on %s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table subscription_plans  enable row level security;
alter table user_usage          enable row level security;
alter table interview_sessions  enable row level security;
alter table job_recommendations enable row level security;
alter table skill_roadmaps      enable row level security;
alter table resume_drafts       enable row level security;

-- subscription_plans: readable by any authenticated user; no client writes.
drop policy if exists "Plans are readable" on subscription_plans;
create policy "Plans are readable" on subscription_plans
  for select to authenticated using (true);

-- Owner CRUD policies for the per-user tables.
do $$
declare t text;
begin
  foreach t in array array['user_usage','interview_sessions','job_recommendations','skill_roadmaps','resume_drafts']
  loop
    execute format('drop policy if exists "owner_select" on %s', t);
    execute format('create policy "owner_select" on %s for select using (auth.uid() = user_id)', t);
    execute format('drop policy if exists "owner_insert" on %s', t);
    execute format('create policy "owner_insert" on %s for insert with check (auth.uid() = user_id)', t);
    execute format('drop policy if exists "owner_update" on %s', t);
    execute format('create policy "owner_update" on %s for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('drop policy if exists "owner_delete" on %s', t);
    execute format('create policy "owner_delete" on %s for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;
