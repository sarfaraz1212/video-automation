import type { Metadata } from "next";

import { getVideos } from "@/lib/api";

import { ReelDetail } from "../../_components/reel-detail";

export const metadata: Metadata = {
  title: "Reel",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const videos = await getVideos("sikh").catch(() => []);
  return <ReelDetail id={id} videos={videos.map((v) => ({ id: v.id, title: v.title || v.topic || v.id }))} />;
}
