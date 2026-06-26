import "server-only";
import { z } from "zod";

// ---------------------------------------------------------------------
// Server environment validation (Feature 11 — deployment readiness).
//
// Core vars (Supabase + OpenRouter + app URL) are required for the product to
// function. Stripe vars are OPTIONAL: billing activates only when they're set,
// so the app builds and runs without them (non-breaking).
// ---------------------------------------------------------------------

const coreSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  OPENROUTER_API_KEY: z.string().min(10),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

const stripeSchema = z.object({
  STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  STRIPE_PRICE_MONTHLY: z.string().startsWith("price_"),
  STRIPE_PRICE_YEARLY: z.string().startsWith("price_"),
});

export type CoreEnv = z.infer<typeof coreSchema>;
export type StripeEnv = z.infer<typeof stripeSchema>;

/** Validates core env; returns the parsed object or a list of problems. */
export function validateCoreEnv():
  | { ok: true; env: CoreEnv }
  | { ok: false; problems: string[] } {
  const parsed = coreSchema.safeParse(process.env);
  if (parsed.success) return { ok: true, env: parsed.data };
  return {
    ok: false,
    problems: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
  };
}

/** Returns validated Stripe env, or null if billing isn't configured. */
export function getStripeEnv(): StripeEnv | null {
  const parsed = stripeSchema.safeParse(process.env);
  return parsed.success ? parsed.data : null;
}

/** True when all Stripe env vars are present and well-formed. */
export function isBillingConfigured(): boolean {
  return getStripeEnv() !== null;
}
