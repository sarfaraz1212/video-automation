import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, getAssets, getVideo, type VideoRun } from "@/lib/api";

import { FilmEditor } from "../../_components/film-editor";
import { VoiceCard } from "../../_components/voice-card";

export const metadata: Metadata = {
  title: "Watch and edit",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let video: VideoRun;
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

  // without the library the editor still works; only its Library button is left out
  const groups = await getAssets().then(
    (a) => a.groups,
    () => [],
  );

  // data-full-width: the video and the note use the whole window, whatever the panel's "centered" layout setting says
  return (
    <div data-full-width className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        <Link href={`/dashboard/videos/${encodeURIComponent(video.id)}`} className="hover:underline">
          ← Back to the video
        </Link>
      </p>
      <div>
        <h1 className="text-xl font-medium tracking-tight">{video.title || video.topic || video.id}</h1>
        <p className="text-muted-foreground text-sm">
          Watch and edit · <Badge variant="outline">{video.stage}</Badge>
        </p>
      </div>
      <FilmEditor runId={video.id} groups={groups} />
      <VoiceCard runId={video.id} film />
    </div>
  );
}
