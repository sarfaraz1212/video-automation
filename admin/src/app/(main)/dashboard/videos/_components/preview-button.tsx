"use client";

import { useState } from "react";

import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** Plays the newest render of a finished film in a dialog. The list is fetched on open, not with the page. */
export function PreviewButton({ id, topic }: { id: string; topic: string }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);

  const load = async (open: boolean) => {
    if (!open || src !== undefined) return;
    try {
      const res = await fetch(`/api/videos/${encodeURIComponent(id)}/edits`, { cache: "no-store" });
      const got = res.ok ? ((await res.json()) as { renders: { url: string }[] }) : { renders: [] };
      setSrc(got.renders[0]?.url ?? null); // newest first
    } catch {
      setSrc(null);
    }
  };

  return (
    <Dialog onOpenChange={(open) => void load(open)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Play />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{topic}</DialogTitle>
        </DialogHeader>
        {src === undefined ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : src ? (
          // biome-ignore lint/a11y/useMediaCaption: a draft film has no caption track
          <video src={src} controls autoPlay className="max-h-[70vh] w-full rounded-md border bg-black" />
        ) : (
          <p className="text-muted-foreground text-sm">No render file found for this film on this PC.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
