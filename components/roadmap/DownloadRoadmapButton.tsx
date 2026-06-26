"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateRoadmapReport } from "@/lib/pdf/generateRoadmapReport";
import type { SkillRoadmap } from "@/types";

export default function DownloadRoadmapButton({ roadmap }: { roadmap: SkillRoadmap }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 0));
      generateRoadmapReport(roadmap);
      toast.success("Roadmap downloaded");
    } catch (error) {
      console.error("[pdf] roadmap report failed", error);
      toast.error("Could not generate the PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleDownload} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Download />}
      Download PDF
    </Button>
  );
}
