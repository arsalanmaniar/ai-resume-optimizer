import JobMatchForm from "@/components/JobMatchForm";

export default function MatchPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Job Description Matching
        </h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">
          Add your resume and a job description to see how well you match, plus a
          prioritized skill-gap analysis.
        </p>
      </div>
      <JobMatchForm />
    </div>
  );
}
