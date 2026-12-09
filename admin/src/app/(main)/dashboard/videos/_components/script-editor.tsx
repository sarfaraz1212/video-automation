"use client";

import { useEffect, useState } from "react";

import { cn } from "cn";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Script, ScriptState } from "@/lib/api";
import { approveScriptAction } from "@/server/auth-actions";

type Draft = Pick<Script, "hooks" | "pick" | "paragraphs">;

const clock = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** The script of one video. While the pipeline waits for you it is editable; afterwards it is just there to read. */
export function ScriptEditor({
  runId,
  editable,
  onApproved,
  video,
}: {
  readonly runId: string;
  readonly editable: boolean;
  readonly onApproved: () => void;
  /** key of a shorter version; leave out for the main script */
  readonly video?: string;
}) {
  const [state, setState] = useState<ScriptState | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [approved, setApproved] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch(
          `/api/videos/${encodeURIComponent(runId)}/script${video ? `?video=${encodeURIComponent(video)}` : ""}`,
          { cache: "no-store" },
        );
        if (!res.ok) throw new Error(String(res.status));
        const got = (await res.json()) as ScriptState;
        if (!alive) return;
        setState(got);
        setDraft({ hooks: got.script.hooks, pick: got.script.pick, paragraphs: got.script.paragraphs });
      } catch {
        if (alive) setError("Could not load the script.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [runId, video]);

  if (!state || !draft) {
    return (
      <p className="text-muted-foreground flex items-center gap-2 py-2 text-sm">
        {error || (
          <>
            <Loader2 className="size-3.5 animate-spin" /> Loading the script…
          </>
        )}
      </p>
    );
  }

  const canEdit = editable && !approved;
  const words = countWords(`${draft.hooks[draft.pick]?.text ?? ""} ${draft.paragraphs.join(" ")}`);
  const target = state.target_words;
  const fit = !target
    ? ""
    : words < target * 0.8
      ? " · a bit short"
      : words > target * 1.2
        ? " · a bit long"
        : " · about right";

  const setHook = (i: number, text: string) =>
    setDraft((d) => d && { ...d, hooks: d.hooks.map((h, j) => (j === i ? { ...h, text } : h)) });
  const setParagraph = (i: number, text: string) =>
    setDraft((d) => d && { ...d, paragraphs: d.paragraphs.map((p, j) => (j === i ? text : p)) });

  const approve = async () => {
    setError("");
    setBusy(true);
    try {
      await approveScriptAction(runId, draft, video);
      setApproved(true);
      onApproved();
    } catch {
      setError("Could not approve. Check that no hook or paragraph is empty.");
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-2">
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Opening hook</h3>
        <p className="text-muted-foreground text-xs">
          {canEdit ? "Pick the line that opens the film. You can change any of them." : "The hook that was chosen."}
        </p>
        <div className="flex flex-col gap-2">
          {draft.hooks.map((hook, i) => {
            const chosen = draft.pick === i;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: the three hooks are a fixed list, edited by position
              <div key={i} className={cn("rounded-lg border p-3", chosen && "border-primary bg-primary/5")}>
                <label className="mb-2 flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name={`hook-${runId}`}
                    checked={chosen}
                    disabled={!canEdit}
                    onChange={() => setDraft((d) => d && { ...d, pick: i })}
                    className="accent-primary"
                  />
                  {hook.kind}
                </label>
                <Textarea
                  value={hook.text}
                  readOnly={!canEdit}
                  onChange={(e) => setHook(i, e.target.value)}
                  aria-label={`${hook.kind} hook`}
                  className="min-h-0 text-base"
                />
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-sm font-medium">Narration</h3>
          <span className="text-muted-foreground text-xs tabular-nums">
            {words} words
            {state.length_s ? ` · a ${clock(state.length_s)} video reads about ${target}` : ""}
            {fit}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {draft.paragraphs.map((text, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs have no id and are edited in place
            <Textarea
              key={i}
              value={text}
              readOnly={!canEdit}
              onChange={(e) => setParagraph(i, e.target.value)}
              aria-label={`Paragraph ${i + 1}`}
              className="min-h-0 text-base"
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">How it is split</h3>
        <ul className="divide-y rounded-lg border text-sm">
          {state.script.beats.map((beat, i) => (
            <li key={beat.id} className="flex items-baseline gap-3 px-3 py-2">
              <span className="text-muted-foreground w-5 text-xs tabular-nums">{i + 1}</span>
              <span className="flex-1">{beat.shows}</span>
              <span className="text-muted-foreground text-xs tabular-nums">{clock(beat.seconds)}</span>
            </li>
          ))}
        </ul>
      </section>

      {state.script.doubts.length ? (
        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">Still unsure</h3>
          <ul className="text-muted-foreground list-disc pl-5 text-sm">
            {state.script.doubts.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {canEdit ? (
        <div className="flex flex-col gap-2 border-t pt-4">
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <div className="flex items-center gap-3">
            <Button onClick={approve} disabled={busy}>
              {busy ? "Approving…" : "Approve and continue"}
            </Button>
            <span className="text-muted-foreground text-xs">Nothing is made until you approve.</span>
          </div>
        </div>
      ) : null}
      {editable && approved ? (
        <p className="text-muted-foreground border-t pt-4 text-sm">Approved. Carrying on.</p>
      ) : null}
    </div>
  );
}
