import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AtsScoreCard from "@/components/ats/AtsScoreCard";
import GeneratedContent from "@/components/GeneratedContent";
import type { Analysis } from "@/types";

function BadgeList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">None identified.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <Badge key={i} variant="secondary">
          {item}
        </Badge>
      ))}
    </div>
  );
}

export default function AnalysisResult({ analysis }: { analysis: Analysis }) {
  return (
    <div className="space-y-6">
      <AtsScoreCard title="ATS Score" score={analysis.ats_score} />

      <Card>
        <CardHeader>
          <CardTitle>Feedback</CardTitle>
        </CardHeader>
        <CardContent>
          {analysis.feedback.length === 0 ? (
            <p className="text-sm text-muted-foreground">No feedback available.</p>
          ) : (
            <ul className="space-y-2">
              {analysis.feedback.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Missing Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <BadgeList items={analysis.missing_skills} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Suggested Keywords</CardTitle>
          </CardHeader>
          <CardContent>
            <BadgeList items={analysis.keywords} />
          </CardContent>
        </Card>
      </div>

      <GeneratedContent title="Resume Summary" content={analysis.resume_summary} />
      <GeneratedContent title="Professional Bio" content={analysis.professional_bio} />
      <GeneratedContent title="LinkedIn About Section" content={analysis.linkedin_about} />
      <GeneratedContent title="Cover Letter Draft" content={analysis.cover_letter} />
    </div>
  );
}
