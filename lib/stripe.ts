import "server-only";
import Stripe from "stripe";
import { getStripeEnv } from "@/lib/env";
import type { PlanId } from "@/types";

// ---------------------------------------------------------------------
// Stripe client + plan mapping. Returns null when billing isn't configured
// so callers can respond with 503 instead of crashing.
// ---------------------------------------------------------------------

export type BillingInterval = "month" | "year";

let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  const env = getStripeEnv();
  if (!env) return null;
  if (!cached) {
    cached = new Stripe(env.STRIPE_SECRET_KEY, { typescript: true });
  }
  return cached;
}

/** Returns the configured Stripe price id for a billing interval, or null. */
export function priceIdForInterval(interval: BillingInterval): string | null {
  const env = getStripeEnv();
  if (!env) return null;
  return interval === "year" ? env.STRIPE_PRICE_YEARLY : env.STRIPE_PRICE_MONTHLY;
}

/** Maps a Stripe price id back to plan + interval (for webhook sync). */
export function planFromPriceId(priceId: string | null | undefined): {
  plan: PlanId;
  interval: BillingInterval | null;
} {
  const env = getStripeEnv();
  if (!env || !priceId) return { plan: "free", interval: null };
  if (priceId === env.STRIPE_PRICE_YEARLY) return { plan: "pro", interval: "year" };
  if (priceId === env.STRIPE_PRICE_MONTHLY) return { plan: "pro", interval: "month" };
  return { plan: "free", interval: null };
}

/** Subscription statuses that grant Pro access. */
export function isActiveStatus(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing";
}
