"use client";

import { useCallback, useEffect, useState } from "react";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

export type Reupload = {
  job_id: string;
  status: string;
  video_id: string | null;
  delete_old: boolean;
  old_deleted: boolean;
};
export type VideoFlag = {
  id: string;
  low: string[];
  reuploadable: boolean;
  reupload: Reupload | null;
  age_days: number;
};
type Report = {
  video: VideoFlag & { title: string; views: number | null };
  totals: Record<string, number | null>;
  daily?: { day: string; views: number }[];
  sources?: { insightTrafficSourceType: string; views: number }[];
  impressions?: { supported: boolean; count?: number; ctr?: number; reason?: string };
  note: string;
};

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const SOURCE: Record<string, string> = {
  SHORTS: "Shorts feed",
  YT_SEARCH: "YouTube search",
  RELATED_VIDEO: "Suggested",
  EXT_URL: "External",
  YT_CHANNEL: "Channel page",
  NOTIFICATION: "Notifications",
  NO_LINK_OTHER: "Direct / other",
  YT_OTHER_PAGE: "Other YouTube pages",
};

const fail = async (res: Response) => {
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  return body.error?.message ?? `The API answered ${res.status}.`;
};

/** One request for every YouTube video's low-views flag, keyed by video id. Empty when YouTube is not connected. */
export function useVideoFlags(): { flags: Map<string, VideoFlag>; reload: () => void } {
  const [flags, setFlags] = useState<Map<string, VideoFlag>>(new Map());
  const reload = useCallback(() => {
    void Promise.all(
      ["youtube"].map(
        (
          p, // Instagram numbers come only from the Instagram tab's synced data, never live from here
        ) =>
          fetch(`/api/insights/${p}/videos`, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : { items: [] }))
            .then((b: { items: VideoFlag[] }) => b.items)
            .catch(() => [] as VideoFlag[]),
      ),
    ).then((lists) => setFlags(new Map(lists.flat().map((v) => [v.id, v]))));
  }, []);
  useEffect(reload, [reload]);
  return { flags, reload };
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-lg font-medium">{value}</p>
    </div>
  );
}

function Bars({ daily }: { daily: NonNullable<Report["daily"]> }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  return (
    <div className="flex h-28 items-end gap-1" role="img" aria-label="Views per day">
      {daily.map((d) => (
        <div
          key={d.day}
          className="bg-primary/70 min-w-1 flex-1 rounded-t"
          style={{ height: `${(d.views / max) * 100}%` }}
          title={`${d.day}: ${d.views} views`}
        />
      ))}
    </div>
  );
}

