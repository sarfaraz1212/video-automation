"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Camera, Send, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

type Render = { name: string; url: string; size: number; mtime: number };
type EditRef = { n: number; t: number; scene: string; scene_t: number; shot: string | null; url: string };
type Edit = {
  id: string;
  text: string;
  status: "queued" | "running" | "done" | "failed";
  step: string;
  message: string;
  render: string | null;
  render_url: string | null;
  refs: EditRef[];
};
type Draft = { n: number; t: number; image: string };

const BADGE = { queued: "secondary", running: "secondary", done: "default", failed: "destructive" } as const;
const POLL_MS = 4000;
const MAX_SIDE = 960;

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
const active = (edits: Edit[]) => edits.filter((e) => e.status === "queued" || e.status === "running");

function problem(detail: unknown) {
  return typeof detail === "string" ? detail : "The edit was refused.";
}

/** Plays the run's renders, captures frames into a numbered note, sends the note as an edit and follows it until the new render is ready. */
export function FilmEditor({ runId }: { runId: string }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/edits`;
  const [renders, setRenders] = useState<Render[]>([]);
  const [edits, setEdits] = useState<Edit[]>([]);
  const [current, setCurrent] = useState("");
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [sending, setSending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const running = useRef<string[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      if (!res.ok) return;
      const got = (await res.json()) as { renders: Render[]; edits: Edit[] };
      const finished = got.edits.find((e) => running.current.includes(e.id) && e.status === "done" && e.render);
      running.current = active(got.edits).map((e) => e.id);
      setRenders(got.renders);
      setEdits(got.edits);
      // the new render of an edit that was running replaces the one on the screen; otherwise keep the user's pick
      setCurrent((c) => finished?.render ?? (got.renders.some((r) => r.name === c) ? c : (got.renders[0]?.name ?? "")));
    } catch {
      // the next poll tries again
    } finally {
      setLoaded(true);
    }
  }, [api]);

  const busy = active(edits).length > 0;
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!busy) return;
    const poll = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(poll);
  }, [busy, load]);

  const capture = () => {
    const v = video.current;
    if (!v?.videoWidth) {
      toast.error("Play the film first, then capture a frame.");
      return;
    }
    v.pause();
    const scale = Math.min(1, MAX_SIDE / Math.max(v.videoWidth, v.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(v, 0, 0, canvas.width, canvas.height);
    const n = Math.max(0, ...drafts.map((d) => d.n)) + 1;
    setDrafts([...drafts, { n, t: v.currentTime, image: canvas.toDataURL("image/jpeg", 0.85) }]);
    const at = box.current?.selectionStart ?? text.length;
    const to = box.current?.selectionEnd ?? at;
    setText(`${text.slice(0, at)} [${n}] ${text.slice(to)}`);
  };

  const seek = (t: number) => {
    if (!video.current) return;
    video.current.currentTime = t;
    video.current.pause();
  };

  const send = async () => {
    setSending(true);
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: text.trim(), render: current || null, refs: drafts }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
        toast.error(problem(body.detail));
        return;
      }
      setText("");
      setDrafts([]);
      toast.success("Edit queued. The new render appears here when it is done.");
      await load();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSending(false);
    }
  };

  const src = renders.find((r) => r.name === current)?.url;
  if (!src) {
    return loaded ? (
      <Card>
        <CardHeader>
          <CardTitle>No render yet</CardTitle>
          <CardDescription>The film appears here once the pipeline has rendered it.</CardDescription>
        </CardHeader>
      </Card>
    ) : null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Film</CardTitle>
        <CardDescription>
          Watch it, capture the frames you mean (key c), write what to change, and the scenes are edited and the film
          rendered again.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid items-start gap-6 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
        <div className="grid gap-2">
          <NativeSelect size="sm" value={current} onChange={(e) => setCurrent(e.target.value)} aria-label="Render">
            {renders.map((r) => (
              <NativeSelectOption key={r.name} value={r.name}>
                {r.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {/* biome-ignore lint/a11y/useMediaCaption: a draft film with a voice-over; there is no caption file */}
          <video
            key={src}
            ref={video}
            src={src}
            controls
            playsInline
            className="mx-auto max-h-[80vh] max-w-full rounded-lg bg-black"
            onKeyDown={(e) => {
              if (e.key === "c" && !e.ctrlKey && !e.metaKey && !e.altKey) capture();
            }}
          />
        </div>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Textarea
              ref={box}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What should change? Capture a frame to point at it as [1], [2]…, or write a time like 0:42."
              rows={3}
              maxLength={4000}
            />
            {drafts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {drafts.map((d) => (
                  <div key={d.n} className="relative">
                    <button
                      type="button"
                      onClick={() => seek(d.t)}
                      className="block text-left"
                      title="Go to this moment"
                    >
                      {/* biome-ignore lint/performance/noImgElement: a data: URL captured in the browser */}
                      <img src={d.image} alt={`Frame ${d.n}`} className="h-20 rounded-md border" />
                      <span className="text-muted-foreground text-xs">
                        [{d.n}] {mmss(d.t)}
                      </span>
                    </button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="secondary"
                      className="absolute top-1 right-1"
                      aria-label={`Remove frame ${d.n}`}
                      onClick={() => setDrafts(drafts.filter((x) => x.n !== d.n))}
                    >
                      <X />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={capture} disabled={drafts.length >= 12}>
                <Camera /> Capture frame
              </Button>
              <Button type="button" onClick={() => void send()} disabled={!text.trim() || busy || sending}>
                <Send /> Send edit
              </Button>
            </div>
          </div>
          {edits.length > 0 && (
            <ul className="grid gap-3 border-t pt-4 text-sm">
              {edits.map((e) => (
                <li key={e.id} className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">Edit {e.id}</span>
                    <Badge variant={BADGE[e.status]}>{e.status}</Badge>
                    {(e.status === "queued" || e.status === "running") && (
                      <span className="text-muted-foreground">{e.step}</span>
                    )}
                    {e.status === "done" && e.render && (
                      <Button type="button" size="xs" variant="outline" onClick={() => setCurrent(e.render ?? "")}>
                        Watch
                      </Button>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap">{e.text}</p>
                  {e.message && <p className="text-muted-foreground whitespace-pre-wrap">{e.message}</p>}
                  {e.refs.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {e.refs.map((r) => (
                        <div key={r.n} className="text-muted-foreground text-xs">
                          {/* biome-ignore lint/performance/noImgElement: a frame served by the panel's proxy route */}
                          <img src={r.url} alt={`Frame ${r.n}`} className="h-14 rounded-md border" />[{r.n}] {mmss(r.t)}{" "}
                          · {r.scene}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
