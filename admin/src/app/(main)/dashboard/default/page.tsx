import Link from "next/link";

import { Camera, Clapperboard, Container, Play, Plus, Workflow } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  type AccountStatus,
  type Connections,
  type DockerStatus,
  getConnections,
  getDockerStatus,
  getModelsStatus,
  getN8nStatus,
  getStats,
  type ModelsStatus,
  type N8nStatus,
  type Stats,
} from "@/lib/api";
import { getWorkspace } from "@/lib/workspace.server";

import { BookOverview } from "../_components/book-views";
import { Prerequisites } from "../_components/prerequisites";
import { SatisfyingOverview } from "../_components/satisfying-views";
import { SpaceOverview } from "../_components/space-views";
import { ConnectionInfo } from "./_components/connection-info";
import { ModelsChecklist } from "./_components/models-checklist";
import { N8nErrorInfo } from "./_components/n8n-error-info";

export const metadata: Metadata = {
  title: "Overview",
  description: "Video counts, n8n status, local models, and recent D1 events.",
  alternates: { canonical: "/dashboard/default" },
};

export default async function Page() {
  const workspace = await getWorkspace();
  if (workspace === "book") return <BookOverview />;
  if (workspace === "space") return <SpaceOverview />;
  if (workspace === "satisfying") return <SatisfyingOverview />;
  let stats: Stats;
  let n8n: N8nStatus | null = null;
  let docker: DockerStatus | null = null;
  let accounts: Connections | null = null;
  let localModels: ModelsStatus | null = null;
  try {
    [stats, n8n, docker, accounts, localModels] = await Promise.all([
      getStats(),
      getN8nStatus().catch(() => null),
      getDockerStatus().catch(() => null),
      getConnections().catch(() => null),
      getModelsStatus().catch(() => null),
    ]);
  } catch {
    return (
      <Card>
        <CardHeader>
          <CardTitle>API is not running</CardTitle>
          <CardDescription>
            Start the FastAPI backend with{" "}
            <code className="text-foreground">api/.venv/bin/uvicorn app:app --app-dir api --port 8000</code>
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const publishing: ReadonlyArray<{
    name: string;
    icon: typeof Play;
    status: AccountStatus | undefined;
  }> = [
    { name: "YouTube", icon: Play, status: accounts?.youtube },
    { name: "Instagram", icon: Camera, status: accounts?.instagram },
  ];

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Overview</h1>
        </div>
        <Button asChild>
          <Link href="/dashboard/videos/new">
            <Plus className="size-4" />
            New video
          </Link>
        </Button>
      </div>
      <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle>
              <div className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-lg border">
                <Clapperboard className="size-4" />
              </div>
            </CardTitle>
            <CardDescription>Videos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl leading-none font-medium tracking-tight tabular-nums">{stats.runs}</div>
            <p className="text-muted-foreground mt-1 text-sm">Rows in the runs table</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <div className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-lg border">
                <Workflow className="size-4" />
              </div>
            </CardTitle>
            <CardDescription>n8n</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span
                className={`size-2.5 rounded-full ${n8n?.connected ? "bg-green-500" : "bg-red-500"}`}
                aria-hidden="true"
              />
              <span className="text-xl leading-none font-medium tracking-tight">
                {n8n?.connected ? "Connected" : "Not connected"}
              </span>
              {n8n && !n8n.connected ? <N8nErrorInfo url={n8n.url} detail={n8n.detail} /> : null}
            </div>
            <p className="text-muted-foreground mt-2 truncate text-sm" title={n8n?.url}>
              {n8n ? n8n.url : "Could not ask the API"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <div className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-lg border">
                <Container className="size-4" />
              </div>
            </CardTitle>
            <CardDescription>Docker</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span
                className={`size-2.5 rounded-full ${docker?.connected ? "bg-green-500" : "bg-red-500"}`}
                aria-hidden="true"
              />
              <span className="text-xl leading-none font-medium tracking-tight">
                {docker?.connected ? "Running" : "Not running"}
              </span>
            </div>
            <p className="text-muted-foreground mt-2 truncate text-sm" title={docker?.containers.join(", ")}>
              {docker
                ? docker.connected
                  ? `${docker.containers.length} containers`
                  : docker.detail
                : "Could not ask the API"}
            </p>
          </CardContent>
        </Card>
        {publishing.map(({ name, icon: Icon, status }) => (
          <Card key={name}>
            <CardHeader>
              <CardTitle>
                <div className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-lg border">
                  <Icon className="size-4" />
                </div>
              </CardTitle>
              <CardDescription>{name}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <span
                  className={`size-2.5 rounded-full ${status?.connected ? "bg-green-500" : "bg-red-500"}`}
                  aria-hidden="true"
                />
                <span className="text-xl leading-none font-medium tracking-tight">
                  {status?.connected ? "Connected" : "Not connected"}
                </span>
                {status && !status.connected ? (
                  <ConnectionInfo name={name} detail={status.detail} hint={status.hint} />
                ) : null}
              </div>
              <p className="text-muted-foreground mt-2 truncate text-sm" title={status?.account}>
                {status ? status.account || "Uploads are not set up" : "Could not ask the API"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Prerequisites workspace="sikh" />
      <ModelsChecklist status={localModels} />
      <Card>
        <CardHeader>
          <CardTitle>Recent events</CardTitle>
          <CardDescription>Last writes on D1.</CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recent.length === 0 ? (
            <p className="text-muted-foreground text-sm">No events yet. Add a brief from New video.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Video</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recent.map((e, i) => (
                  // two events can share run, second and stage; the list is only read, never reordered
                  // biome-ignore lint/suspicious/noArrayIndexKey: no event id is returned
                  <TableRow key={`${i}-${e.run_id}-${e.ts}-${e.stage}`}>
                    <TableCell className="text-muted-foreground">{e.ts}</TableCell>
                    <TableCell>
                      <Link href={`/dashboard/videos/${e.run_id}`} className="hover:underline">
                        {e.topic || e.run_id}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.stage}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{e.message}</TableCell>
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
