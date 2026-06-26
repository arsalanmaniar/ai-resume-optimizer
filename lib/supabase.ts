import { createBrowserClient } from "@supabase/ssr";
import { warnIfSupabaseEnvInvalid } from "./supabase-env";

export function createClient() {
  // Surfaces a clear console error (instead of an opaque "Failed to fetch")
  // when the public Supabase env vars are missing or still placeholders.
  warnIfSupabaseEnvInvalid("browser");

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
