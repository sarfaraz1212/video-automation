"use client";

import { useCallback, useEffect, useState } from "react";

import { cn } from "cn";
import { Check, ChevronDown, Circle, Clock, Loader2, Pause, Square, UserRound, X } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Pipeline, PipelineStep } from "@/lib/api";
import {
  continuePipelineAction,
  killPipelineAction,
  restartPipelineAction,
  startPipelineAction,
} from "@/server/auth-actions";

import { FactsPicker } from "./facts-card";
import { FramesCard } from "./frames-card";
import { InterviewCard } from "./interview-card";
import { ResearchView } from "./research-view";
import { ScriptEditor } from "./script-editor";
import { VoiceCard } from "./voice-card";

const POLL_MS = 1200;

const clock = (total: number) => {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

function StepIcon({ status }: { readonly status: PipelineStep["status"] }) {
  const base = "flex size-5 shrink-0 items-center justify-center rounded-full";
  if (status === "done")
    return (
      <span className={cn(base, "bg-green-600 text-white")}>
        <Check className="size-3" strokeWidth={3} />
      </span>
    );
  if (status === "running")
    return (
      <span className={cn(base, "text-foreground")}>
        <Loader2 className="size-4 animate-spin" />
      </span>
    );
  if (status === "waiting")
    return (
      <span className={cn(base, "bg-primary text-primary-foreground")}>
        <UserRound className="size-3" />
      </span>
    );
  if (status === "paused")
    return (
      <span className={cn(base, "bg-amber-500 text-white")}>
        <Clock className="size-3" strokeWidth={3} />
      </span>
    );
  if (status === "interrupted")
    return (
      <span className={cn(base, "bg-amber-500 text-white")}>
        <Pause className="size-3 fill-current" />
      </span>
    );
  if (status === "failed")
    return (
      <span className={cn(base, "bg-destructive text-white")}>
        <X className="size-3" strokeWidth={3} />
      </span>
    );
  if (status === "killed")
    return (
      <span className={cn(base, "bg-muted-foreground text-background")}>
        <Square className="size-2.5 fill-current" />
      </span>
    );
  return <Circle className="text-muted-foreground/40 size-4 shrink-0" />;
}

const left = (s: number) =>
  s < 90 ? "under a minute" : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`;

function headline(p: Pipeline, waitLeft: number): { title: string; sub: string } {
  const total = p.steps.length;
  // between two steps nothing is "running" for a moment: then the next waiting step is the current one
  const current =
    p.steps.find((s) => ["running", "waiting", "paused", "interrupted", "failed", "killed"].includes(s.status)) ??
    p.steps.find((s) => s.status === "pending");
  const time = clock(p.elapsed_s);
  switch (p.status) {
    case "running":
      if (current?.status === "waiting") return { title: "Waiting for you", sub: `${current.label} · ${time}` };
      if (current?.status === "paused")
        return {
          title: "Paused: usage window used up",
          sub: `${current.label} carries on by itself in ${clock(waitLeft)}`,
        };
      return {
        title: "Making your video",
        sub: `Step ${current?.n ?? 1} of ${total} · ${current?.label ?? "Starting"} · ${time}`,
      };
    case "interrupted": {
      const saved = p.steps.filter((s) => s.status === "done").length;
      return {
        title: "Interrupted",
        sub: `${saved} of ${total} steps are saved · ${current?.label ?? "a step"} was running`,
      };
    }
    case "done":
      return { title: "Finished", sub: `All ${total} steps done in ${time}` };
    case "failed":
      return { title: `Failed at ${current?.label ?? "a step"}`, sub: current?.note || `After ${time}` };
    case "killed":
      return { title: "Stopped", sub: `You stopped it at ${current?.label ?? "a step"} after ${time}` };
    case "queued":
      return {
        title: "Queued",
        sub: "One video runs at a time: this one starts by itself when the one running now is done.",
      };
    default:
      // a run that stopped to wait for the user (facts to pick, the ElevenLabs take) has started
      if (current?.status === "waiting") return { title: "Waiting for you", sub: current.note || current.label };
      return { title: "Not started", sub: "Nothing has run for this video yet." };
  }
}

export function PipelinePanel({
  runId,
  onStatus,
}: {
  readonly runId: string;
  readonly onStatus?: (status: Pipeline["status"]) => void;
}) {
  const [data, setData] = useState<Pipeline | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(""); // an action's error: kept until the next action, the polls do not clear it
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/videos/${encodeURIComponent(runId)}/pipeline`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData((await res.json()) as Pipeline);
      setFetchedAt(Date.now());
      setError("");
    } catch {
      setError("Can't reach the API right now. Trying again…");
    }
  }, [runId]);

  useEffect(() => {
    void load();
  }, [load]);

  const running = data?.status === "running";
  const status = data?.status;

  useEffect(() => {
    if (status) onStatus?.(status);
  }, [status, onStatus]);

  useEffect(() => {
    if (!running && !error) return;
    const poll = setInterval(() => void load(), POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [running, error, load]);

  if (!data) {
    return (
      <Card>
        <CardContent className="text-muted-foreground flex items-center gap-2 text-sm">
          {error ? (
            error
          ) : (
            <>
              <Loader2 className="size-4 animate-spin" /> Loading the pipeline…
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  // the server counts the seconds; between polls we add the time since the last answer so the clock keeps moving
  const live = running ? Math.max(0, Math.floor(((now || fetchedAt) - fetchedAt) / 1000)) : 0;
  const shown: Pipeline = { ...data, elapsed_s: data.elapsed_s + live };
  const paused = data.steps.find((s) => s.status === "paused");
  const waitLeft = paused ? Math.max(0, paused.wait_s - live) : 0;
  const { title, sub } = headline(shown, waitLeft);
  const total = data.steps.length;
  const done = data.steps.filter((s) => s.status === "done").length;
  const percent = total ? Math.round(((done + (running ? 0.5 : 0)) / total) * 100) : 0;

  const stop = async () => {
    setBusy(true);
    setFailed("");
    try {
      await killPipelineAction(runId);
    } catch {
      setFailed("Could not stop the pipeline. Is the API running?");
    } finally {
      await load();
      setBusy(false);
    }
  };
  const carryOn = async () => {
    setBusy(true);
    setFailed("");
    try {
      await continuePipelineAction(runId);
    } catch {
      setFailed("Could not continue. Is the API running?");
    } finally {
      await load();
      setBusy(false);
    }
  };
  const begin = async () => {
    setBusy(true);
    setFailed("");
    try {
      await startPipelineAction(runId);
    } catch {
      setFailed("Could not start. Is the API running?");
    } finally {
      await load();
      setBusy(false);
    }
  };

  const startOver = async () => {
    setBusy(true);
    setFailed("");
    const { error: why } = await restartPipelineAction(runId);
    if (why) setFailed(`Could not start over: ${why}`);
    await load();
    setBusy(false);
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg leading-tight font-medium tracking-tight">{title}</h2>
            <p className="text-muted-foreground mt-1 truncate text-sm tabular-nums">{sub}</p>
            <p className="mt-1 text-sm">{data.summary}</p>
          </div>
          {running ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive hover:text-destructive shrink-0" disabled={busy}>
                  <Square className="size-3.5 fill-current" />
                  Stop
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Stop making this video?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The pipeline stops right now, in the middle of its current step. You can make the video again after.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep going</AlertDialogCancel>
                  <AlertDialogAction onClick={stop}>Stop the pipeline</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
          {data.can_continue ? (
            <div className="flex shrink-0 gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" disabled={busy || !data.connected}>
                    Start over
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Start this video over?</AlertDialogTitle>
                    <AlertDialogDescription>
                      It starts again from the first step, research. Nothing is deleted: the old research, script and
                      scenes are moved to the runs/_old folder.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep it</AlertDialogCancel>
                    <AlertDialogAction onClick={startOver}>Start over</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button onClick={carryOn} disabled={busy || !data.connected}>
                Continue from {data.resume_from}
              </Button>
            </div>
          ) : null}
          {!data.can_continue &&
          !data.steps.some((s) => s.status === "waiting") &&
          (status === "ok" || status === "failed" || status === "killed" || status === "interrupted") ? (
            <Button onClick={begin} disabled={busy || !data.connected} className="shrink-0">
              Make video
            </Button>
          ) : null}
        </div>

        {total ? <Progress value={percent} className="h-1.5" /> : null}
        {data.eta_s ? (
          <p className="text-muted-foreground text-xs">
            About {left(Math.max(60, data.eta_s - live))} left for the whole video
          </p>
        ) : null}

        {failed || error ? <p className="text-destructive text-sm">{failed || error}</p> : null}
        {!data.connected ? <p className="text-muted-foreground text-sm">The pipeline is not connected yet.</p> : null}

        <ol className="divide-y">
          {data.steps.map((step) => {
            const auto = ["running", "waiting", "paused", "interrupted", "failed", "killed"].includes(step.status);
            const shown = step.status === "waiting" || step.status === "done";
            const hasScript = step.key === "approval" && shown;
            const hasCuts = step.key === "cuts_approval" && shown;
            const hasResearch = step.key === "research" && step.status === "done";
            // the interview waits for fact picks, then for answers to each round; done, it shows the spec
            const hasFacts = step.key === "interview" && step.status !== "pending";
            const hasFrames = step.key === "scenes" && step.status !== "pending";
            const hasVoice = step.key === "voice" && step.status !== "pending";
            const expanded = open[step.n] ?? auto;
            const canOpen =
              step.items.length > 0 ||
              step.status === "running" ||
              hasScript ||
              hasCuts ||
              hasResearch ||
              hasFacts ||
              hasFrames ||
              hasVoice;
            return (
              <li key={step.n}>
                <button
                  type="button"
                  disabled={!canOpen}
                  onClick={() => setOpen((cur) => ({ ...cur, [step.n]: !expanded }))}
                  className="flex w-full items-center gap-3 py-3 text-left disabled:cursor-default"
                >
                  <StepIcon status={step.status} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm",
                        step.status === "pending" ? "text-muted-foreground" : "font-medium",
                      )}
                    >
                      {step.label}
                    </span>
                    {step.status === "running" || step.status === "pending" || step.status === "paused" ? (
                      <span className="text-muted-foreground block truncate text-xs">{step.blurb}</span>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {step.status === "paused" ? `continues in ${clock(waitLeft)}` : step.note}
                    {step.seconds != null && step.status === "done" ? ` · ${step.seconds}s` : ""}
                    {step.status === "running" && step.eta_s
                      ? ` · about ${left(Math.max(60, step.eta_s - live))} left`
                      : ""}
                    {step.status === "pending" && step.eta_s ? ` · usually ${left(step.eta_s)}` : ""}
                  </span>
                  <span className="flex w-28 shrink-0 items-center gap-2">
                    <Progress value={step.progress ?? 0} className="h-1.5" />
                    <span
                      className="text-muted-foreground w-9 text-right text-xs tabular-nums"
                      title={step.progress == null ? "Nothing to count yet: no made-up percent" : undefined}
                    >
                      {step.progress == null ? "–" : `${step.progress}%`}
                    </span>
                  </span>
                  {canOpen ? (
                    <ChevronDown
                      className={cn(
                        "text-muted-foreground size-4 shrink-0 transition-transform",
                        expanded && "rotate-180",
                      )}
                    />
                  ) : (
                    <span className="size-4 shrink-0" />
                  )}
                </button>
                {expanded && hasScript ? (
                  <div className="mb-3 ml-8 border-l pl-4">
                    <ScriptEditor runId={runId} editable={step.status === "waiting"} onApproved={() => void load()} />
                  </div>
                ) : null}
                {expanded && hasCuts ? (
                  <div className="mb-3 ml-8 flex flex-col gap-6 border-l pl-4">
                    {data.videos
                      .filter((v) => v.role === "cut")
                      .map((v) => (
                        <div key={v.key} className="flex flex-col gap-1">
                          <h3 className="pt-2 text-sm font-medium">
                            {clock(v.length_s)}{" "}
                            <span className="text-muted-foreground font-normal">· {v.platforms.join(", ")}</span>
                          </h3>
                          <ScriptEditor
                            runId={runId}
                            video={v.key}
                            editable={step.status === "waiting"}
                            onApproved={() => void load()}
                          />
                        </div>
                      ))}
                  </div>
                ) : null}
                {expanded && hasResearch ? (
                  <div className="mb-3 ml-8 flex flex-col gap-4 border-l pl-4">
                    <FactsPicker runId={runId} />
                    <ResearchView runId={runId} />
                  </div>
                ) : null}
                {expanded && hasFacts ? (
                  <div className="mb-3 ml-8 flex flex-col gap-4 border-l pl-4">
                    <FactsPicker runId={runId} onPicked={() => void load()} />
                    <InterviewCard runId={runId} onSent={() => void load()} />
                  </div>
                ) : null}
                {expanded && hasVoice ? (
                  <div className="mb-3 ml-8 border-l pl-4">
                    <VoiceCard runId={runId} />
                  </div>
                ) : null}
                {expanded && hasFrames ? (
                  <div className="mb-3 ml-8 flex flex-col gap-4 border-l pl-4">
                    <FramesCard runId={runId} onSent={() => void load()} />
                  </div>
                ) : null}
                {expanded && !hasScript && !hasCuts && !hasResearch && !hasFacts && !hasVoice ? (
                  <ul className="mb-3 ml-8 flex flex-col gap-1.5 border-l pl-4">
                    {step.items.map((item) => (
                      <li key={item.label} className="flex items-baseline gap-2 text-sm">
                        {item.status === "failed" ? (
                          <X className="text-destructive size-3.5 shrink-0 translate-y-0.5" />
                        ) : item.status === "running" ? (
                          <Loader2 className="size-3.5 shrink-0 translate-y-0.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5 shrink-0 translate-y-0.5 text-green-600" />
                        )}
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                            {item.label}
                          </a>
                        ) : (
                          <span>{item.label}</span>
                        )}
                        {item.note ? <span className="text-muted-foreground text-xs">{item.note}</span> : null}
                      </li>
                    ))}
                    {step.status === "running" && !step.items.some((item) => item.status === "running") ? (
                      <li className="text-muted-foreground flex items-center gap-2 text-sm">
                        <Loader2 className="size-3.5 animate-spin" /> Working…
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
