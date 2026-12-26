"use client";

import { useCallback, useEffect, useState } from "react";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Question = { n: number; title: string; question: string; recommended: string };
type Round = { n: number; questions: Question[]; done: boolean; answers: Record<string, string> | null };
type Interview = { rounds: Round[]; waiting: boolean; spec: string };

/** The interview after research: Claude asks about the story and the look in rounds; an empty answer or "yes" accepts
 * its recommendation. When it is done, the spec it wrote shows here and every later step follows it. */
export function InterviewCard({ runId, onSent }: { runId: string; onSent?: () => void }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/interview`;
  const [data, setData] = useState<Interview | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [auto, setAuto] = useState(false);
  useEffect(() => setAuto(localStorage.getItem("interview-auto") === "1"), []);
  const toggleAuto = (on: boolean) => {
    setAuto(on);
    localStorage.setItem("interview-auto", on ? "1" : "0");
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      setData(res.ok ? ((await res.json()) as Interview) : null);
    } catch {
      setData(null);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);
  // Claude is writing the next round or the spec: look again until it waits for you or the spec is there
  const thinking = data !== null && data.rounds.length > 0 && !data.waiting && !data.spec;
  useEffect(() => {
    if (!thinking) return;
    const t = setInterval(() => void load(), 10000);
    return () => clearInterval(t);
  }, [thinking, load]);

  const send = async () => {
    setSaving(true);
    try {
      const res = await fetch(api, { method: "POST", body: JSON.stringify({ answers }) });
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
      if (!res.ok) {
        toast.error(typeof body.detail === "string" ? body.detail : "The answers were not saved.");
        return;
      }
      toast.success("Sent. Claude reads them and asks the next round, or writes the spec.");
      setAnswers({});
      await load();
      onSent?.();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSaving(false);
    }
  };

  const asked = data?.rounds.filter((r) => r.questions.length > 0) ?? [];
  const current = data?.waiting ? asked[asked.length - 1] : null;
  const earlier = current ? asked.slice(0, -1) : asked;

  // Auto mode: every round that waits is answered with "accept the recommendation", once per round
  const currentN = current?.n;
  // biome-ignore lint/correctness/useExhaustiveDependencies: send() is meant to run once per waiting round
  useEffect(() => {
    if (auto && currentN !== undefined) void send();
  }, [auto, currentN]);

  if (!data || (data.rounds.length === 0 && !data.spec)) return null;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">Interview</h3>
        <Badge variant={current ? "destructive" : "secondary"}>
          {current ? `round ${current.n} waits for you` : data.spec ? "spec written" : "Claude is thinking"}
        </Badge>
        <div className="text-muted-foreground ml-auto flex items-center gap-2 text-xs">
          <label htmlFor="interview-auto">Auto-answer (accept every recommendation)</label>
          <Switch id="interview-auto" checked={auto} onCheckedChange={toggleAuto} />
        </div>
      </div>
      {earlier.length > 0 && (
        <details className="text-sm">
          <summary className="text-muted-foreground cursor-pointer text-xs">
            Earlier rounds ({earlier.length}) and your answers
          </summary>
          <div className="mt-2 grid gap-2">
            {earlier.map((r) =>
              r.questions.map((q) => (
                <p key={`${r.n}-${q.n}`}>
                  <span className="text-muted-foreground">
                    R{r.n} Q{q.n} {q.title}:{" "}
                  </span>
                  {r.answers?.[String(q.n)] || `yes (${q.recommended})`}
                </p>
              )),
            )}
          </div>
        </details>
      )}
      {current && (
        <>
          <p className="text-muted-foreground text-xs">
            Leave an answer empty (or write yes) to accept the recommendation. Write anything else to change it.
          </p>
          {current.questions.map((q) => (
            <div key={q.n} className="grid gap-1.5 rounded-md border p-3 text-sm">
              <p className="font-medium">
                Q{q.n}. {q.title}
              </p>
              <p className="whitespace-pre-wrap">{q.question}</p>
              <p className="text-muted-foreground">➡ {q.recommended}</p>
              <Textarea
                aria-label={`Answer to question ${q.n}`}
                placeholder="yes"
                value={answers[String(q.n)] ?? ""}
                onChange={(e) => setAnswers((cur) => ({ ...cur, [String(q.n)]: e.target.value }))}
              />
            </div>
          ))}
          <Button className="self-start" disabled={saving} onClick={() => void send()}>
            Send answers
          </Button>
        </>
      )}
      {data.spec && (
        <details className="text-sm">
          <summary className="cursor-pointer text-xs">The spec (docs/SPEC.md): every later step follows it</summary>
          <pre className="bg-muted mt-2 max-h-96 overflow-auto rounded-md p-3 text-xs whitespace-pre-wrap">
            {data.spec}
          </pre>
        </details>
      )}
    </div>
  );
}
