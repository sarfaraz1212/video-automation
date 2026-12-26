import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Clapperboard } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, getVideo } from "@/lib/api";
import { getWorkspace } from "@/lib/workspace.server";

import { PipelinePanel } from "../_components/pipeline-panel";
import { PublishButton } from "../_components/publish-card";

export const metadata: Metadata = {
  title: "Video",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await getWorkspace();
  if (workspace === "book") redirect(`/dashboard/books/video/${id}`); // a Chapter video has its own page: stages, script, approval
  if (workspace === "space") redirect(`/dashboard/space/${id}`);
  if (workspace === "satisfying") redirect(`/dashboard/satisfying/${id}`);
  let video;
  try {
    video = await getVideo(id);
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

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        <Link href="/dashboard/videos" className="hover:underline">
          ← Videos
        </Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{video.title || video.topic || video.id}</h1>
          <p className="text-muted-foreground text-sm">
            voice: {video.voice ?? "—"} · <Badge variant="outline">{video.stage}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/dashboard/videos/${encodeURIComponent(video.id)}/edit`}>
              <Clapperboard className="size-4" />
              Watch and edit
            </Link>
          </Button>
          <PublishButton runId={video.id} topic={video.title || video.topic || ""} />
        </div>
      </div>
      <PipelinePanel runId={video.id} />
      {video.warnings.map((w) => (
        <div key={w} className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
          {w}
        </div>
      ))}
    </div>
  );
}
