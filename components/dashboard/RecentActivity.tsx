import Link from "next/link";
import { Compass, Map as MapIcon, MessagesSquare, Sparkles, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ActivityKind = "analysis" | "match" | "interview" | "recommendation" | "roadmap";

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  label: string;
  href: string;
  created_at: string;
}

const META: Record<ActivityKind, { icon: LucideIcon; verb: string }> = {
  analysis: { icon: Sparkles, verb: "Resume analysis" },
  match: { icon: Target, verb: "Job match" },
  interview: { icon: MessagesSquare, verb: "Interview prep" },
  recommendation: { icon: Compass, verb: "Job recommendations" },
  roadmap: { icon: MapIcon, verb: "Skill roadmap" },
};

export default function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No activity yet — run your first analysis to get started.
          </p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => {
              const { icon: Icon, verb } = META[item.kind];
              return (
                <li key={`${item.kind}-${item.id}`}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 py-2.5 transition-colors hover:text-primary"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.label}</span>
                      <span className="block text-xs text-muted-foreground">{verb}</span>
                    </span>
                    <time className="shrink-0 text-xs text-muted-foreground">
                      {new Date(item.created_at).toLocaleDateString()}
                    </time>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
