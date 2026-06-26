"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ResumeInput, { type ResumeInputValue } from "@/components/ResumeInput";
import GeneratingCard from "@/components/GeneratingCard";
import { createClient } from "@/lib/supabase";

const MIN_TEXT_LENGTH = 30;

export default function RecommendationsForm() {
  const [input, setInput] = useState<ResumeInputValue>({ text: "", source: "upload" });
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (input.text.trim().length < MIN_TEXT_LENGTH) {
      toast.error("Please upload or paste your resume first.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.info("Please sign in to get recommendations.");
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: input.text,
          source: input.source,
          fileName: input.fileName,
          fileType: input.fileType,
          fileSize: input.fileSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate recommendations");
      router.push(`/recommendations/${data.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <GeneratingCard title="Finding the best-fit roles for you" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Get job recommendations</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <ResumeInput value={input} onChange={setInput} disabled={loading} />
          <Button type="submit" className="w-full">
            <Compass /> Recommend Jobs
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
