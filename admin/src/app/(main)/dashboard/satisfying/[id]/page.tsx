import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, getSatisfyingVideo, type SatisfyingVideo } from "@/lib/api";

import { SatisfyingVideoView } from "./_components/satisfying-video";

export const metadata: Metadata = {
  title: "Satisfying video",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let video: SatisfyingVideo;
  try {
    video = await getSatisfyingVideo(id);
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
      <SatisfyingVideoView video={video} />
    </div>
  );
}
