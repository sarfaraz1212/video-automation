"use client";

import { useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { generateChapterVideo } from "@/server/book-actions";

/** Makes the Chapter's video: a new version each time, only when asked. Off until a style is chosen. */
export function GenerateChapter({
  bookId,
  n,
  hasVideo,
  styleChosen,
}: {
  bookId: string;
  n: number;
  hasVideo: boolean;
  styleChosen: boolean;
}) {
  const [pending, start] = useTransition();
  const [language, setLanguage] = useState("English");
  const router = useRouter();
  const label = hasVideo ? "New version" : "Generate";
  return (
    <div className="flex items-center gap-2">
      <NativeSelect
        size="sm"
        aria-label="Language of the narration"
        value={language}
        disabled={pending}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <NativeSelectOption value="English">English</NativeSelectOption>
        <NativeSelectOption value="Hindi">हिन्दी</NativeSelectOption>
      </NativeSelect>
      <Button
        size="sm"
        variant={hasVideo ? "outline" : "default"}
        disabled={pending || !styleChosen}
        title={styleChosen ? undefined : "Choose a style from the six Style clips first"}
        onClick={() =>
          start(async () => {
            const res = await generateChapterVideo(bookId, n, language);
            if (res.ok) router.push(`/dashboard/books/video/${res.runId}`);
            else toast.error(res.error);
          })
        }
      >
        {pending ? "Starting…" : label}
      </Button>
    </div>
  );
}
