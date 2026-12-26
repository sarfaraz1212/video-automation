import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/lib/session";
import type { Workspace } from "@/lib/workspace";

export const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type AuthUser = { id: number; email: string; name: string; role: string };

/** Server-side only. Sends the signed-in user's token; pass `null` for calls made before login. */
export async function api<T>(path: string, init?: RequestInit, token?: string | null): Promise<T> {
  const bearer = token === undefined ? (await cookies()).get(SESSION_COOKIE)?.value : token;
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      "content-type": "application/json",
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || res.statusText);
  }
  return res.json() as Promise<T>;
}

export type VideoRun = {
  id: string;
  created: string;
  topic: string | null;
  title?: string | null;
  references: string[];
  length_s: number | null;
  platform: string | null;
  platforms: string[];
  platform_lengths: Record<string, number | null>;
  ratio: string | null;
  width: number | null;
  height: number | null;
  voice: string | null;
  stage: string;
  status: string;
  folder: string | null;
  warnings: string[];
  /** "This makes 2 videos: 30:00 (YouTube landscape) and 2:00 (Instagram Reel)" */
  summary: string;
  /** pipeline steps finished, of steps_total (the /videos list only) */
  steps_done?: number;
  steps_total?: number;
  sources?: SourceRow[];
  facts?: FactRow[];
  events?: EventRow[];
};

export type SourceRow = {
  run_id: string;
  n: number;
  kind: string | null;
  url: string | null;
  title: string | null;
  credibility: string | null;
  reason: string | null;
  user_reference: boolean;
  open_questions: string[];
};

export type FactRow = {
  run_id: string;
  source_n: number | null;
  claim: string | null;
  date: string | null;
  people: string | null;
  place: string | null;
};

export type EventRow = {
  id: number;
  run_id: string;
  ts: string;
  stage: string | null;
  message: string | null;
};

export type Stats = {
  runs: number;
  /** Sikh library cards, or Books in the Book Animation Workspace */
  library: number;
  by_stage: Record<string, number>;
  recent: { run_id: string; ts: string; stage: string | null; message: string | null; topic: string | null }[];
};

export const getMe = () => api<AuthUser>("/auth/me");
export const getPlatforms = () => api<Record<string, [string, number, number, number]>>("/platforms");
export type PipelineItem = { label: string; status: string; note: string; url?: string };
export type PipelineStep = {
  n: number;
  key: string;
  label: string;
  blurb: string;
  status: "pending" | "running" | "waiting" | "paused" | "done" | "failed" | "killed" | "interrupted";
  note: string;
  seconds: number | null;
  /** seconds left of a usage-limit pause */
  wait_s: number;
  /** 0..100, counted from the run folder; 100 only when the step is done; null when nothing can be counted yet */
  progress: number | null;
  /** seconds left, or null when there is no honest guess */
  eta_s: number | null;
  items: PipelineItem[];
};
export type Pipeline = {
  run_id: string;
  topic: string | null;
  status: "ok" | "queued" | "running" | "done" | "failed" | "killed" | "interrupted";
  /** a stopped run with finished steps can carry on from `resume_from` */
  can_continue: boolean;
  resume_from: string | null;
  stage: string;
  /** false until the real pipeline is connected: nothing can be started, and the page shows only what D1 holds */
  connected: boolean;
  /** one video per distinct length; the first is the master (researched and written first) */
  videos: {
    key: string;
    length_s: number;
    platforms: string[];
    role: "master" | "cut";
    status: string;
    renders: { ratio: string; width: number; height: number; platforms: string[] }[];
  }[];
  /** "This makes 2 videos: 30:00 (YouTube landscape) and 2:00 (Instagram Reel)" */
  summary: string;
  model: "sonnet" | "opus";
  model_name: string;
  elapsed_s: number;
  /** seconds left for all unfinished steps; null once the run has ended */
  eta_s: number | null;
  steps: PipelineStep[];
};
export type ScriptHook = { kind: string; text: string };
export type Script = {
  hooks: ScriptHook[];
  pick: number;
  paragraphs: string[];
  beats: { id: string; shows: string; seconds: number }[];
  doubts: string[];
};
export type ScriptState = {
  script: Script;
  approved: boolean;
  editable: boolean;
  video: string;
  platforms: string[];
  length_s: number | null;
  target_words: number | null;
  words: number;
};
/** `video` is the key of a shorter version; leave it out for the main script. */
export const getScript = (id: string, video?: string | null) =>
  api<ScriptState>(`/videos/${encodeURIComponent(id)}/script${video ? `?video=${encodeURIComponent(video)}` : ""}`);

export type ResearchSource = {
  n: number;
  kind: string | null;
  url: string | null;
  title: string | null;
  credibility: string | null;
  user_reference: number | boolean | null;
};
export type ResearchFact = {
  source_n: number | null;
  claim: string | null;
  date: string | null;
  people: string | null;
  place: string | null;
};
export type Research = {
  dossier: string;
  length_s: number | null;
  open_questions: string[];
  sources: ResearchSource[];
  facts: ResearchFact[];
};
export const getResearch = (id: string) => api<Research>(`/videos/${encodeURIComponent(id)}/research`);

