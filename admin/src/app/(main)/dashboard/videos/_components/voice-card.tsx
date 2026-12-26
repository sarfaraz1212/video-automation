"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Clapperboard, Copy, Cpu, Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { continuePipelineAction } from "@/server/auth-actions";

type Line = { id: string; text: string; start: number | null; end: number | null };
type VoiceScript = {
  text: string;
  lines: Line[];
  take: boolean;
  take_name?: string;
  take_size?: number;
  take_time?: string;
};

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

/** The real voice: copy the text into ElevenLabs, see where each line sits in the film, upload the take to render on it.
 *  `film` is the Watch and edit page: the video is made already, so there is no Continue above and the card has its own render button. */
export function VoiceCard({ runId, film = false }: { runId: string; film?: boolean }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/voice`;
  const [data, setData] = useState<VoiceScript | null>(null);
  const [sending, setSending] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [rendering, setRendering] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: "no-store" });
      setData(res.ok ? ((await res.json()) as VoiceScript) : null);
    } catch {
      setData(null);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);

  const copy = async () => {
    if (!data) return;
    await navigator.clipboard.writeText(data.text);
    toast.success("Copied. Paste it into ElevenLabs as one take.");
  };

  const local = async () => {
    setSending(true);
    try {
      const res = await fetch(`${api}/choice`, { method: "POST", body: JSON.stringify({ choice: "local" }) });
      if (!res.ok) {
        toast.error("The choice was not saved.");
        return;
      }
      toast.success("Continuing with the local voice.");
      await load();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSending(false);
    }
  };

  const upload = async (f: File) => {
    setSending(true);
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "content-type": "audio/mpeg", "x-filename": encodeURIComponent(f.name) },
        body: f,
      });
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
      if (!res.ok) {
        toast.error(typeof body.detail === "string" ? body.detail : "The take was refused.");
        return;
      }
      setUploaded(true);
      setRendering(false);
      toast.success(
        film ? "Take uploaded. Click Render with this voice." : "Take uploaded. Click Continue to carry on.",
      );
      await load();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSending(false);
      if (file.current) file.current.value = "";
    }
  };

  const render = async () => {
    setRendering(true);
    try {
      await continuePipelineAction(runId);
      toast.success("Rendering with your voice. Follow it on the video page.");
    } catch {
      setRendering(false);
      toast.error("The render did not start. Is this video already running?");
    }
  };

  if (!data) return null;
  // take.json keeps the uploaded file's name; a take the local model made has none and reads "take.mp3"
  const mine = uploaded || (data.take && data.take_name !== "take.mp3");

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>{film ? "ElevenLabs voice" : "Voice"}</CardTitle>
          {data.take && <Badge variant="secondary">take ready</Badge>}
        </div>
        <CardDescription>
          {film
            ? "Replace the voice: copy the script, make it in ElevenLabs as one take, upload the MP3, then render. The scenes are retimed to your take."
            : "Do you have an ElevenLabs take, or should the local model make the voice? For ElevenLabs: copy the script, make it as one take, download the MP3 and upload it here. Everything after it (the shot plan, the scenes) is timed by this voice."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => void copy()}>
            <Copy /> Copy script
          </Button>
          <Button type="button" onClick={() => file.current?.click()} disabled={sending}>
            <Upload /> {sending ? "Uploading…" : data.take ? "Upload a new take" : "Upload the take (MP3)"}
          </Button>
          {film ? (
            mine && (
              <Button type="button" onClick={() => void render()} disabled={sending || rendering}>
                <Clapperboard /> {rendering ? "Rendering…" : "Render with this voice"}
              </Button>
            )
          ) : (
            <Button type="button" variant="outline" onClick={() => void local()} disabled={sending}>
              <Cpu /> Continue with local model
            </Button>
          )}
          <input
            ref={file}
            type="file"
            accept="audio/mpeg,.mp3"
            className="hidden"
            aria-label="ElevenLabs take"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
        </div>
        {data.take && data.take_name ? (
          <p className="rounded-md border bg-green-500/10 p-3 text-sm">
            Uploaded: <span className="font-medium">{data.take_name}</span> (
            {((data.take_size ?? 0) / 1048576).toFixed(1)} MB
            {data.take_time ? `, ${data.take_time.replace("T", " ")}` : ""}). Please click{" "}
            <b>{film ? "Render with this voice" : "Continue at the top of this page"}</b>: the lines are cut from it,
            then the scenes follow.
          </p>
        ) : null}
        <ol className="grid gap-2 text-sm">
          {data.lines.map((l) => (
            <li key={l.id} className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
              <span className="text-muted-foreground font-mono text-xs">
                {l.start === null || l.end === null ? l.id : `${mmss(l.start)} – ${mmss(l.end)}`}
              </span>
              <span>{l.text}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
