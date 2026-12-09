import { CircleCheck, CircleHelp, Download, Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { LocalModel, ModelsStatus } from "@/lib/api";

const STATUS = {
  available: { icon: CircleCheck, className: "text-green-600", label: "Downloaded" },
  missing: { icon: Download, className: "text-amber-600", label: "Needs download" },
  unknown: { icon: CircleHelp, className: "text-muted-foreground", label: "Cannot tell" },
} as const;

function Row({ m }: { readonly m: LocalModel }) {
  const s = STATUS[m.status];
  return (
    <li className="flex items-start gap-3 py-3">
      <s.icon className={`mt-0.5 size-4 shrink-0 ${s.className}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{m.name}</span>
          <code className="text-muted-foreground text-xs">{m.model}</code>
          <Badge variant="outline">{s.label}</Badge>
          {m.sees_images ? (
            <Badge variant="secondary">
              <Eye className="size-3" aria-hidden="true" />
              Sees images
            </Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground text-sm">{m.used_for}</p>
        {m.status !== "available" ? (
          <p className="mt-1 text-sm">
            {m.detail ? <span className="text-muted-foreground">{m.detail}. </span> : null}
            Get it with <code className="bg-muted rounded px-1 py-0.5 text-xs">{m.get}</code>
          </p>
        ) : null}
      </div>
    </li>
  );
}

function summary(status: ModelsStatus | null): string {
  if (!status) return "Could not ask the API.";
  const missing = status.models.filter((m) => m.status !== "available").length;
  const ready =
    missing === 0
      ? "Everything the pipeline runs locally is downloaded."
      : `${missing} of ${status.models.length} not ready.`;
  const vision = status.vision.local ? `local (${status.vision.model})` : "Claude";
  const ollama = status.ollama.connected ? status.ollama.url : `not reachable at ${status.ollama.url}`;
  return `${ready} Vision review: ${vision}. Ollama: ${ollama}.`;
}

/** The local models the pipeline runs: which are on the machine and which still need downloading. */
export function ModelsChecklist({ status }: { readonly status: ModelsStatus | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Local models</CardTitle>
        <CardDescription>{summary(status)}</CardDescription>
      </CardHeader>
      {status ? (
        <CardContent>
          <ul className="divide-y">
            {status.models.map((m) => (
              <Row key={m.id} m={m} />
            ))}
          </ul>
        </CardContent>
      ) : null}
    </Card>
  );
}
