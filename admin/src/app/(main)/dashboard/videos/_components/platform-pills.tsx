"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { cn } from "cn";
import { format, parseISO } from "date-fns";
import { Check, Clock, ExternalLink, Loader2, X } from "lucide-react";
import { type SimpleIcon as SimpleIconType, siInstagram, siYoutube } from "simple-icons";
import { toast } from "sonner";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { PostEntry, RunPostsStatus } from "@/lib/api";

import { type Provider, PublishDialog, type Replacing } from "./publish-card";

const PLATFORMS: { key: Provider; label: string; icon: typeof siYoutube }[] = [
  { key: "youtube", label: "YouTube", icon: siYoutube },
  { key: "instagram", label: "Instagram", icon: siInstagram },
];

const when = (iso: string | null) => (iso ? format(parseISO(iso), "d MMM, h:mm a") : "");

/** One pill per platform: green with a tick when the video is there, red with a cross when it is not, amber while
 * an upload is scheduled or on its way. Red opens the upload form; green or amber opens Delete / Reschedule. */
export function PlatformPills({
  runId,
  topic,
  posts,
  status,
}: {
  runId: string;
  topic: string;
  posts: RunPostsStatus["runs"][string] | undefined;
  status: RunPostsStatus;
}) {
  const router = useRouter();
  const [upload, setUpload] = useState<{ provider: Provider; replacing?: Replacing } | null>(null);
  const [manage, setManage] = useState<{ provider: Provider; entry: PostEntry } | null>(null);

  return (
    <div className="flex flex-wrap gap-1.5">
      {PLATFORMS.map((p) => {
        const entry = posts?.[p.key];
        const live = entry?.state === "posted";
        const moving = entry?.state === "scheduled" || entry?.state === "uploading";
        const label = live
          ? `${p.label}: posted ${when(entry.at)}`
          : moving
            ? `${p.label}: ${entry.state} ${when(entry.at)}`
            : `${p.label}: not posted${entry?.state === "failed" ? " (the last upload failed)" : ""}`;
        return (
          <button
            key={p.key}
            type="button"
            title={label}
            aria-label={`${label}. Click to ${live || moving ? "delete or reschedule" : "upload"}.`}
            onClick={() =>
              live || moving ? setManage({ provider: p.key, entry: entry }) : setUpload({ provider: p.key })
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              live && "border-green-600/30 bg-green-600/10 text-green-700 hover:bg-green-600/20 dark:text-green-400",
              moving && "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400",
              !live && !moving && "border-red-600/30 bg-red-600/10 text-red-700 hover:bg-red-600/20 dark:text-red-400",
            )}
          >
            <SimpleIcon icon={p.icon} className="size-3.5 fill-current" />
            {p.label}
            {live ? (
              <Check className="size-3.5" />
            ) : moving ? (
              <Clock className="size-3.5" />
            ) : (
              <X className="size-3.5" />
            )}
          </button>
        );
      })}
      {upload ? (
        <PublishDialog
          runId={runId}
          topic={topic}
          provider={upload.provider}
          replacing={upload.replacing}
          open
          onOpenChange={(o) => !o && setUpload(null)}
          onDone={() => router.refresh()}
        />
      ) : null}
      {manage ? (
        <ManageDialog
          topic={topic}
          provider={manage.provider}
          entry={manage.entry}
          canDeleteYoutube={status.can_delete_youtube}
          onClose={() => setManage(null)}
          onChanged={() => router.refresh()}
          onReschedule={(replacing) => {
            setManage(null);
            setUpload({ provider: manage.provider, replacing });
          }}
        />
      ) : null}
    </div>
  );
}

type Step = "choose" | "delete-sure" | "delete-type" | "reschedule-type";

