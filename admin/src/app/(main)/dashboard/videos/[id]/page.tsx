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
import { PublishCard } from "../_components/publish-card";
import { VoiceCard } from "../_components/voice-card";

export const metadata: Metadata = {
  title: "Video",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if ((await getWorkspace()) === "book") redirect(`/dashboard/books/video/${id}`); // a Chapter video has its own page: stages, script, approval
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
          <h1 className="text-xl font-medium tracking-tight">{video.topic || video.id}</h1>
          <p className="text-muted-foreground text-sm">
            voice: {video.voice ?? "—"} · <Badge variant="outline">{video.stage}</Badge>
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/dashboard/videos/${encodeURIComponent(video.id)}/edit`}>
            <Clapperboard className="size-4" />
            Watch and edit
          </Link>
        </Button>
      </div>
      <PipelinePanel runId={video.id} />
      <VoiceCard runId={video.id} />
      <PublishCard runId={video.id} topic={video.topic ?? ""} />
      {video.warnings.map((w) => (
        <div key={w} className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
          {w}
        </div>
      ))}
    </div>
  );
}
