import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { matchJobDescription } from "@/lib/openrouter";
import { persistDocument } from "@/lib/persist-document";
import { classifyError } from "@/lib/api-errors";
import { checkUsage, recordUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import type { ApiError, MatchRequest } from "@/types";

export const runtime = "nodejs";

const MIN_TEXT_LENGTH = 30;

export async function POST(
  request: NextRequest
): Promise<NextResponse<{ id: string } | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { supabase, user } = auth;

    const rl = rateLimit(`match:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const body = (await request.json()) as MatchRequest;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const jobDescription =
      typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";

    if (text.length < MIN_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Please provide your resume text." },
        { status: 400 }
      );
    }
    if (jobDescription.length < MIN_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Please paste the job description." },
        { status: 400 }
      );
    }

    const usage = await checkUsage(supabase, user.id, "job_matches");
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `You've reached your ${usage.plan} plan limit of ${usage.limit} job matches this month. Upgrade to Pro for unlimited access.`,
        },
        { status: 402 }
      );
    }

    const documentId = await persistDocument(supabase, user.id, body, text);

    const result = await matchJobDescription(text, jobDescription);

    const { data, error } = await supabase
      .from("job_matches")
      .insert({
        user_id: user.id,
        document_id: documentId,
        resume_text: text,
        job_description: jobDescription,
        match_score: result.match_score,
        matched_skills: result.matched_skills,
        missing_skills: result.missing_skills,
        skill_gaps: result.skill_gaps,
        recommendations: result.recommendations,
        summary: result.summary,
      })
      .select("id")
      .single();

    if (error) throw error;

    await recordUsage(supabase, user.id, "job_matches");

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("[api/match] error", error);
    const { status, message } = classifyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
