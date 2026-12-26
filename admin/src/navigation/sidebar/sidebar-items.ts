import {
  BookOpen,
  Clapperboard,
  LayoutDashboard,
  Library,
  Link2,
  type LucideIcon,
  Newspaper,
  Plus,
} from "lucide-react";

export type NavBadge = "new" | "updated" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

/** The Book Animation Workspace: its own pages (the same addresses, they read the Workspace cookie). */
export const bookSidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Book Animation",
    items: [
      { id: "overview", title: "Overview", url: "/dashboard/default", icon: LayoutDashboard },
      { id: "books", title: "Books", url: "/dashboard/library", icon: BookOpen },
      { id: "videos", title: "Videos", url: "/dashboard/videos", icon: Clapperboard },
    ],
  },
];

export const spaceSidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Space Videos",
    items: [
      { id: "overview", title: "Overview", url: "/dashboard/default", icon: LayoutDashboard },
      { id: "new-video", title: "New video", url: "/dashboard/space/new", icon: Plus },
      { id: "videos", title: "Videos", url: "/dashboard/videos", icon: Clapperboard },
    ],
  },
];

export const satisfyingSidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Oddly Satisfying",
    items: [
      { id: "overview", title: "Overview", url: "/dashboard/default", icon: LayoutDashboard },
      { id: "new-video", title: "New video", url: "/dashboard/satisfying/new", icon: Plus },
      { id: "videos", title: "Videos", url: "/dashboard/videos", icon: Clapperboard },
      { id: "connections", title: "Connections", url: "/dashboard/connections", icon: Link2 },
    ],
  },
];

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Studio",
    items: [
      {
        id: "overview",
        title: "Overview",
        url: "/dashboard/default",
        icon: LayoutDashboard,
      },
      {
        id: "videos",
        title: "Videos",
        url: "/dashboard/videos",
        icon: Clapperboard,
      },
      {
        id: "library",
        title: "Library",
        url: "/dashboard/library",
        icon: Library,
      },
      {
        id: "posts",
        title: "Posts",
        url: "/dashboard/posts",
        icon: Newspaper,
      },
      {
        id: "connections",
        title: "Connections",
        url: "/dashboard/connections",
        icon: Link2,
      },
      {
        id: "new-video",
        title: "New video",
        url: "/dashboard/videos/new",
        icon: Plus,
      },
    ],
  },
];
