"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ExperienceLevel } from "@/types";

interface RegenerateButtonProps {
  jobTitle: string;
  companyName: string | null;
  experienceLevel: ExperienceLevel;
}

/** Re-runs interview generation with the same inputs and opens the new session. */
export default function RegenerateButton({
  jobTitle,
  companyName,
  experienceLevel,
}: RegenerateButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobTitle, companyName, experienceLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to regenerate");
      toast.success("Generated a fresh set of questions");
      router.push(`/interview/${data.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
      Regenerate
    </Button>
  );
}
