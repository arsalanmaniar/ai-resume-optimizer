import Link from "next/link";
import { redirect } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import InterviewForm from "@/components/interview/InterviewForm";
import EmptyState from "@/components/EmptyState";
import DeleteEntityButton from "@/components/DeleteEntityButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Interview Preparation" };

interface SessionRow {
  id: string;
  job_title: string;
  company_name: string | null;
  experience_level: string;
  created_at: string;
}

export default async function InterviewPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("interview_sessions")
    .select("id, job_title, company_name, experience_level, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const sessions = (data ?? []) as SessionRow[];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">AI Interview Preparation</h1>
        <p className="mx-auto max-w-xl text-muted-foreground">
          Generate tailored technical, behavioral, HR, and scenario questions with model
          answers for any role.
        </p>
      </div>

      <InterviewForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your sessions</h2>
        {sessions.length === 0 ? (
          <EmptyState
            icon={MessagesSquare}
            title="No interview sessions yet"
            description="Generate your first interview prep pack using the form above."
          />
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {s.job_title}
                      {s.company_name ? ` · ${s.company_name}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.experience_level} · {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/interview/${s.id}`}>View</Link>
                    </Button>
                    <DeleteEntityButton table="interview_sessions" id={s.id} />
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
