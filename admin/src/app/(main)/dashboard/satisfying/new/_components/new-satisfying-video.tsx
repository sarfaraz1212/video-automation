"use client";

import { type ChangeEvent, type FormEvent, useState } from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSatisfyingVideo } from "@/server/satisfying-actions";

import board from "./board.jpg";
import popcorn from "./popcorn.jpg";
import reveal from "./reveal.jpg";
import slice from "./slice.jpg";
import tray from "./tray.jpg";

// The styles that turn a picture into a video. "gear" (a pattern video, no picture) is on hold: the pipeline still makes it.
const STYLES = [
  {
    id: "reveal",
    name: "Bounce reveal",
    image: reveal,
    seconds: 35,
    top: "REVEALED",
    end: "HELLO THERE",
    about: "A ball in a circle uncovers the picture",
  },
  {
    id: "popcorn",
    name: "Popcorn",
    image: popcorn,
    seconds: 30,
    top: "What pops out?",
    end: "Send this to a friend",
    about: "Kernels double, then pop into the picture",
  },
  {
    id: "tray",
    name: "Tray doubling",
    image: tray,
    seconds: 30,
    top: "WAIT FOR IT...",
    end: "SEND THIS TO A FRIEND",
    about: "Balls split until 32,768 form the picture",
  },
  {
    id: "board",
    name: "Board doubling",
    image: board,
    seconds: 30,
    top: "What is it?",
    end: "Send this to a friend",
    about: "3D marbles form the picture, then loop",
  },
  {
    id: "slice",
    name: "Knife slicer",
    image: slice,
    seconds: 35,
    top: "CAN YOU GUESS IT?",
    end: "",
    about: "A knife cuts it into 16,384 pixels",
  },
];
const LOOKS = [
  ["molten", "Yellow, orange, red"],
  ["plasma", "Blue, violet, pink"],
  ["candy", "Pink, coral, mint"],
  ["mono", "White, grey"],
];
const LENGTHS = [15, 20, 30, 45, 60, 90];
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const FIELD = "h-9 w-full rounded-md border bg-transparent px-3 text-sm";

/** The panel's server actions accept about 1 MB, so the picture is made smaller here first. */
async function toJpeg(file: File) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  for (const [side, quality] of [
    [1600, 0.88],
    [1400, 0.8],
    [1200, 0.72],
    [1000, 0.6],
  ]) {
    const scale = Math.min(1, side / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) break;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length < 900_000) return url;
  }
  throw new Error("too large");
}

type Item = { key: number; name: string; picture: string; style: string; top?: string; end?: string };

const MOST = 20;

