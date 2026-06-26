"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, ShieldCheck, X } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import UpgradeButton from "@/components/billing/UpgradeButton";
import ManageBillingButton from "@/components/billing/ManageBillingButton";
import type { BillingInterval } from "@/lib/stripe";
import type { PlanId } from "@/types";

interface PricingCardsProps {
  currentPlan: PlanId | null;
  isAuthed: boolean;
}

const PRICES = { month: 19, year: 180 } as const; // yearly ≈ $15/mo

const FREE_FEATURES = [
  "3 resume analyses / month",
  "3 job matches / month",
  "2 interview sessions / month",
  "2 skill roadmaps / month",
  "ATS score & PDF export",
  "Dark mode",
];

const PRO_FEATURES = [
  "Unlimited resume analyses",
  "Unlimited job matches",
  "Unlimited interview prep",
  "Unlimited skill roadmaps",
  "Job recommendations",
  "Priority AI processing",
  "All PDF exports",
];

const COMPARISON: { label: string; free: string | boolean; pro: string | boolean }[] = [
  { label: "Resume analyses", free: "3 / mo", pro: "Unlimited" },
  { label: "Job matches", free: "3 / mo", pro: "Unlimited" },
  { label: "Interview sessions", free: "2 / mo", pro: "Unlimited" },
  { label: "Skill roadmaps", free: "2 / mo", pro: "Unlimited" },
  { label: "Job recommendations", free: true, pro: true },
  { label: "PDF export", free: true, pro: true },
  { label: "Priority processing", free: false, pro: true },
];

const FAQS = [
  { q: "Can I cancel anytime?", a: "Yes — manage or cancel your subscription in one click from the billing portal. You keep Pro access until the end of your billing period." },
  { q: "Do you offer refunds?", a: "We offer a 14-day money-back guarantee. If Pro isn't for you, contact us within 14 days for a full refund." },
  { q: "What happens to my data if I downgrade?", a: "Nothing is deleted. You keep all past analyses, roadmaps and interviews; you simply return to the Free monthly limits." },
  { q: "Which payment methods are supported?", a: "All major credit and debit cards via Stripe's secure checkout. We never see or store your card details." },
];

export default function PricingCards({ currentPlan, isAuthed }: PricingCardsProps) {
  const [interval, setInterval] = useState<BillingInterval>("month");
  const isPro = currentPlan === "pro";

  return (
    <div className="space-y-12">
      {/* Interval toggle */}
      <div className="flex items-center justify-center gap-3">
        <span className={cn("text-sm", interval === "month" ? "font-semibold" : "text-muted-foreground")}>
          Monthly
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={interval === "year"}
          aria-label="Toggle annual billing"
          onClick={() => setInterval((i) => (i === "month" ? "year" : "month"))}
          className="relative h-6 w-11 rounded-full bg-muted transition-colors"
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-primary transition-all",
              interval === "year" ? "left-[22px]" : "left-0.5"
            )}
          />
        </button>
        <span className={cn("text-sm", interval === "year" ? "font-semibold" : "text-muted-foreground")}>
          Yearly <span className="text-emerald-600 dark:text-emerald-400">save ~20%</span>
        </span>
      </div>

      {/* Plan cards */}
      <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
        {/* Free */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Free</h3>
                {currentPlan === "free" && (
                  <span className="rounded-full border px-2 py-0.5 text-xs font-medium">Current plan</span>
                )}
              </div>
              <p className="mt-2 text-3xl font-bold">$0<span className="text-base font-normal text-muted-foreground">/mo</span></p>
              <p className="text-sm text-muted-foreground">Everything you need to get started.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full" disabled>
                {currentPlan === "free" ? "Your current plan" : "Free forever"}
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pro */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 }}>
          <Card className="relative h-full border-primary shadow-md">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
              Most popular
            </span>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Pro</h3>
                {isPro && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Current plan
                  </span>
                )}
              </div>
              <p className="mt-2 text-3xl font-bold">
                ${interval === "year" ? Math.round(PRICES.year / 12) : PRICES.month}
                <span className="text-base font-normal text-muted-foreground">/mo</span>
              </p>
              <p className="text-sm text-muted-foreground">
                {interval === "year" ? `Billed $${PRICES.year} annually` : "Billed monthly"}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {f}
                  </li>
                ))}
              </ul>
              {isPro ? (
                <ManageBillingButton className="w-full" />
              ) : (
                <UpgradeButton interval={interval} isAuthed={isAuthed} className="w-full">
                  Upgrade to Pro
                </UpgradeButton>
              )}
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" /> 14-day money-back guarantee
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Comparison */}
      <div className="mx-auto max-w-2xl">
        <h2 className="mb-4 text-center text-xl font-bold">Compare plans</h2>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3 text-left font-medium">Feature</th>
                <th className="p-3 text-center font-medium">Free</th>
                <th className="p-3 text-center font-medium">Pro</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => (
                <tr key={row.label} className="border-t">
                  <td className="p-3">{row.label}</td>
                  <td className="p-3 text-center">{renderCell(row.free)}</td>
                  <td className="p-3 text-center">{renderCell(row.pro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="mx-auto max-w-2xl">
        <h2 className="mb-4 text-center text-xl font-bold">Frequently asked questions</h2>
        <div className="divide-y rounded-xl border">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group p-4">
              <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
                {faq.q}
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

function renderCell(value: string | boolean) {
  if (value === true) return <Check className="mx-auto h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
  if (value === false) return <X className="mx-auto h-4 w-4 text-muted-foreground" />;
  return <span>{value}</span>;
}
