"use client";

import { useCallback, useEffect, useState } from "react";

import Link from "next/link";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Pipeline } from "@/lib/api";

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

/** Publish one of the run's renders to a connected account. Always a person's click: films render even with problems. */
export function PublishCard({ runId, topic }: { runId: string; topic: string }) {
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
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, a, j] = await Promise.all([
        fetch(`/api/videos/${encodeURIComponent(runId)}/pipeline`, { cache: "no-store" }),
        fetch("/api/social-accounts", { cache: "no-store" }),
        fetch("/api/publish?limit=99", { cache: "no-store" }),
      ]);
      if (p.ok) {
        const pipe = (await p.json()) as Pipeline;
        const names = pipe.steps
          .flatMap((s) => s.items)
          .flatMap((i) => (i.url?.includes("/renders/") ? [decodeURIComponent(i.url.split("/").pop() ?? "")] : []));
        setRenders([...new Set(names)].filter((n) => /\.(mp4|mov)$/i.test(n)));
      }
      setAccounts(a.ok ? ((await a.json()) as Account[]).filter((x) => x.status === "active") : null);
      // shortcut: the API cannot filter by asset, so this reads the newest 99 jobs; page through them if old runs go missing
      if (j.ok) setJobs(((await j.json()) as { items: Job[] }).items.filter((x) => x.asset_id.startsWith(`${runId}/`)));
    } catch {
      setAccounts(null);
    }
  }, [runId]);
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

  if (renders.length === 0) return null; // nothing rendered yet

  const chosen = accounts?.find((a) => a.id === account);
  const youtube = chosen?.provider === "youtube";

  const publish = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        // the same film to the same account is one job: a second click returns it instead of posting twice
        headers: { "content-type": "application/json", "idempotency-key": `${runId}/${render}/${account}` },
        body: JSON.stringify({
          social_account_id: account,
          asset_id: `${runId}/${render}`,
          title: youtube ? title : undefined,
          caption,
          scheduled_at: when ? new Date(when).toISOString() : undefined,
          options: youtube ? { privacy_status: privacy, made_for_kids: forKids === "yes" } : {},
        }),
      });
      if (!res.ok) return toast.error(await message(res));
      toast.success(
        res.status === 200 ? "This film was already sent to that account." : "Queued. The worker uploads it.",
      );
      await load();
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
    <Card>
      <CardHeader>
        <CardTitle>Publish</CardTitle>
        <CardDescription>
          Upload a render to YouTube or Instagram. Uploads run in the worker (python api/social_host.py).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {accounts === null ? (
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
            <Label className="flex flex-col items-start gap-1">
              Account
              <select className={select} value={account} onChange={(e) => setAccount(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.provider === "youtube" ? "YouTube" : "Instagram"}: {a.account_name}
                  </option>
                ))}
              </select>
            </Label>
            {youtube && (
              <Label className="flex flex-col items-start gap-1 sm:col-span-2">
                Title
                <Input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
              </Label>
            )}
            <Label className="flex flex-col items-start gap-1 sm:col-span-2">
              {youtube ? "Description" : "Caption"}
              <Textarea value={caption} onChange={(e) => setCaption(e.target.value)} />
            </Label>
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
            <Label className="flex flex-col items-start gap-1">
              Publish at (empty: now)
              <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Label>
            <Button
              className="self-end"
              disabled={busy || !render || (youtube && !title.trim())}
              onClick={() => void publish()}
            >
              {when ? "Schedule" : "Publish"}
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
      </CardContent>
    </Card>
  );
}
