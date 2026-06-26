import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, planFromPriceId, isActiveStatus } from "@/lib/stripe";
import { getStripeEnv } from "@/lib/env";
import { createServiceRoleClient } from "@/lib/supabase-server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function periodEndIso(sub: Stripe.Subscription): string | null {
  const raw = (sub as unknown as { current_period_end?: number }).current_period_end;
  return typeof raw === "number" ? new Date(raw * 1000).toISOString() : null;
}

async function resolveUserId(
  admin: SupabaseClient,
  sub: Stripe.Subscription
): Promise<string | null> {
  const metaUser = sub.metadata?.userId;
  if (metaUser) return metaUser;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const { data } = await admin
    .from("profiles")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

async function syncSubscription(admin: SupabaseClient, sub: Stripe.Subscription, canceled = false) {
  const userId = await resolveUserId(admin, sub);
  if (!userId) {
    console.error("[stripe:webhook] could not resolve user for subscription", sub.id);
    return;
  }
  const priceId = sub.items.data[0]?.price?.id;
  const { plan, interval } = planFromPriceId(priceId);
  const active = !canceled && isActiveStatus(sub.status);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  await admin
    .from("profiles")
    .update({
      plan: active ? plan : "free",
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      subscription_status: sub.status,
      subscription_interval: active ? interval : null,
      current_period_end: periodEndIso(sub),
    })
    .eq("id", userId);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const stripe = getStripe();
  const env = getStripeEnv();
  if (!stripe || !env) {
    return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const raw = await request.text(); // raw body required for signature verification
    event = stripe.webhooks.constructEvent(raw, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error("[stripe:webhook] signature verification failed", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const admin = await createServiceRoleClient();

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          if (session.client_reference_id && !sub.metadata?.userId) {
            sub.metadata = { ...sub.metadata, userId: session.client_reference_id };
          }
          await syncSubscription(admin, sub);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        await syncSubscription(admin, event.data.object as Stripe.Subscription);
        break;
      }
      case "customer.subscription.deleted": {
        await syncSubscription(admin, event.data.object as Stripe.Subscription, true);
        break;
      }
      default:
        break; // ignore unrelated events
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[stripe:webhook] handler error", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
