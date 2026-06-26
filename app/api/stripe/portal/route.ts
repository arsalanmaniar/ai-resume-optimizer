import { NextResponse } from "next/server";
import { getAuthedClient } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { rateLimit } from "@/lib/rate-limit";
import type { ApiError } from "@/types";

export const runtime = "nodejs";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

/** Opens the Stripe customer portal (upgrade/downgrade/cancel/billing history). */
export async function POST(): Promise<NextResponse<{ url: string } | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { supabase, user } = auth;

    const limit = rateLimit(`stripe-portal:${user.id}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ error: "Billing is not configured." }, { status: 503 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();

    const customerId = profile?.stripe_customer_id as string | null;
    if (!customerId) {
      return NextResponse.json(
        { error: "No billing account yet. Subscribe first to manage billing." },
        { status: 400 }
      );
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${APP_URL}/dashboard`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[api/stripe/portal] error", error);
    return NextResponse.json({ error: "Could not open billing portal." }, { status: 500 });
  }
}
