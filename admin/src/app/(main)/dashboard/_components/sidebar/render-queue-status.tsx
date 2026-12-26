"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { RenderJob, RenderQueue } from "@/lib/api";

const WORKSPACE_LABEL = { sikh: "Sikh", book: "Book", space: "Space", satisfying: "Satisfying" } as const;

/** "…/pipeline/runs/<run>/video" is run <run>; anything else shows its last folder name. */
const filmName = (film: string) =>
  film.match(/runs[\\/]([^\\/]+)/)?.[1] ?? film.split(/[\\/]/).filter(Boolean).pop() ?? film;

/** What the Render queue holds, read from the backend every few seconds: it is right after a refresh, a second tab or a restart. */
export function RenderQueueStatus() {
  const [queue, setQueue] = useState<RenderQueue | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/render-queue", { cache: "no-store" });
      setQueue(res.ok ? ((await res.json()) as RenderQueue) : null);
    } catch {
      setQueue(null);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  const cancel = async (job: RenderJob) => {
    if (job.status === "running" && !window.confirm("Stop the render that is running now?")) return;
    await fetch(`/api/render-queue/${job.id}/cancel`, { method: "POST" });
    void load();
  };

  if (!queue || (!queue.running && queue.queued.length === 0)) return null;
  const rows: RenderJob[] = [...(queue.running ? [queue.running] : []), ...queue.queued];
  return (
    <section
      className="flex flex-col gap-1.5 px-2 text-xs group-data-[collapsible=icon]:hidden"
      aria-label="Render queue"
    >
      <div className="text-muted-foreground font-medium">Render queue</div>
      {rows.map((job) => (
        <div key={job.id} className="flex items-center justify-between gap-2 rounded-md border px-2 py-1.5">
          <div className="min-w-0">
            <div className="truncate font-medium" title={job.film}>
              {filmName(job.film)}{" "}
              <span className="text-muted-foreground font-normal">· {WORKSPACE_LABEL[job.workspace]}</span>
            </div>
            <div className="text-muted-foreground">
              {job.status === "running" ? "Rendering now" : `${job.message ?? "Queued"} (#${job.position})`}
            </div>
          </div>
          <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => cancel(job)}>
            Cancel
          </Button>
        </div>
      ))}
    </section>
  );
}
