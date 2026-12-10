import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// A frame the user captured for an edit, with the signed-in user's token.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; edit: string; name: string }> }) {
  const { id, edit, name } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(
      `${API_URL}/videos/${encodeURIComponent(id)}/edits/${encodeURIComponent(edit)}/frames/${encodeURIComponent(name)}`,
      { cache: "no-store", headers: token ? { authorization: `Bearer ${token}` } : {} },
    );
    const headers = new Headers();
    const type = res.headers.get("content-type");
    if (type) headers.set("content-type", type);
    return new Response(res.body, { status: res.status, headers });
  } catch {
    return new Response("Could not reach the API.", { status: 502 });
  }
}
