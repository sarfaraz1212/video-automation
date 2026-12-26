"use client";

import { useCallback, useEffect, useState } from "react";

import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { RefreshCw, Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis } from "recharts";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { InstagramReels, type Reel } from "./instagram-reels";

type Totals = Record<string, number | null> & { follows?: Record<string, number> };
type Ranked = { key: string; value: number };
type Audience = Record<"age" | "gender" | "country" | "city", Ranked[]>;
type Point = { point: string; evidence?: string; reels?: string[] };
type Advice = {
  status: "running" | "done" | "failed";
  created_at: string;
  message: string | null;
  data: {
    summary: string;
    working: Point[];
    fix: Point[];
    try_next: string[];
    confidence?: string;
  } | null;
};
type Timing = {
  windows: { window: string; reels: number; median_views: number | null; median_engagement: number | null }[];
  best_window: string | null;
  peak_hours: number[];
  advice: string;
  reels: { id: string; title: string; posted_ist: string; window: string; views: number; age_days: number }[];
};
export type Dashboard = {
  synced: {
    started_at: string;
    status: string;
    calls: number;
    usage_pct: number | null;
    message: string | null;
  } | null;
  next_sync_at: string | null;
  profile: {
    username: string;
    name?: string;
    followers_count: number;
    follows_count: number;
    media_count: number;
    profile_picture_url?: string;
  } | null;
  totals_7d: Totals | null;
  totals_30d: Totals | null;
  audience: { followers: Audience; engaged: Audience } | null;
  online: { hour: number; value: number }[] | null;
  timing: Timing;
  advice: Advice | null;
  days: { day: string; reach?: number; follower_count?: number }[];
  followers: { at: string; followers: number }[];
  posts: Reel[];
};

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en");
const show = (n: number | null | undefined) => (n == null ? "–" : compact.format(n));
const GENDER: Record<string, string> = { F: "Women", M: "Men", U: "Not given" };
const HOURS: Record<string, string> = {
  Morning: "6 AM–12 PM",
  Afternoon: "12–5 PM",
  Evening: "5–9 PM",
  Night: "9 PM–6 AM",
};
const ampm = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

const message = async (res: Response) => {
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  return body.error?.message ?? `The API answered ${res.status}.`;
};