export function NewSatisfyingVideo() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [seconds, setSeconds] = useState<number | null>(null); // null: the usual length of each style
  const [claude, setClaude] = useState(true);
  const [busy, setBusy] = useState("");
  const several = items.length > 1;
  const styled = items.length > 0 && items.every((item) => item.style);
  const usual = [...new Set(items.map((item) => styleOf(item)?.seconds ?? 30))].sort((a, b) => a - b);

  const change = (key: number, value: Partial<Item>) =>
    setItems((now) => now.map((item) => (item.key === key ? { ...item, ...value } : item)));

  async function addPictures(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = [...(input.files ?? [])];
    // more pictures take the style the others share
    const shared = items.length > 0 && items.every((item) => item.style === items[0].style) ? items[0].style : "";
    const room = MOST - items.length;
    if (files.length > room) toast.error(`At most ${MOST} pictures at a time. The first ${room} were added.`);
    for (const file of files.slice(0, room)) {
      try {
        const picture = await toJpeg(file);
        setItems((now) => [
          ...now,
          { key: Math.max(0, ...now.map((i) => i.key)) + 1, name: file.name, picture, style: shared },
        ]);
      } catch {
        toast.error(`${file.name} could not be opened. Use a JPG, PNG or WebP file.`);
      }
    }
    input.value = ""; // the same file can be chosen again after it was removed
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    let last = "";
    // one request per picture: they are made one after another anyway, and a request has a size limit
    for (const [n, item] of items.entries()) {
      setBusy(several ? `Sending ${n + 1} of ${items.length}` : "Sending");
      const result = await createSatisfyingVideo({
        type: item.style,
        name: item.name.replace(/\.[^.]+$/, ""),
        picture: item.picture.split(",")[1],
        seconds,
        channel: text("channel"),
        top: wordsOf(item, claude).top.trim(),
        end: wordsOf(item, claude).end.trim(),
        look: claude ? null : text("look"),
        claude,
        model: text("model") || "claude-sonnet-5-6",
        effort: text("effort") || "medium",
      });
      if (!result.ok) {
        toast.error(several ? `${item.name}: ${result.error}` : result.error);
        setItems((now) => now.filter((i) => !items.slice(0, n).includes(i))); // those before it are in the line already
        setBusy("");
        return;
      }
      last = result.runId;
    }
    router.push(several ? "/dashboard/videos" : `/dashboard/satisfying/${last}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">
          <label htmlFor="picture">1. Choose the pictures</label>
        </h2>
        <Input id="picture" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addPictures} />
        <p className="text-muted-foreground text-sm">
          Each picture becomes its own video. One big subject with strong colours works best. Use only pictures you have
          the rights to.
        </p>
        {items.length > 0 && (
          <ul className="flex flex-wrap gap-3">
            {items.map((item) => (
              <li key={item.key} className="relative">
                <Image
                  src={item.picture}
                  alt={item.name}
                  width={80}
                  height={80}
                  unoptimized
                  className="size-20 rounded-lg object-cover"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute -top-2 -right-2 size-6 rounded-full border"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => setItems((now) => now.filter((i) => i.key !== item.key))}
                >
                  <X className="size-3" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {items.length > 0 && (
        <section className="flex flex-col gap-4">
          <fieldset className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <legend className="mb-3 text-lg font-medium">
              2. Choose the style{several && ` for all ${items.length} pictures`}
            </legend>
            {STYLES.map((style) => (
              <label
                key={style.id}
                className="has-checked:border-primary has-checked:bg-accent flex cursor-pointer flex-col overflow-hidden rounded-lg border has-checked:ring-2 has-focus-visible:ring-2"
              >
                <input
                  type="radio"
                  name="style"
                  value={style.id}
                  checked={items.every((item) => item.style === style.id)}
                  onChange={() => {
                    setItems((now) => now.map((item) => ({ ...item, style: style.id })));
                  }}
                  className="sr-only"
                />
                <Image src={style.image} alt="" className="h-auto w-full" />
                <span className="flex flex-col gap-1 p-3 text-sm">
                  <span className="font-medium">{style.name}</span>
                  <span className="text-muted-foreground">{style.about}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {several && (
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-medium">Or a style for each</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3">
                    <Thumb item={item} />
                    <select
                      aria-label={`Style for ${item.name}`}
                      value={item.style}
                      onChange={(event) => change(item.key, { style: event.target.value })}
                      className={FIELD}
                    >
                      <option value="" disabled>
                        Choose a style
                      </option>
                      {STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.name}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {styled && (
        <section className="flex flex-col gap-5">
          <h2 className="text-lg font-medium">3. Set the details</h2>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-sm font-medium">Video length{several && ", each"}</legend>
            {[null, ...LENGTHS].map((length) => (
              <label
                key={length ?? "usual"}
                className="has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground cursor-pointer rounded-md border px-3 py-1.5 text-sm has-focus-visible:ring-2"
              >
                <input
                  type="radio"
                  name="seconds"
                  checked={seconds === length}
                  onChange={() => setSeconds(length)}
                  className="sr-only"
                />
                {length ? `${length} s` : `Usual (${usual.join(" or ")} s)`}
              </label>
            ))}
            <p className="text-muted-foreground w-full text-sm">
              The movement and the sound are worked out again for the length: a longer video has more bounces and slower
              splits, and the picture is always finished just before the end.
            </p>
          </fieldset>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
            <input
              type="checkbox"
              checked={claude}
              onChange={(event) => setClaude(event.target.checked)}
              className="accent-primary mt-0.5 size-4"
            />
            <span>
              <span className="font-medium">Use Claude</span>
              <span className="text-muted-foreground block">
                {claude
                  ? `Claude writes the words and post text, picks the colours and checks the film. Two calls per video${several ? `, ${items.length * 2} in all` : ""}.`
                  : "No Claude use. You write the words, and the picture is cropped from the middle."}
              </span>
            </span>
          </label>

          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <li key={item.key} className="flex items-end gap-3">
                {several && <Thumb item={item} />}
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <Words label="Top text" field="top" item={item} claude={claude} change={change} />
                  <Words label="Ending text" field="end" item={item} claude={claude} change={change} />
                </div>
              </li>
            ))}
          </ul>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="channel">Channel name (optional)</Label>
              <Input id="channel" name="channel" maxLength={30} placeholder="@yourchannel" />
            </div>
            {claude ? (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="model">Claude model</Label>
                  <select id="model" name="model" defaultValue="claude-sonnet-5-6" className={FIELD}>
                    <option value="claude-sonnet-5-6">Sonnet 5.6</option>
                    <option value="claude-opus-5-6">Opus 5.6</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="effort">Effort</Label>
                  <select id="effort" name="effort" defaultValue="medium" className={FIELD}>
                    {EFFORTS.map((effort) => (
                      <option key={effort}>{effort}</option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Label htmlFor="look">Colours</Label>
                <select id="look" name="look" defaultValue="molten" className={FIELD}>
                  {LOOKS.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <Button type="submit" disabled={busy !== ""} className="self-start">
            {busy && <Loader2 className="animate-spin" />}
            {busy || (several ? `Make ${items.length} videos` : "Make the video")}
          </Button>
        </section>
      )}
    </form>
  );
}

const styleOf = (item: Item) => STYLES.find((style) => style.id === item.style);

/** What was typed, else the ready-made words of the style. With Claude an empty field means Claude writes it. */
function wordsOf(item: Item, claude: boolean) {
  const style = claude ? undefined : styleOf(item);
  return { top: item.top ?? style?.top ?? "", end: item.end ?? style?.end ?? "" };
}

function Thumb({ item }: { item: Item }) {
  return (
    <Image
      src={item.picture}
      alt=""
      width={36}
      height={36}
      unoptimized
      className="size-9 shrink-0 rounded object-cover"
    />
  );
}

function Words({
  label,
  field,
  item,
  claude,
  change,
}: {
  label: string;
  field: "top" | "end";
  item: Item;
  claude: boolean;
  change: (key: number, value: Partial<Item>) => void;
}) {
  const id = `${field}-${item.key}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        {label}
        {claude && " (optional)"}
      </Label>
      <Input
        id={id}
        maxLength={26}
        required={!claude}
        value={wordsOf(item, claude)[field]}
        placeholder={claude ? "Claude writes it" : "The answer, such as TOUCAN!"}
        onChange={(event) => change(item.key, { [field]: event.target.value })}
      />
    </div>
  );
}
