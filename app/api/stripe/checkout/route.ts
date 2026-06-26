import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedClient } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase-server";
import { getStripe, priceIdForInterval } from "@/lib/stripe";
import { rateLimit } from "@/lib/rate-limit";
import type { ApiError } from "@/types";

export const runtime = "nodejs";

const bodySchema = z.object({ interval: z.enum(["month", "year"]) });
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export async function POST(
  request: NextRequest
): Promise<NextResponse<{ url: string } | ApiError>> {
  try {
    const auth = await getAuthedClient();
    if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { supabase, user } = auth;

    const limit = rateLimit(`stripe-checkout:${user.id}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid billing interval." }, { status: 400 });
    }

    const stripe = getStripe();
    const price = priceIdForInterval(parsed.data.interval);
    if (!stripe || !price) {
      return NextResponse.json(
        { error: "Billing is not configured. Set the STRIPE_* environment variables." },
        { status: 503 }
      );
    }

    // Reuse an existing Stripe customer if we have one, otherwise create it.
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();

    let customerId = (profile?.stripe_customer_id as string | null) ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      // Persist via service role so it sticks regardless of profile-row state.
      const admin = await createServiceRoleClient();
      await admin
        .from("profiles")
        .upsert({ id: user.id, email: user.email, stripe_customer_id: customerId }, { onConflict: "id" });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price, quantity: 1 }],
      allow_promotion_codes: true,
      subscription_data: { metadata: { userId: user.id } },
      success_url: `${APP_URL}/dashboard?checkout=success`,
      cancel_url: `${APP_URL}/pricing?checkout=cancelled`,
    });

    if (!session.url) {
      return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
    }
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[api/stripe/checkout] error", error);
    return NextResponse.json({ error: "Checkout failed. Please try again." }, { status: 500 });
  }
}
