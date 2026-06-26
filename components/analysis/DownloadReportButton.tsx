"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateAnalysisReport } from "@/lib/pdf/generateReport";
import type { Analysis } from "@/types";

/** Generates and downloads a branded multi-page PDF of the analysis. */
export default function DownloadReportButton({ analysis }: { analysis: Analysis }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      // jsPDF is heavy; generation is synchronous but we surface a loading state.
      await new Promise((r) => setTimeout(r, 0));
      generateAnalysisReport(analysis);
      toast.success("Report downloaded");
    } catch (error) {
      console.error("[pdf] generation failed", error);
      toast.error("Could not generate the PDF report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleDownload} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Download />}
      Download PDF Report
    </Button>
  );
}