export function VideoInsights({
  id,
  platform,
  title,
  onClose,
  onChanged,
}: {
  id: string | null;
  platform: "youtube" | "instagram";
  title: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [deleteOld, setDeleteOld] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReport(null);
    setError("");
    setNewTitle(title);
    setDeleteOld(false);
    if (!id) return;
    let live = true;
    fetch(`/api/insights/${platform}/videos/${id}`, { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as Report) : Promise.reject(await fail(r))))
      .then((b) => live && setReport(b))
      .catch((e: unknown) => live && setError(typeof e === "string" ? e : "Could not reach the API."));
    return () => {
      live = false;
    };
  }, [id, platform, title]);

  const reupload = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/insights/${platform}/videos/${id}/reupload`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() || null, delete_old: deleteOld }),
      });
      if (!res.ok) return toast.error(await fail(res));
      const out = (await res.json()) as { created: boolean };
      toast.success(
        out.created ? "Upload queued from the same render." : "A re-upload of this video is already on its way.",
      );
      onChanged();
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setBusy(false);
    }
  };

  const v = report?.video;
  const t = report?.totals;
  const num = (k: string) => (t?.[k] == null ? "–" : compact.format(t[k] as number));
  const open = v?.reupload && !["PUBLISHED", "FAILED", "CANCELLED"].includes(v.reupload.status);
  return (
    <Sheet open={id !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="pr-6 leading-snug">{title}</SheetTitle>
          <SheetDescription>
            {v
              ? `${v.age_days} days old${v.views == null ? "" : ` · ${v.views.toLocaleString("en")} views`}`
              : "How this video is doing"}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 p-4">
          {error && <p className="text-destructive text-sm">{error}</p>}
          {!report && !error && <Skeleton className="h-64 w-full" />}
          {report && v && (
            <>
              {v.low.length > 0 && (
                <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                  Low: {v.low.join("; ")}.
                </p>
              )}
              {platform === "instagram" ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Stat label="Views" value={num("views")} />
                  <Stat label="Accounts reached" value={num("reach")} />
                  <Stat
                    label="Avg watch (s)"
                    value={t?.avg_watch_seconds == null ? "–" : String(t.avg_watch_seconds)}
                  />
                  <Stat label="Watch time (min)" value={num("watch_minutes")} />
                  <Stat label="Likes / comments" value={`${num("likes")} / ${num("comments")}`} />
                  <Stat label="Shares" value={num("shares")} />
                  <Stat label="Saves" value={num("saves")} />
                  <Stat label="Interactions" value={num("interactions")} />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <Stat label="Views" value={num("views")} />
                    <Stat label="Watch time (min)" value={num("watch_minutes")} />
                    <Stat label="Avg view (s)" value={t?.avg_view_seconds == null ? "–" : String(t.avg_view_seconds)} />
                    <Stat label="Avg % watched" value={t?.avg_view_percent == null ? "–" : `${t.avg_view_percent}%`} />
                    <Stat label="Likes / comments" value={`${num("likes")} / ${num("comments")}`} />
                    <Stat label="Shares" value={num("shares")} />
                    <Stat label="Subscribers" value={`+${num("subscribers_gained")} / −${num("subscribers_lost")}`} />
                    <Stat
                      label="Impressions · CTR"
                      value={
                        report.impressions?.supported
                          ? `${compact.format(report.impressions.count ?? 0)} · ${report.impressions.ctr ?? "–"}%`
                          : "not in the API"
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">Views per day</p>
                    <Bars daily={report.daily ?? []} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">Where viewers came from</p>
                    {(report.sources ?? []).length === 0 && (
                      <p className="text-muted-foreground text-sm">Nothing yet.</p>
                    )}
                    {(report.sources ?? []).map((s) => (
                      <p key={s.insightTrafficSourceType} className="flex justify-between text-sm">
                        <span>{SOURCE[s.insightTrafficSourceType] ?? s.insightTrafficSourceType}</span>
                        <span className="text-muted-foreground">{s.views.toLocaleString("en")}</span>
                      </p>
                    ))}
                  </div>
                </>
              )}
              <p className="text-muted-foreground text-xs">{report.note}</p>
              <div className="flex flex-col gap-3 rounded-md border p-3">
                <p className="text-sm font-medium">Upload again</p>
                {!v.reuploadable ? (
                  <p className="text-muted-foreground text-sm">
                    This video did not go out from here, so there is no render to upload again.
                  </p>
                ) : (
                  <>
                    {v.reupload && (
                      <p className="text-sm">
                        Last re-upload: <Badge variant="secondary">{v.reupload.status.toLowerCase()}</Badge>
                        {v.reupload.old_deleted ? " · old video deleted" : ""}
                      </p>
                    )}
                    <Label htmlFor="re-title">New title</Label>
                    <Input
                      id="re-title"
                      value={newTitle}
                      maxLength={100}
                      onChange={(e) => setNewTitle(e.target.value)}
                    />
                    <div className="flex items-center gap-2">
                      <Switch id="re-del" checked={deleteOld} onCheckedChange={setDeleteOld} />
                      <Label htmlFor="re-del">Delete this video once the new one is live</Label>
                    </div>
                    <Button className="self-start" disabled={busy || !!open} onClick={() => void reupload()}>
                      {open ? "Re-upload in progress" : "Re-upload from the same render"}
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
