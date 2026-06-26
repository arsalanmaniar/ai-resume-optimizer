"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AtSign,
  BadgeCheck,
  BrainCircuit,
  Check,
  FileSearch,
  FileText,
  Gauge,
  Loader2,
  ScrollText,
  Sparkles,
} from "lucide-react";

const STEPS = [
  { label: "Reading Resume", icon: FileSearch },
  { label: "Extracting Resume Content", icon: FileText },
  { label: "Calculating ATS Score", icon: Gauge },
  { label: "Identifying Missing Skills", icon: BrainCircuit },
  { label: "Generating Resume Summary", icon: ScrollText },
  { label: "Generating LinkedIn About", icon: AtSign },
  { label: "Generating Cover Letter", icon: Sparkles },
  { label: "Finalizing Results", icon: BadgeCheck },
] as const;

interface AnalysisLoaderProps {
  /** Heading shown above the steps. */
  title?: string;
  /** Approx ms spent on each step before advancing (holds on the last). */
  stepDuration?: number;
}

/**
 * Premium multi-stage AI loading experience. Advances through the analysis
 * stages while the request is in flight, holding on "Finalizing Results" until
 * the parent unmounts it (navigation on completion).
 */
export default function AnalysisLoader({
  title = "Analyzing your resume",
  stepDuration = 900,
}: AnalysisLoaderProps) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (active >= STEPS.length - 1) return;
    const t = setTimeout(() => setActive((i) => Math.min(i + 1, STEPS.length - 1)), stepDuration);
    return () => clearTimeout(t);
  }, [active, stepDuration]);

  const progress = Math.round(((active + 1) / STEPS.length) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm"
      role="status"
      aria-live="polite"
      aria-label={`${title}, ${progress}% complete`}
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Sparkles className="h-5 w-5 text-primary" />
          <motion.span
            className="absolute inset-0 rounded-xl ring-2 ring-primary/30"
            animate={reduce ? {} : { scale: [1, 1.15, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          />
        </span>
        <div>
          <h3 className="font-semibold leading-tight">{title}</h3>
          <p className="text-xs text-muted-foreground">This usually takes a few seconds</p>
        </div>
      </div>

      {/* Overall progress */}
      <div className="mb-5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${progress}%` }}
            transition={{ duration: reduce ? 0 : 0.5, ease: "easeOut" }}
          />
        </div>
        <p className="mt-1.5 text-right text-xs font-medium tabular-nums text-muted-foreground">
          {progress}%
        </p>
      </div>

      <ol className="space-y-1">
        {STEPS.map((step, i) => {
          const state = i < active ? "done" : i === active ? "active" : "pending";
          const Icon = step.icon;
          return (
            <li
              key={step.label}
              className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors"
              data-state={state}
            >
              <span
                className={[
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                  state === "done"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : state === "active"
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground",
                ].join(" ")}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {state === "done" ? (
                    <motion.span
                      key="done"
                      initial={{ scale: reduce ? 1 : 0 }}
                      animate={{ scale: 1 }}
                      className="flex"
                    >
                      <Check className="h-4 w-4" />
                    </motion.span>
                  ) : state === "active" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </AnimatePresence>
              </span>
              <span
                className={[
                  "text-sm transition-colors",
                  state === "pending" ? "text-muted-foreground" : "font-medium text-foreground",
                ].join(" ")}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </motion.div>
  );
}
