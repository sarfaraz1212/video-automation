"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { format, parseISO } from "date-fns";
import { ArrowLeft, ExternalLink, ImageUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { Reel } from "./instagram-reels";

type Shot = { image: string; taken_at: string } | null;
type Typical = Partial<Record<keyof Reel, number | null>>;
type Detail = {
  post: Reel & { posted_ist: string };
  rank: number | null;
  of: number;
  typical: Typical;
  compared_with: number;
  growth: { hours: number; views: number | null }[];
  around: { day: string; reach?: number }[];
  retention: Shot;
};

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const n = (v: number) => compact.format(v);
const pct = (v: number) => `${v.toFixed(1)}%`;
const secs = (v: number) => `${v.toFixed(1)}s`;

// lower: a smaller number is the better one (skip rate)
const ROWS: { key: keyof Reel; label: string; fmt: (v: number) => string; lower?: boolean }[] = [
  { key: "views", label: "Views", fmt: n },
  { key: "reach", label: "Accounts reached", fmt: n },
  { key: "skip_rate", label: "Skipped in the first 3 s", fmt: pct, lower: true },
  { key: "avg_watch_s", label: "Average watch", fmt: secs },
  { key: "watch_pct", label: "Share of the reel watched", fmt: pct },
  { key: "engagement_rate", label: "Engagement (per account reached)", fmt: pct },
  { key: "share_rate", label: "Shares per account reached", fmt: pct },
  { key: "save_rate", label: "Saves per account reached", fmt: pct },
  { key: "likes", label: "Likes", fmt: n },
  { key: "comments", label: "Comments", fmt: n },
  { key: "shares", label: "Shares", fmt: n },
  { key: "saves", label: "Saves", fmt: n },
];

/** One reel's analytics, from the database only (Sync on the Instagram page fills it). */
export function ReelDetail({ id, videos }: { id: string; videos: { id: string; title: string }[] }) {
  const [data, setData] = useState<Detail | null>(null);
  const [failure, setFailure] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/insights/instagram/reels/${encodeURIComponent(id)}`, { cache: "no-store", signal: ctrl.signal })
      .then(async (res) => {
        if (res.ok) return setData(await res.json());
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        setFailure(body.error?.message ?? `The API answered ${res.status}.`);
      })
      .catch(() => ctrl.signal.aborted || setFailure("Could not reach the API."));
    return () => ctrl.abort();
  }, [id]);

  const back = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href="/dashboard/posts?platform=instagram">
        <ArrowLeft />
        Instagram
      </Link>
    </Button>
  );
  if (failure)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p className="text-destructive text-sm">{failure}</p>
      </div>
    );
  if (!data) return <Skeleton className="h-96 w-full" />;

  const p = data.post;
  return (
    <div className="flex flex-col gap-4">
      {back}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          {p.thumbnail ? (
            // biome-ignore lint/performance/noImgElement: Instagram's short-lived CDN address; the next sync renews it
            <img src={p.thumbnail} alt="" className="bg-muted h-24 w-16 shrink-0 rounded object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-medium tracking-tight">{p.title || "(no caption)"}</h1>
            <p className="text-muted-foreground text-sm">
              Posted {p.posted_ist}
              {p.duration_s ? ` · ${Math.round(p.duration_s)}s long` : ""}
            </p>
            <MadeFrom
              id={p.id}
              runId={p.run_id}
              videos={videos}
              onSaved={(run_id) => setData({ ...data, post: { ...p, run_id } })}
            />
            {data.rank ? (
              <Badge variant="secondary" className="mt-2">
                #{data.rank} of {data.of} by views
              </Badge>
            ) : null}
          </div>
          <Button variant="outline" asChild>
            <a href={p.url} target="_blank" rel="noreferrer">
              <ExternalLink />
              Open on Instagram
            </a>
          </Button>
        </CardContent>
      </Card>
      <Hook post={p} typical={data.typical} />
      <Retention id={p.id} shot={data.retention} onSaved={(retention) => setData({ ...data, retention })} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Growth growth={data.growth} />
        <Around rows={data.around} day={p.posted_day} />
      </div>
      <Compare post={p} typical={data.typical} others={data.compared_with} />
    </div>
  );
}

/** The hook: how many swiped away in the first 3 seconds, and how much of the reel the rest watched. */
function Hook({ post, typical }: { post: Reel; typical: Typical }) {
  const skip = post.skip_rate;
  const usual = typical.skip_rate;
  const verdict =
    skip == null || usual == null
      ? "Instagram has not given a skip rate for this reel yet."
      : skip <= usual
        ? "The opening held people better than your usual reel."
        : "More people swiped away early than on your usual reel: the first 3 seconds are the place to work on.";
  const tiles = [
    {
      label: "Skipped in the first 3 s",
      value: skip == null ? "–" : pct(skip),
      sub: usual == null ? "" : `Your usual reel: ${pct(usual)}`,
    },
    {
      label: "Average watch",
      value: post.avg_watch_s == null ? "–" : secs(post.avg_watch_s),
      sub: post.duration_s ? `of ${Math.round(post.duration_s)}s` : "Length not read yet: Sync reads it",
    },
    {
      label: "Share of the reel watched",
      value: post.watch_pct == null ? "–" : pct(post.watch_pct),
      sub: typical.watch_pct == null ? "" : `Your usual reel: ${pct(typical.watch_pct)}`,
    },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Hook and watch time</CardTitle>
        <CardDescription>{verdict}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-lg border p-4">
            <p className="text-muted-foreground text-sm">{t.label}</p>
            <p className="mt-1 text-2xl leading-none tracking-tight">{t.value}</p>
            <p className="text-muted-foreground mt-1 text-xs">{t.sub}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Views at each sync, by hours since posting. Instagram gives no per-reel daily views, so syncs are the points. */
function Growth({ growth }: { growth: Detail["growth"] }) {
  const config = { views: { label: "Views", color: "var(--chart-1)" } } satisfies ChartConfig;
  const label = (h: number) => (h < 48 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">How its views grew</CardTitle>
        <CardDescription>
          {growth.length < 2
            ? "One measurement so far. Each Sync adds a point, so the curve fills in over the coming days."
            : "Views at each sync, by time since it went up."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-56 w-full">
          <LineChart accessibilityLayer data={growth} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="hours"
              type="number"
              domain={[0, "dataMax"]}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={label}
            />
            <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => n(v)} />
            <ChartTooltip
              content={
                <ChartTooltipContent labelFormatter={(_, q) => `${label(q?.[0]?.payload?.hours ?? 0)} after posting`} />
              }
            />
            <Line dataKey="views" stroke="var(--color-views)" strokeWidth={2} dot={{ r: 4 }} />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

/** The account's daily reach from three days before to ten after; the day it went up is solid. */
function Around({ rows, day }: { rows: Detail["around"]; day: string }) {
  const config = { reach: { label: "Accounts reached", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Your account's reach around it</CardTitle>
        <CardDescription>
          Accounts reached each day, whole account (Pacific days). The solid bar is the day this reel went up.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">Instagram keeps 30 days of this; these days are not synced.</p>
        ) : (
          <ChartContainer config={config} className="h-56 w-full">
            <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(d: string) => d.slice(5)}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
              <Bar dataKey="reach" fill="var(--color-reach)" radius={4}>
                {rows.map((r) => (
                  <Cell key={r.day} fillOpacity={r.day === day ? 1 : 0.4} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

/** This reel against the median of your other reels, metric by metric. */
function Compare({ post, typical, others }: { post: Reel; typical: Typical; others: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Against your usual reel</CardTitle>
        <CardDescription>
          {others
            ? `"Usual" is the middle value of your other ${others} reels. Older reels have had longer to collect views.`
            : "No other reels to compare with yet."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Measure</TableHead>
              <TableHead className="text-right">This reel</TableHead>
              <TableHead className="text-right">Your usual reel</TableHead>
              <TableHead className="text-right">Difference</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((r) => {
              const v = post[r.key] as number | null;
              const u = typical[r.key] ?? null;
              const diff = v != null && u ? Math.round((100 * (v - u)) / u) : null;
              const better = diff == null || diff === 0 ? "" : diff > 0 !== Boolean(r.lower) ? "better" : "worse";
              return (
                <TableRow key={r.key}>
                  <TableCell>{r.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{v == null ? "–" : r.fmt(v)}</TableCell>
                  <TableCell className="text-muted-foreground text-right tabular-nums">
                    {u == null ? "–" : r.fmt(u)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {diff == null ? "–" : `${diff > 0 ? "+" : ""}${diff}%`}
                    {better ? <span className="text-muted-foreground ml-1 text-xs">{better}</span> : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/** The retention graph from the Instagram app. Its API does not give the curve, so the user uploads a screenshot. */
function Retention({ id, shot, onSaved }: { id: string; shot: Shot; onSaved: (s: Shot) => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4_000_000) {
      toast.error("The screenshot is over 4 MB.");
      return;
    }
    setBusy(true);
    try {
      const image = await new Promise<string>((ok, fail) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = fail;
        r.readAsDataURL(file);
      });
      const res = await fetch(`/api/insights/instagram/reels/${encodeURIComponent(id)}/retention`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.error?.message ?? `The API answered ${res.status}.`);
        return;
      }
      onSaved(body);
      toast.success("Retention graph saved.");
    } catch {
      toast.error("Could not upload the screenshot.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  // A screenshot copied to the clipboard can be pasted anywhere on the page with Ctrl+V.
  const latest = useRef(upload);
  latest.current = upload;
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (file) void latest.current(file);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Retention graph</CardTitle>
        <CardDescription>
          {shot
            ? `From the Instagram app, saved ${format(parseISO(shot.taken_at), "d MMM yyyy, HH:mm")}.`
            : "Instagram shows this graph only in its app, not to other programs. In the app, open this reel, tap View insights, scroll to the retention graph and take a screenshot. Then upload it here, or paste it with Ctrl+V."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        {shot ? (
          // biome-ignore lint/performance/noImgElement: a data: URL from our own database
          <img
            src={shot.image}
            alt="This reel's retention graph, from the Instagram app"
            className="max-h-[36rem] max-w-full rounded-lg border"
          />
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => void upload(e.target.files?.[0])}
        />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          <ImageUp />
          {busy ? "Uploading…" : shot ? "Replace screenshot" : "Upload screenshot"}
        </Button>
      </CardContent>
    </Card>
  );
}

const NONE = "none";

/** Which pipeline video this post was made from; the Videos list shows a green tick for it. */
function MadeFrom({
  id,
  runId,
  videos,
  onSaved,
}: {
  id: string;
  runId: string | null;
  videos: { id: string; title: string }[];
  onSaved: (runId: string | null) => void;
}) {
  const save = async (value: string) => {
    const run_id = value === NONE ? null : value;
    const res = await fetch(`/api/insights/instagram/reels/${encodeURIComponent(id)}/link`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ run_id }),
    }).catch(() => null);
    if (!res?.ok) {
      toast.error("Could not save which video this is.");
      return;
    }
    onSaved(run_id);
    toast.success(run_id ? "Linked to the pipeline video." : "Unlinked.");
  };
  return (
    <div className="mt-2 flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Made from</span>
      <Select value={runId ?? NONE} onValueChange={(v) => void save(v)}>
        <SelectTrigger size="sm" className="w-64" aria-label="The pipeline video this post was made from">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>Not linked</SelectItem>
          {videos.map((v) => (
            <SelectItem key={v.id} value={v.id}>
              {v.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