/** The Instagram analytics page. It reads only our database; the Sync button is the one thing that calls Instagram. */
export function InstagramDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [failure, setFailure] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/insights/instagram/dashboard", { cache: "no-store", signal: ctrl.signal })
      .then(async (res) => (res.ok ? setData(await res.json()) : setFailure(await message(res))))
      .catch(() => ctrl.signal.aborted || setFailure("Could not reach the API."));
    const timer = setInterval(() => tick((n) => n + 1), 30_000); // keeps "synced 5 min ago" and the wait current
    return () => {
      ctrl.abort();
      clearInterval(timer);
    };
  }, []);

  // While Claude writes the suggestions (a minute or two, longer if the pipeline is using Claude), look again every 20 s.
  const writing = data?.advice?.status === "running";
  useEffect(() => {
    if (!writing) return;
    const timer = setInterval(async () => {
      const res = await fetch("/api/insights/instagram/dashboard", { cache: "no-store" }).catch(() => null);
      if (res?.ok) setData(await res.json());
    }, 20_000);
    return () => clearInterval(timer);
  }, [writing]);

  const advise = useCallback(async () => {
    const res = await fetch("/api/insights/instagram/advice", { method: "POST", cache: "no-store" }).catch(() => null);
    if (res?.ok) setData(await res.json());
    else toast.error("Could not start the suggestions.");
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/insights/instagram/sync", { method: "POST", cache: "no-store" });
      if (!res.ok) {
        toast.error(await message(res));
        return;
      }
      const next: Dashboard = await res.json();
      setData(next);
      setFailure("");
      if (next.synced?.status === "done") toast.success(`Synced: ${next.synced.calls} calls to Instagram.`);
      else toast.warning(next.synced?.message ?? "The sync did not finish.");
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setSyncing(false);
    }
  }, []);

  if (failure) return <p className="text-destructive text-sm">{failure}</p>;
  if (!data) return <Skeleton className="h-96 w-full" />;

  const wait = data.next_sync_at ? Math.ceil((parseISO(data.next_sync_at).getTime() - Date.now()) / 60_000) : 0;
  const syncButton = (
    <Button onClick={sync} disabled={syncing || wait > 0}>
      {syncing ? <Spinner /> : <RefreshCw />}
      {syncing ? "Syncing…" : wait > 0 ? `Sync again in ${wait} min` : "Sync"}
    </Button>
  );

  if (!data.profile) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No Instagram data yet</EmptyTitle>
          <EmptyDescription>
            Sync reads your account, reels and audience from Instagram once and saves them here. About 20 calls; this
            page never calls Instagram on its own.
          </EmptyDescription>
        </EmptyHeader>
        {syncButton}
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Header data={data} syncButton={syncButton} />
      <Suggestions advice={data.advice} posts={data.posts} onRetry={advise} />
      <Kpis week={data.totals_7d} month={data.totals_30d} />
      <div className="grid gap-4 xl:grid-cols-2">
        <DayChart
          title="Accounts reached, by day"
          description="Unique accounts that saw your content each day (Pacific days, as Instagram counts them). Solid bars: days a reel went up."
          rows={data.days.slice(-30)}
          dataKey="reach"
          marks={new Set(data.posts.map((p) => p.posted_day))}
        />
        <DayChart
          title="New followers, by day"
          description="Accounts that started following you each day."
          rows={data.days.slice(-30)}
          dataKey="follower_count"
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <BestTime timing={data.timing} />
        <OnlineChart hours={data.online ?? []} />
      </div>
      <InstagramReels posts={data.posts} />
      <AudienceCard audience={data.audience} />
    </div>
  );
}

function Header({ data, syncButton }: { data: Dashboard; syncButton: React.ReactNode }) {
  const p = data.profile;
  const s = data.synced;
  if (!p) return null;
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-4">
        <Avatar className="size-14">
          <AvatarImage src={p.profile_picture_url} alt="" />
          <AvatarFallback>{p.username.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{p.name ?? p.username}</p>
          <p className="text-muted-foreground text-sm">
            @{p.username} · {whole.format(p.followers_count)} followers · {p.media_count} posts
          </p>
          {s ? (
            <p className="text-muted-foreground text-xs">
              Synced {formatDistanceToNowStrict(parseISO(s.started_at), { addSuffix: true })} · {s.calls} calls ·
              Instagram usage {s.usage_pct ?? 0}%{s.status !== "done" && s.message ? ` · ${s.message}` : ""}
            </p>
          ) : null}
        </div>
        {syncButton}
      </CardContent>
    </Card>
  );
}

const KPIS: { key: string; label: string; hint: string }[] = [
  { key: "views", label: "Views", hint: "Times your content was played or shown" },
  { key: "reach", label: "Accounts reached", hint: "Unique accounts that saw it" },
  { key: "accounts_engaged", label: "Accounts engaged", hint: "Accounts that liked, commented, shared or saved" },
  { key: "total_interactions", label: "Interactions", hint: "Likes, comments, shares, saves and replies" },
  { key: "shares", label: "Shares", hint: "Times your content was sent on" },
  { key: "saves", label: "Saves", hint: "Times it was saved" },
  { key: "profile_views", label: "Profile visits", hint: "Times your profile was opened" },
  { key: "follows", label: "Follows", hint: "New follows, and unfollows, in the period" },
];

