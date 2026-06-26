-- =====================================================================
-- AI Career Assistant — Stripe billing columns (Batch: Subscriptions)
-- =====================================================================
-- Run AFTER supabase/migrations.sql and supabase/saas-foundation.sql.
-- Idempotent: add column if not exists.
-- =====================================================================

alter table if exists profiles
  add column if not exists stripe_customer_id     text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status    text,        -- active | trialing | past_due | canceled | ...
  add column if not exists subscription_interval  text,        -- month | year
  add column if not exists current_period_end     timestamptz;

-- Fast lookup from Stripe webhooks by customer id.
create index if not exists profiles_stripe_customer_idx
  on profiles (stripe_customer_id);

-- No new RLS policies needed: the existing profile policies cover reads, and
-- all writes to these columns happen server-side via the service role (webhook),
-- which bypasses RLS. Users cannot self-elevate their plan from the client.
