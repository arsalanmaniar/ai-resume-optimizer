"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase";

interface DeleteEntityButtonProps {
  table: string;
  id: string;
  /** Where to go after deletion; defaults to refreshing the current route. */
  redirectTo?: string;
  label?: string;
}

/**
 * Reusable delete control for any owned row. RLS guarantees a user can only
 * delete their own records, so no extra ownership check is needed client-side.
 */
export default function DeleteEntityButton({
  table,
  id,
  redirectTo,
  label = "Delete",
}: DeleteEntityButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleDelete = async () => {
    setLoading(true);
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
      setLoading(false);
      return;
    }
    toast.success("Deleted");
    if (redirectTo) router.push(redirectTo);
    else router.refresh();
  };

  return (
    <Button variant="destructive" size="sm" onClick={handleDelete} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <Trash2 />}
      {label}
    </Button>
  );
}
