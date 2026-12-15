"use client";

import { useTransition } from "react";

import { useRouter } from "next/navigation";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WORKSPACES, type Workspace } from "@/lib/workspace";
import { setWorkspace } from "@/server/workspace-actions";

export function WorkspaceSwitcher({ workspace }: Readonly<{ workspace: Workspace }>) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const change = (value: string) => {
    if (value === workspace) return;
    start(async () => {
      await setWorkspace(value);
      router.push("/dashboard/default"); // a video or book page belongs to one Workspace
      router.refresh();
    });
  };

  return (
    <Select value={workspace} onValueChange={change} disabled={pending}>
      <SelectTrigger size="sm" aria-label="Workspace" className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {WORKSPACES.map((w) => (
          <SelectItem key={w.id} value={w.id}>
            {w.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
