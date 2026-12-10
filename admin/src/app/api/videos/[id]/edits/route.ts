import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// The film editor lists the edits of a run and sends new ones through here. It adds the signed-in user's token and passes the API's answer and status on.
async function forward(id: string, init: RequestInit) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/edits`, {
      cache: "no-store",
      ...init,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    });
  } catch {
    return new Response(JSON.stringify({ detail: "Could not reach the API." }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return forward((await ctx.params).id, {});
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return forward((await ctx.params).id, { method: "POST", body: await req.text() });
}