function Kpis({ week, month }: { week: Totals | null; month: Totals | null }) {
  const [range, setRange] = useState<"7" | "30">("30");
  const t = range === "7" ? week : month;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Account totals</h2>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={range}
          onValueChange={(v) => v && setRange(v as "7" | "30")}
        >
          <ToggleGroupItem value="7">Last 7 days</ToggleGroupItem>
          <ToggleGroupItem value="30">Last 30 days</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((k) => {
          const follows = t?.follows ?? {};
          const value =
            k.key === "follows"
              ? show(follows.FOLLOWER ?? null)
              : show((t?.[k.key] as number | null | undefined) ?? null);
          const sub =
            k.key === "follows" && follows.NON_FOLLOWER != null
              ? `${whole.format(follows.NON_FOLLOWER)} unfollows`
              : k.hint;
          return (
            <Card key={k.key} className="gap-2">
              <CardHeader>
                <CardTitle className="text-muted-foreground text-sm font-normal">{k.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl leading-none tracking-tight">{value}</p>
                <p className="text-muted-foreground mt-1 text-xs">{sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function DayChart({
  title,
  description,
  rows,
  dataKey,
  marks,
}: {
  title: string;
  description: string;
  rows: Dashboard["days"];
  dataKey: "reach" | "follower_count";
  marks?: Set<string>; // days to show solid; the rest are faded
}) {
  const config = { [dataKey]: { label: title.split(",")[0], color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">No days yet.</p>
        ) : (
          <ChartContainer config={config} className="h-56 w-full">
            <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={(d: string) => d.slice(5)}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
              <Bar dataKey={dataKey} fill={`var(--color-${dataKey})`} radius={4}>
                {marks ? rows.map((r) => <Cell key={r.day} fillOpacity={marks.has(r.day) ? 1 : 0.4} />) : null}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

/** Claude's suggestions for the next videos, from the last sync's numbers. "To fix" is empty unless the numbers show a problem. */
function Suggestions({ advice, posts, onRetry }: { advice: Advice | null; posts: Reel[]; onRetry: () => void }) {
  const name = (id: string) => posts.find((p) => p.id === id)?.title || "a reel";
  const d = advice?.data;
  let body: React.ReactNode;
  if (!advice) {
    body = <p className="text-muted-foreground text-sm">Written after each sync.</p>;
  } else if (advice.status === "running") {
    body = (
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <Spinner /> Claude is reading your reels' numbers…
      </p>
    );
  } else if (advice.status === "failed" || !d) {
    body = <p className="text-destructive text-sm">The suggestions could not be written: {advice.message}</p>;
  } else {
    const list = (title: string, items: Point[], empty: string) => (
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{title}</p>
        {items.length === 0 ? <p className="text-muted-foreground text-sm">{empty}</p> : null}
        <ul className="flex flex-col gap-2">
          {items.map((x) => (
            <li key={x.point} className="text-sm">
              {x.point}
              {x.evidence ? <span className="text-muted-foreground block text-xs">{x.evidence}</span> : null}
              {x.reels?.length ? (
                <span className="text-muted-foreground block text-xs">Seen in: {x.reels.map(name).join("; ")}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    );
    body = (
      <div className="flex flex-col gap-4">
        <p className="text-sm">{d.summary}</p>
        <div className="grid gap-6 md:grid-cols-3">
          {list("Working", d.working, "Nothing stands out yet.")}
          {list("To fix", d.fix, "Nothing clearly wrong in the numbers.")}
          {list(
            "Try next",
            d.try_next.map((t) => ({ point: t })),
            "No suggestions this time.",
          )}
        </div>
      </div>
    );
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="size-4" aria-hidden /> Suggestions for your next videos
          </CardTitle>
          <CardDescription>
            Written by Claude from your reels' numbers after each sync. It names a problem only when the numbers show
            one.
            {d?.confidence ? ` Confidence: ${d.confidence}.` : ""}
            {advice?.status === "done"
              ? ` Written ${formatDistanceToNowStrict(parseISO(advice.created_at), { addSuffix: true })}.`
              : ""}
          </CardDescription>
        </div>
        {advice?.status !== "running" ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            {advice ? "Write again" : "Write now"}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}

/** When to post: the reels' posting times (Indian time) against their views, and what that suggests. */
function BestTime({ timing }: { timing: Timing }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Best time to post</CardTitle>
        <CardDescription>{timing.advice || "Sync to see when your reels do best."}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Posted in the</TableHead>
              <TableHead className="text-right">Reels</TableHead>
              <TableHead className="text-right">Typical views</TableHead>
              <TableHead className="text-right">Typical engagement</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {timing.windows.map((w) => (
              <TableRow key={w.window}>
                <TableCell>
                  {w.window} <span className="text-muted-foreground text-xs">{HOURS[w.window]} IST</span>
                  {w.window === timing.best_window ? (
                    <Badge variant="secondary" className="ml-2">
                      Best so far
                    </Badge>
                  ) : null}
                </TableCell>
                <TableCell className="text-right tabular-nums">{w.reels}</TableCell>
                <TableCell className="text-right tabular-nums">{show(w.median_views)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {w.median_engagement == null ? "–" : `${w.median_engagement.toFixed(1)}%`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">Each reel, when it went up (IST)</p>
          {[...timing.reels]
            .sort((a, b) => b.views - a.views)
            .map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-sm">
                <span className="w-32 shrink-0 tabular-nums">{r.posted_ist}</span>
                <span className="min-w-0 flex-1 truncate">{r.title || "(no caption)"}</span>
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {show(r.views)} views · {Math.round(r.age_days)}d old
                </span>
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}

function OnlineChart({ hours }: { hours: { hour: number; value: number }[] }) {
  const config = { value: { label: "Followers online", color: "var(--chart-1)" } } satisfies ChartConfig;
  const best = [...hours]
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((h) => ampm(h.hour));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">When your followers are online</CardTitle>
        <CardDescription>
          Indian time.{" "}
          {best.length && hours.some((h) => h.value)
            ? `Busiest hours: ${best.join(", ")}.`
            : "Instagram has not given this yet."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hours.some((h) => h.value) ? (
          <ChartContainer config={config} className="h-56 w-full">
            <BarChart accessibilityLayer data={hours} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="hour"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(h: number) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    hideIndicator
                    labelFormatter={(_, p) => `${ampm(p?.[0]?.payload?.hour ?? 0)} IST`}
                  />
                }
              />
              <Bar dataKey="value" fill="var(--color-value)" radius={4} />
            </BarChart>
          </ChartContainer>
        ) : null}
      </CardContent>
    </Card>
  );
}

function AudienceCard({ audience }: { audience: Dashboard["audience"] }) {
  const [who, setWho] = useState<"followers" | "engaged">("followers");
  const a = audience?.[who];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Audience</CardTitle>
        <CardDescription>This month. Instagram leaves out groups too small to report.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Tabs value={who} onValueChange={(v) => setWho(v as "followers" | "engaged")}>
          <TabsList>
            <TabsTrigger value="followers">Followers</TabsTrigger>
            <TabsTrigger value="engaged">Engaged accounts</TabsTrigger>
          </TabsList>
        </Tabs>
        {a ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <Ranking title="Age" rows={[...a.age].sort((x, y) => x.key.localeCompare(y.key))} />
            <Ranking title="Gender" rows={a.gender.map((g) => ({ ...g, key: GENDER[g.key] ?? g.key }))} />
            <Ranking title="Top countries" rows={a.country.slice(0, 6)} />
            <Ranking title="Top cities" rows={a.city.slice(0, 6)} />
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">Not synced yet.</p>
        )}
      </CardContent>
    </Card>
  );
}

/** A labelled share list: name, a thin bar for its share and the number. Read as a list, not a chart. */
function Ranking({ title, rows }: { title: string; rows: Ranked[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-xs">{title}</p>
      {rows.length === 0 ? <p className="text-muted-foreground text-xs">Not enough people to show.</p> : null}
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-2 text-sm">
          <span className="w-28 truncate">{r.key}</span>
          <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            <div className="bg-chart-1 h-full rounded-full" style={{ width: `${(100 * r.value) / total}%` }} />
          </div>
          <span className="text-muted-foreground w-12 text-right tabular-nums">
            {Math.round((100 * r.value) / total)}%
          </span>
        </div>
      ))}
    </div>
  );
}
