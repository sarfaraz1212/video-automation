"use client";

import { useState } from "react";

import { cn } from "cn";
import { CheckIcon, Minus, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { makeVideoAction } from "@/server/auth-actions";

type Platform = { name: string; ratio: string; defaultLength: number };

const FALLBACK_S = 58;
const GROUPS: ReadonlyArray<{ title: string; hint: string; ratios: readonly string[]; hms?: boolean }> = [
  { title: "Vertical", hint: "9:16 · phones, full screen", ratios: ["9:16"] },
  { title: "Landscape", hint: "16:9 · desktop and TV", ratios: ["16:9"], hms: true },
  { title: "Feed", hint: "4:5 and 1:1 · timeline posts", ratios: ["4:5", "1:1"] },
];

const HMS = [
  { key: "h", label: "hours", max: 99, size: "w-16" },
  { key: "m", label: "minutes", max: 59, size: "w-16" },
  { key: "s", label: "seconds", max: 59, size: "w-16" },
] as const;

const fmtLen = (total: number) => {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

/** "58", "2:58" or "1:05:00" to seconds. null when it is not a length. */
const parseLen = (text: string): number | null => {
  const parts = text.trim().split(":");
  if (parts.length > 3 || parts.some((p) => !/^\d{1,3}$/.test(p))) return null;
  const secs = parts.map(Number).reduce((acc, n) => acc * 60 + n, 0);
  return secs > 0 ? secs : null;
};

export type Started = { id: string; topic: string; platforms: string; voice: string; model: string };

const MODEL_CHOICES = [
  { id: "sonnet", name: "Sonnet", note: "Faster and lighter on your limit. Good for most videos." },
  { id: "opus", name: "Opus", note: "Best quality. Uses about 5× more of your limit." },
] as const;

export function NewVideoForm({
  platforms,
  onStarted,
}: {
  readonly platforms: ReadonlyArray<Platform>;
  readonly onStarted: (run: Started) => void;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [urls, setUrls] = useState<string[]>([""]);
  const [model, setModel] = useState<"sonnet" | "opus">("sonnet");
  const [effort, setEffort] = useState("");
  const [selected, setSelected] = useState<string[]>(["YouTube Shorts"]);
  const [lengths, setLengths] = useState<Record<string, string>>(() =>
    Object.fromEntries(platforms.map((p) => [p.name, fmtLen(p.defaultLength || FALLBACK_S)])),
  );

  // one video per distinct length, longest first: platforms of the same length share a video
  const videos = (() => {
    const byLength = new Map<number, string[]>();
    for (const name of selected) {
      const secs = parseLen(lengths[name] ?? "");
      if (!secs) return [];
      byLength.set(secs, [...(byLength.get(secs) ?? []), name]);
    }
    return [...byLength.entries()].sort((a, b) => b[0] - a[0]);
  })();

  const toggle = (name: string, on: boolean) => {
    setSelected((cur) => {
      const rest = cur.filter((n) => n !== name);
      return on ? [...rest, name] : rest;
    });
  };

  return (
    <form
      className="flex w-full flex-col gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        if (selected.length === 0) {
          setError("Pick at least one platform.");
          return;
        }
        const bad = selected.find((n) => parseLen(lengths[n] ?? "") === null);
        if (bad) {
          setError(`${bad}: write the length like 0:58 or 5:00.`);
          return;
        }
        setPending(true);
        const form = new FormData(event.currentTarget);
        try {
          const topic = String(form.get("topic") ?? "");
          const voice = String(form.get("voice") ?? "");
          const created = await makeVideoAction({
            topic,
            references: urls.map((u) => u.trim()).filter(Boolean),
            platforms: selected,
            platform_lengths: Object.fromEntries(selected.map((n) => [n, parseLen(lengths[n] ?? "") ?? FALLBACK_S])),
            voice,
            model,
            effort,
          });
          if (!created.started) {
            setError(
              "The brief is saved under Videos, but the pipeline did not start. Is n8n running, with the workflow Video pipeline (admin) active? Open the video and press Start to try again.",
            );
            setPending(false);
            return;
          }
          onStarted({
            id: created.id,
            topic,
            voice: { scratch: "Scratch voice", voicestudio: "VoiceStudio clone" }[voice] ?? "ElevenLabs Maahir",
            model: model === "opus" ? "Claude Opus" : "Claude Sonnet",
            platforms: selected.map((n) => `${n} ${lengths[n] ?? ""}`.trim()).join(" · "),
          });
        } catch {
          setError("Could not start. Is the API running?");
          setPending(false);
        }
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="topic">Who or what the video is about</FieldLabel>
          <Textarea id="topic" name="topic" required rows={4} placeholder="Hari Singh Nalwa at Jamrud" />
        </Field>
        <Field>
          <FieldLabel htmlFor="reference-0">References</FieldLabel>
          <div className="flex flex-col gap-2">
            {urls.map((url, i) => (
              // rows are positional and have no id of their own
              // biome-ignore lint/suspicious/noArrayIndexKey: the list is edited in place by position
              <div key={i} className="flex items-center gap-2">
                <Input
                  id={`reference-${i}`}
                  type="url"
                  placeholder="https://…"
                  value={url}
                  onChange={(e) => setUrls((cur) => cur.map((u, j) => (j === i ? e.target.value : u)))}
                  onPaste={(e) => {
                    // several links pasted at once (one per line): each gets its own row
                    const links = e.clipboardData.getData("text").split(/\s+/).filter(Boolean);
                    if (links.length < 2) return;
                    e.preventDefault();
                    setUrls((cur) => [
                      ...cur.slice(0, i),
                      ...(cur[i].trim() ? [cur[i]] : []),
                      ...links,
                      ...cur.slice(i + 1),
                    ]);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Remove this URL"
                  onClick={() => setUrls((cur) => (cur.length === 1 ? [""] : cur.filter((_, j) => j !== i)))}
                >
                  <Minus className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Add a URL below"
                  onClick={() => setUrls((cur) => [...cur.slice(0, i + 1), "", ...cur.slice(i + 1)])}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </Field>
        <Field>
          <div className="flex items-baseline justify-between">
            <FieldLabel>Platforms</FieldLabel>
            <span className="text-muted-foreground text-xs">
              {selected.length === 0 ? "none picked" : `${selected.length} picked`}
            </span>
          </div>
          <div className="flex flex-col gap-5">
            {GROUPS.map((group) => {
              const items = platforms.filter((p) => group.ratios.includes(p.ratio));
              if (items.length === 0) return null;
              const allOn = items.every((p) => selected.includes(p.name));
              return (
                <section key={group.title} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">
                      {group.title} <span className="text-muted-foreground text-xs font-normal">{group.hint}</span>
                    </div>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
                      onClick={() => {
                        for (const p of items) toggle(p.name, !allOn);
                      }}
                    >
                      {allOn ? "Clear" : "Select all"}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((p) => {
                      const on = selected.includes(p.name);
                      const invalid = on && parseLen(lengths[p.name] ?? "") === null;
                      return (
                        <div
                          key={p.name}
                          className={cn(
                            "flex flex-col gap-2 rounded-lg border p-3 transition-colors",
                            on ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                          )}
                        >
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggle(p.name, !on)}
                            className="flex cursor-pointer items-center gap-2 text-left text-sm font-medium"
                          >
                            <span
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                                on ? "border-primary bg-primary text-primary-foreground" : "border-input",
                              )}
                            >
                              {on ? <CheckIcon className="size-3.5" /> : null}
                            </span>
                            <span className="flex-1">{p.name}</span>
                            <Badge variant="outline">{p.ratio}</Badge>
                          </button>
                          {on && group.hms ? (
                            <div className="flex items-center gap-2 pl-6">
                              <span className="text-muted-foreground text-xs">Max length</span>
                              {HMS.map(({ key, label, max, size }) => {
                                const secs = parseLen(lengths[p.name] ?? "") ?? 0;
                                const parts = {
                                  h: Math.floor(secs / 3600),
                                  m: Math.floor((secs % 3600) / 60),
                                  s: secs % 60,
                                };
                                return (
                                  <div key={key} className="flex items-center gap-1">
                                    <Input
                                      type="number"
                                      min={0}
                                      max={max}
                                      aria-label={`${p.name} ${label}`}
                                      aria-invalid={invalid}
                                      className={cn("h-8 text-center tabular-nums", size)}
                                      value={parts[key]}
                                      onChange={(e) => {
                                        const n = Math.min(max, Math.max(0, Math.floor(Number(e.target.value) || 0)));
                                        const next = { ...parts, [key]: n };
                                        const total = next.h * 3600 + next.m * 60 + next.s;
                                        setLengths((cur) => ({ ...cur, [p.name]: fmtLen(total) }));
                                      }}
                                    />
                                    <span className="text-muted-foreground text-xs">{key}</span>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                          {on && !group.hms ? (
                            <div className="flex items-center gap-2 pl-6">
                              <span className="text-muted-foreground text-xs">Max length</span>
                              <Input
                                inputMode="numeric"
                                placeholder="0:58"
                                aria-label={`${p.name} length`}
                                aria-invalid={invalid}
                                className="h-8 w-24 text-center tabular-nums"
                                value={lengths[p.name] ?? ""}
                                onChange={(e) => setLengths((cur) => ({ ...cur, [p.name]: e.target.value }))}
                                onBlur={() => {
                                  const secs = parseLen(lengths[p.name] ?? "");
                                  if (secs) setLengths((cur) => ({ ...cur, [p.name]: fmtLen(secs) }));
                                }}
                              />
                              <span className="text-muted-foreground text-xs">min:sec</span>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
          {videos.length > 0 ? (
            <p className="text-muted-foreground text-sm">
              This makes {videos.length} video{videos.length === 1 ? "" : "s"}:{" "}
              {videos
                .map(([secs, names]) => `${fmtLen(secs)} (${names.join(", ")})`)
                .reduce(
                  (all, part, i, parts) => (i === 0 ? part : `${all}${i === parts.length - 1 ? " and " : ", "}${part}`),
                  "",
                )}
            </p>
          ) : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="voice">Voice</FieldLabel>
          <NativeSelect id="voice" name="voice" required className="w-full">
            <NativeSelectOption value="voicestudio">
              VoiceStudio clone (local; timing and comparing only)
            </NativeSelectOption>
            <NativeSelectOption value="elevenlabs">ElevenLabs Maahir</NativeSelectOption>
            <NativeSelectOption value="scratch">Scratch voice (drafts and timing only)</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel>Claude model that writes the script and scenes</FieldLabel>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MODEL_CHOICES.map((m) => {
              const on = model === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setModel(m.id)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-left transition-colors",
                    on ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                  )}
                >
                  <span className="text-sm font-medium">{m.name}</span>
                  <span className="text-muted-foreground text-xs">{m.note}</span>
                </button>
              );
            })}
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="effort">Thinking</FieldLabel>
          <NativeSelect id="effort" value={effort} onChange={(e) => setEffort(e.target.value)}>
            <NativeSelectOption value="">Default (each step keeps its own level)</NativeSelectOption>
            <NativeSelectOption value="low">Low (fastest, uses the least of your limit)</NativeSelectOption>
            <NativeSelectOption value="medium">Medium</NativeSelectOption>
            <NativeSelectOption value="high">High</NativeSelectOption>
            <NativeSelectOption value="xhigh">Extra high</NativeSelectOption>
            <NativeSelectOption value="max">Max (slowest, uses the most of your limit)</NativeSelectOption>
          </NativeSelect>
        </Field>
      </FieldGroup>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Starting…" : "Make video"}
      </Button>
    </form>
  );
}
