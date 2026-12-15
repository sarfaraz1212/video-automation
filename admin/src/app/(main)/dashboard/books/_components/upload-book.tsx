"use client";

import { useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Uploads one Book PDF. The Chapters are extracted in the background; the list shows "processing" until they are ready. */
export function UploadBook() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const send = async (file: File) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/books?filename=${encodeURIComponent(file.name)}`, { method: "POST", body: file });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      toast.success(`Uploaded "${body.title}". Its Chapters are being extracted.`);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-3">
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void send(file);
        }}
      />
      <Button onClick={() => input.current?.click()} disabled={busy}>
        {busy ? "Uploading…" : "Upload a Book PDF"}
      </Button>
    </div>
  );
}
