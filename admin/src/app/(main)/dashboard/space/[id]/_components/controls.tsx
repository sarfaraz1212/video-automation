"use client";

import { useEffect, useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SpaceQuestion } from "@/lib/api";
import { approveSpacePlan, confirmSpaceVideo, retrySpaceStage, sendSpaceFeedback } from "@/server/space-actions";

type Action = () => Promise<{ ok: true } | { ok: false; error: string }>;

function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: Action) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error);
      router.refresh();
    });
  return [pending, run] as const;
}

/** Keeps the page current while the pipeline runs. */
export function Refresher({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}

export function SpaceControls({
  runId,
  state,
  failedStage,
}: {
  runId: string;
  state: string;
  failedStage: string | null;
}) {
  const [pending, run] = useAction();
  return (
    <div className="flex flex-wrap gap-2">
      {(state === "stale" || state === "idle") && (
        <Button disabled={pending} onClick={() => run(() => confirmSpaceVideo(runId))}>
          {state === "stale" ? "Redo the stale stages" : "Continue"}
        </Button>
      )}
      {state === "failed" && failedStage && (
        <Button disabled={pending} onClick={() => run(() => retrySpaceStage(runId, failedStage))}>
          Retry {failedStage}
        </Button>
      )}
    </div>
  );
}

export function RetryStage({ runId, stage }: { runId: string; stage: string }) {
  const [pending, run] = useAction();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => retrySpaceStage(runId, stage))}>
      Retry
    </Button>
  );
}

/** The one pause: answer the open questions or write a note, or approve once none is open. After a failure, a note alone. */
export function Gate({ runId, open, canApprove }: { runId: string; open: SpaceQuestion[]; canApprove: boolean }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [pending, run] = useAction();
  const answer = (id: string, value: string) => setAnswers((a) => ({ ...a, [id]: value }));
  const nothing = !note.trim() && !Object.values(answers).some((a) => a.trim());

  return (
    <div className="flex flex-col gap-5">
      {open.map((q) => (
        <fieldset key={q.id} className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{q.question}</legend>
          {q.why ? <p className="text-muted-foreground text-sm">{q.why}</p> : null}
          <div className="flex flex-wrap gap-2">
            {(q.options ?? []).map((o) => (
              <Button
                key={o}
                size="sm"
                variant={answers[q.id] === o ? "default" : "outline"}
                aria-pressed={answers[q.id] === o}
                onClick={() => answer(q.id, o)}
              >
                {o}
                {q.recommended === o ? " (recommended)" : ""}
              </Button>
            ))}
          </div>
          <Input
            aria-label={`Your own answer: ${q.question}`}
            placeholder="Or write your own answer"
            value={(q.options ?? []).includes(answers[q.id] ?? "") ? "" : (answers[q.id] ?? "")}
            onChange={(e) => answer(q.id, e.target.value)}
          />
        </fieldset>
      ))}
      <div className="flex flex-col gap-2">
        <Label htmlFor="note">Note for the plan</Label>
        <Textarea id="note" maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          disabled={pending || nothing}
          onClick={() => run(() => sendSpaceFeedback(runId, answers, note))}
        >
          Send answers
        </Button>
        {canApprove ? (
          <>
            <Button disabled={pending || open.length > 0} onClick={() => run(() => approveSpacePlan(runId))}>
              Approve
            </Button>
            {open.length > 0 ? (
              <span className="text-muted-foreground text-sm">
                Approve opens when no question is open: {open.length} left.
              </span>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