/** Delete (asked twice, then typed CONFIRM) or Reschedule (typed RESCHEDULE) for a posted or scheduled video. */
function ManageDialog({
  topic,
  provider,
  entry,
  canDeleteYoutube,
  onClose,
  onChanged,
  onReschedule,
}: {
  topic: string;
  provider: Provider;
  entry: PostEntry;
  canDeleteYoutube: boolean;
  onClose: () => void;
  onChanged: () => void;
  onReschedule: (replacing: Replacing) => void;
}) {
  const [step, setStep] = useState<Step>("choose");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const name = provider === "youtube" ? "YouTube" : "Instagram";
  const live = entry.state === "posted";
  // a scheduled upload is cancelled; a live YouTube video is deleted; Instagram lets no app delete, so it is unlinked
  const action = !live ? "cancel" : provider === "youtube" ? "delete" : "unlink";

  const post = async (url: string, body?: object) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
    if (res?.ok) return true;
    const failed = (await res?.json().catch(() => ({}))) as { error?: { message?: string } } | undefined;
    toast.error(failed?.error?.message ?? "Could not reach the API.");
    return false;
  };

  const remove = async () => {
    setBusy(true);
    const ok =
      action === "cancel"
        ? await post(`/api/publish/${entry.job_id}/cancel`)
        : await post(`/api/insights/runs/posts/${action}`, { provider, post_id: entry.post_id });
    setBusy(false);
    if (!ok) return;
    toast.success(
      action === "delete"
        ? `Deleted from ${name}.`
        : action === "cancel"
          ? "The scheduled upload is cancelled."
          : `Unlinked. Delete the post in the Instagram app if you have not yet.`,
    );
    onChanged();
    onClose();
  };

  const word = step === "reschedule-type" ? "RESCHEDULE" : "CONFIRM";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {topic} on {name}
          </DialogTitle>
          <DialogDescription>
            {live
              ? `Posted ${when(entry.at)}.`
              : `${entry.state === "scheduled" ? "Scheduled for" : "Uploading since"} ${when(entry.at)}.`}
            {entry.pending ? ` A new upload is ${entry.pending.state} for ${when(entry.pending.at)}.` : ""}
            {entry.url ? (
              <a
                href={entry.url}
                target="_blank"
                rel="noreferrer"
                className="ml-1 inline-flex items-center gap-1 underline"
              >
                Open <ExternalLink className="size-3" />
              </a>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {step === "choose" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="destructive" onClick={() => setStep("delete-sure")}>
              {action === "cancel" ? "Cancel upload" : "Delete"}
            </Button>
            <Button variant="outline" onClick={() => setStep("reschedule-type")}>
              Reschedule
            </Button>
          </div>
        ) : null}

        {step === "delete-sure" ? (
          <div className="flex flex-col gap-3 text-sm">
            {action === "delete" && !canDeleteYoutube ? (
              <p className="text-destructive">
                This app is not allowed to delete YouTube videos yet. Set GOOGLE_ALLOW_DELETE=true in api/.env, restart
                the API, then disconnect and connect YouTube again on the Connections page.
              </p>
            ) : (
              <p>
                {action === "delete"
                  ? `This deletes the video from YouTube for good: its views, likes and comments go with it.`
                  : action === "cancel"
                    ? "This cancels the scheduled upload. Nothing is posted."
                    : "Instagram does not let apps delete posts. Delete it in the Instagram app (Open, then ••• > Delete); this then marks it as not posted here."}{" "}
                Are you sure?
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                No, keep it
              </Button>
              <Button
                variant="destructive"
                disabled={action === "delete" && !canDeleteYoutube}
                onClick={() => setStep("delete-type")}
              >
                Yes, I am sure
              </Button>
            </DialogFooter>
          </div>
        ) : null}

        {step === "delete-type" || step === "reschedule-type" ? (
          <div className="flex flex-col gap-3 text-sm">
            <p>
              {step === "reschedule-type"
                ? live
                  ? provider === "youtube"
                    ? canDeleteYoutube
                      ? "It is uploaded again at the time you pick; the old video is deleted once the new one is live."
                      : "It is uploaded again at the time you pick. The old video stays up: this app may not delete on YouTube yet."
                    : "It is uploaded again at the time you pick. Delete the old post in the Instagram app yourself."
                  : "You pick a new time; the old schedule is cancelled when you send."
                : "Last check."}{" "}
              Type <span className="font-mono font-semibold">{word}</span> to go on.
            </p>
            <Input
              autoFocus
              value={typed}
              aria-label={`Type ${word}`}
              onChange={(e) => setTyped(e.target.value)}
              className="font-mono"
            />
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Back out
              </Button>
              {step === "delete-type" ? (
                <Button variant="destructive" disabled={typed !== "CONFIRM" || busy} onClick={() => void remove()}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                  {action === "delete"
                    ? "Delete from YouTube"
                    : action === "cancel"
                      ? "Cancel upload"
                      : "Mark as not posted"}
                </Button>
              ) : (
                <Button
                  disabled={typed !== "RESCHEDULE"}
                  onClick={() =>
                    onReschedule({
                      provider,
                      postId: live ? entry.post_id : null,
                      jobId: live ? null : entry.job_id,
                      deleteOld: live && provider === "youtube" && canDeleteYoutube,
                    })
                  }
                >
                  Pick the new time
                </Button>
              )}
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
