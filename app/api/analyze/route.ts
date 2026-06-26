import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { analyzeResume } from "@/lib/openrouter";
import { persistDocument } from "@/lib/persist-document";
import { classifyError } from "@/lib/api-errors";
import { checkUsage, recordUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import type { AnalyzeRequest, ApiError } from "@/types";

export const runtime = "nodejs";

const MIN_TEXT_LENGTH = 30;
const MAX_TEXT_LENGTH = 50_000;

export async function POST(
  request: NextRequest
): Promise<NextResponse<{ id: string } | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { supabase, user } = auth;

    const rl = rateLimit(`analyze:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const body = (await request.json()) as AnalyzeRequest;
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (text.length < MIN_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Please provide your resume text (at least a few sentences)." },
        { status: 400 }
      );
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Resume text is too long (max ~50,000 characters)." },
        { status: 413 }
      );
    }

    const usage = await checkUsage(supabase, user.id, "analyses");
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `You've reached your ${usage.plan} plan limit of ${usage.limit} resume analyses this month. Upgrade to Pro for unlimited access.`,
        },
        { status: 402 }
      );
    }

    const documentId = await persistDocument(supabase, user.id, body, text);

    const result = await analyzeResume(text);

    const { data, error } = await supabase
      .from("analyses")
      .insert({
        user_id: user.id,
        document_id: documentId,
        resume_text: text,
        ats_score: result.ats_score,
        feedback: result.feedback,
        missing_skills: result.missing_skills,
        keywords: result.keywords,
        professional_bio: result.professional_bio,
        resume_summary: result.resume_summary,
        cover_letter: result.cover_letter,
        linkedin_about: result.linkedin_about,
      })
      .select("id")
      .single();

    if (error) throw error;

    await recordUsage(supabase, user.id, "analyses");

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("[api/analyze] error", error);
    const { status, message } = classifyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
