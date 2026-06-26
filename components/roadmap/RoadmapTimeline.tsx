"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { RoadmapStage } from "@/types";

interface RoadmapTimelineProps {
  roadmapId: string;
  stages: RoadmapStage[];
}

/** Interactive learning timeline with persistent milestone completion. */
export default function RoadmapTimeline({ roadmapId, stages: initial }: RoadmapTimelineProps) {
  const [stages, setStages] = useState<RoadmapStage[]>(initial);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const { total, done, percent } = useMemo(() => {
    const all = stages.flatMap((s) => s.milestones);
    const completed = all.filter((m) => m.completed).length;
    return {
      total: all.length,
      done: completed,
      percent: all.length === 0 ? 0 : Math.round((completed / all.length) * 100),
    };
  }, [stages]);

  const toggle = async (stageIdx: number, milestoneIdx: number) => {
    const next = stages.map((s, si) =>
      si !== stageIdx
        ? s
        : {
            ...s,
            milestones: s.milestones.map((m, mi) =>
              mi !== milestoneIdx ? m : { ...m, completed: !m.completed }
            ),
          }
    );
    setStages(next);

    setSaving(true);
    const { error } = await supabase
      .from("skill_roadmaps")
      .update({ stages: next })
      .eq("id", roadmapId);
    setSaving(false);
    if (error) {
      toast.error("Could not save progress");
      setStages(stages); // revert
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">
            Progress {saving && <span className="text-muted-foreground">· saving…</span>}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {done}/{total} milestones · {percent}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${percent}%` }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Roadmap completion"
          />
        </div>
      </div>

      <ol className="relative space-y-6 border-l pl-6">
        {stages.map((stage, si) => {
          const stageDone =
            stage.milestones.length > 0 && stage.milestones.every((m) => m.completed);
          return (
            <li key={si} className="relative">
              <span
                className={cn(
                  "absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full border-2 bg-background",
                  stageDone ? "border-primary text-primary" : "border-muted-foreground/40"
                )}
                aria-hidden
              >
                {stageDone ? <Check className="h-3.5 w-3.5" /> : <span className="text-xs font-semibold">{si + 1}</span>}
              </span>

              <div className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold">{stage.title}</h4>
                  <Badge variant="secondary">{stage.duration}</Badge>
                </div>

                {stage.focus_skills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stage.focus_skills.map((s, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}

                <ul className="mt-3 space-y-2">
                  {stage.milestones.map((m, mi) => (
                    <li key={mi}>
                      <button
                        type="button"
                        onClick={() => toggle(si, mi)}
                        className="flex w-full items-start gap-2 text-left text-sm"
                        aria-pressed={m.completed}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                            m.completed
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-input"
                          )}
                        >
                          {m.completed && <Check className="h-3 w-3" />}
                        </span>
                        <span
                          className={cn(
                            m.completed && "text-muted-foreground line-through"
                          )}
                        >
                          {m.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
