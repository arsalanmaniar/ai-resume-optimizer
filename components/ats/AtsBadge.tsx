import { getScoreMeta } from "@/lib/ats";
import { cn } from "@/lib/utils";

interface AtsBadgeProps {
  score: number;
  className?: string;
}

/** Tier badge ("Excellent" / "Good" / "Needs Improvement") colored by score. */
export default function AtsBadge({ score, className }: AtsBadgeProps) {
  const meta = getScoreMeta(score);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
        meta.badge,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} aria-hidden />
      {meta.label}
    </span>
  );
}
