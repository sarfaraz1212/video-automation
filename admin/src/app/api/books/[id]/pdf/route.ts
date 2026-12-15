import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// The uploaded PDF, so a Chapter's pages can be checked against the source. The API wants the token, which the browser cannot send to it.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const res = await fetch(`${API_URL}/books/${encodeURIComponent(id)}/pdf`, {
    cache: "no-store",
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok || !res.body) return new Response("No such PDF.", { status: res.status === 404 ? 404 : 502 });
  return new Response(res.body, { headers: { "content-type": "application/pdf", "content-disposition": "inline" } });
}
