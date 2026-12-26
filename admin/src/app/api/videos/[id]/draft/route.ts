import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// The Publish card's text: GET the saved draft, PUT an edit, POST has the local model write it.
async function forward(id: string, init: RequestInit) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/draft`, {
      cache: "no-store",
      ...init,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ detail: "Could not reach the API." }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  return forward((await ctx.params).id, {});
}

export async function PUT(req: Request, ctx: Ctx) {
  return forward((await ctx.params).id, { method: "PUT", body: await req.text() });
}

export async function POST(_req: Request, ctx: Ctx) {
  return forward((await ctx.params).id, { method: "POST" });
}
