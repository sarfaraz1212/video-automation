import Link from "next/link";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStats } from "@/lib/api";

import { Prerequisites } from "./prerequisites";

/** The Overview page of the Oddly Satisfying Videos Workspace. */
export async function SatisfyingOverview() {
  let stats: Awaited<ReturnType<typeof getStats>>;
  try {
    stats = await getStats("satisfying");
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
        <h1 className="text-xl font-medium tracking-tight">Oddly Satisfying Videos</h1>
        <Button asChild>
          <Link href="/dashboard/satisfying/new">
            <Plus className="size-4" />
            New video
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardDescription>Videos</CardDescription>
        </CardHeader>
        <CardContent className="text-3xl font-medium tabular-nums">{stats.runs}</CardContent>
      </Card>
      <Prerequisites workspace="satisfying" />
    </div>
  );
}
