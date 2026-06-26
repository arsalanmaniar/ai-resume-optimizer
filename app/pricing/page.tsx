import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import PricingCards from "@/components/billing/PricingCards";
import type { PlanId } from "@/types";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple, transparent pricing for the AI Career Assistant. Start free, upgrade to Pro for unlimited resume analyses, job matches, interview prep and skill roadmaps.",
  alternates: { canonical: "/pricing" },
};

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentPlan: PlanId | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle();
    currentPlan = ((data?.plan as PlanId) ?? "free") as PlanId;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="mb-12 space-y-3 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Simple, transparent pricing</h1>
        <p className="mx-auto max-w-xl text-muted-foreground">
          Start free. Upgrade when you&apos;re ready for unlimited access to every AI career tool.
        </p>
      </div>

      <PricingCards currentPlan={currentPlan} isAuthed={Boolean(user)} />
    </div>
  );
}
