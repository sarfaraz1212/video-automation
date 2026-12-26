"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Post, PostPlatform, PostsPage } from "@/lib/api";

import { DEFAULT_FILTERS, type Filters, type PlatformTab, readFilters, typesFor, writeFilters } from "./filters";
import { useVideoFlags, VideoInsights } from "./insights";
import { InstagramDashboard } from "./instagram-dashboard";
import { PostCard, PostCardSkeleton } from "./post-card";
import { PostFilters } from "./post-filters";

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const SKELETONS = ["a", "b", "c", "d", "e", "f", "g", "h"];

async function fetchPosts(query: string, cursor: string | null, signal: AbortSignal): Promise<PostsPage> {
  const params = new URLSearchParams(query);
  if (cursor) params.set("cursor", cursor);
  const res = await fetch(`/api/posts?${params}`, { signal, cache: "no-store" });
  if (!res.ok) throw new Error(res.status === 502 ? "Could not reach the API." : "Could not load posts.");
  return res.json();
}

export function PostsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const query = writeFilters(filters);

  // The address holds the filters, so a reload or a shared link keeps them. Anything that changes them lands here.
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const apply = useCallback(
    (next: Filters) => {
      const search = writeFilters(next);
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [router, pathname],
  );
  const change = useCallback(
    (part: Partial<Filters>) => {
      const next = { ...filtersRef.current, ...part };
      if (part.platform) next.types = next.types.filter((t) => typesFor(part.platform as PlatformTab).includes(t));
      apply(next);
    },
    [apply],
  );
  const clear = useCallback(() => apply({ ...DEFAULT_FILTERS, platform: filtersRef.current.platform }), [apply]);

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={filters.platform} onValueChange={(platform) => change({ platform: platform as PlatformTab })}>
        <TabsList>
          <TabsTrigger value="youtube">YouTube</TabsTrigger>
          <TabsTrigger value="instagram">Instagram</TabsTrigger>
        </TabsList>
      </Tabs>
      {filters.platform === "instagram" ? (
        <InstagramDashboard />
      ) : (
        <YouTubePosts filters={filters} query={query} change={change} clear={clear} />
      )}
    </div>
  );
}

/** The YouTube posts list with its filters, low-view flags and insights sheet. */
function YouTubePosts({
  filters,
  query,
  change,
  clear,
}: {
  filters: Filters;
  query: string;
  change: (part: Partial<Filters>) => void;
  clear: () => void;
}) {
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<PostPlatform, string>>>({});
  const [failure, setFailure] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const { flags, reload } = useVideoFlags();
  const [open, setOpen] = useState<Post | null>(null);

  // A new set of filters starts the list again.
  useEffect(() => {
    const ctrl = new AbortController();
    controller.current = ctrl;
    setLoading(true);
    setLoadingMore(false);
    setItems([]);
    setCursor(null);
    setErrors({});
    setFailure("");
    fetchPosts(query, null, ctrl.signal)
      .then((page) => {
        setItems(page.items);
        setCursor(page.next_cursor);
        setErrors(page.errors ?? {});
        setLoading(false);
      })
      .catch((err: Error) => {
        if (ctrl.signal.aborted) return;
        setFailure(err.message);
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [query]);

  const loadMore = () => {
    const ctrl = controller.current;
    if (!cursor || !ctrl || loadingMore) return;
    setLoadingMore(true);
    fetchPosts(query, cursor, ctrl.signal)
      .then((page) => {
        setItems((prev) => [...prev, ...page.items]);
        setCursor(page.next_cursor);
        setErrors((prev) => ({ ...prev, ...page.errors }));
        setLoadingMore(false);
      })
      .catch((err: Error) => {
        if (ctrl.signal.aborted) return;
        setFailure(err.message);
        setLoadingMore(false);
      });
  };

  const messages = [...Object.values(errors), failure].filter(Boolean);
  return (
    <div className="flex flex-col gap-4">
      <PostFilters filters={filters} onChange={change} onClear={clear} />
      {messages.map((message) => (
        <p key={message} className="text-destructive text-sm">
          {message}
        </p>
      ))}
      {loading ? (
        <div className={GRID}>
          {SKELETONS.map((id) => (
            <PostCardSkeleton key={id} />
          ))}
        </div>
      ) : (
        <>
          {items.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No posts match</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className={GRID}>
              {items.map((post) => (
                <PostCard
                  key={`${post.platform}-${post.id}`}
                  post={post}
                  flag={flags.get(post.id)}
                  onInsights={setOpen}
                />
              ))}
            </div>
          )}
          {cursor ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <Spinner /> : null}
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}
      <VideoInsights
        id={open?.id ?? null}
        platform={open?.platform ?? "youtube"}
        title={open?.title ?? ""}
        onClose={() => setOpen(null)}
        onChanged={reload}
      />
    </div>
  );
}
