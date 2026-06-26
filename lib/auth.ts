import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase-server";

/**
 * Returns the authenticated Supabase client + user for a route handler,
 * or null if there is no signed-in user. Centralizes the auth check so
 * routes can early-return a 401.
 */
export async function getAuthedClient() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}
