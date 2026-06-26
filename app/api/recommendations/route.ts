import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { generateJobRecommendations } from "@/lib/openrouter";
import { persistDocument } from "@/lib/persist-document";
import { classifyError } from "@/lib/api-errors";
import { rateLimit } from "@/lib/rate-limit";
import type { AnalyzeRequest, ApiError } from "@/types";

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

    const rl = rateLimit(`recommendations:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const body = (await request.json()) as AnalyzeRequest;
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (text.length < MIN_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Please provide your resume text." },
        { status: 400 }
      );
    }

    const documentId = await persistDocument(supabase, user.id, body, text);

    const result = await generateJobRecommendations(text);

    const { data, error } = await supabase
      .from("job_recommendations")
      .insert({
        user_id: user.id,
        document_id: documentId,
        resume_text: text,
        recommendations: result.recommendations,
        summary: result.summary,
      })
      .select("id")
      .single();

    if (error) throw error;

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("[api/recommendations] error", error);
    const { status, message } = classifyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
