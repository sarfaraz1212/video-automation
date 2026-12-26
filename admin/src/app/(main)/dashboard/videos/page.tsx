import Link from "next/link";

import { Plus } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getRunPosts, getVideos, type RunPostsStatus, type VideoRun } from "@/lib/api";
import { getWorkspace } from "@/lib/workspace.server";

import { Refresher } from "../space/[id]/_components/controls";
import { DeleteVideoButton } from "./_components/delete-video-button";
import { PlatformPills } from "./_components/platform-pills";
import { PreviewButton } from "./_components/preview-button";

export const metadata: Metadata = {
  title: "Videos",
  description: "Every brief and catalog film stored in D1.",
  alternates: { canonical: "/dashboard/videos" },
};

/** Where each Workspace starts a new video. */
const NEW_VIDEO = {
  sikh: "/dashboard/videos/new",
  book: "/dashboard/library",
  space: "/dashboard/space/new",
  satisfying: "/dashboard/satisfying/new",
} as const;

export default async function Page() {
  const workspace = await getWorkspace();
  let videos: VideoRun[];
  let posts: RunPostsStatus | null = null;
  try {
    [videos, posts] = await Promise.all([getVideos(workspace), workspace === "sikh" ? getRunPosts() : null]);
  } catch {
    return (
      <Card>
        <CardHeader>
          <CardTitle>API is not running</CardTitle>
          <CardDescription>Start the FastAPI backend on port 8000.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Refresher
        active={workspace === "satisfying" && videos.some((v) => v.status === "running" || v.status === "waiting")}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Videos</h1>
          <p className="text-muted-foreground text-sm">From D1. Nothing here starts a render.</p>
        </div>
        {workspace !== "book" ? (
          <Button asChild>
            <Link href={NEW_VIDEO[workspace]}>
              <Plus className="size-4" />
              New video
            </Link>
          </Button>
        ) : null}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All videos</CardTitle>
          <CardDescription>
            {videos.length === 0 ? "No rows yet." : `${videos.length} in the runs table.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {videos.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Add one from{" "}
              <Link href={NEW_VIDEO[workspace]} className="text-foreground underline">
                {workspace === "book" ? "Books" : "New video"}
              </Link>
              .
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Topic</TableHead>
                  {posts ? <TableHead>Platforms</TableHead> : null}
                  <TableHead>Voice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-32" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {videos.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <Link href={`/dashboard/videos/${v.id}`} className="font-medium hover:underline">
                        {v.title || v.topic || v.id}
                      </Link>
                    </TableCell>
                    {posts ? (
                      <TableCell>
                        <PlatformPills
                          runId={v.id}
                          topic={v.title || v.topic || v.id}
                          posts={posts.runs[v.id]}
                          status={posts}
                        />
                      </TableCell>
                    ) : null}
                    <TableCell>{v.voice ?? "—"}</TableCell>
                    <TableCell>
                      {workspace === "satisfying" ? <SatisfyingStatus video={v} /> : <Status video={v} />}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {v.steps_total && (v.steps_done ?? 0) >= v.steps_total ? (
                          <PreviewButton id={v.id} topic={v.title || v.topic || v.id} />
                        ) : null}
                        <DeleteVideoButton id={v.id} topic={v.title || v.topic || v.id} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** These films wait in line and are made one after another; one that fails does not stop the rest. */
function SatisfyingStatus({ video }: { video: VideoRun }) {
  if (video.status === "failed") return <Badge variant="destructive">Failed</Badge>;
  if (video.status === "waiting") return <Badge variant="secondary">Waiting its turn</Badge>;
  return <Badge variant="outline">{video.status === "running" ? "Being made" : "Film ready"}</Badge>;
}

/** How far the pipeline has got: the stage and a bar over its steps. */
function Status({ video }: { video: VideoRun }) {
  const total = video.steps_total ?? 0;
  const done = video.steps_done ?? 0;
  const ready = total > 0 && done >= total;
  if (video.status === "queued") {
    // one video runs at a time: this one starts by itself when the one running now is done
    return <Badge variant="secondary">Queued: waits its turn</Badge>;
  }
  return (
    <div className="flex w-44 flex-col gap-1">
      <span className="text-sm">{ready ? "Film ready" : video.stage}</span>
      {total ? (
        <Progress
          value={(100 * done) / total}
          aria-label={`${done} of ${total} pipeline steps done`}
          className="h-1.5"
        />
      ) : (
        <Badge variant="outline">{video.stage}</Badge>
      )}
    </div>
  );
}
