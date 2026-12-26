"use client";

import { useEffect, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  runId: string;
  render: string;
  text: string;
  /** true when the thumbnails should be made now, without a click */
  /** pixels from the top of the 1080 x 1920 picture to the headline */
  y: number;
  onY: (y: number) => void;
  auto: boolean;
  onAutoDone: () => void;
  onText: (value: string) => void;
  /** true when the upload should start with the thumbnail */
  onUse: (use: boolean) => void;
  /** whether the render is a YouTube Short (the only kind that gets the thumbnail) */
  onShort?: (short: boolean) => void;
};

const OPTIONS = [1, 2, 3];

/** The headline as api/thumbnail.py sets it: the first half of the words white, the rest bigger and orange. Sizes in cqw, a hundredth of the picture's width. */
function headline(text: string) {
  const words = text.split(/\s+/).filter(Boolean);
  const cut = words.length > 1 ? Math.ceil(words.length / 2) : 0;
  const top = words.slice(0, cut).join(" ");
  const big = words.slice(cut).join(" ");
  const longest = Math.max(top.length, big.length * 1.3);
  return { top, big, size: (longest <= 11 ? 180 : longest <= 18 ? 140 : 105) / 10.8 };
}

/** Only for a YouTube Short (vertical, up to 3 minutes): write a headline, make three pictures, pick one. */
export function ThumbnailSection({ runId, render, text, y, onY, auto, onAutoDone, onText, onUse, onShort }: Props) {
  const [note, setNote] = useState("");
  const [short, setShort] = useState(false);
  const [version, setVersion] = useState(1); // a new number reloads the pictures
  const [chosen, setChosen] = useState(0); // 1..3; 0 while there is none
  const [busy, setBusy] = useState(false);
  const base = `/api/videos/${encodeURIComponent(runId)}`;
  const made = chosen > 0;
  const head = headline(text);

  useEffect(() => {
    onUse(short && made); // a Short always starts with its thumbnail
    onShort?.(short);
    return () => onUse(false);
  }, [short, made, onUse, onShort]);
  useEffect(() => {
    if (!render) return;
    fetch(`${base}/thumbnail?chosen&render=${encodeURIComponent(render)}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) return toast.error("Could not read the thumbnails.");
        const got = (await r.json()) as { n: number; short: boolean };
        setChosen(got.n);
        setShort(got.short);
      })
      .catch(() => toast.error("Could not reach the API."));
  }, [base, render]);

  const send = async (url: string, body?: object) => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: body && JSON.stringify(body),
      });
      if (res.ok) {
        const saved = (await res.json().catch(() => ({}))) as { thumb_text?: string };
        if (saved.thumb_text && saved.thumb_text !== text) onText(saved.thumb_text); // a note may have changed the words
        return true;
      }
      const failed = (await res.json().catch(() => ({}))) as { detail?: string };
      toast.error(typeof failed.detail === "string" ? failed.detail : `The API answered ${res.status}.`);
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setBusy(false);
    }
    return false;
  };
  const create = async (withNote = "") => {
    if (!(await send(`${base}/thumbnail`, { render, text, note: withNote }))) return;
    setChosen(1);
    setVersion((v) => v + 1);
  };
  const pick = async (n: number) => {
    if (await send(`${base}/thumbnail?pick=${n}`)) setChosen(n);
  };
  useEffect(() => {
    if (!auto || !short) return;
    onAutoDone();
    void create();
  });

  return (
    <div className={short ? "flex flex-col gap-2 rounded-md border p-3 sm:col-span-2" : "hidden"}>
      <p className="font-medium">Thumbnail</p>
      <p className="text-muted-foreground">
        Write a few words, create three, click the one you want. The words show on the pictures as you type: drag them
        up or down. They go on the one you picked at upload. The upload starts with it for 0.2 s.
      </p>
      <style>{`@font-face{font-family:ThumbMukta;src:url(/fonts/Mukta-Deva.woff2)}`}</style>
      {made && (
        <div className="grid grid-cols-3 gap-3">
          {OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              disabled={busy}
              aria-pressed={chosen === n}
              onClick={() => void pick(n)}
              className={`overflow-hidden rounded-md border-2 ${chosen === n ? "border-primary" : "border-transparent"}`}
            >
              <span className="relative block" style={{ containerType: "inline-size" }}>
                {/* biome-ignore lint/performance/noImgElement: a file the API has just written */}
                <img className="w-full" src={`${base}/thumbnail?n=${n}&art&v=${version}`} alt={`Thumbnail ${n}`} />
                <span className="absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-black/75 via-black/40 to-transparent" />
                <span
                  className="absolute inset-x-[3.7cqw] cursor-grab touch-none select-none text-center font-black leading-[1.2] text-white [paint-order:stroke_fill]"
                  style={{
                    top: `${y / 19.2}%`,
                    fontFamily: "ThumbMukta, sans-serif",
                    fontSize: `${head.size}cqw`,
                    WebkitTextStroke: "2cqw #140a05",
                    textWrap: "balance",
                  }}
                  onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                  onPointerMove={(e) => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    const box = e.currentTarget.parentElement?.getBoundingClientRect();
                    if (box) onY(Math.round(Math.min(1700, Math.max(0, y + (e.movementY / box.height) * 1920))));
                  }}
                >
                  {head.top}
                  <span className="block text-[#ff9d1c]" style={{ fontSize: "1.3em" }}>
                    {head.big}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
      <Label className="flex flex-col items-start gap-1">
        Words on the thumbnail
        <Input value={text} maxLength={60} placeholder="पंज प्यारे" onChange={(e) => onText(e.target.value)} />
      </Label>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={busy || !render} onClick={() => void create()}>
          {busy ? "Working…" : "Create 3 thumbnails"}
        </Button>
      </div>
      {made && (
        <Label className="flex flex-col items-start gap-1">
          Not right? Say what to change
          <Textarea
            value={note}
            maxLength={500}
            placeholder="Show Baba Fateh Singh instead, at the fort wall, and make the words shorter"
            onChange={(e) => setNote(e.target.value)}
          />
          <Button variant="outline" disabled={busy || !note.trim()} onClick={() => void create(note)}>
            {busy ? "Working… (Claude reads your note)" : "Make them again with this note"}
          </Button>
        </Label>
      )}
    </div>
  );
}
