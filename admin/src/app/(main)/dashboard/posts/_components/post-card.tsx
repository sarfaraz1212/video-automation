import { format, parseISO } from "date-fns";
import { BarChart3, Eye, Heart, ImageOff, MessageCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Post } from "@/lib/api";

import { PLATFORM_LABELS, TYPE_LABELS } from "./filters";
import type { VideoFlag } from "./insights";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

function Count({ icon: Icon, value, label }: { icon: typeof Eye; value: number | undefined; label: string }) {
  if (value === undefined) return null;
  return (
    <span className="flex items-center gap-1" title={`${value.toLocaleString("en")} ${label}`}>
      <Icon className="size-3.5" aria-hidden />
      <span>{compact.format(value)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PostCard({
  post,
  flag,
  onInsights,
}: {
  readonly post: Post;
  readonly flag?: VideoFlag;
  readonly onInsights?: (post: Post) => void;
}) {
  return (
    <div className="relative">
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group focus-visible:ring-ring/50 rounded-xl outline-none focus-visible:ring-3"
      >
        <Card className="h-full gap-0 py-0 transition-shadow group-hover:shadow-md">
          <div className="bg-muted relative aspect-video">
            {post.thumbnail ? (
              // biome-ignore lint/performance/noImgElement: thumbnails come from the platforms' own hosts
              <img
                src={post.thumbnail}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <div className="text-muted-foreground flex size-full items-center justify-center">
                <ImageOff className="size-6" aria-hidden />
              </div>
            )}
            <Badge variant="secondary" className="absolute top-2 left-2">
              {PLATFORM_LABELS[post.platform]}
            </Badge>
            {flag && flag.low.length > 0 && (
              <Badge variant="destructive" className="absolute top-2 right-2" title={flag.low.join("; ")}>
                Low views
              </Badge>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-2 p-3">
            <p className="line-clamp-2 min-h-10 text-sm leading-5 font-medium">{post.title || "Untitled"}</p>
            <p className="text-muted-foreground text-xs">
              {TYPE_LABELS[post.type]} · {format(parseISO(post.posted_at), "d MMM yyyy")}
            </p>
            <div className="text-muted-foreground mt-auto flex items-center gap-3 text-xs">
              <Count icon={Eye} value={post.views} label="views" />
              <Count icon={Heart} value={post.likes} label="likes" />
              <Count icon={MessageCircle} value={post.comments} label="comments" />
            </div>
          </div>
        </Card>
      </a>
      {onInsights && (
        <Button
          variant="outline"
          size="sm"
          className="absolute right-2 bottom-2 h-7 gap-1 px-2 text-xs"
          onClick={() => onInsights(post)}
        >
          <BarChart3 className="size-3.5" aria-hidden />
          Analytics
        </Button>
      )}
    </div>
  );
}

export function PostCardSkeleton() {
  return (
    <Card className="gap-0 py-0">
      <Skeleton className="aspect-video rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-1 h-3 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </Card>
  );
}
