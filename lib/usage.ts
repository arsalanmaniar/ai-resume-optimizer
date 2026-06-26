import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlanId, UsageFeature, UsageStatus } from "@/types";

// ---------------------------------------------------------------------
// Plan + usage enforcement (Feature 11)
//
// Designed to FAIL OPEN: if the SaaS tables aren't migrated yet (or any query
// errors), we allow the action rather than break existing functionality. Once
// the migration is applied, enforcement activates automatically.
// ---------------------------------------------------------------------

const USAGE_COLUMN: Record<UsageFeature, string> = {
  analyses: "analyses_count",
  job_matches: "job_matches_count",
  interview_sessions: "interview_sessions_count",
  skill_roadmaps: "skill_roadmaps_count",
};

const LIMIT_COLUMN: Record<UsageFeature, string> = {
  analyses: "limit_analyses",
  job_matches: "limit_job_matches",
  interview_sessions: "limit_interview_sessions",
  skill_roadmaps: "limit_skill_roadmaps",
};

/** First day of the current month (UTC), as YYYY-MM-DD. */
export function currentPeriodStart(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = `${date.getUTCMonth() + 1}`.padStart(2, "0");
  return `${y}-${m}-01`;
}

async function getPlanId(supabase: SupabaseClient, userId: string): Promise<PlanId> {
  const { data } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", userId)
    .maybeSingle();
  return (data?.plan as PlanId) ?? "free";
}

/**
 * Returns whether the user may perform `feature` under their plan this period.
 * Fail-open on any error/missing table.
 */
export async function checkUsage(
  supabase: SupabaseClient,
  userId: string,
  feature: UsageFeature
): Promise<UsageStatus> {
  const open = (plan: PlanId = "free"): UsageStatus => ({
    feature,
    plan,
    used: 0,
    limit: null,
    allowed: true,
    remaining: null,
  });

  try {
    const plan = await getPlanId(supabase, userId);

    const { data: planRow, error: planErr } = await supabase
      .from("subscription_plans")
      .select(LIMIT_COLUMN[feature])
      .eq("id", plan)
      .maybeSingle();
    if (planErr) return open(plan);

    const limit = planRow
      ? ((planRow as unknown as Record<string, number | null>)[LIMIT_COLUMN[feature]] ?? null)
      : null;
    if (limit === null) return open(plan); // unlimited

    const { data: usageRow, error: usageErr } = await supabase
      .from("user_usage")
      .select(USAGE_COLUMN[feature])
      .eq("user_id", userId)
      .eq("period_start", currentPeriodStart())
      .maybeSingle();
    if (usageErr) return open(plan);

    const used = usageRow
      ? Number((usageRow as unknown as Record<string, number>)[USAGE_COLUMN[feature]] ?? 0)
      : 0;

    return {
      feature,
      plan,
      used,
      limit,
      allowed: used < limit,
      remaining: Math.max(0, limit - used),
    };
  } catch {
    return open();
  }
}

/**
 * Increments the user's usage counter for the current period. Best-effort:
 * upserts the period row, then increments. Never throws.
 */
export async function recordUsage(
  supabase: SupabaseClient,
  userId: string,
  feature: UsageFeature
): Promise<void> {
  const column = USAGE_COLUMN[feature];
  const period = currentPeriodStart();

  try {
    const { data: existing, error } = await supabase
      .from("user_usage")
      .select("*")
      .eq("user_id", userId)
      .eq("period_start", period)
      .maybeSingle();
    if (error) return;

    if (existing) {
      const row = existing as unknown as Record<string, number> & { id: string };
      const current = Number(row[column] ?? 0);
      await supabase
        .from("user_usage")
        .update({ [column]: current + 1 })
        .eq("id", row.id);
    } else {
      await supabase
        .from("user_usage")
        .insert({ user_id: userId, period_start: period, [column]: 1 });
    }
  } catch {
    // best-effort metering; never block the feature on a metering failure.
  }
}
