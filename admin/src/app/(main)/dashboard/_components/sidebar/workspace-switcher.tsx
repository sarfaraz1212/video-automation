"use client";

import { useTransition } from "react";

import { useRouter } from "next/navigation";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WORKSPACES, type Workspace } from "@/lib/workspace";
import { setWorkspace } from "@/server/workspace-actions";

export function WorkspaceSwitcher({ workspace }: Readonly<{ workspace: Workspace }>) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const change = (value: string) => {
    if (!value || value === workspace) return; // a toggle group reports "" when the chosen item is pressed again
    start(async () => {
      await setWorkspace(value);
      router.push("/dashboard/default"); // a video or book page belongs to one Workspace
      router.refresh();
    });
  };

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={workspace}
      onValueChange={change}
      disabled={pending}
      aria-label="Workspace"
      className="w-full group-data-[collapsible=icon]:hidden"
    >
      {WORKSPACES.map((w) => (
        <ToggleGroupItem key={w.id} value={w.id} className="flex-1 text-xs">
          {w.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
