// Pure aggregation helpers for the dashboard analytics. Kept framework-free and
// serializable so they can run in a Server Component and feed client charts.

export interface TrendPoint {
  label: string;
  value: number;
}

export interface ActivityPoint {
  label: string;
  Analyses: number;
  Matches: number;
  Interviews: number;
}

export interface SkillCount {
  skill: string;
  count: number;
}

export interface ScoredRow {
  value: number;
  date: string;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function monthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${`${d.getUTCMonth() + 1}`.padStart(2, "0")}`;
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** Chronological score trend, capped to the most recent `limit` points. */
export function buildTrend(rows: ScoredRow[], limit = 15): TrendPoint[] {
  return [...rows]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-limit)
    .map((r) => ({ label: shortDate(r.date), value: r.value }));
}

/** Per-month activity counts across the last `months` calendar months. */
export function buildMonthlyActivity(
  analyses: string[],
  matches: string[],
  interviews: string[],
  months = 6
): ActivityPoint[] {
  const buckets: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    buckets.push({
      key: `${d.getUTCFullYear()}-${`${d.getUTCMonth() + 1}`.padStart(2, "0")}`,
      label: d.toLocaleDateString(undefined, { month: "short" }),
    });
  }

  const count = (dates: string[], key: string) =>
    dates.filter((dt) => monthKey(dt) === key).length;

  return buckets.map((b) => ({
    label: b.label,
    Analyses: count(analyses, b.key),
    Matches: count(matches, b.key),
    Interviews: count(interviews, b.key),
  }));
}

/** Frequency of missing skills across analyses, top `limit`. */
export function topMissingSkills(skillLists: string[][], limit = 8): SkillCount[] {
  const counts = new Map<string, number>();
  for (const list of skillLists) {
    for (const raw of list) {
      const skill = raw.trim();
      if (!skill) continue;
      counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
