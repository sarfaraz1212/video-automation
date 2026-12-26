import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type AssetGroup, getAssets } from "@/lib/api";
import { getWorkspace } from "@/lib/workspace.server";

import { BookLibrary } from "../_components/book-views";
import { AssetLibrary } from "./_components/asset-library";
import { SyncAssets } from "./_components/sync-assets";

export const metadata: Metadata = {
  title: "Library",
};

export default async function Page() {
  const workspace = await getWorkspace();
  if (workspace === "book") return <BookLibrary />;
  if (workspace === "space" || workspace === "satisfying") redirect("/dashboard/default"); // these keep no library
  let groups: AssetGroup[];
  try {
    groups = (await getAssets()).groups;
  } catch {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load the library</CardTitle>
          <CardDescription>The FastAPI backend on port 8000 did not answer.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const count = groups.reduce((n, g) => n + g.blocks.length, 0);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium tracking-tight">Library</h1>
        <p className="text-muted-foreground text-sm">
          {count} drawings the kit already has, in {groups.length} groups. Every new film can use them as they are.
        </p>
      </div>
      <SyncAssets />
      <AssetLibrary groups={groups} />
    </div>
  );
}
