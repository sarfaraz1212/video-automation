import { cookies } from "next/headers";

import { parseWorkspace, WORKSPACE_COOKIE, type Workspace } from "@/lib/workspace";

/** Server-side only: the Workspace the editor is in (a cookie, so every page and a second tab agree). */
export async function getWorkspace(): Promise<Workspace> {
  return parseWorkspace((await cookies()).get(WORKSPACE_COOKIE)?.value);
}
