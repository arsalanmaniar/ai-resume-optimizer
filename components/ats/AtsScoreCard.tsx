"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import AtsScoreRing from "@/components/ats/AtsScoreRing";
import AtsProgressBar from "@/components/ats/AtsProgressBar";
import AtsBadge from "@/components/ats/AtsBadge";
import { getScoreMeta } from "@/lib/ats";

interface AtsScoreCardProps {
  score: number;
  title?: string;
  /** Override the default tier recommendation (e.g. AI match summary). */
  recommendation?: string;
}

/**
 * Premium score card: animated ring + progress bar + tier badge + an
 * improvement recommendation. Reused for the ATS score and the job match score.
 */
export default function AtsScoreCard({
  score,
  title = "ATS Score",
  recommendation,
}: AtsScoreCardProps) {
  const meta = getScoreMeta(score);
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0">
            <AtsScoreRing score={score} label={title} />
          </div>

          <div className="w-full space-y-4 text-center sm:text-left">
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
              <h2 className="text-lg font-semibold">{title}</h2>
              <AtsBadge score={score} />
            </div>

            <AtsProgressBar score={score} />

            <p className="text-sm leading-relaxed text-muted-foreground">
              {recommendation || meta.recommendation}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
