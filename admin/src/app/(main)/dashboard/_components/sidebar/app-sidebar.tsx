"use client";

import Link from "next/link";

import { useShallow } from "zustand/react/shallow";

import { AppLogo } from "@/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import type { Workspace } from "@/lib/workspace";
import {
  bookSidebarItems,
  satisfyingSidebarItems,
  sidebarItems,
  spaceSidebarItems,
} from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { RenderQueueStatus } from "./render-queue-status";
import { SupportCard } from "./support-card";

const ITEMS = {
  sikh: sidebarItems,
  book: bookSidebarItems,
  space: spaceSidebarItems,
  satisfying: satisfyingSidebarItems,
};

export function AppSidebar({
  user,
  workspace,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  readonly user: { name: string; email: string; avatar: string };
  readonly workspace: Workspace;
}) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link prefetch={false} href="/dashboard/default">
                <AppLogo />
                <span className="text-base font-semibold">{APP_CONFIG.name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain workspace={workspace} items={ITEMS[workspace]} />
        <RenderQueueStatus />
      </SidebarContent>
      <SidebarFooter>
        <SupportCard />
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
