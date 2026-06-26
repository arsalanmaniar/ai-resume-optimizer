"use client";

import { motion, useReducedMotion } from "framer-motion";
import { getScoreMeta, clampScore } from "@/lib/ats";

interface AtsScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

/** Animated circular progress ring showing a 0-100 score. */
export default function AtsScoreRing({
  score,
  size = 168,
  strokeWidth = 12,
  label = "ATS Score",
}: AtsScoreRingProps) {
  const value = clampScore(score);
  const meta = getScoreMeta(value);
  const reduce = useReducedMotion();

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${value} out of 100, ${meta.label}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.track}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: reduce ? offset : circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: reduce ? 0 : 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={`text-4xl font-bold tabular-nums ${meta.text}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.3, duration: 0.4 }}
        >
          {value}
        </motion.span>
        <span className="text-xs font-medium text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}
