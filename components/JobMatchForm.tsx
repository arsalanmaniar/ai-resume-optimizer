"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase";
import ResumeInput, { type ResumeInputValue } from "@/components/ResumeInput";

const MIN_TEXT_LENGTH = 30;

export default function JobMatchForm() {
  const [input, setInput] = useState<ResumeInputValue>({ text: "", source: "upload" });
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (input.text.trim().length < MIN_TEXT_LENGTH) {
      toast.error("Please upload or paste your resume first.");
      return;
    }
    if (jobDescription.trim().length < MIN_TEXT_LENGTH) {
      toast.error("Please paste the job description.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.info("Please sign in to match jobs.");
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: input.text,
          source: input.source,
          fileName: input.fileName,
          fileType: input.fileType,
          fileSize: input.fileSize,
          jobDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze match");

      router.push(`/match/${data.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your Resume</CardTitle>
        </CardHeader>
        <CardContent>
          <ResumeInput value={input} onChange={setInput} disabled={loading} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Job Description</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="job-description" className="sr-only">
            Job description
          </Label>
          <Textarea
            id="job-description"
            placeholder="Paste the full job description here..."
            className="min-h-[320px]"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            disabled={loading}
          />
        </CardContent>
      </Card>

      <div className="md:col-span-2">
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="animate-spin" /> Analyzing match...
            </>
          ) : (
            <>
              <Target /> Match Resume to Job
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
