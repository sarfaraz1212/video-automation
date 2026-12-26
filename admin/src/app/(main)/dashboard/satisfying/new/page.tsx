import type { Metadata } from "next";

import { NewSatisfyingVideo } from "./_components/new-satisfying-video";

export const metadata: Metadata = {
  title: "New satisfying video",
};

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <h1 className="text-xl font-medium tracking-tight">New satisfying video</h1>
      <NewSatisfyingVideo />
    </div>
  );
}
