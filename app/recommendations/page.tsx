import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import RecommendationsForm from "@/components/recommendations/RecommendationsForm";
import RecommendationsHistory from "@/components/recommendations/RecommendationsHistory";

export const dynamic = "force-dynamic";

export const metadata = { title: "Job Recommendations" };

export default async function RecommendationsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">AI Job Recommendations</h1>
        <p className="mx-auto max-w-xl text-muted-foreground">
          Discover roles that fit your experience, with match scores, salary ranges, demand
          levels, and a path to get there.
        </p>
      </div>

      <RecommendationsForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">History</h2>
        <RecommendationsHistory />
      </section>
    </div>
  );
}
