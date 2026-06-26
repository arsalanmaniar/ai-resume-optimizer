"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateInterviewReport } from "@/lib/pdf/generateInterviewReport";
import type { InterviewSession } from "@/types";

export default function DownloadInterviewButton({ session }: { session: InterviewSession }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 0));
      generateInterviewReport(session);
      toast.success("Report downloaded");
    } catch (error) {
      console.error("[pdf] interview report failed", error);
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
