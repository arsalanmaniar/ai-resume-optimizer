import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Route } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import RoadmapTimeline from "@/components/roadmap/RoadmapTimeline";
import DownloadRoadmapButton from "@/components/roadmap/DownloadRoadmapButton";
import DeleteEntityButton from "@/components/DeleteEntityButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SkillRoadmap } from "@/types";

export default async function RoadmapDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data } = await supabase
    .from("skill_roadmaps")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!data) notFound();
  const roadmap = data as SkillRoadmap;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/roadmap">
          <ArrowLeft /> Back to roadmaps
        </Link>
      </Button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{roadmap.target_role}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {roadmap.estimated_weeks ? `~${roadmap.estimated_weeks} weeks · ` : ""}
            {roadmap.stages.length} stages
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <DownloadRoadmapButton roadmap={roadmap} />
          <DeleteEntityButton table="skill_roadmaps" id={roadmap.id} redirectTo="/roadmap" />
        </div>
      </div>

      {roadmap.current_assessment && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Current Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {roadmap.current_assessment}
            </p>
            {roadmap.skill_gaps.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Skill gaps</p>
                <div className="flex flex-wrap gap-1.5">
                  {roadmap.skill_gaps.map((s, i) => (
                    <Badge key={i} variant="secondary">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Route className="h-4 w-4 text-primary" /> Learning Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <RoadmapTimeline roadmapId={roadmap.id} stages={roadmap.stages} />
        </CardContent>
      </Card>

      {roadmap.career_progression.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Career Progression</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              {roadmap.career_progression.map((step, i) => (
                <span key={i} className="flex items-center gap-2">
                  <Badge variant={i === 0 ? "default" : "outline"}>{step}</Badge>
                  {i < roadmap.career_progression.length - 1 && (
                    <span className="text-muted-foreground">→</span>
                  )}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {roadmap.resources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recommended Resources</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {roadmap.resources.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {r.type}
                    </Badge>
                    {r.name}
                  </span>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
