import type { Metadata } from "next";

import { NewSpaceVideo } from "./_components/new-space-video";

export const metadata: Metadata = {
  title: "New space video",
};

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium tracking-tight">New space video</h1>
        <p className="text-muted-foreground text-sm">
          The plan is researched and written first. Nothing is made from it until you approve it.
        </p>
      </div>
      <NewSpaceVideo />
    </div>
  );
}
