// Single source of truth for ATS / match score presentation.
// Color system: 0-40 red, 41-70 yellow, 71-100 green.

export type ScoreTier = "low" | "medium" | "high";

export interface ScoreMeta {
  tier: ScoreTier;
  label: string;
  recommendation: string;
  /** Tailwind text color class. */
  text: string;
  /** Tailwind background tint class (badge / pill). */
  badge: string;
  /** Raw stroke/fill color (hsl) for SVG rings and bars; theme-independent. */
  color: string;
  /** Faint track color for the unfilled portion of rings/bars. */
  track: string;
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getScoreMeta(rawScore: number): ScoreMeta {
  const score = clampScore(rawScore);

  if (score <= 40) {
    return {
      tier: "low",
      label: "Needs Improvement",
      recommendation:
        "Your resume needs significant work to pass ATS screening. Add relevant keywords, quantify achievements, and align with the target role.",
      text: "text-red-600 dark:text-red-400",
      badge:
        "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 border-red-200 dark:border-red-500/20",
      color: "hsl(0 72% 51%)",
      track: "hsl(0 72% 51% / 0.15)",
    };
  }

  if (score <= 70) {
    return {
      tier: "medium",
      label: "Good",
      recommendation:
        "A solid foundation. Tighten your keywords, strengthen weak sections, and add measurable impact to push into the top tier.",
      text: "text-amber-600 dark:text-amber-400",
      badge:
        "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 border-amber-200 dark:border-amber-500/20",
      color: "hsl(38 92% 50%)",
      track: "hsl(38 92% 50% / 0.15)",
    };
  }

  return {
    tier: "high",
    label: "Excellent",
    recommendation:
      "Your resume is well-optimized for ATS. Keep tailoring keywords to each specific job description to stay competitive.",
    text: "text-emerald-600 dark:text-emerald-400",
    badge:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20",
    color: "hsl(160 84% 39%)",
    track: "hsl(160 84% 39% / 0.15)",
  };
}
