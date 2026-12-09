"use client";

import { useEffect, useState } from "react";

import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { Research } from "@/lib/api";

const clock = (total: number) => {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

/** What the Research step saved in the database: sources, facts and the dossier. Read only. */
export function ResearchView({ runId }: { readonly runId: string }) {
  const [data, setData] = useState<Research | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch(`/api/videos/${encodeURIComponent(runId)}/research`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const got = (await res.json()) as Research;
        if (alive) setData(got);
      } catch {
        if (alive) setError("Could not load the research.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [runId]);

  if (!data) {
    return (
      <p className="text-muted-foreground flex items-center gap-2 py-2 text-sm">
        {error || (
          <>
            <Loader2 className="size-3.5 animate-spin" /> Loading the research…
          </>
        )}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-2">
      <p className="text-muted-foreground text-xs">
        Saved in the database
        {data.length_s ? ` · researched for a ${clock(data.length_s)} video` : ""} · {data.sources.length} sources ·{" "}
        {data.facts.length} facts
      </p>
      <ul className="divide-y rounded-lg border text-sm">
        {data.sources.map((src) => (
          <li key={src.n} className="flex items-baseline gap-3 px-3 py-2">
            <span className="text-muted-foreground w-5 text-xs tabular-nums">{src.n}</span>
            <span className="min-w-0 flex-1 truncate">{src.title}</span>
            {src.user_reference ? <Badge variant="outline">your link</Badge> : null}
            <span className="text-muted-foreground text-xs">
              {src.kind} · {src.credibility}
            </span>
          </li>
        ))}
      </ul>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">Facts</summary>
        <ul className="text-muted-foreground mt-2 max-h-64 list-disc overflow-y-auto pl-5">
          {data.facts.map((f, i) => (
            // facts have no id; the list is only read
            // biome-ignore lint/suspicious/noArrayIndexKey: read-only list
            <li key={i}>
              {f.claim} <span className="text-xs">[{f.source_n}]</span>
              {f.date || f.place ? (
                <span className="block text-xs">{[f.date, f.place].filter(Boolean).join(" · ")}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </details>
      {data.open_questions.length > 0 ? (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Still open</summary>
          <ul className="text-muted-foreground mt-2 list-disc pl-5">
            {data.open_questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </details>
      ) : null}
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">Dossier</summary>
        <pre className="text-muted-foreground mt-2 max-h-64 overflow-y-auto font-sans text-sm whitespace-pre-wrap">
          {data.dossier}
        </pre>
      </details>
    </div>
  );
}
