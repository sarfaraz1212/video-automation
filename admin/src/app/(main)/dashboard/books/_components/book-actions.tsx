"use client";

import { useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

/** Reprocess (a new extraction version) and Delete (the PDF and Chapters; its videos stay unless "also delete videos" is ticked). */
export function BookActions({ id, title }: { id: string; title: string }) {
  const [alsoVideos, setAlsoVideos] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const call = (path: string, method: string, done: () => void) =>
    start(async () => {
      const res = await fetch(path, { method });
      if (res.ok) done();
      else toast.error((await res.json().catch(() => ({}))).error ?? "Request failed.");
    });

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          call(`/api/books/${id}/reprocess`, "POST", () => {
            toast.success("Extracting the Chapters again as a new version.");
            router.refresh();
          })
        }
      >
        Reprocess
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" disabled={pending}>
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the PDF and its Chapters. Videos already made from it are kept, detached from the Book,
              unless you tick the box.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label htmlFor="also-videos" className="flex items-center gap-2 text-sm">
            <Checkbox id="also-videos" checked={alsoVideos} onCheckedChange={(v) => setAlsoVideos(v === true)} />
            Also delete videos
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                call(`/api/books/${id}?videos=${alsoVideos}`, "DELETE", () => {
                  toast.success(`Deleted "${title}".`);
                  router.push("/dashboard/library");
                  router.refresh();
                })
              }
            >
              {pending ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
