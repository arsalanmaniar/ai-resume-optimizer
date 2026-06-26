"use client";

import { useState } from "react";
import { CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Opens the Stripe customer portal for the current subscriber. */
export default function ManageBillingButton({
  variant = "outline",
  className,
}: {
  variant?: "outline" | "default" | "ghost";
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleManage = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not open billing portal");
      window.location.href = data.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <Button variant={variant} className={className} onClick={handleManage} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <CreditCard />}
      Manage billing
    </Button>
  );
}
