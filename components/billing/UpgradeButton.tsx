"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { BillingInterval } from "@/lib/stripe";

interface UpgradeButtonProps {
  interval: BillingInterval;
  isAuthed: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** Starts Stripe Checkout for the chosen interval (or routes to login first). */
export default function UpgradeButton({
  interval,
  isAuthed,
  className,
  children,
}: UpgradeButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleUpgrade = async () => {
    if (!isAuthed) {
      router.push("/login?next=/pricing");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      window.location.href = data.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <Button className={className} onClick={handleUpgrade} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
      {children ?? "Upgrade to Pro"}
    </Button>
  );
}
