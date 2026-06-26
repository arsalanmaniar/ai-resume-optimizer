"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Map as MapIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ResumeInput, { type ResumeInputValue } from "@/components/ResumeInput";
import GeneratingCard from "@/components/GeneratingCard";
import { createClient } from "@/lib/supabase";

const MIN_TEXT_LENGTH = 30;
const ROLE_SUGGESTIONS = [
  "Frontend Developer",
  "Full Stack Developer",
  "AI Engineer",
  "Data Scientist",
  "Product Manager",
  "Backend Developer",
  "DevOps Engineer",
];

export default function RoadmapForm() {
  const [input, setInput] = useState<ResumeInputValue>({ text: "", source: "upload" });
  const [targetRole, setTargetRole] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (input.text.trim().length < MIN_TEXT_LENGTH) {
      toast.error("Please upload or paste your resume first.");
      return;
    }
    if (targetRole.trim().length < 2) {
      toast.error("Please enter a target role.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.info("Please sign in to generate a roadmap.");
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: input.text,
          source: input.source,
          fileName: input.fileName,
          fileType: input.fileType,
          fileSize: input.fileSize,
          targetRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate roadmap");
      router.push(`/roadmap/${data.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <GeneratingCard title="Building your personalized roadmap" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Generate a skill roadmap</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="targetRole">Target role</Label>
            <Input
              id="targetRole"
              list="role-suggestions"
              placeholder="e.g. AI Engineer"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              required
            />
            <datalist id="role-suggestions">
              {ROLE_SUGGESTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
          <ResumeInput value={input} onChange={setInput} disabled={loading} />
          <Button type="submit" className="w-full">
            <MapIcon /> Generate Roadmap
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
