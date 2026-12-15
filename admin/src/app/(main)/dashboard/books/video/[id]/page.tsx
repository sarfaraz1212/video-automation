import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, getChapterVideo } from "@/lib/api";

import { ChapterVideoControls, Refresher, RetryStage } from "../../_components/chapter-video-controls";

export const metadata: Metadata = {
  title: "Chapter video",
};

const LABEL: Record<string, string> = {
  done: "done",
  running: "running",
  failed: "failed",
  waiting: "waiting for you",
  stale: "stale",
  pending: "pending",
  idle: "not started",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let v: Awaited<ReturnType<typeof getChapterVideo>>;
  try {
    v = await getChapterVideo(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load this video</CardTitle>
          <CardDescription>The FastAPI backend on port 8000 did not answer.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const failed = v.stages.find((s) => s.status === "failed")?.stage ?? null;

  return (
    <div className="flex flex-col gap-4">
      <Refresher active={v.state === "running"} />
      <p className="text-muted-foreground text-sm">
        <Link href={v.book_id ? `/dashboard/books/${v.book_id}` : "/dashboard/library"} className="hover:underline">
          ← Chapters
        </Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{v.run.title ?? v.chapter.title ?? v.run.id}</h1>
          <p className="text-muted-foreground text-sm">
            Version {v.version} ·{" "}
            <Badge variant={v.state === "failed" ? "destructive" : "outline"}>{LABEL[v.state]}</Badge> ·{" "}
            <Badge variant="secondary">{v.voice_mark}</Badge>
          </p>
        </div>
        <ChapterVideoControls runId={v.run.id} state={v.state} failedStage={failed} />
      </div>

      {v.render_url ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            {/* biome-ignore lint/a11y/useMediaCaption: the film's captions are burned into the picture */}
            <video src={v.render_url} controls className="max-h-[70vh] rounded-md border" />
            <Button asChild variant="outline">
              <Link href={`/dashboard/videos/${v.run.id}/edit`}>Edit this film</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Stages</CardTitle>
          <CardDescription>
            Each stage saves its own result; a run starts again at the first stage that is not done.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Seconds</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {v.stages.map((s) => (
                <TableRow key={s.stage}>
                  <TableCell className="font-medium">{s.stage}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "failed" ? "destructive" : "outline"}>
                      {LABEL[s.status] ?? s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{s.seconds ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.artifact ?? "—"}</TableCell>
                  <TableCell className="text-destructive max-w-md whitespace-pre-wrap">
                    {s.status === "waiting" ? <span className="text-muted-foreground">{s.error}</span> : s.error}
                  </TableCell>
                  <TableCell>
                    {s.status === "failed" || s.status === "done" ? (
                      <RetryStage runId={v.run.id} stage={s.stage} />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {v.analysis ? (
        <Card>
          <CardHeader>
            <CardTitle>What the script is built from</CardTitle>
            <CardDescription>The chapter analysis: central idea, concepts, examples and takeaways.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              <span className="font-medium">Central idea:</span> {v.analysis.central_idea}
            </p>
            <p>
              <span className="font-medium">Concepts:</span> {v.analysis.concepts.join(" · ")}
            </p>
            <ul className="list-disc pl-5">
              {v.analysis.examples.map((e) => (
                <li key={e.text}>
                  {e.text} {e.illustrative ? <Badge variant="outline">illustrative</Badge> : null}
                </li>
              ))}
            </ul>
            <p>
              <span className="font-medium">Takeaways:</span> {v.analysis.takeaways.join(" · ")}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {v.script ? (
        <Card>
          <CardHeader>
            <CardTitle>{v.script.title}</CardTitle>
            <CardDescription>
              About {Math.round(v.script.estimate_s ?? 0)} s spoken. Each segment keeps its Scene ID.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-3 text-sm">
              {v.script.segments.map((s) => (
                <li key={s.id}>
                  <span className="text-muted-foreground tabular-nums">
                    {s.id} · {s.purpose} · {s.scene_id}
                  </span>
                  <p>{s.narration}</p>
                  <p className="text-muted-foreground italic">{s.visual}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
