import "server-only";
import type { ExtractedDocument } from "@/types";

// ---------------------------------------------------------------------
// File text extraction (PDF / DOCX / TXT)
// Server-only: pdf-parse and mammoth depend on Node APIs, so any route
// that imports this must run with `export const runtime = "nodejs"`.
// ---------------------------------------------------------------------

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const ACCEPTED_FILE_TYPES: Record<string, "pdf" | "docx" | "txt"> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/msword": "docx",
  "text/plain": "txt",
};

/** Accept attribute for <input type="file"> matching the supported types. */
export const FILE_ACCEPT_ATTR = ".pdf,.docx,.txt";

/** Thrown for user-correctable problems (bad type, too large, empty). */
export class FileExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileExtractionError";
  }
}

function resolveKind(file: File): "pdf" | "docx" | "txt" {
  const byMime = ACCEPTED_FILE_TYPES[file.type];
  if (byMime) return byMime;

  // Some browsers send an empty/odd mime type; fall back to the extension.
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".docx") || name.endsWith(".doc")) return "docx";
  if (name.endsWith(".txt")) return "txt";

  throw new FileExtractionError(
    "Unsupported file type. Please upload a PDF, DOCX, or TXT file."
  );
}

async function extractPdf(buffer: Buffer): Promise<string> {
  // pdf-parse v2 exposes a class-based API.
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    // pageJoiner: "" suppresses pdf-parse's default "-- N of M --" page markers,
    // which would otherwise pollute the resume text sent to the AI.
    const result = await parser.getText({ pageJoiner: "" });
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/**
 * Extract plain text from an uploaded File. Validates size and type, and
 * normalizes whitespace. Throws FileExtractionError for user-fixable issues.
 */
export async function extractTextFromFile(file: File): Promise<ExtractedDocument> {
  if (file.size === 0) {
    throw new FileExtractionError("The uploaded file is empty.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new FileExtractionError(
      `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 5 MB.`
    );
  }

  const kind = resolveKind(file);
  const buffer = Buffer.from(await file.arrayBuffer());

  let raw: string;
  try {
    if (kind === "pdf") raw = await extractPdf(buffer);
    else if (kind === "docx") raw = await extractDocx(buffer);
    else raw = buffer.toString("utf-8");
  } catch (err) {
    if (err instanceof FileExtractionError) throw err;
    console.error("[extract-text] extraction failed", {
      kind,
      fileName: file.name,
      error: err instanceof Error ? err.message : String(err),
    });
    throw new FileExtractionError(
      "Could not read this file. It may be corrupted, password-protected, or a scanned image with no selectable text."
    );
  }

  const text = normalizeWhitespace(raw);
  if (text.length < 20) {
    throw new FileExtractionError(
      "We couldn't find readable text in this file. If it's a scanned PDF, please paste the text manually."
    );
  }

  return {
    text,
    fileName: file.name,
    fileType: file.type || kind,
    fileSize: file.size,
  };
}

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
