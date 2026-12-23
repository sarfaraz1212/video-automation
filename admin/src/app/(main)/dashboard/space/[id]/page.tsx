import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, getSpaceVideo, type SpaceVideo } from "@/lib/api";

import { Gate, Refresher, RetryStage, SpaceControls } from "./_components/controls";

export const metadata: Metadata = {
  title: "Space video",
};

const LABEL: Record<string, string> = {
  done: "done",
  running: "running",
  failed: "failed",
  waiting: "waiting for you",
  stale: "stale",
  pending: "pending",
  idle: "stopped",
};

const SCALE: Record<string, string> = {
  single: "no sizes compared",
  sizes: "Sizes to scale, distances not",
  true: "Sizes and distances to scale",
  none: "Not to scale",
};

function Plan({ plan }: { plan: NonNullable<SpaceVideo["plan"]> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>The plan</CardTitle>
        <CardDescription>{plan.promise}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {plan.scenes.map((s) => (
          <section key={s.scene}>
            <h3 className="text-sm font-medium">
              Scene {s.scene} · {s.purpose} · {SCALE[s.scale] ?? s.scale}
              {s.what_if ? " · What if" : ""}
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-2/5">Sentence</TableHead>
                  <TableHead className="w-2/5">What you see</TableHead>
                  <TableHead>Label</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.sentences.map((n) => (
                  <TableRow key={n.text}>
                    <TableCell className="whitespace-normal">{n.text}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-normal">{n.beat}</TableCell>
                    <TableCell>{n.label?.text ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function Facts({ facts }: { facts: NonNullable<SpaceVideo["facts"]>["facts"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Facts</CardTitle>
        <CardDescription>Each number was looked up on its source page or worked out again.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Claim</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Detail</TableHead>
              <TableHead>Sources</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {facts.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="whitespace-normal">{f.claim}</TableCell>
                <TableCell>
                  <Badge variant={f.status === "verified" || f.status === "accepted" ? "outline" : "destructive"}>
                    {f.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground whitespace-normal">{f.detail}</TableCell>
                <TableCell>
                  {f.sources.map((url, i) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" className="mr-2 underline">
                      {i + 1}
                      <span className="sr-only"> {url}</span>
                    </a>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let v: SpaceVideo;
  try {
    v = await getSpaceVideo(id);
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
  const failed = v.stages.find((s) => s.status === "failed")?.stage ?? null;
  const waiting = v.state === "waiting";
  const warnings = Object.entries(v.warnings);
  const sceneName = (key: string) => {
    const s = v.plan?.scenes.find((x) => x.scene_id === key);
    return s ? `Scene ${s.scene}` : key;
  };

  return (
    <div className="flex flex-col gap-4">
      <Refresher active={v.state === "running"} />
      <p className="text-muted-foreground text-sm">
        <Link href="/dashboard/videos" className="hover:underline">
          ← Videos
        </Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{v.run.title ?? v.run.id}</h1>
          <p className="text-muted-foreground text-sm">
            <Badge variant={v.state === "failed" ? "destructive" : "outline"}>{LABEL[v.state]}</Badge>
            {v.voice_mark ? (
              <>
                {" "}
                · <Badge variant="secondary">{v.voice_mark}</Badge>
              </>
            ) : null}
          </p>
        </div>
        <SpaceControls runId={v.run.id} state={v.state} failedStage={failed} />
      </div>

      {v.render_url ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            {/* biome-ignore lint/a11y/useMediaCaption: the film's captions are burned into the picture */}
            <video src={v.render_url} controls className="max-h-[70vh] rounded-md border" />
            <Button asChild variant="outline">
              <Link href={`/dashboard/videos/${v.run.id}/edit`}>Edit this film</Link>
            </Button>
            {v.credits ? (
              <div className="text-sm">
                <p className="font-medium">Credits, to paste into the video's description</p>
                <pre className="text-muted-foreground whitespace-pre-wrap">{v.credits}</pre>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {waiting || (v.state === "failed" && v.plan) ? (
        <Card>
          <CardHeader>
            <CardTitle>{waiting ? "Your turn" : "Change the plan"}</CardTitle>
            <CardDescription>
              {waiting
                ? "Read the plan and the facts below. Nothing is made before you approve."
                : "A note sends the plan back to be written again."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Gate
              key={JSON.stringify(v.facts?.open)}
              runId={v.run.id}
              open={waiting ? (v.facts?.open ?? []) : []}
              canApprove={waiting}
            />
          </CardContent>
        </Card>
      ) : null}

      {v.plan ? <Plan plan={v.plan} /> : null}
      {v.facts ? <Facts facts={v.facts.facts} /> : null}

      {warnings.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Warnings</CardTitle>
            <CardDescription>The film was made; look at these places.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            <ul className="list-disc pl-5">
              {warnings.flatMap(([key, list]) =>
                list.map((w) => (
                  <li key={key + w}>
                    {sceneName(key)}: {w}
                  </li>
                )),
              )}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Stages</CardTitle>
          <CardDescription>
            Each stage saves its own result; a run starts again at the first stage that is not done.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Seconds</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {v.stages.map((s) => (
                <TableRow key={s.stage}>
                  <TableCell className="font-medium">{s.stage}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "failed" ? "destructive" : "outline"}>
                      {LABEL[s.status] ?? s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{s.seconds ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.artifact ?? "—"}</TableCell>
                  <TableCell className="text-destructive max-w-md whitespace-pre-wrap">
                    {s.status === "waiting" ? <span className="text-muted-foreground">{s.error}</span> : s.error}
                  </TableCell>
                  <TableCell>
                    {v.state !== "running" && (s.status === "failed" || s.status === "done") ? (
                      <RetryStage runId={v.run.id} stage={s.stage} />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
