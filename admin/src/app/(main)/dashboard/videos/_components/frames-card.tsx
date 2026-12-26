"use client";

import { useCallback, useEffect, useState } from "react";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Frame = {
  id: string;
  scene: string;
  shot: string;
  file: string;
  t: number | null;
  shows: string;
  suspects?: string[];
  suggest?: string;
};
type Frames = { frames: Frame[]; approved: boolean; feedback: Record<string, string>; done: string[] };

/** One still of every shot, before the render. Write what is wrong under any frame and send it: the scene writers redraw
 * only those scenes and the frames come back for another look. Approve starts the render. */
export function FramesCard({ runId, onSent }: { runId: string; onSent?: () => void }) {
  const base = `/api/videos/${encodeURIComponent(runId)}/frames`;
  const [data, setData] = useState<Frames | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [auto, setAuto] = useState<string[]>([]); // frames whose note is still the untouched suggestion

  const load = useCallback(async () => {
    try {
      const res = await fetch(base, { cache: "no-store" });
      setData(res.ok ? ((await res.json()) as Frames) : null);
    } catch {
      setData(null);
    }
  }, [base]);
  useEffect(() => {
    void load();
  }, [load]);

  // autofill: a frame the vision model suspects gets its suggestion in the note box (edit or clear it); a frame with none stays empty
  useEffect(() => {
    if (!data) return;
    setNotes((cur) => {
      const next = { ...cur };
      for (const f of data.frames) {
        if (f.suggest && !(f.id in next) && !data.done.includes(f.id) && !data.feedback[f.id]) {
          next[f.id] = f.suggest;
          setAuto((a) => [...a, f.id]);
        }
      }
      return next;
    });
  }, [data]);

  const send = async (approve: boolean) => {
    setSaving(true);
    try {
      const res = await fetch(base, {
        method: "POST",
        body: JSON.stringify({
          feedback: approve ? Object.fromEntries(Object.entries(notes).filter(([k]) => !auto.includes(k))) : notes,
          approve,
        }),
      });
      if (!res.ok) {
        toast.error("Not sent.");
        return;
      }
      toast.success(
        approve ? "Approved: the film renders now." : "Sent: those scenes are redrawn, the frames come back here.",
      );
      setNotes({});
      await load();
      onSent?.();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSaving(false);
    }
  };

  const redrawing = (id: string) => !!data?.feedback[id] && !data.done.includes(id);
  const busy = !!data && data.frames.some((f) => redrawing(f.id));
  // while notes are being redrawn, look again every few seconds so the new frames appear by themselves
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, [busy, load]);

  if (!data || data.frames.length === 0) return null;
  const written = Object.values(notes).filter((v) => v.trim()).length;
  const typed = Object.entries(notes).filter(([k, v]) => v.trim() && !auto.includes(k)).length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">Frames before the render</h3>
        <Badge variant={data.approved ? "secondary" : "destructive"}>
          {data.approved ? "approved" : "waits for you"}
        </Badge>
        {busy ? (
          <Badge variant="outline" className="animate-pulse">
            redrawing {data.frames.filter((f) => redrawing(f.id)).length} frame(s) from your notes…
          </Badge>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {data.frames.map((f) => (
          <div key={f.id} className="grid content-start gap-1.5 text-xs">
            {/* biome-ignore lint/performance/noImgElement: a local still served by the API */}
            <img
              src={`${base}/${encodeURIComponent(f.file)}`}
              alt={f.shows || f.id}
              className="w-full rounded-md border"
              loading="lazy"
            />
            <p className="font-medium">
              {f.id}
              {redrawing(f.id) ? " (redrawing…)" : data.done.includes(f.id) ? " (redrawn)" : ""}
            </p>
            <p className="text-muted-foreground line-clamp-2">{f.shows}</p>
            {f.suspects && f.suspects.length > 0 ? (
              <p className="text-amber-600">The vision model suspects: {f.suspects.join(", ")}</p>
            ) : null}
            <Textarea
              aria-label={`Note on ${f.id}`}
              placeholder="what is wrong?"
              value={notes[f.id] ?? ""}
              onChange={(e) => {
                setAuto((a) => a.filter((x) => x !== f.id));
                setNotes((cur) => ({ ...cur, [f.id]: e.target.value }));
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={saving || busy || written === 0} onClick={() => void send(false)}>
          Send {written || ""} note{written === 1 ? "" : "s"} and redraw
        </Button>
        <Button disabled={saving || busy || data.approved} onClick={() => void send(true)}>
          {busy ? "Wait: frames are being redrawn" : "Approve and render"}
          {!busy && typed ? ` (sends your ${typed} note${typed === 1 ? "" : "s"} first)` : ""}
        </Button>
      </div>
    </div>
  );
}
