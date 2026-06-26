"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Compass, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import EmptyState from "@/components/EmptyState";
import DeleteEntityButton from "@/components/DeleteEntityButton";
import { createClient } from "@/lib/supabase";
import type { DemandLevel, JobRecommendation } from "@/types";

interface SetRow {
  id: string;
  summary: string | null;
  recommendations: JobRecommendation[];
  created_at: string;
}

const DEMAND_FILTERS: ("All" | DemandLevel)[] = ["All", "High", "Medium", "Low"];

export default function RecommendationsHistory() {
  const [rows, setRows] = useState<SetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [demand, setDemand] = useState<"All" | DemandLevel>("All");
  const supabase = createClient();

  useEffect(() => {
    let active = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (active) setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("job_recommendations")
        .select("id, summary, recommendations, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      setRows((data ?? []) as SetRow[]);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesDemand =
        demand === "All" || row.recommendations.some((r) => r.demand_level === demand);
      const matchesQuery =
        !q ||
        (row.summary ?? "").toLowerCase().includes(q) ||
        row.recommendations.some((r) => r.title.toLowerCase().includes(q));
      return matchesDemand && matchesQuery;
    });
  }, [rows, query, demand]);

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Compass}
        title="No recommendations yet"
        description="Generate your first set of job recommendations using the form above."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search job titles..."
            className="pl-9"
            aria-label="Search recommendations"
          />
        </div>
        <div className="flex gap-1">
          {DEMAND_FILTERS.map((d) => (
            <Button
              key={d}
              type="button"
              size="sm"
              variant={demand === d ? "default" : "outline"}
              onClick={() => setDemand(d)}
            >
              {d}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No recommendations match your filters.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => {
            const top = [...row.recommendations].sort(
              (a, b) => b.match_percentage - a.match_percentage
            )[0];
            return (
              <Card key={row.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {top ? top.title : "Recommendations"}
                      <span className="text-muted-foreground">
                        {" "}
                        +{Math.max(0, row.recommendations.length - 1)} more
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(row.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/recommendations/${row.id}`}>View</Link>
                    </Button>
                    <DeleteEntityButton table="job_recommendations" id={row.id} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
