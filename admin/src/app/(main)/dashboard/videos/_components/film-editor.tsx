"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Camera, Copy, Images, Mic, MicOff, RotateCcw, Send, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { AssetGroup } from "@/lib/api";

import { AssetPicker } from "./asset-picker";

type Render = { name: string; url: string; size: number; mtime: number };
type EditRef = {
  n: number;
  t: number;
  scene: string;
  scene_t: number;
  shot: string | null;
  url: string;
  note?: string;
};
type Edit = {
  id: string;
  text: string;
  status: "queued" | "running" | "waiting" | "done" | "failed";
  step: string;
  message: string;
  render: string | null;
  render_url: string | null;
  refs: EditRef[];
  items?: { text: string; done: boolean | null; why: string }[];
  voice?: { lines: { id: string; text: string }[]; text: string };
};
type Draft = { n: number; t: number; image: string; note: string };
// the Web Speech API is not in TypeScript's DOM types
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const BADGE = {
  queued: "secondary",
  running: "secondary",
  waiting: "outline",
  done: "default",
  failed: "destructive",
} as const;
const POLL_MS = 4000;
const MAX_SIDE = 960;

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
const active = (edits: Edit[]) => edits.filter((e) => e.status === "queued" || e.status === "running");

function problem(detail: unknown) {
  return typeof detail === "string" ? detail : "The edit was refused.";
}

