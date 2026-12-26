"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import Link from "next/link";

import { Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { ThumbnailSection } from "./thumbnail-section";

type Account = { id: string; provider: string; account_name: string; status: string };
type Job = {
  id: string;
  asset_id: string;
  provider: string;
  title: string | null;
  status: string;
  scheduled_at: string | null;
  external_url: string | null;
  error: { code: string; message: string } | null;
};

const select = "border-input bg-background h-9 rounded-md border px-2 text-sm";

const message = async (res: Response) => {
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  return body.error?.message ?? `The API answered ${res.status}.`;
};

/** The run page's Publish button: the dialog with every connected account. */
export function PublishButton({ runId, topic }: { runId: string; topic: string }) {
  return (
    <PublishDialog
      runId={runId}
      topic={topic}
      trigger={
        <Button>
          <Upload className="size-4" />
          Publish
        </Button>
      }
    />
  );
}

export type Provider = "youtube" | "instagram";
/** A post or a scheduled upload that the new upload takes the place of (Reschedule). */
export type Replacing = { provider: Provider; postId: string | null; jobId: string | null; deleteOld: boolean };

type PublishProps = {
  runId: string;
  topic: string;
  /** only this platform's account (a platform pill on the Videos list) */
  provider?: Provider;
  replacing?: Replacing;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** after an upload is queued or scheduled */
  onDone?: () => void;
};

const pad = (n: number) => String(n).padStart(2, "0");
/** The next time the clock shows hh:mm, at least 10 minutes from now, as a datetime-local value. */
function nextAt(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const at = new Date();
  at.setHours(h, m, 0, 0);
  if (at.getTime() < Date.now() + 10 * 60_000) at.setDate(at.getDate() + 1);
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(h)}:${pad(m)}`;
}
const ampm = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
};

/** Publish one of the run's renders to a connected account. Always a person's click: films render even with problems. */
export function PublishDialog({
  runId,
  topic,
  provider,
  replacing,
  trigger,
  open,
  onOpenChange,
  onDone,
}: PublishProps) {
  const [short, setShort] = useState(false);
  const [later, setLater] = useState(false);
  const [bestTimes, setBestTimes] = useState<string[]>([]);
  const [renders, setRenders] = useState<string[]>([]);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [render, setRender] = useState("");
  const [account, setAccount] = useState("");
  const [title, setTitle] = useState(topic);
  const [caption, setCaption] = useState("");
  const [privacy, setPrivacy] = useState("private");
  const [forKids, setForKids] = useState("no");
  const [when, setWhen] = useState("");
  const [tags, setTags] = useState("");
  const [cover, setCover] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [thumbText, setThumbText] = useState("");
  const [thumbY, setThumbY] = useState(90); // where the headline sits, in pixels of the 1080 x 1920 picture
  const [autoThumb, setAutoThumb] = useState(false); // "Create with AI" also makes the thumbnails
  const [useThumb, setUseThumb] = useState(false);
  const typed = useRef(false); // a saved draft that arrives late must not replace what is being typed
  const draftUrl = `/api/videos/${encodeURIComponent(runId)}/draft`;

  type Draft = { title?: string; caption?: string; tags?: string; thumb_text?: string };
  const show = useCallback((d: Draft) => {
    if (d.title === undefined) return; // nothing saved yet: keep the topic as the title
    setTitle(d.title);
    setCaption(d.caption ?? "");
    setTags(d.tags ?? "");
    setThumbText(d.thumb_text ?? "");
  }, []);
  useEffect(() => {
    fetch(draftUrl, { cache: "no-store" })
      .then(async (r) => r.ok && !typed.current && show((await r.json()) as Draft))
      .catch(() => toast.error("Could not load the saved text."));
  }, [draftUrl, show]);

  const save = useCallback(async () => {
    setDirty(false);
    const res = await fetch(draftUrl, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, caption, tags, thumb_text: thumbText }),
      keepalive: true,
    }).catch(() => null);
    if (!res?.ok) toast.error("Your text was not saved.");
  }, [draftUrl, title, caption, tags, thumbText]);
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => void save(), 600);
    return () => clearTimeout(t);
  }, [dirty, save]);
  const edit = (set: (v: string) => void, value: string) => {
    typed.current = true;
    set(value);
    setDirty(true);
  };

  const create = async () => {
    if (caption.trim() && !window.confirm("Replace the current title, description and hashtags?")) return;
    setWriting(true);
    setDirty(false);
    try {
      const res = await fetch(draftUrl, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { detail?: string };
        return toast.error(body.detail ?? `The API answered ${res.status}.`);
      }
      show((await res.json()) as Draft);
      setAutoThumb(true);
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setWriting(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const [p, a, j, b] = await Promise.all([
        fetch(`/api/videos/${encodeURIComponent(runId)}/edits`, { cache: "no-store" }),
        fetch("/api/social-accounts", { cache: "no-store" }),
        fetch("/api/publish?limit=99", { cache: "no-store" }),
        fetch("/api/insights/runs/posts", { cache: "no-store" }).catch(() => null),
      ]);
      if (b?.ok) setBestTimes(((await b.json()) as { best_times: string[] }).best_times);
      if (p.ok) {
        // newest first from the API; the list here runs oldest to newest, and the last one is the default
        const found = (await p.json()) as { renders: { name: string }[] };
        setRenders(found.renders.map((r) => r.name).reverse());
      }
      setAccounts(
        a.ok
          ? ((await a.json()) as Account[]).filter(
              (x) => x.status === "active" && (!provider || x.provider === provider),
            )
          : null,
      );
      // shortcut: the API cannot filter by asset, so this reads the newest 99 jobs; page through them if old runs go missing
      if (j.ok) setJobs(((await j.json()) as { items: Job[] }).items.filter((x) => x.asset_id.startsWith(`${runId}/`)));
    } catch {
      setAccounts(null);
    }
  }, [runId, provider]);
  useEffect(() => {
    void load();
  }, [load]);
  const moving = jobs.some((x) => !["PUBLISHED", "FAILED", "CANCELLED"].includes(x.status));
  useEffect(() => {
    if (!moving) return;
    const t = setInterval(() => void load(), 10000);
    return () => clearInterval(t);
  }, [moving, load]);
  useEffect(() => {
    if (!render && renders.length) setRender(renders[renders.length - 1]);
    if (!account && accounts?.length) setAccount(accounts[0].id);
  }, [render, renders, account, accounts]);

  if (renders.length === 0 && trigger) return null; // nothing rendered yet: no button

  const chosen = accounts?.find((a) => a.id === account);
  const youtube = chosen?.provider === "youtube";
  // hashtags are typed with or without # and become the last line of the caption
  const hashtags = tags
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .join(" ");
  const fullCaption = hashtags ? `${caption.trimEnd()}\n\n${hashtags}` : caption;

  const makeLink = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/insights/r2-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ asset_id: `${runId}/${render}` }),
      });
      if (!res.ok) return toast.error(await message(res));
      setLink(((await res.json()) as { url: string }).url);
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      let film = render;
      if (youtube && useThumb) {
        const copy = await fetch(`/api/videos/${encodeURIComponent(runId)}/thumbnail?copy=1`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ render, text: thumbText, y: thumbY }),
        });
        if (!copy.ok) return toast.error("Could not add the thumbnail to the film. Nothing was sent.");
        film = ((await copy.json()) as { name: string }).name;
      }
      const res = await fetch("/api/publish", {
        method: "POST",
        // the same film to the same account is one job: a second click returns it instead of posting twice
        headers: { "content-type": "application/json", "idempotency-key": `${runId}/${film}/${account}` },
        body: JSON.stringify({
          social_account_id: account,
          asset_id: `${runId}/${film}`,
          title: youtube ? title : undefined,
          caption: fullCaption,
          scheduled_at: later && when ? new Date(when).toISOString() : undefined,
          options: youtube
            ? { privacy_status: privacy, made_for_kids: forKids === "yes" }
            : cover
              ? { thumb_offset_ms: Math.round(Number(cover) * 1000) }
              : {},
        }),
      });
      if (!res.ok) return toast.error(await message(res));
      const job = (await res.json()) as { id: string };
      if (replacing?.postId) {
        // the new upload takes the old post's place; on YouTube the old video is deleted once the new one is live
        const link = await fetch("/api/insights/runs/posts/replaced", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            provider: replacing.provider,
            post_id: replacing.postId,
            job_id: job.id,
            delete_old: replacing.deleteOld,
          }),
        });
        if (!link.ok) toast.error(await message(link));
      }
      if (replacing?.jobId) await fetch(`/api/publish/${replacing.jobId}/cancel`, { method: "POST" }); // the old schedule
      toast.success(
        res.status === 200
          ? "This film was already sent to that account."
          : later && when
            ? `Scheduled for ${new Date(when).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.`
            : "Queued. The worker uploads it now.",
      );
      await load();
      onDone?.();
      onOpenChange?.(false);
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setBusy(false);
    }
  };

  const act = async (job: Job, what: "retry" | "cancel") => {
    const res = await fetch(`/api/publish/${job.id}/${what}`, { method: "POST" });
    if (!res.ok) toast.error(await message(res));
    await load();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>
            {replacing ? "Reschedule" : "Publish"}
            {provider ? ` on ${provider === "youtube" ? "YouTube" : "Instagram"}` : ""}: {topic}
          </DialogTitle>
          <DialogDescription>
            {replacing?.postId
              ? replacing.deleteOld
                ? "Uploads it again at the time you pick. The old video is deleted once the new one is live."
                : replacing.provider === "instagram"
                  ? "Uploads it again at the time you pick. Instagram does not let apps delete posts: delete the old one in the Instagram app."
                  : "Uploads it again at the time you pick. The old video stays up: this app is not allowed to delete on YouTube yet."
              : "The text is filled in from the script; check it, pick a time and send. Uploads run in the worker (python api/social_host.py)."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-3">
          {renders.length === 0 ? (
            <p className="text-muted-foreground">This video has no render yet, so there is nothing to upload.</p>
          ) : accounts === null ? (
            <p className="text-muted-foreground">Publishing is off or the API did not answer.</p>
          ) : accounts.length === 0 ? (
            <p className="text-muted-foreground">
              No account is connected.{" "}
              <Link href="/dashboard/connections" className="underline">
                Connect one
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Label className="flex flex-col items-start gap-1">
                Film
                <select className={select} value={render} onChange={(e) => setRender(e.target.value)}>
                  {renders.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Label>
              <Label className={provider ? "hidden" : "flex flex-col items-start gap-1"}>
                Account
                <select className={select} value={account} onChange={(e) => setAccount(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.provider === "youtube" ? "YouTube" : "Instagram"}: {a.account_name}
                    </option>
                  ))}
                </select>
              </Label>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <Button variant="outline" disabled={writing} onClick={() => void create()}>
                  {writing ? "Writing…" : "Create with AI"}
                </Button>
                <span className="text-muted-foreground">
                  The local model writes from the script. Read it before you publish; your edits are saved.
                </span>
              </div>
              {youtube && (
                <Label className="flex flex-col items-start gap-1 sm:col-span-2">
                  Title
                  <Input
                    value={title}
                    maxLength={100}
                    disabled={writing}
                    onChange={(e) => edit(setTitle, e.target.value)}
                  />
                </Label>
              )}
              <Label className="flex flex-col items-start gap-1 sm:col-span-2">
                {youtube ? "Description" : "Caption"}
                <Textarea value={caption} disabled={writing} onChange={(e) => edit(setCaption, e.target.value)} />
                {!youtube && (
                  <span className={fullCaption.length > 2200 ? "text-destructive" : "text-muted-foreground"}>
                    {fullCaption.length} / 2200
                  </span>
                )}
              </Label>
              <Label className="flex flex-col items-start gap-1 sm:col-span-2">
                Hashtags (added under the caption)
                <Input
                  value={tags}
                  placeholder="sikhhistory, panjabanimated"
                  onChange={(e) => edit(setTags, e.target.value)}
                />
              </Label>
              {!youtube && (
                <>
                  <Label className="flex flex-col items-start gap-1">
                    Cover frame at (seconds)
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      value={cover}
                      placeholder="0"
                      onChange={(e) => setCover(e.target.value)}
                    />
                  </Label>
                  <div className="flex flex-col items-start justify-end gap-1">
                    <Button variant="outline" disabled={busy || !render} onClick={() => void makeLink()}>
                      Get R2 link
                    </Button>
                    {link && (
                      <a href={link} target="_blank" rel="noreferrer" className="max-w-full truncate underline">
                        {link}
                      </a>
                    )}
                  </div>
                </>
              )}
              {youtube && (
                <>
                  <Label className="flex flex-col items-start gap-1">
                    Who can watch
                    <select className={select} value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
                      <option value="private">Private</option>
                      <option value="unlisted">Unlisted</option>
                      <option value="public">Public</option>
                    </select>
                  </Label>
                  <Label className="flex flex-col items-start gap-1">
                    Made for kids (YouTube asks on every upload)
                    <select className={select} value={forKids} onChange={(e) => setForKids(e.target.value)}>
                      <option value="no">No</option>
                      <option value="yes">Yes</option>
                    </select>
                  </Label>
                </>
              )}
              {youtube && (
                <ThumbnailSection
                  key={render}
                  runId={runId}
                  render={render}
                  text={thumbText}
                  y={thumbY}
                  onY={setThumbY}
                  auto={autoThumb}
                  onAutoDone={() => setAutoThumb(false)}
                  onText={(v) => edit(setThumbText, v)}
                  onUse={setUseThumb}
                  onShort={setShort}
                />
              )}
              <div className="flex flex-col gap-2 sm:col-span-2">
                <p className="text-sm font-medium">When</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant={later ? "outline" : "default"} onClick={() => setLater(false)}>
                    Upload now
                  </Button>
                  <Button size="sm" variant={later ? "default" : "outline"} onClick={() => setLater(true)}>
                    Schedule
                  </Button>
                  {later ? (
                    <Input
                      type="datetime-local"
                      className="w-56"
                      value={when}
                      aria-label="Upload at"
                      onChange={(e) => setWhen(e.target.value)}
                    />
                  ) : null}
                </div>
                {bestTimes.length ? (
                  <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
                    Best time: {ampm(bestTimes[0])}, when most of your followers are online
                    {bestTimes.length > 1 ? ` (then ${bestTimes.slice(1).map(ampm).join(", ")})` : ""}.
                    <Button
                      size="sm"
                      variant="link"
                      className="h-auto p-0"
                      onClick={() => {
                        setLater(true);
                        setWhen(nextAt(bestTimes[0]));
                      }}
                    >
                      Use {ampm(bestTimes[0])}
                    </Button>
                  </p>
                ) : null}
              </div>
              {youtube && short && !useThumb ? (
                <p className="text-destructive text-sm sm:col-span-2">
                  Make and pick a thumbnail first: every YouTube Short starts with it for 0.2 s.
                </p>
              ) : null}
              <Button
                className="justify-self-end sm:col-span-2"
                disabled={
                  busy ||
                  !render ||
                  (youtube && !title.trim()) ||
                  fullCaption.length > 2200 ||
                  (youtube && short && !useThumb) ||
                  (later && !when)
                }
                onClick={() => void publish()}
              >
                <Upload className="size-4" />
                {later ? "Schedule" : "Send now"}
              </Button>
            </div>
          )}
          {jobs.map((j) => (
            <div key={j.id} className="flex flex-wrap items-center gap-2 rounded-md border p-2">
              <Badge variant={j.status === "FAILED" ? "destructive" : "secondary"}>{j.status.toLowerCase()}</Badge>
              <span>
                {j.asset_id.slice(runId.length + 1)} → {j.provider}
              </span>
              {j.scheduled_at && j.status === "SCHEDULED" && (
                <span className="text-muted-foreground">at {new Date(j.scheduled_at).toLocaleString()}</span>
              )}
              {j.external_url && (
                <a href={j.external_url} className="underline" target="_blank" rel="noreferrer">
                  open
                </a>
              )}
              {j.error && <span className="text-destructive">{j.error.message}</span>}
              {j.status === "FAILED" && (
                <Button size="sm" variant="outline" onClick={() => void act(j, "retry")}>
                  Retry
                </Button>
              )}
              {(j.status === "QUEUED" || j.status === "SCHEDULED") && (
                <Button size="sm" variant="outline" onClick={() => void act(j, "cancel")}>
                  Cancel
                </Button>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
