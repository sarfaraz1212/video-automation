import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// One frame image of the frames card, with the signed-in user's token.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; name: string }> }) {
  const { id, name } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/frames/${encodeURIComponent(name)}`, {
      cache: "no-store",
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "image/jpeg" },
    });
  } catch {
    return new Response("Could not reach the API.", { status: 502 });
  }
}
