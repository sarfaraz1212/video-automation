"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { FactsCard } from "../_components/facts-card";
import { PipelinePanel } from "../_components/pipeline-panel";
import { NewVideoForm, type Started } from "./new-video-form";

type Platform = { name: string; ratio: string; defaultLength: number };

/** The form until you press Make video; then the form folds into one line and the pipeline shows below it. */
export function NewVideoFlow({ platforms }: { readonly platforms: ReadonlyArray<Platform> }) {
  const [run, setRun] = useState<Started | null>(null);
  const [running, setRunning] = useState(true);

  if (!run) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>New video</CardTitle>
        </CardHeader>
        <CardContent>
          <NewVideoForm
            platforms={platforms}
            onStarted={(started) => {
              setRunning(true);
              setRun(started);
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{run.topic}</p>
            <p className="text-muted-foreground truncate text-xs">
              {run.platforms} · {run.voice} · {run.model}
            </p>
          </div>
          <Button variant="outline" disabled={running} onClick={() => setRun(null)} className="shrink-0">
            New video
          </Button>
        </CardContent>
      </Card>
      <PipelinePanel runId={run.id} onStatus={(status) => setRunning(status === "running")} />
      <FactsCard runId={run.id} />
    </div>
  );
}
