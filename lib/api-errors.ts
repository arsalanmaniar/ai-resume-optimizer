import "server-only";

export interface ClassifiedError {
  status: number;
  message: string;
}

/**
 * Maps low-level errors from Supabase/PostgREST and the AI provider into
 * actionable HTTP responses, so setup problems are obvious instead of a
 * generic 500.
 */
export function classifyError(error: unknown): ClassifiedError {
  const e = error as { status?: number; code?: string | number; message?: string };
  const msg = typeof e?.message === "string" ? e.message : "";

  // PostgREST: the table doesn't exist -> schema has not been migrated.
  if (e?.code === "PGRST205" || /could not find the table|schema cache/i.test(msg)) {
    return {
      status: 503,
      message:
        "The database is not initialized. Run supabase/migrations.sql in your Supabase project's SQL editor, then try again.",
    };
  }

  // AI provider authentication failure (e.g. invalid/overridden OPENROUTER_API_KEY).
  if (e?.status === 401 || /user not found|no auth credentials|invalid api key/i.test(msg)) {
    return {
      status: 502,
      message:
        "The AI provider rejected the request. Verify OPENROUTER_API_KEY is valid — note an OS environment variable can override .env.local.",
    };
  }

  // AI provider out of credits.
  if (e?.status === 402) {
    return {
      status: 502,
      message: "The AI provider reports insufficient credits for the configured API key.",
    };
  }

  return { status: 500, message: "Something went wrong. Please try again." };
}
