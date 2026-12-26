import type { PostPlatform, PostSort, PostType } from "@/lib/api";

export type PlatformTab = "all" | PostPlatform;

export type Filters = {
  platform: PlatformTab;
  types: PostType[];
  from: string;
  to: string;
  q: string;
  sort: PostSort;
};

export const PLATFORM_LABELS: Record<PostPlatform, string> = { youtube: "YouTube", instagram: "Instagram" };

export const TYPE_LABELS: Record<PostType, string> = {
  video: "Video",
  short: "Short",
  reel: "Reel",
  photo: "Photo",
  carousel: "Carousel",
};

const TYPES_BY_PLATFORM: Record<PlatformTab, PostType[]> = {
  all: ["video", "short", "reel", "photo", "carousel"],
  youtube: ["video", "short"],
  instagram: ["reel", "photo", "carousel"],
};

export const typesFor = (platform: PlatformTab) => TYPES_BY_PLATFORM[platform];

export const SORT_LABELS: Record<PostSort, string> = {
  newest: "Newest",
  oldest: "Oldest",
  most_views: "Most views",
  most_likes: "Most likes",
  most_comments: "Most comments",
};

export const DEFAULT_FILTERS: Filters = { platform: "youtube", types: [], from: "", to: "", q: "", sort: "newest" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** What the URL says, with anything unknown ignored. */
export function readFilters(params: URLSearchParams): Filters {
  const platform = params.get("platform");
  const sort = params.get("sort");
  const tab: PlatformTab = platform === "instagram" ? "instagram" : "youtube"; // two views: YouTube posts, Instagram analytics
  const allowed = typesFor(tab);
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  return {
    platform: tab,
    types: (params.get("type") ?? "").split(",").filter((t): t is PostType => (allowed as string[]).includes(t)),
    from: DATE.test(from) ? from : "",
    to: DATE.test(to) ? to : "",
    q: params.get("q") ?? "",
    sort: sort && sort in SORT_LABELS ? (sort as PostSort) : "newest",
  };
}

/** The query string for these filters. Values that are the default are left out. */
export function writeFilters(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.platform !== "all") params.set("platform", filters.platform);
  if (filters.types.length) params.set("type", filters.types.join(","));
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return params.toString();
}

/** The platform tab is not a filter of the bar, so it does not count. */
export const hasActiveFilter = (f: Filters) =>
  f.types.length > 0 || Boolean(f.from) || Boolean(f.to) || f.q.trim() !== "" || f.sort !== "newest";
