"use client";

import { useState } from "react";

import { cn } from "cn";
import { Eye, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Asset, AssetGroup } from "@/lib/api";

// what a click puts in the note: the drawing's name and file (scripts/edit_agent.py reads this form)
const token = (a: Asset) => `\`${a.id}\` (${a.where})`;

/** The library's drawings: a click adds one to the note, the eye shows it large. Drawings already in the note are outlined. */
export function AssetPicker({
  groups,
  text,
  onAdd,
}: {
  groups: AssetGroup[];
  text: string;
  onAdd: (token: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Asset | null>(null);
  const q = query.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, blocks: g.blocks.filter((a) => `${a.id} ${a.draws} ${a.where}`.toLowerCase().includes(q)) }))
    .filter((g) => g.blocks.length);

  return (
    <div className="grid gap-2 rounded-md border p-3">
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search: soldier, mughal, horse, elephant, flag…"
        aria-label="Search the library"
      />
      <div className="grid max-h-[28rem] gap-3 overflow-y-auto text-sm">
        {shown.length === 0 && <p className="text-muted-foreground">Nothing matches “{query}”.</p>}
        {shown.map((g) => (
          <div key={g.id} className="grid gap-1 md:grid-cols-2 2xl:grid-cols-3">
            <p className="text-muted-foreground col-span-full text-xs font-medium">{g.title}</p>
            {g.blocks.map((a) => (
              <div
                key={a.id}
                className={cn("flex items-start gap-1 rounded-md border border-transparent", {
                  "border-primary bg-muted": text.includes(token(a)),
                })}
              >
                <button
                  type="button"
                  onClick={() => onAdd(token(a))}
                  title="Add to the note"
                  className="hover:bg-muted flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-md p-2 text-left"
                >
                  {a.preview && (
                    // biome-ignore lint/performance/noImgElement: a sheet served by the panel's proxy route
                    <img src={a.preview} alt="" loading="lazy" className="h-24 w-24 rounded border object-contain" />
                  )}
                  <span className="grid min-w-0 gap-0.5">
                    <span className="font-mono font-medium">{a.id}</span>
                    <span className="text-muted-foreground line-clamp-3 text-xs">{a.draws}</span>
                  </span>
                </button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="m-1"
                  disabled={!a.preview}
                  onClick={() => setOpen(a)}
                  aria-label={`Preview ${a.id}`}
                >
                  <Eye />
                </Button>
              </div>
            ))}
          </div>
        ))}
      </div>
      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="sm:max-w-3xl">
          {open?.preview && (
            <>
              <DialogHeader>
                <DialogTitle className="font-mono">{open.id}</DialogTitle>
                <DialogDescription>{open.draws}</DialogDescription>
              </DialogHeader>
              {/* biome-ignore lint/performance/noImgElement: a sheet served by the panel's proxy route */}
              <img
                src={open.preview}
                alt={`How ${open.id} looks`}
                className="mx-auto max-h-[70vh] w-auto rounded-md border"
              />
              <Button
                type="button"
                onClick={() => {
                  onAdd(token(open));
                  setOpen(null);
                }}
              >
                <Plus /> Add to the note
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
