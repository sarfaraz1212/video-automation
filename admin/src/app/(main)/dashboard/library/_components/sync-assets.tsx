"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Item = {
  id: string;
  name: string;
  video: string;
  category: string;
  state: "new" | "needs-confirm" | "in-library" | "blocked";
  reason: string;
  preview: string | null;
};
type Status = {
  running: boolean;
  done: number;
  total: number;
  results: { id: string; ok: boolean; message: string }[];
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.text();
  if (!res.ok) throw new Error(body.replace(/^\{"detail":"(.*)"\}$/, "$1"));
  return JSON.parse(body) as T;
}

/** The drawings past videos made that the library does not have yet; the chosen ones are added to the kit. */
export function SyncAssets() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setOpen(true);
    setItems(null);
    setStatus(null);
    setError("");
    try {
      const got = await call<{ items: Item[] }>("/api/assets/sync?list=1");
      setItems(got.items);
      setPicked(new Set(got.items.filter((i) => i.state === "new").map((i) => i.id)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function add() {
    setError("");
    try {
      let now = await call<Status>("/api/assets/sync", { method: "POST", body: JSON.stringify({ ids: [...picked] }) });
      setStatus(now);
      while (now.running) {
        await new Promise((r) => setTimeout(r, 2000));
        now = await call<Status>("/api/assets/sync");
        setStatus(now);
      }
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const choosable = items?.filter((i) => i.state === "new" || i.state === "needs-confirm") ?? [];
  const blocked = items?.filter((i) => i.state === "blocked") ?? [];
  const videos = [...new Set(choosable.map((i) => i.video))];
  const toggle = (id: string, on: boolean) => {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
  };

  return (
    <>
      <Button type="button" className="w-fit" onClick={load}>
        <RefreshCw /> Sync assets
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>New drawings from past videos</DialogTitle>
            <DialogDescription>
              {items
                ? `${choosable.length} can be added, ${blocked.length} are blocked, ${items.length - choosable.length - blocked.length} are already in the library.`
                : "Looking through past videos…"}
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <div className="min-h-0 overflow-y-auto">
            {status ? (
              <div className="grid gap-1 text-sm">
                <p>
                  {status.running ? "Adding" : "Finished"}: {status.done} of {status.total}
                </p>
                {status.results.map((r) => (
                  <p key={r.id} className={r.ok ? "text-muted-foreground" : "text-destructive"}>
                    <span className="font-mono">{r.id.split(":").at(-1)}</span>: {r.message}
                  </p>
                ))}
              </div>
            ) : (
              <>
                {videos.map((v) => (
                  <section key={v} className="mb-4">
                    <h3 className="mb-2 truncate font-medium text-sm">{v}</h3>
                    <ul className="grid gap-2">
                      {choosable
                        .filter((i) => i.video === v)
                        .map((i) => (
                          <li key={i.id} className="flex items-center gap-3 rounded-lg border p-2 text-sm">
                            <Checkbox
                              checked={picked.has(i.id)}
                              onCheckedChange={(on) => toggle(i.id, on === true)}
                              aria-label={`Add ${i.name}`}
                            />
                            {i.preview && (
                              <a href={i.preview} target="_blank" rel="noreferrer">
                                {/* biome-ignore lint/performance/noImgElement: a still served by the panel's proxy route */}
                                <img
                                  src={i.preview}
                                  alt={`The shot ${i.name} appears in`}
                                  loading="lazy"
                                  className="h-24 rounded border"
                                />
                              </a>
                            )}
                            <span className="font-mono font-medium">{i.name}</span>
                            <Badge variant="outline">{i.category}</Badge>
                            {i.reason && <Badge variant="secondary">{i.reason}</Badge>}
                          </li>
                        ))}
                    </ul>
                  </section>
                ))}
                {blocked.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-muted-foreground">{blocked.length} blocked</summary>
                    {blocked.map((i) => (
                      <p key={i.id} className="text-muted-foreground">
                        <span className="font-mono">{i.name}</span>: {i.reason}
                      </p>
                    ))}
                  </details>
                )}
              </>
            )}
          </div>
          {!status && (
            <Button type="button" disabled={picked.size === 0} onClick={add}>
              Add selected ({picked.size})
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
