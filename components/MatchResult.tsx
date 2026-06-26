import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AtsScoreCard from "@/components/ats/AtsScoreCard";
import type { JobMatch, SkillGap } from "@/types";

const importanceVariant: Record<SkillGap["importance"], "destructive" | "secondary" | "default"> = {
  high: "destructive",
  medium: "secondary",
  low: "default",
};

export default function MatchResult({ match }: { match: JobMatch }) {
  return (
    <div className="space-y-6">
      <AtsScoreCard title="Match Score" score={match.match_score} recommendation={match.summary} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-green-600" /> Matched Skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            {match.matched_skills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No overlapping skills found.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {match.matched_skills.map((s, i) => (
                  <Badge key={i} variant="secondary">
                    {s}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <XCircle className="h-4 w-4 text-red-600" /> Missing Skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            {match.missing_skills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No critical gaps found.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {match.missing_skills.map((s, i) => (
                  <Badge key={i} variant="outline">
                    {s}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Skill Gap Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          {match.skill_gaps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No significant skill gaps identified.</p>
          ) : (
            <ul className="space-y-4">
              {match.skill_gaps.map((gap, i) => (
                <li key={i} className="space-y-1 border-l-2 border-muted pl-4">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{gap.skill}</span>
                    <Badge variant={importanceVariant[gap.importance]} className="text-xs">
                      {gap.importance}
                    </Badge>
                  </div>
                  {gap.suggestion && (
                    <p className="text-sm text-muted-foreground">{gap.suggestion}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          {match.recommendations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recommendations available.</p>
          ) : (
            <ul className="space-y-2">
              {match.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {rec}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
