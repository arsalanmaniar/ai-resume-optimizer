import { Briefcase, TrendingUp, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AtsProgressBar from "@/components/ats/AtsProgressBar";
import { cn } from "@/lib/utils";
import type { DemandLevel, JobRecommendation, JobRecommendationSet } from "@/types";

const DEMAND_CLASS: Record<DemandLevel, string> = {
  High: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  Medium: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  Low: "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300",
};

function RecommendationCard({ rec }: { rec: JobRecommendation }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base">{rec.title}</CardTitle>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              DEMAND_CLASS[rec.demand_level]
            )}
          >
            <TrendingUp className="h-3 w-3" />
            {rec.demand_level} demand
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Match</span>
            <span className="font-semibold tabular-nums">{rec.match_percentage}%</span>
          </div>
          <AtsProgressBar score={rec.match_percentage} showMarkers={false} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm">
            <Wallet className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span>{rec.salary_range || "—"}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{rec.career_path || "—"}</span>
          </div>
        </div>

        {rec.required_skills.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Key skills</p>
            <div className="flex flex-wrap gap-1.5">
              {rec.required_skills.map((s, i) => (
                <Badge key={i} variant="secondary">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {rec.next_steps.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Next steps</p>
            <ul className="space-y-1">
              {rec.next_steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function RecommendationsResult({ set }: { set: JobRecommendationSet }) {
  return (
    <div className="space-y-6">
      {set.summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">{set.summary}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {set.recommendations.map((rec, i) => (
          <RecommendationCard key={i} rec={rec} />
        ))}
      </div>
    </div>
  );
}
