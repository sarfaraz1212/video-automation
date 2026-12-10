"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Copy, Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Line = { id: string; text: string; start: number | null; end: number | null };
type VoiceScript = { text: string; lines: Line[]; take: boolean };

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

/** The real voice: copy the text into ElevenLabs, see where each line sits in the film, upload the take to render on it. */
export function VoiceCard({ runId }: { runId: string }) {
  const api = `/api/videos/${encodeURIComponent(runId)}/voice`;
  const [data, setData] = useState<VoiceScript | null>(null);
  const [sending, setSending] = useState(false);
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

  const upload = async (f: File) => {
    setSending(true);
    try {
      const res = await fetch(api, { method: "POST", headers: { "content-type": "audio/mpeg" }, body: f });
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
      if (!res.ok) {
        toast.error(typeof body.detail === "string" ? body.detail : "The take was refused.");
        return;
      }
      toast.success("Take uploaded. The film is being made on your voice.");
      await load();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSending(false);
      if (file.current) file.current.value = "";
    }
  };

  if (!data) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>ElevenLabs voice</CardTitle>
          {data.take && <Badge variant="secondary">take uploaded</Badge>}
        </div>
        <CardDescription>
          Copy the text, make it in ElevenLabs as one take, download the MP3 and upload it here. The lines are cut from
          it, timed, and the film is rendered on your voice.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => void copy()}>
            <Copy /> Copy text for ElevenLabs
          </Button>
          <Button type="button" onClick={() => file.current?.click()} disabled={sending}>
            <Upload /> {sending ? "Uploading…" : data.take ? "Upload a new take" : "Upload the take (MP3)"}
          </Button>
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
