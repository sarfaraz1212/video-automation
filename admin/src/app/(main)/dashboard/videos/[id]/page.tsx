import Link from "next/link";
import { notFound } from "next/navigation";

import { Clapperboard } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, getVideo } from "@/lib/api";

import { PipelinePanel } from "../_components/pipeline-panel";
import { PublishCard } from "../_components/publish-card";
import { VoiceCard } from "../_components/voice-card";

export const metadata: Metadata = {
  title: "Video",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let video;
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
        <Link href="/dashboard/videos" className="hover:underline">
          ← Videos
        </Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{video.topic || video.id}</h1>
          <p className="text-muted-foreground text-sm">
            voice: {video.voice ?? "—"} · <Badge variant="outline">{video.stage}</Badge>
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/dashboard/videos/${encodeURIComponent(video.id)}/edit`}>
            <Clapperboard className="size-4" />
            Watch and edit
          </Link>
        </Button>
      </div>
      <PipelinePanel runId={video.id} />
      <VoiceCard runId={video.id} />
      <PublishCard runId={video.id} topic={video.topic ?? ""} />
      {video.warnings.map((w) => (
        <div key={w} className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
          {w}
        </div>
      ))}
      <Card>
        <CardHeader>
          <CardTitle>Brief</CardTitle>
          <CardDescription>id {video.id}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          <p>
            <span className="text-muted-foreground">Created </span>
            {video.created}
          </p>
          <p>
            <span className="text-muted-foreground">References </span>
            {video.references.length === 0
              ? "none"
              : video.references.map((u) => (
                  <a key={u} href={u} className="mr-2 underline" rel="noreferrer">
                    {u}
                  </a>
                ))}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Stage log</CardTitle>
        </CardHeader>
        <CardContent>
          {(video.events ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">No events.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(video.events ?? []).map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>{e.ts}</TableCell>
                    <TableCell>{e.stage}</TableCell>
                    <TableCell>{e.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sources</CardTitle>
        </CardHeader>
        <CardContent>
          {(video.sources ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">None stored yet. Research is not run from this panel.</p>
          ) : (
            <ul className="grid gap-3 text-sm">
              {(video.sources ?? []).map((s) => (
                <li key={s.n}>
                  <span className="font-medium">#{s.n}</span> {s.kind} · {s.credibility} · {s.title || s.url}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Facts</CardTitle>
        </CardHeader>
        <CardContent>
          {(video.facts ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">None stored yet.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {(video.facts ?? []).map((f, i) => (
                <li key={`${f.source_n}-${i}`}>
                  [{f.source_n}] {f.claim}
                  {f.date || f.people || f.place ? ` (${[f.date, f.people, f.place].filter(Boolean).join(" · ")})` : ""}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