export const getPipeline = (id: string) => api<Pipeline>(`/videos/${encodeURIComponent(id)}/pipeline`);

export type N8nStatus = { url: string; connected: boolean; detail: string; checked_at: string };
export type AccountStatus = {
  connected: boolean;
  account: string;
  detail: string;
  hint: string;
  checked_at: string;
};
export type Connections = { youtube: AccountStatus; instagram: AccountStatus };
export const getConnections = () => api<Connections>("/connections/status");
export type DockerStatus = { connected: boolean; detail: string; containers: string[]; checked_at: string };
export const getDockerStatus = () => api<DockerStatus>("/docker/status");
export const getN8nStatus = () => api<N8nStatus>("/n8n/status");
export type LocalModel = {
  id: string;
  name: string;
  used_for: string;
  source: "ollama" | "huggingface";
  model: string;
  status: "available" | "missing" | "unknown";
  detail: string;
  get: string;
  sees_images?: boolean;
};
export type ModelsStatus = {
  ollama: { url: string; connected: boolean; detail: string };
  vision: { local: boolean; model: string | null };
  models: LocalModel[];
  checked_at: string;
};
export const getModelsStatus = () => api<ModelsStatus>("/models/status");
export type SpaceQuestion = { id: string; question: string; why?: string; options?: string[]; recommended?: string };
export type SpaceVideo = {
  run: { id: string; title: string | null; status: string; stage: string; length_s: number | null; created: string };
  state: "failed" | "waiting" | "running" | "stale" | "done" | "idle";
  stages: ChapterStage[];
  request: { idea?: string; voice?: boolean; language?: string; seconds?: number };
  plan: {
    title: string;
    promise: string;
    scenes: {
      scene: number;
      scene_id: string;
      purpose: string;
      scale: string;
      what_if?: boolean;
      sentences: { text: string; beat: string; label?: { text: string } | null }[];
    }[];
  } | null;
  facts: {
    facts: { id: string; claim: string; status: string; detail: string; sources: string[] }[];
    open: SpaceQuestion[];
  } | null;
  warnings: Record<string, string[]>;
  credits: string | null;
  render_url: string | null;
  voice_mark: string | null;
};
export type SatisfyingVideo = {
  run: { id: string; title: string | null; status: string; stage: string; length_s: number | null; created: string };
  state: "failed" | "waiting" | "running" | "stale" | "done" | "idle";
  stages: ChapterStage[];
  request: { type: string; channel: string; claude?: boolean; seconds: number };
  plan: { top: string; end: string; look: string; seconds: number } | null;
  warnings: { stage: string; message: string }[];
  post: { youtube: { title: string; description: string }; instagram: { caption: string } } | null;
  credits: { asset: string; file: string; licence: string }[];
  render_url: string | null;
};
export const getSatisfyingVideo = (id: string) => api<SatisfyingVideo>(`/satisfying-videos/${encodeURIComponent(id)}`);

/** One thing a Workspace needs on this PC (api/prereqs.py). */
export type Prerequisite = {
  id: string;
  name: string;
  used_for: string;
  /** false: videos can be made without it */
  required: boolean;
  /** missing: not on this PC; off: here, but not answering */
  status: "ready" | "missing" | "off";
  detail: string;
  get: string;
};
export type Prerequisites = { workspace: Workspace; ready: boolean; items: Prerequisite[]; checked_at: string };
export const getPrerequisites = (workspace: Workspace) => api<Prerequisites>(`/workspaces/${workspace}/prerequisites`);

export const getSpaceVideo = (id: string) => api<SpaceVideo>(`/space-videos/${encodeURIComponent(id)}`);

export const getStats = (workspace: Workspace = "sikh") => api<Stats>(`/stats?workspace=${workspace}`);
export const getVideos = (workspace: Workspace = "sikh") => api<VideoRun[]>(`/videos?workspace=${workspace}`);

/** One platform's state for a pipeline video (api/integrations/run_posts.py). */
export type PostEntry = {
  state: "posted" | "scheduled" | "uploading" | "failed";
  post_id: string | null;
  url: string | null;
  at: string | null;
  job_id: string | null;
  message: string | null;
  pending?: PostEntry;
};
export type RunPostsStatus = {
  runs: Record<string, Partial<Record<"youtube" | "instagram", PostEntry>>>;
  can_delete_youtube: boolean;
  /** HH:MM, Indian time, best first */
  best_times: string[];
};
/** Empty when publishing is off or the API does not answer: every pill then shows red. */
export const getRunPosts = () =>
  api<RunPostsStatus>("/social/api/insights/runs/posts").catch(
    (): RunPostsStatus => ({ runs: {}, can_delete_youtube: false, best_times: [] }),
  );

