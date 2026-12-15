"use server";

import { cookies } from "next/headers";

import { parseWorkspace, WORKSPACE_COOKIE, type Workspace } from "@/lib/workspace";

/** Switching Workspace only moves the cookie: the other Workspace's data, renders and queue are left as they were. */
export async function setWorkspace(value: string): Promise<Workspace> {
  const workspace = parseWorkspace(value);
  (await cookies()).set(WORKSPACE_COOKIE, workspace, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return workspace;
}
