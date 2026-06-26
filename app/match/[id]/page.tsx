import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import MatchResult from "@/components/MatchResult";
import type { JobMatch } from "@/types";

export default async function MatchResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    notFound();
  }

  const { data: match } = await supabase
    .from("job_matches")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!match) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold">Job Match Results</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Matched on {new Date(match.created_at).toLocaleString()}
        </p>
      </div>
      <MatchResult match={match as JobMatch} />
    </div>
  );
}
