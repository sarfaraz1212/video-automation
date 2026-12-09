import type { Metadata } from "next";

import { getPlatforms } from "@/lib/api";

import { NewVideoFlow } from "./new-video-flow";

export const metadata: Metadata = {
  title: "New video",
  description: "Describe the video and make it.",
  alternates: { canonical: "/dashboard/videos/new" },
};

export default async function Page() {
  const platforms = await getPlatforms().catch(() => ({}));
  return (
    <NewVideoFlow
      platforms={Object.entries(platforms).map(([name, [ratio, , , defaultLength]]) => ({
        name,
        ratio,
        defaultLength,
      }))}
    />
  );
}
