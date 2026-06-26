import Link from "next/link";
import { FileText, Sparkles, Target } from "lucide-react";
import AnalyzeForm from "@/components/AnalyzeForm";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Resume Analysis",
    description: "ATS score, actionable feedback, and missing skills & keywords.",
  },
  {
    icon: FileText,
    title: "Generated Content",
    description: "Professional bio, resume summary, cover letter, and LinkedIn About.",
  },
  {
    icon: Target,
    title: "Job Description Matching",
    description: "Match score and skill-gap analysis against any job posting.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="space-y-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          AI Career Assistant
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
          Upload or paste your resume to get an ATS score, tailored feedback,
          generated career content, and job-matching insights — powered by AI.
        </p>
      </div>

      <div className="mt-10">
        <AnalyzeForm />
      </div>

      <div className="mt-6 text-center text-sm text-muted-foreground">
        Looking to match against a specific role?{" "}
        <Link href="/match" className="font-medium text-primary underline underline-offset-4">
          Try Job Matching
        </Link>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.title}>
            <CardContent className="space-y-2 p-5">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
