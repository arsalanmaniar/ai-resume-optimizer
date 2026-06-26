import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { generateInterviewPrep } from "@/lib/openrouter";
import { classifyError } from "@/lib/api-errors";
import { checkUsage, recordUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import type { ApiError, ExperienceLevel, InterviewRequest } from "@/types";

export const runtime = "nodejs";

const LEVELS: ExperienceLevel[] = ["entry", "mid", "senior", "lead"];

export async function POST(
  request: NextRequest
): Promise<NextResponse<{ id: string } | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { supabase, user } = auth;

    const rl = rateLimit(`interview:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const body = (await request.json()) as InterviewRequest;
    const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
    const companyName =
      typeof body.companyName === "string" ? body.companyName.trim() : "";
    const experienceLevel = LEVELS.includes(body.experienceLevel)
      ? body.experienceLevel
      : "mid";

    if (jobTitle.length < 2) {
      return NextResponse.json({ error: "Please enter a job title." }, { status: 400 });
    }

    // Plan enforcement (Feature 11).
    const usage = await checkUsage(supabase, user.id, "interview_sessions");
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `You've reached your ${usage.plan} plan limit of ${usage.limit} interview sessions this month. Upgrade to Pro for unlimited access.`,
        },
        { status: 402 }
      );
    }

    const result = await generateInterviewPrep(jobTitle, experienceLevel, companyName || undefined);

    const { data, error } = await supabase
      .from("interview_sessions")
      .insert({
        user_id: user.id,
        job_title: jobTitle,
        company_name: companyName || null,
        experience_level: experienceLevel,
        questions: result.questions,
        tips: result.tips,
      })
      .select("id")
      .single();

    if (error) throw error;

    await recordUsage(supabase, user.id, "interview_sessions");

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("[api/interview] error", error);
    const { status, message } = classifyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
