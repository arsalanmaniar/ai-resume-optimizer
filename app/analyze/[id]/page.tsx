import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import AnalysisResult from "@/components/AnalysisResult";
import DownloadReportButton from "@/components/analysis/DownloadReportButton";
import type { Analysis } from "@/types";

export default async function AnalyzePage({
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

  const { data: analysis } = await supabase
    .from("analyses")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!analysis) {
    notFound();
  }

  const typed = analysis as Analysis;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Resume Analysis</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Analyzed on {new Date(typed.created_at).toLocaleString()}
          </p>
        </div>
        <DownloadReportButton analysis={typed} />
      </div>
      <AnalysisResult analysis={typed} />
    </div>
  );
}
