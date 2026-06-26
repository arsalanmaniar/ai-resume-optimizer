import { NextRequest, NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { extractTextFromFile, FileExtractionError } from "@/lib/extract-text";
import type { ApiError, ExtractedDocument } from "@/types";

// pdf-parse / mammoth need the Node.js runtime.
export const runtime = "nodejs";

export async function POST(
  request: NextRequest
): Promise<NextResponse<ExtractedDocument | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided. Attach a 'file' field." },
        { status: 400 }
      );
    }

    const extracted = await extractTextFromFile(file);
    return NextResponse.json(extracted);
  } catch (error) {
    if (error instanceof FileExtractionError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("[api/extract] error", error);
    return NextResponse.json(
      { error: "Failed to extract text from file." },
      { status: 500 }
    );
  }
}
