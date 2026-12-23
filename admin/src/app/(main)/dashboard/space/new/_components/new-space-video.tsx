"use client";

import { useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createSpaceVideo } from "@/server/space-actions";

export function NewSpaceVideo() {
  const [idea, setIdea] = useState("");
  const [voice, setVoice] = useState(true);
  const [language, setLanguage] = useState("English");
  const [seconds, setSeconds] = useState(60);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <Card>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await createSpaceVideo({ idea, voice, language, seconds });
              if (res.ok) router.push(`/dashboard/space/${res.runId}`);
              else toast.error(res.error);
            });
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="idea">The idea</Label>
            <Textarea
              id="idea"
              required
              minLength={10}
              maxLength={1000}
              rows={5}
              value={idea}
              placeholder="Why one day on Venus is longer than its year"
              onChange={(e) => setIdea(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch id="voice" checked={voice} onCheckedChange={setVoice} />
            <Label htmlFor="voice">Voice (VoiceStudio must be open; non-commercial use only)</Label>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="language">Language</Label>
              <NativeSelect id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <NativeSelectOption value="English">English</NativeSelectOption>
                <NativeSelectOption value="Hindi">हिन्दी</NativeSelectOption>
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="seconds">Length</Label>
              <NativeSelect id="seconds" value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>
                {[30, 60, 90, 150].map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {s} seconds
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
          <Button type="submit" className="self-start" disabled={pending || idea.trim().length < 10}>
            {pending ? "Starting…" : "Write the plan"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
