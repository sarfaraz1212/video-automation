"use client";

import { type FormEvent, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SatisfyingVideo } from "@/lib/api";
import { editSatisfyingVideo, retrySatisfyingStage } from "@/server/satisfying-actions";

import { PublishButton } from "../../../videos/_components/publish-card";

const STEPS: Record<string, string> = {
  prepare: "Prepare the picture",
  words: "Words and colours",
  simulate: "Movement and sound",
  page: "Build the film page",
  render: "Render",
  check: "Check the film",
  finalize: "Finish",
};
const LOOKS = {
  plasma: "Blue, violet, pink",
  molten: "Yellow, orange, red",
  candy: "Pink, coral, mint",
  mono: "White, grey",
};

export function SatisfyingVideoView({ video }: { video: SatisfyingVideo }) {
  const { id } = video.run;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const working = video.state === "running" || video.state === "waiting";
  const { plan, post } = video;

  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [working, router]);

  async function send(action: Promise<{ ok: true } | { ok: false; error: string }>) {
    setBusy(true);
    const result = await action;
    if (!result.ok) toast.error(result.error);
    router.refresh();
    setBusy(false);
  }

  function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    void send(
      editSatisfyingVideo(id, {
        top: text("top"),
        end: text("end"),
        look: text("look"),
        seconds: Number(text("seconds")),
      }),
    );
  }

  const rendered = video.stages.find((stage) => stage.stage === "render")?.finished;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-medium tracking-tight">{post?.youtube.title ?? video.run.title}</h1>
        <Badge variant={video.state === "failed" ? "destructive" : "secondary"}>{video.state}</Badge>
        {video.state === "done" && <PublishButton runId={id} topic={video.run.title ?? id} />}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {video.render_url ? (
          // biome-ignore lint/a11y/useMediaCaption: these films have no speech
          <video
            key={String(rendered)}
            src={`${video.render_url}?v=${encodeURIComponent(String(rendered ?? ""))}`}
            controls
            playsInline
            className="aspect-9/16 w-full max-w-80 rounded-lg bg-black"
          />
        ) : (
          <div className="text-muted-foreground flex aspect-9/16 w-full max-w-80 items-center justify-center rounded-lg border p-6 text-center text-sm">
            {filmNote(video.state)}
          </div>
        )}

        <div className="flex flex-col gap-6">
          {video.warnings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Look at these before you publish</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {video.warnings.map((warning) => (
                    <li key={warning.message}>{warning.message}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Step</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {video.stages.map((stage) => (
                    <TableRow key={stage.stage}>
                      <TableCell className="whitespace-normal">
                        {STEPS[stage.stage] ?? stage.stage}
                        {stage.error && <p className="text-destructive text-sm">{stage.error}</p>}
                      </TableCell>
                      <TableCell>{stage.status}</TableCell>
                      <TableCell>{stage.seconds == null ? "" : `${Math.round(stage.seconds)} s`}</TableCell>
                      <TableCell className="text-right">
                        {!working && stage.status !== "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => send(retrySatisfyingStage(id, stage.stage))}
                          >
                            <RotateCcw /> Retry
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {plan && !working && (
            <Card>
              <CardHeader>
                <CardTitle>Change and render again</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={change} className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="top">Top text</Label>
                    <Input id="top" name="top" required maxLength={26} defaultValue={plan.top} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="end">Ending text</Label>
                    <Input id="end" name="end" required maxLength={26} defaultValue={plan.end} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="look">Colours</Label>
                    <select
                      id="look"
                      name="look"
                      defaultValue={plan.look}
                      className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                    >
                      {Object.entries(LOOKS).map(([key, name]) => (
                        <option key={key} value={key}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="seconds">Length, 15 to 90 seconds</Label>
                    <Input
                      id="seconds"
                      name="seconds"
                      type="number"
                      required
                      min={15}
                      max={90}
                      defaultValue={plan.seconds}
                    />
                  </div>
                  <Button type="submit" disabled={busy} className="justify-self-start">
                    Render again (no Claude use)
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {post && (
            <Card>
              <CardHeader>
                <CardTitle>Post text</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <PostText name="YouTube title" value={post.youtube.title} />
                {post.youtube.description && <PostText name="YouTube description" value={post.youtube.description} />}
                {post.instagram.caption && <PostText name="Instagram caption" value={post.instagram.caption} />}
              </CardContent>
            </Card>
          )}

          <details className="text-muted-foreground text-sm">
            <summary className="cursor-pointer">Asset credits</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {video.credits.map((credit) => (
                <li key={credit.file}>
                  {credit.asset}, {credit.licence}
                </li>
              ))}
              <li>Sound: made by code for this film</li>
              {video.request.type !== "gear" && <li>Picture: uploaded by you</li>}
            </ul>
          </details>
        </div>
      </div>
    </div>
  );
}

function filmNote(state: SatisfyingVideo["state"]) {
  if (state === "waiting") return "This video is waiting its turn. It starts by itself.";
  return state === "running" ? "The film appears here when it is rendered." : "There is no film yet.";
}

function PostText({ name, value }: { name: string; value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${name} copied`);
    } catch {
      toast.error("Copying was blocked. Select the text instead.");
    }
  }
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-muted-foreground text-sm">{name}</p>
        <p className="whitespace-pre-wrap">{value}</p>
      </div>
      <Button size="sm" variant="outline" onClick={copy} aria-label={`Copy ${name}`}>
        <Copy />
      </Button>
    </div>
  );
}
