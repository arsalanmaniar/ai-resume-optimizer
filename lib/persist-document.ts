import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalyzeRequest } from "@/types";

/**
 * Inserts a resume_documents row for this request and returns its id (or null
 * if the insert failed — analysis/matching can still proceed without it).
 * Centralizes the document-history logic shared by /api/analyze and /api/match.
 */
export async function persistDocument(
  supabase: SupabaseClient,
  userId: string,
  body: Pick<AnalyzeRequest, "source" | "fileName" | "fileType" | "fileSize">,
  text: string
): Promise<string | null> {
  const source = body.source === "upload" ? "upload" : "manual";

  const { data, error } = await supabase
    .from("resume_documents")
    .insert({
      user_id: userId,
      source,
      file_name: source === "upload" ? body.fileName ?? null : null,
      file_type: source === "upload" ? body.fileType ?? null : null,
      file_size: source === "upload" ? body.fileSize ?? null : null,
      content: text,
    })
    .select("id")
    .single();

  if (error) {
    console.error("[persist-document] insert failed", error);
    return null;
  }
  return data.id;
}
