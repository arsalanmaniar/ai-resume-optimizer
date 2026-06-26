"use client";

import { motion, useReducedMotion } from "framer-motion";
import { getScoreMeta, clampScore } from "@/lib/ats";

interface AtsProgressBarProps {
  score: number;
  showMarkers?: boolean;
}

/** Animated horizontal progress bar with tier thresholds. */
export default function AtsProgressBar({ score, showMarkers = true }: AtsProgressBarProps) {
  const value = clampScore(score);
  const meta = getScoreMeta(value);
  const reduce = useReducedMotion();

  return (
    <div className="w-full">
      <div
        className="relative h-3 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="ATS score progress"
      >
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: meta.color }}
          initial={{ width: reduce ? `${value}%` : 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: reduce ? 0 : 1.1, ease: "easeOut" }}
        />
        {showMarkers && (
          <>
            <span className="absolute top-0 h-full w-px bg-background/70" style={{ left: "40%" }} aria-hidden />
            <span className="absolute top-0 h-full w-px bg-background/70" style={{ left: "70%" }} aria-hidden />
          </>
        )}
      </div>
      {showMarkers && (
        <div className="mt-1 flex justify-between text-[10px] font-medium text-muted-foreground">
          <span>0</span>
          <span>40</span>
          <span>70</span>
          <span>100</span>
        </div>
      )}
    </div>
  );
}
