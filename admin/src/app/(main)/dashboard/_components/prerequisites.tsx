import { Suspense } from "react";

import { CircleCheck, CircleDashed, CircleX, Power } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrerequisites, type Prerequisite, type Prerequisites as Status } from "@/lib/api";
import type { Workspace } from "@/lib/workspace";

const LOOK = {
  missing: { icon: CircleX, className: "text-red-600", label: "Not on this PC" },
  off: { icon: Power, className: "text-amber-600", label: "Not running" },
  ready: { icon: CircleCheck, className: "text-green-600", label: "Ready" },
} as const;

function Row({ item }: { readonly item: Prerequisite }) {
  const optional = !item.required && item.status !== "ready";
  const look = optional
    ? { icon: CircleDashed, className: "text-muted-foreground", label: LOOK[item.status].label }
    : LOOK[item.status];
  return (
    <li className="flex items-start gap-3 py-3">
      <look.icon className={`mt-0.5 size-4 shrink-0 ${look.className}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{item.name}</span>
          <Badge variant="outline">{look.label}</Badge>
          {optional ? <Badge variant="secondary">Optional</Badge> : null}
        </div>
        <p className="text-muted-foreground text-sm">{item.used_for}</p>
        {item.detail ? <p className="text-muted-foreground text-sm break-words">{item.detail}</p> : null}
        {item.get ? (
          <p className="mt-1 text-sm break-words">
            Fix: <code className="bg-muted rounded px-1 py-0.5 text-xs">{item.get}</code>
          </p>
        ) : null}
      </div>
    </li>
  );
}

function List({ items }: { readonly items: Prerequisite[] }) {
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <Row key={item.id} item={item} />
      ))}
    </ul>
  );
}

function summary(lacking: Prerequisite[]): string {
  const needed = lacking.filter((i) => i.required).length;
  if (needed > 0)
    return `You can look around, but ${needed} ${needed === 1 ? "thing is" : "things are"} missing before a video can be made.`;
  return "Everything a video needs is on this PC.";
}

async function Checklist({ workspace }: { readonly workspace: Workspace }) {
  let status: Status;
  try {
    status = await getPrerequisites(workspace);
  } catch {
    return (
      <CardHeader>
        <CardTitle>What this workspace needs</CardTitle>
        <CardDescription>Could not ask the API.</CardDescription>
      </CardHeader>
    );
  }
  const lacking = status.items
    .filter((i) => i.status !== "ready")
    .sort((a, b) => Number(b.required) - Number(a.required));
  const ready = status.items.filter((i) => i.status === "ready");
  return (
    <>
      <CardHeader>
        <CardTitle>What this workspace needs</CardTitle>
        <CardDescription>{summary(lacking)}</CardDescription>
      </CardHeader>
      <CardContent>
        <List items={lacking} />
        {ready.length > 0 ? (
          <details className="mt-2">
            <summary className="text-muted-foreground cursor-pointer text-sm">Ready ({ready.length})</summary>
            <List items={ready.map((i) => ({ ...i, get: "" }))} />
          </details>
        ) : null}
      </CardContent>
    </>
  );
}

/** What the Workspace needs on this PC and what is missing. It informs and never blocks; the check takes some seconds, so the page does not wait for it. */
export function Prerequisites({ workspace }: { readonly workspace: Workspace }) {
  return (
    <Card>
      <Suspense
        fallback={
          <CardHeader>
            <CardTitle>What this workspace needs</CardTitle>
            <CardDescription>Checking this PC ...</CardDescription>
          </CardHeader>
        }
      >
        <Checklist workspace={workspace} />
      </Suspense>
    </Card>
  );
}