/** An edit of a film with a recorded voice that needs new words: the lines to make in ElevenLabs, and the upload of that take. */
function WaitingVoice({ api, edit, onSent }: { api: string; edit: Edit; onSent: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  if (!edit.voice) return null;
  const text = edit.voice.text;

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    toast.success("Copied. Paste it into ElevenLabs as one take.");
  };

  const upload = async (f: File) => {
    setSending(true);
    try {
      const res = await fetch(`${api}/${edit.id}/voice`, {
        method: "POST",
        headers: { "content-type": "audio/mpeg" },
        body: f,
      });
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
      if (!res.ok) {
        toast.error(typeof body.detail === "string" ? body.detail : "The take was refused.");
        return;
      }
      toast.success("Take uploaded. The edit goes on: the lines are cut, the scenes fitted and the film rendered.");
      onSent();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSending(false);
      if (file.current) file.current.value = "";
    }
  };

  return (
    <div className="grid gap-2 rounded-md border p-3">
      <ol className="grid gap-1">
        {edit.voice.lines.map((l) => (
          <li key={l.id} className="grid gap-0.5 sm:grid-cols-[7rem_1fr]">
            <span className="text-muted-foreground font-mono text-xs">{l.id}</span>
            <span>{l.text}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => void copy()}>
          <Copy /> Copy text for ElevenLabs
        </Button>
        <Button type="button" size="sm" onClick={() => file.current?.click()} disabled={sending}>
          <Upload /> {sending ? "Uploading…" : "Upload the take (MP3)"}
        </Button>
        <input
          ref={file}
          type="file"
          accept="audio/mpeg,.mp3"
          className="hidden"
          aria-label={`ElevenLabs take for edit ${edit.id}`}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </div>
    </div>
  );
}

/** Plays the run's renders, captures frames into a numbered note, sends the note as an edit and follows it until the new render is ready. */
export function FilmEditor({ runId, groups }: { runId: string; groups: AssetGroup[] }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/edits`;
  const [renders, setRenders] = useState<Render[]>([]);
  const [edits, setEdits] = useState<Edit[]>([]);
  const [current, setCurrent] = useState("");
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const running = useRef<string[]>([]);
  const listener = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  // what was said and not yet accepted, shown as shadow text after the note; Tab puts it in, Esc drops it
  const [heard, setHeard] = useState("");
  const said = useRef({ carry: "", session: "", taken: 0 });
  const showHeard = () => {
    const s = said.current;
    setHeard(`${s.carry} ${s.session.slice(s.taken)}`.replace(/\s+/g, " ").trim());
  };
  const dropHeard = () => {
    said.current = { carry: "", session: said.current.session, taken: said.current.session.length };
    setHeard("");
  };
  const acceptHeard = () => {
    setText((t) => `${t}${t && !/\s$/.test(t) ? " " : ""}${heard}`.slice(0, 4000));
    dropHeard();
  };

  useEffect(() => () => listener.current?.stop(), []);

  // shortcut: the browser's speech recognition (Chrome/Edge send the audio to their cloud); upgrade to the local Whisper if that matters
  const dictate = () => {
    if (listener.current) {
      listener.current.stop();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Make = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Make) {
      toast.error("This browser has no voice input. Use Chrome or Edge.");
      return;
    }
    const r = new Make();
    r.lang = "en-IN";
    r.continuous = true;
    r.interimResults = true;
    said.current = { carry: heard, session: "", taken: 0 };
    r.onresult = (e) => {
      // the whole session so far, words still being recognised included; what Tab already took is cut off by `taken`
      said.current.session = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join("");
      showHeard();
    };
    r.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") toast.error(`Voice input stopped: ${e.error}`);
    };
    r.onend = () => {
      listener.current = null;
      setListening(false);
    };
    listener.current = r;
    r.start();
    setListening(true);
    box.current?.focus(); // Tab is read in the note box
  };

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
    setDrafts([...drafts, { n, t: v.currentTime, image: canvas.toDataURL("image/jpeg", 0.85), note: "" }]);
    const at = box.current?.selectionStart ?? text.length;
    const to = box.current?.selectionEnd ?? at;
    setText(`${text.slice(0, at)} [${n}] ${text.slice(to)}`);
  };

  // a click in the library puts the drawing at the cursor of the note; the same one may be added for several frames
  const addAsset = (token: string) => {
    const at = box.current?.selectionStart ?? text.length;
    const to = box.current?.selectionEnd ?? at;
    setText(`${text.slice(0, at)} ${token} ${text.slice(to)}`.slice(0, 4000));
  };

  const seek = (t: number) => {
    if (!video.current) return;
    video.current.currentTime = t;
    video.current.pause();
  };

  const send = async () => {
    listener.current?.stop();
    dropHeard(); // only accepted words are sent
    setSending(true);
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          render: current || null,
          refs: drafts.map(({ note, ...d }) => (note.trim() ? { ...d, note: note.trim() } : d)),
        }),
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

  const rerun = async (id: string) => {
    setSending(true);
    try {
      const res = await fetch(`${api}/${id}/rerun`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
        toast.error(problem(body.detail));
        return;
      }
      toast.success("Edit queued again.");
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
            <div className="grid">
              {/* the note again, invisible, so the shadow text starts where the note ends; the box above it grows with it */}
              <div
                aria-hidden
                className="pointer-events-none overflow-hidden rounded-lg border border-transparent px-2.5 py-2 text-base break-words whitespace-pre-wrap [grid-area:1/1] md:text-sm"
              >
                <span className="invisible">{text}</span>
                {heard && (
                  <span className="text-muted-foreground/70">
                    {text && !/\s$/.test(text) ? " " : ""}
                    {heard}
                  </span>
                )}
              </div>
              <Textarea
                ref={box}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (!heard || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
                  if (e.key === "Tab") {
                    e.preventDefault();
                    acceptHeard();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    dropHeard();
                  }
                }}
                placeholder={
                  heard
                    ? ""
                    : "What should change? Capture a frame to point at it as [1], [2]…, or write a time like 0:42."
                }
                rows={3}
                maxLength={4000}
                className="[grid-area:1/1]"
              />
            </div>
            {heard && (
              <p className="text-muted-foreground text-xs">
                <kbd>Tab</kbd> to put the spoken words in the note, <kbd>Esc</kbd> to drop them
              </p>
            )}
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
                    <input
                      type="text"
                      value={d.note}
                      maxLength={1000}
                      placeholder="A note for this frame"
                      aria-label={`Note for frame ${d.n}`}
                      onChange={(e) => setDrafts(drafts.map((x) => (x.n === d.n ? { ...x, note: e.target.value } : x)))}
                      className="mt-1 block w-40 rounded-md border bg-transparent px-2 py-1 text-xs"
                    />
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
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={capture}>
                <Camera /> Capture frame
              </Button>
              {groups.length > 0 && (
                <Button type="button" variant="outline" onClick={() => setPicking(!picking)} aria-expanded={picking}>
                  <Images /> {picking ? "Close library" : "Library"}
                </Button>
              )}
              <Button
                type="button"
                variant={listening ? "destructive" : "outline"}
                onClick={dictate}
                aria-pressed={listening}
              >
                {listening ? <MicOff /> : <Mic />} {listening ? "Stop voice" : "Voice"}
              </Button>
              <Button type="button" onClick={() => void send()} disabled={!text.trim() || busy || sending}>
                <Send /> Send edit
              </Button>
            </div>
            {picking && <AssetPicker groups={groups} text={text} onAdd={addAsset} />}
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
                    {e.status === "failed" && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => void rerun(e.id)}
                        disabled={busy || sending}
                      >
                        <RotateCcw /> Re-run
                      </Button>
                    )}
                  </div>
                  {e.items?.length ? (
                    <ul className="grid gap-1.5">
                      {e.items.map((item) => (
                        <li key={item.text} className="flex items-start gap-2">
                          <Checkbox
                            checked={item.done === true}
                            tabIndex={-1}
                            className="pointer-events-none mt-0.5"
                            aria-label={item.done ? "Done" : "Not done"}
                          />
                          <span className={item.done ? "" : "text-muted-foreground"}>
                            {item.text}
                            {item.done === false && item.why && <span className="block text-xs">{item.why}</span>}
                            {item.done === null && <span className="block text-xs">not reported</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <>
                      <p className="whitespace-pre-wrap">{e.text}</p>
                      {e.message && <p className="text-muted-foreground whitespace-pre-wrap">{e.message}</p>}
                    </>
                  )}
                  {e.status === "waiting" && <WaitingVoice api={api} edit={e} onSent={() => void load()} />}
                  {e.refs.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {e.refs.map((r) => (
                        <div key={r.n} className="text-muted-foreground text-xs">
                          {/* biome-ignore lint/performance/noImgElement: a frame served by the panel's proxy route */}
                          <img src={r.url} alt={`Frame ${r.n}`} className="h-14 rounded-md border" />[{r.n}] {mmss(r.t)}{" "}
                          · {r.scene}
                          {r.note ? <span className="block max-w-40 whitespace-pre-wrap">“{r.note}”</span> : null}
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
