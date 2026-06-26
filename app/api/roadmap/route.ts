import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { generateSkillRoadmap } from "@/lib/openrouter";
import { persistDocument } from "@/lib/persist-document";
import { classifyError } from "@/lib/api-errors";
import { checkUsage, recordUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import type { ApiError, RoadmapRequest } from "@/types";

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

    const rl = rateLimit(`roadmap:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const body = (await request.json()) as RoadmapRequest;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const targetRole =
      typeof body.targetRole === "string" ? body.targetRole.trim() : "";

    if (text.length < MIN_TEXT_LENGTH) {
      return NextResponse.json({ error: "Please provide your resume text." }, { status: 400 });
    }
    if (targetRole.length < 2) {
      return NextResponse.json({ error: "Please enter a target role." }, { status: 400 });
    }

    const usage = await checkUsage(supabase, user.id, "skill_roadmaps");
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `You've reached your ${usage.plan} plan limit of ${usage.limit} skill roadmaps this month. Upgrade to Pro for unlimited access.`,
        },
        { status: 402 }
      );
    }

    const documentId = await persistDocument(supabase, user.id, body, text);

    const result = await generateSkillRoadmap(text, targetRole);

    const { data, error } = await supabase
      .from("skill_roadmaps")
      .insert({
        user_id: user.id,
        document_id: documentId,
        target_role: targetRole,
        resume_text: text,
        current_assessment: result.current_assessment,
        skill_gaps: result.skill_gaps,
        stages: result.stages,
        resources: result.resources,
        career_progression: result.career_progression,
        estimated_weeks: result.estimated_weeks,
        summary: result.summary,
      })
      .select("id")
      .single();

    if (error) throw error;

    await recordUsage(supabase, user.id, "skill_roadmaps");

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("[api/roadmap] error", error);
    const { status, message } = classifyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
