import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Compass,
  CreditCard,
  Gauge,
  MessagesSquare,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ManageBillingButton from "@/components/billing/ManageBillingButton";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { currentPeriodStart } from "@/lib/usage";
import {
  average,
  buildMonthlyActivity,
  buildTrend,
  topMissingSkills,
} from "@/lib/dashboard";
import StatCard from "@/components/dashboard/StatCard";
import ChartCard from "@/components/dashboard/ChartCard";
import ScoreTrendChart from "@/components/dashboard/ScoreTrendChart";
import ActivityBarChart from "@/components/dashboard/ActivityBarChart";
import TopSkillsChart from "@/components/dashboard/TopSkillsChart";
import QuickActions from "@/components/dashboard/QuickActions";
import RecentActivity, { type ActivityItem } from "@/components/dashboard/RecentActivity";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

interface AnalysisRow {
  id: string;
  ats_score: number;
  missing_skills: string[];
  created_at: string;
}
interface MatchRow {
  id: string;
  match_score: number;
  created_at: string;
}
interface NamedRow {
  id: string;
  created_at: string;
  job_title?: string;
  target_role?: string;
}

const FREE_LIMITS = { analyses: 3, job_matches: 3, interview_sessions: 2, skill_roadmaps: 2 };

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const userId = user.id;

  const [
    analysesRes,
    matchesRes,
    interviewsRes,
    recommendationsRes,
    roadmapsRes,
    profileRes,
    usageRes,
  ] = await Promise.all([
    supabase
      .from("analyses")
      .select("id, ats_score, missing_skills, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("job_matches")
      .select("id, match_score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("interview_sessions")
      .select("id, job_title, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("job_recommendations")
      .select("id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("skill_roadmaps")
      .select("id, target_role, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("plan").eq("id", userId).maybeSingle(),
    supabase
      .from("user_usage")
      .select("*")
      .eq("user_id", userId)
      .eq("period_start", currentPeriodStart())
      .maybeSingle(),
  ]);

  const analyses = (analysesRes.data ?? []) as AnalysisRow[];
  const matches = (matchesRes.data ?? []) as MatchRow[];
  const interviews = (interviewsRes.data ?? []) as NamedRow[];
  const recommendations = (recommendationsRes.data ?? []) as NamedRow[];
  const roadmaps = (roadmapsRes.data ?? []) as NamedRow[];

  const plan = ((profileRes.data?.plan as string) ?? "free") as "free" | "pro";
  const usage = (usageRes.data ?? null) as Record<string, number> | null;

  const avgAts = average(analyses.map((a) => a.ats_score));
  const avgMatch = average(matches.map((m) => m.match_score));

  const atsTrend = buildTrend(analyses.map((a) => ({ value: a.ats_score, date: a.created_at })));
  const matchTrend = buildTrend(matches.map((m) => ({ value: m.match_score, date: m.created_at })));
  const activity = buildMonthlyActivity(
    analyses.map((a) => a.created_at),
    matches.map((m) => m.created_at),
    interviews.map((i) => i.created_at)
  );
  const topSkills = topMissingSkills(analyses.map((a) => a.missing_skills ?? []));

  const usedAnalyses = usage?.analyses_count ?? 0;
  const remainingUsage =
    plan === "pro"
      ? "Unlimited"
      : `${Math.max(0, FREE_LIMITS.analyses - usedAnalyses)}/${FREE_LIMITS.analyses}`;

  const recent: ActivityItem[] = [
    ...analyses.map((a) => ({
      id: a.id,
      kind: "analysis" as const,
      label: `Resume analysis · ${a.ats_score}/100`,
      href: `/analyze/${a.id}`,
      created_at: a.created_at,
    })),
    ...matches.map((m) => ({
      id: m.id,
      kind: "match" as const,
      label: `Job match · ${m.match_score}%`,
      href: `/match/${m.id}`,
      created_at: m.created_at,
    })),
    ...interviews.map((i) => ({
      id: i.id,
      kind: "interview" as const,
      label: i.job_title ?? "Interview prep",
      href: `/interview/${i.id}`,
      created_at: i.created_at,
    })),
    ...recommendations.map((r) => ({
      id: r.id,
      kind: "recommendation" as const,
      label: "Job recommendations",
      href: `/recommendations/${r.id}`,
      created_at: r.created_at,
    })),
    ...roadmaps.map((r) => ({
      id: r.id,
      kind: "roadmap" as const,
      label: r.target_role ?? "Skill roadmap",
      href: `/roadmap/${r.id}`,
      created_at: r.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your career progress at a glance.</p>
        </div>
        {plan === "pro" ? (
          <ManageBillingButton />
        ) : (
          <Button asChild>
            <Link href="/pricing">
              <Sparkles /> Upgrade to Pro
            </Link>
          </Button>
        )}
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Resume Analyses" value={analyses.length} icon={Sparkles} />
        <StatCard label="Job Matches" value={matches.length} icon={Target} />
        <StatCard label="Interview Sessions" value={interviews.length} icon={MessagesSquare} />
        <StatCard label="Job Recommendations" value={recommendations.length} icon={Compass} />
        <StatCard label="Average ATS Score" value={analyses.length ? `${avgAts}` : "—"} icon={Gauge} />
        <StatCard label="Average Match Score" value={matches.length ? `${avgMatch}%` : "—"} icon={TrendingUp} />
        <StatCard
          label="Remaining (Analyses)"
          value={remainingUsage}
          icon={Zap}
          hint={plan === "pro" ? "Pro plan" : "this month"}
        />
        <StatCard
          label="Current Plan"
          value={plan === "pro" ? "Pro" : "Free"}
          icon={CreditCard}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="ATS Score Trend" isEmpty={atsTrend.length < 2}>
          <ScoreTrendChart data={atsTrend} color="#6366f1" />
        </ChartCard>
        <ChartCard title="Match Score Trend" isEmpty={matchTrend.length < 2}>
          <ScoreTrendChart data={matchTrend} color="#10b981" />
        </ChartCard>
        <ChartCard
          title="Monthly Activity"
          description="Analyses, matches and interviews over time"
          isEmpty={activity.every((a) => a.Analyses + a.Matches + a.Interviews === 0)}
        >
          <ActivityBarChart data={activity} />
        </ChartCard>
        <ChartCard title="Top Missing Skills" isEmpty={topSkills.length === 0}>
          <TopSkillsChart data={topSkills} />
        </ChartCard>
      </div>

      {/* Activity + actions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <RecentActivity items={recent} />
        <QuickActions />
      </div>
    </div>
  );
}
