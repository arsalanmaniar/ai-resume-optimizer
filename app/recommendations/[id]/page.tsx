import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import RecommendationsResult from "@/components/recommendations/RecommendationsResult";
import DeleteEntityButton from "@/components/DeleteEntityButton";
import { Button } from "@/components/ui/button";
import type { JobRecommendationSet } from "@/types";

export default async function RecommendationSetPage({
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
    .from("job_recommendations")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!data) notFound();
  const set = data as JobRecommendationSet;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/recommendations">
          <ArrowLeft /> Back to recommendations
        </Link>
      </Button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Job Recommendations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generated {new Date(set.created_at).toLocaleString()} ·{" "}
            {set.recommendations.length} roles
          </p>
        </div>
        <DeleteEntityButton
          table="job_recommendations"
          id={set.id}
          redirectTo="/recommendations"
        />
      </div>

      <RecommendationsResult set={set} />
    </div>
  );
}