export type Book = {
  id: string;
  title: string;
  filename: string;
  pages: number | null;
  status: string;
  extraction_version: number;
  error: string | null;
  created: string;
};
export const getBooks = () => api<Book[]>("/books");
export const getBook = (id: string) => api<Book>(`/books/${encodeURIComponent(id)}`);

export type BookChapter = {
  n: number;
  title: string;
  subtitle: string;
  page_from: number;
  page_to: number;
  kind: "front" | "intro" | "chapter" | "appendix" | "back";
  status: string;
  note: string;
  chars: number;
  /** The latest Chapter video of this Chapter, and how many versions there are */
  video: { run_id: string; version: number; status: string | null; stage: string | null; versions: number } | null;
};
export const getBookChapters = (id: string) => api<BookChapter[]>(`/books/${encodeURIComponent(id)}/chapters`);
export const getBookStyle = () => api<{ style: string | null }>("/book-style");
export type ChapterStage = {
  stage: string;
  status: "pending" | "running" | "done" | "failed" | "stale" | "waiting";
  artifact: string | null;
  finished: string | null;
  seconds: number | null;
  error: string | null;
  retries: number;
};
export type ChapterVideo = {
  run: { id: string; title: string | null; status: string; stage: string; length_s: number | null; created: string };
  book_id: string | null;
  chapter_n: number | null;
  version: number;
  state: "failed" | "waiting" | "running" | "stale" | "done" | "idle";
  stages: ChapterStage[];
  chapter: { title?: string | null; subtitle?: string | null; pages?: number[] | null; words?: number | null };
  analysis: {
    central_idea: string;
    concepts: string[];
    examples: { text: string; illustrative: boolean }[];
    takeaways: string[];
  } | null;
  script: {
    title: string;
    estimate_s?: number;
    segments: { id: string; scene_id: string; narration: string; purpose: string; visual: string }[];
  } | null;
  plan: { scenes: { segment: string; layout: string; camera: string }[] } | null;
  approval: { approved: boolean } | null;
  render_url: string | null;
  voice_mark: string;
};
export const getChapterVideo = (id: string) => api<ChapterVideo>(`/chapter-videos/${encodeURIComponent(id)}`);

/** The PDF goes up as the raw body (the API needs no multipart library) */
export const uploadBook = (filename: string, body: ArrayBuffer) =>
  api<Book>(`/books?filename=${encodeURIComponent(filename)}`, {
    method: "POST",
    body,
    headers: { "content-type": "application/pdf" },
  });
export const reprocessBook = (id: string) =>
  api<Book>(`/books/${encodeURIComponent(id)}/reprocess`, { method: "POST" });
export const deleteBook = (id: string, videos: boolean) =>
  api<{ ok: boolean }>(`/books/${encodeURIComponent(id)}?videos=${videos}`, { method: "DELETE" });

export type RenderJob = {
  id: number;
  film: string;
  workspace: Workspace;
  status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  started: number | null;
  error: string | null;
  /** queued jobs only: 1 is next */
  position?: number;
  message?: string;
};
export type RenderQueue = { running: RenderJob | null; queued: RenderJob[]; recent: RenderJob[] };
export const getRenderQueue = () => api<RenderQueue>("/render-queue");
export const cancelRenderJob = (id: number) => api<RenderJob>(`/render-queue/${id}/cancel`, { method: "POST" });
export const getVideo = (id: string) => api<VideoRun>(`/videos/${encodeURIComponent(id)}`);

export type Asset = {
  id: string;
  draws: string;
  where: string;
  signature: string;
  status: string;
  preview: string | null;
};
export type AssetGroup = { id: string; title: string; blocks: Asset[] };
export const getAssets = () => api<{ groups: AssetGroup[] }>("/assets");

export type PostPlatform = "youtube" | "instagram";
export type PostType = "video" | "short" | "reel" | "photo" | "carousel";
export type PostSort = "newest" | "oldest" | "most_views" | "most_likes" | "most_comments";
export type Post = {
  platform: PostPlatform;
  id: string;
  type: PostType;
  title: string;
  thumbnail: string;
  url: string;
  /** ISO 8601, UTC */
  posted_at: string;
  /** Instagram does not give views */
  views?: number;
  likes?: number;
  comments?: number;
};
export type PostsPage = {
  items: Post[];
  next_cursor: string | null;
  /** a platform that is not set up, has an expired login or does not answer; the other one still shows */
  errors: Partial<Record<PostPlatform, string>>;
};
export type PostsQuery = {
  platform?: "all" | PostPlatform;
  /** comma separated */
  type?: string;
  q?: string;
  /** YYYY-MM-DD */
  from?: string;
  to?: string;
  sort?: PostSort;
  cursor?: string;
};
export const getPosts = (query: PostsQuery) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  return api<PostsPage>(`/posts?${params}`);
};
