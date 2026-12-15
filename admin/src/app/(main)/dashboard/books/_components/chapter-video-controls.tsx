"use client";

import { useEffect, useTransition } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { approveScript, confirmStale, retryChapterStage } from "@/server/book-actions";

/** Keeps the page current while the pipeline runs: the status comes from the backend, so a refresh or a workspace switch shows the same. */
export function Refresher({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}

export function ChapterVideoControls({
  runId,
  state,
  failedStage,
}: {
  runId: string;
  state: string;
  failedStage: string | null;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error ?? "Failed.");
      router.refresh();
    });
  return (
    <div className="flex flex-wrap gap-2">
      {state === "waiting" && (
        <>
          <Button disabled={pending} onClick={() => run(() => approveScript(runId, true))}>
            Approve the script
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => run(() => approveScript(runId, false))}>
            Reject
          </Button>
        </>
      )}
      {state === "stale" && (
        <Button disabled={pending} onClick={() => run(() => confirmStale(runId))}>
          Redo the stale stages
        </Button>
      )}
      {state === "failed" && failedStage && (
        <Button disabled={pending} onClick={() => run(() => retryChapterStage(runId, failedStage))}>
          Retry {failedStage}
        </Button>
      )}
    </div>
  );
}

export function RetryStage({ runId, stage }: { runId: string; stage: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await retryChapterStage(runId, stage);
          if (!res.ok) toast.error(res.error);
          router.refresh();
        })
      }
    >
      Retry
    </Button>
  );
}
