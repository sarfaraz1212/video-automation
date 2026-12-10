import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, getVideo, type VideoRun } from "@/lib/api";

import { FilmEditor } from "../../_components/film-editor";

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

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        <Link href={`/dashboard/videos/${encodeURIComponent(video.id)}`} className="hover:underline">
          ← Back to the video
        </Link>
      </p>
      <div>
        <h1 className="text-xl font-medium tracking-tight">{video.topic ? video.topic : video.id}</h1>
        <p className="text-muted-foreground text-sm">
          Watch and edit · <Badge variant="outline">{video.stage}</Badge>
        </p>
      </div>
      <FilmEditor runId={video.id} />
    </div>
  );
}
