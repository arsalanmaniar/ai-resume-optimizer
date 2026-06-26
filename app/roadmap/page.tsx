import Link from "next/link";
import { redirect } from "next/navigation";
import { Map as MapIcon } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import RoadmapForm from "@/components/roadmap/RoadmapForm";
import EmptyState from "@/components/EmptyState";
import DeleteEntityButton from "@/components/DeleteEntityButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Skill Roadmap" };

interface RoadmapRow {
  id: string;
  target_role: string;
  estimated_weeks: number | null;
  created_at: string;
}

export default async function RoadmapPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("skill_roadmaps")
    .select("id, target_role, estimated_weeks, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const roadmaps = (data ?? []) as RoadmapRow[];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">AI Skill Roadmap</h1>
        <p className="mx-auto max-w-xl text-muted-foreground">
          Get a personalized, week-by-week learning plan to reach your target role — with
          milestones, resources, and progress tracking.
        </p>
      </div>

      <RoadmapForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your roadmaps</h2>
        {roadmaps.length === 0 ? (
          <EmptyState
            icon={MapIcon}
            title="No roadmaps yet"
            description="Generate your first learning roadmap using the form above."
          />
        ) : (
          <div className="space-y-3">
            {roadmaps.map((r) => (
              <Card key={r.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.target_role}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.estimated_weeks ? `~${r.estimated_weeks} weeks · ` : ""}
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/roadmap/${r.id}`}>View</Link>
                    </Button>
                    <DeleteEntityButton table="skill_roadmaps" id={r.id} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
