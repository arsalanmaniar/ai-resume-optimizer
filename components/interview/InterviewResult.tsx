import { Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CopyButton from "@/components/CopyButton";
import { cn } from "@/lib/utils";
import type {
  InterviewQuestion,
  InterviewSession,
  QuestionCategory,
  QuestionDifficulty,
} from "@/types";

const CATEGORIES: QuestionCategory[] = ["Technical", "Behavioral", "HR", "Scenario"];

const DIFFICULTY_CLASS: Record<QuestionDifficulty, string> = {
  Easy: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  Medium: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  Hard: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

function DifficultyBadge({ difficulty }: { difficulty: QuestionDifficulty }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
        DIFFICULTY_CLASS[difficulty]
      )}
    >
      {difficulty}
    </span>
  );
}

function QuestionItem({ q, index }: { q: InterviewQuestion; index: number }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-sm font-semibold leading-snug">
          {index + 1}. {q.question}
        </h4>
        <DifficultyBadge difficulty={q.difficulty} />
      </div>

      <div className="mt-3 rounded-md bg-muted/50 p-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Ideal answer</span>
          <CopyButton value={q.ideal_answer} />
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {q.ideal_answer}
        </p>
      </div>

      {q.follow_ups.length > 0 && (
        <div className="mt-3">
          <span className="text-xs font-medium text-muted-foreground">Likely follow-ups</span>
          <ul className="mt-1 space-y-1">
            {q.follow_ups.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function InterviewResult({ session }: { session: InterviewSession }) {
  const available = CATEGORIES.filter((c) =>
    session.questions.some((q) => q.category === c)
  );
  const tabs = available.length > 0 ? available : (["Technical"] as QuestionCategory[]);

  return (
    <div className="space-y-6">
      {session.tips.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-primary" /> Interview Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {session.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {tip}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue={tabs[0]} className="w-full">
        <TabsList className="flex w-full flex-wrap">
          {tabs.map((cat) => {
            const count = session.questions.filter((q) => q.category === cat).length;
            return (
              <TabsTrigger key={cat} value={cat}>
                {cat} ({count})
              </TabsTrigger>
            );
          })}
        </TabsList>
        {tabs.map((cat) => (
          <TabsContent key={cat} value={cat} className="space-y-3">
            {session.questions
              .filter((q) => q.category === cat)
              .map((q, i) => (
                <QuestionItem key={i} q={q} index={i} />
              ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
