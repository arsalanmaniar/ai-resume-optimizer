import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import InterviewResult from "@/components/interview/InterviewResult";
import RegenerateButton from "@/components/interview/RegenerateButton";
import DownloadInterviewButton from "@/components/interview/DownloadInterviewButton";
import { Button } from "@/components/ui/button";
import type { InterviewSession } from "@/types";

export default async function InterviewSessionPage({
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
    .from("interview_sessions")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!data) notFound();
  const session = data as InterviewSession;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/interview">
          <ArrowLeft /> Back to sessions
        </Link>
      </Button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {session.job_title}
            {session.company_name ? (
              <span className="text-muted-foreground"> · {session.company_name}</span>
            ) : null}
          </h1>
          <p className="mt-1 text-sm capitalize text-muted-foreground">
            {session.experience_level} level · {session.questions.length} questions
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <RegenerateButton
            jobTitle={session.job_title}
            companyName={session.company_name}
            experienceLevel={session.experience_level}
          />
          <DownloadInterviewButton session={session} />
        </div>
      </div>

      <InterviewResult session={session} />
    </div>
  );
}
