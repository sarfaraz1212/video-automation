"use client";

import { useMemo, useState } from "react";

import { Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Asset, AssetGroup } from "@/lib/api";

const matches = (a: Asset, q: string) => `${a.id} ${a.draws} ${a.where}`.toLowerCase().includes(q);

/** The kit's drawings by group, a search over name, description and folder, and a preview of each drawing's sheet. */
export function AssetLibrary({ groups }: { groups: AssetGroup[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Asset | null>(null);
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      groups
        .map((g) => ({ ...g, blocks: q ? g.blocks.filter((a) => matches(a, q)) : g.blocks }))
        .filter((g) => g.blocks.length),
    [groups, q],
  );

  return (
    <>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search: dogra, phula, fort, flag, kit/soldiers…"
        aria-label="Search the library"
        className="max-w-md"
      />
      {shown.length === 0 && <p className="text-muted-foreground text-sm">Nothing matches “{query}”.</p>}
      {shown.map((g) => (
        <Card key={g.id}>
          <CardHeader>
            <CardTitle>{g.title}</CardTitle>
            <CardDescription>{g.blocks.length} drawings</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {g.blocks.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm">
                  <div className="grid min-w-0 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-medium">{a.id}</span>
                      {a.status !== "approved" && <Badge variant="secondary">{a.status}</Badge>}
                    </div>
                    <p className="text-muted-foreground line-clamp-2">{a.draws}</p>
                    <p className="text-muted-foreground truncate font-mono text-xs">{a.where}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!a.preview}
                    onClick={() => setOpen(a)}
                    aria-label={`Preview ${a.id}`}
                  >
                    <Eye /> Preview
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="sm:max-w-3xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-mono">{open.id}</DialogTitle>
                <DialogDescription>{open.draws}</DialogDescription>
              </DialogHeader>
              {open.preview && (
                // biome-ignore lint/performance/noImgElement: a sheet served by the panel's proxy route
                <img
                  src={open.preview}
                  alt={`How ${open.id} looks`}
                  className="mx-auto max-h-[70vh] w-auto rounded-md border"
                />
              )}
              <p className="text-muted-foreground font-mono text-xs break-all">
                {open.where} · {open.signature}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
