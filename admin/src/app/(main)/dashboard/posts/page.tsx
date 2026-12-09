import { Suspense } from "react";

import type { Metadata } from "next";

import { PostsView } from "./_components/posts-view";

export const metadata: Metadata = {
  title: "Posts",
  alternates: { canonical: "/dashboard/posts" },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium tracking-tight">Posts</h1>
      <Suspense>
        <PostsView />
      </Suspense>
    </div>
  );
}
