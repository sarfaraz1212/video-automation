import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// Runs a failed edit again, with the signed-in user's token.
export async function POST(_req: Request, ctx: { params: Promise<{ id: string; edit: string }> }) {
  const { id, edit } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/edits/${encodeURIComponent(edit)}/rerun`, {
      method: "POST",
      cache: "no-store",
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ detail: "Could not reach the API." }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }
}
