import Link from "next/link";
import { Compass, Map as MapIcon, MessagesSquare, Sparkles, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ACTIONS = [
  { href: "/", label: "Analyze Resume", icon: Sparkles },
  { href: "/match", label: "Match a Job", icon: Target },
  { href: "/interview", label: "Interview Prep", icon: MessagesSquare },
  { href: "/recommendations", label: "Find Jobs", icon: Compass },
  { href: "/roadmap", label: "Skill Roadmap", icon: MapIcon },
] as const;

export default function QuickActions() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Quick actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ACTIONS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2 rounded-lg border p-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Icon className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
