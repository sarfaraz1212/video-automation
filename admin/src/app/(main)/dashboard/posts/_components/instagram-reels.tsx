"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import { format, parseISO } from "date-fns";
import { ArrowDown, ExternalLink } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type Reel = {
  id: string;
  run_id: string | null;
  title: string;
  kind: string | null;
  url: string;
  thumbnail: string;
  posted_at: string;
  measured_at: string | null;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  interactions: number | null;
  avg_watch_s: number | null;
  duration_s: number | null;
  watch_pct: number | null;
  posted_day: string;
  age_days: number;
  watch_hours: number | null;
  skip_rate: number | null;
  engagement_rate: number | null;
  share_rate: number | null;
  save_rate: number | null;
  history: { at: string; views: number | null }[];
};

type Col = { key: keyof Reel; label: string; title: string; fmt: (v: number) => string };

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const n = (v: number) => compact.format(v);
const pct = (v: number) => `${v.toFixed(1)}%`;
const COLS: Col[] = [
  { key: "views", label: "Views", title: "Times it was played", fmt: n },
  { key: "reach", label: "Reach", title: "Unique accounts that saw it", fmt: n },
  { key: "likes", label: "Likes", title: "Likes", fmt: n },
  { key: "comments", label: "Comments", title: "Comments", fmt: n },
  { key: "shares", label: "Shares", title: "Times it was sent on", fmt: n },
  { key: "saves", label: "Saves", title: "Times it was saved", fmt: n },
  { key: "avg_watch_s", label: "Avg watch", title: "Average time watched, in seconds", fmt: (v) => `${v}s` },
  { key: "watch_pct", label: "Watched", title: "Average watch time as a share of the reel's length", fmt: pct },
  { key: "skip_rate", label: "Skip rate", title: "Share of views that swiped away in the first 3 seconds", fmt: pct },
  { key: "engagement_rate", label: "Engagement", title: "Interactions per account reached", fmt: pct },
  { key: "share_rate", label: "Share rate", title: "Shares per account reached", fmt: pct },
];

/** Every post with its latest numbers, newest first; a column header sorts by it. */
export function InstagramReels({ posts }: { posts: Reel[] }) {
  const [sort, setSort] = useState<keyof Reel>("posted_at");
  const rows = useMemo(
    () =>
      [...posts].sort((a, b) => {
        const x = a[sort];
        const y = b[sort];
        if (x == null) return 1;
        if (y == null) return -1;
        return x < y ? 1 : x > y ? -1 : 0;
      }),
    [posts, sort],
  );
  const head = (key: keyof Reel, label: string, title: string) => (
    <TableHead key={key} className="text-right">
      <button type="button" title={title} onClick={() => setSort(key)} className="inline-flex items-center gap-1">
        {label}
        {sort === key ? <ArrowDown className="size-3" aria-label="sorted, highest first" /> : null}
      </button>
    </TableHead>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Reels and posts</CardTitle>
        <CardDescription>
          Lifetime numbers as of the last sync. Click a column to sort by it, or a post for its full analytics.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Post</TableHead>
              <TableHead>
                <button type="button" onClick={() => setSort("posted_at")} className="inline-flex items-center gap-1">
                  Posted
                  {sort === "posted_at" ? <ArrowDown className="size-3" aria-label="sorted, newest first" /> : null}
                </button>
              </TableHead>
              {COLS.map((c) => head(c.key, c.label, c.title))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <div className="flex max-w-80 items-center gap-2">
                    <Link
                      href={`/dashboard/posts/instagram/${r.id}`}
                      className="flex min-w-0 items-center gap-3 hover:underline"
                    >
                      {r.thumbnail ? (
                        // Instagram's CDN address: it expires after some days, and the next sync renews it.
                        // biome-ignore lint/performance/noImgElement: a remote, short-lived image; next/image would need its host allowed
                        <img
                          src={r.thumbnail}
                          alt=""
                          className="bg-muted h-14 w-10 shrink-0 rounded object-cover"
                          onError={(e) => {
                            e.currentTarget.style.visibility = "hidden";
                          }}
                        />
                      ) : null}
                      <span className="line-clamp-2 text-sm">{r.title || "(no caption)"}</span>
                    </Link>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground shrink-0"
                      aria-label="Open on Instagram"
                      title="Open on Instagram"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground whitespace-nowrap text-sm">
                  {format(parseISO(r.posted_at), "d MMM yyyy")}
                </TableCell>
                {COLS.map((c) => {
                  const v = r[c.key] as number | null;
                  return (
                    <TableCell key={c.key} className="text-right tabular-nums">
                      {v == null ? "–" : c.fmt(v)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
