"use client";

import { useCallback, useEffect, useState } from "react";

import { Check, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Side = "video" | "source";
type Conflict = {
  id: string;
  video: string;
  source: string;
  source_n: number | null;
  source_title: string;
  pick: Side | null;
};
type Facts = { conflicts: Conflict[]; left: number };

/** Facts where the user's video and a written source disagree: tick the one to keep; the script waits until all are picked. */
export function FactsCard({ runId }: { runId: string }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/facts`;
  const [data, setData] = useState<Facts | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      setData(res.ok ? ((await res.json()) as Facts) : null);
    } catch {
      setData(null);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);
  // research may still be running: look again until every fact is picked
  const done = data !== null && data.conflicts.length > 0 && data.left === 0;
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => void load(), 10000);
    return () => clearInterval(t);
  }, [done, load]);

  const pick = async (id: string, side: Side) => {
    setSaving(true);
    try {
      const res = await fetch(api, { method: "POST", body: JSON.stringify({ picks: { [id]: side } }) });
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown; left?: number; started?: boolean };
      if (!res.ok) {
        toast.error(typeof body.detail === "string" ? body.detail : "The pick was not saved.");
        return;
      }
      if (body.started) toast.success("Every fact is picked. The script is being written from your picks.");
      await load();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSaving(false);
    }
  };

  if (!data || data.conflicts.length === 0) return null;

  const row = (c: Conflict, side: Side, label: string, text: string) => {
    const chosen = c.pick === side;
    const dropped = c.pick !== null && !chosen;
    return (
      <div className={`flex items-start gap-3 rounded-md border p-3 ${chosen ? "border-primary" : ""}`}>
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs">{label}</p>
          <p className={`text-sm ${dropped ? "text-muted-foreground line-through" : ""}`}>{text}</p>
        </div>
        <Button
          type="button"
          size="icon"
          variant={chosen ? "default" : "outline"}
          aria-label={`Keep: ${text}`}
          aria-pressed={chosen}
          disabled={saving}
          onClick={() => void pick(c.id, side)}
        >
          {dropped ? <X /> : <Check />}
        </Button>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Facts that disagree</CardTitle>
          <Badge variant={data.left ? "destructive" : "secondary"}>
            {data.left ? `${data.left} to pick` : "all picked"}
          </Badge>
        </div>
        <CardDescription>
          Your video and a written source say different things here. Tick the one to keep; the script uses only what you
          tick and is written once every fact is picked.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {data.conflicts.map((c) => (
          <div key={c.id} className="grid gap-2">
            {row(c, "video", "Your video says", c.video)}
            {row(
              c,
              "source",
              c.source_n
                ? `Source ${c.source_n}${c.source_title ? `: ${c.source_title}` : ""} says`
                : "A written source says",
              c.source,
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
