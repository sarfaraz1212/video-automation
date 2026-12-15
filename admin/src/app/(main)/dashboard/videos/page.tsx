import Link from "next/link";

import { Plus } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getVideos } from "@/lib/api";
import { getWorkspace } from "@/lib/workspace.server";

import { DeleteVideoButton } from "./_components/delete-video-button";

const fmtLen = (s: number | null | undefined) => {
  if (s == null) return "?";
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};

export const metadata: Metadata = {
  title: "Videos",
  description: "Every brief and catalog film stored in D1.",
  alternates: { canonical: "/dashboard/videos" },
};

export default async function Page() {
  const workspace = await getWorkspace();
  let videos;
  try {
    videos = await getVideos(workspace);
  } catch {
    return (
      <Card>
        <CardHeader>
          <CardTitle>API is not running</CardTitle>
          <CardDescription>Start the FastAPI backend on port 8000.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Videos</h1>
          <p className="text-muted-foreground text-sm">From D1. Nothing here starts a render.</p>
        </div>
        {workspace === "sikh" ? (
          <Button asChild>
            <Link href="/dashboard/videos/new">
              <Plus className="size-4" />
              New video
            </Link>
          </Button>
        ) : null}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All videos</CardTitle>
          <CardDescription>
            {videos.length === 0 ? "No rows yet." : `${videos.length} in the runs table.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {videos.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Add one from{" "}
              <Link href="/dashboard/videos/new" className="text-foreground underline">
                New video
              </Link>
              .
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Topic</TableHead>
                  <TableHead>Made</TableHead>
                  <TableHead>Platforms (length)</TableHead>
                  <TableHead>Voice</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {videos.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <Link href={`/dashboard/videos/${v.id}`} className="font-medium hover:underline">
                        {v.topic || v.id}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{v.created}</TableCell>
                    <TableCell>
                      {v.platforms.length
                        ? v.platforms.map((n) => `${n} ${fmtLen(v.platform_lengths[n])}`).join(", ")
                        : "—"}
                    </TableCell>
                    <TableCell>{v.voice ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{v.stage}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DeleteVideoButton id={v.id} topic={v.topic || v.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
