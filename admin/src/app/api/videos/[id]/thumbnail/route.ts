import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// The YouTube Shorts thumbnails: GET one (?n=1..3) or which is chosen (?chosen), POST makes three,
// POST ?pick=n chooses one, POST ?copy=1 makes the upload copy.
async function forward(id: string, path: string, init: RequestInit) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/${path}`, {
      cache: "no-store",
      ...init,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ detail: "Could not reach the API." }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const query = new URL(req.url).searchParams;
  const path = query.has("chosen")
    ? `thumbnail/chosen?render=${encodeURIComponent(query.get("render") ?? "")}`
    : `thumbnail?n=${Number(query.get("n") ?? 0)}&art=${query.has("art")}`;
  return forward((await ctx.params).id, path, {});
}

export async function POST(req: Request, ctx: Ctx) {
  const query = new URL(req.url).searchParams;
  let path = query.has("copy") ? "thumbnail/upload-copy" : "thumbnail";
  if (query.has("pick")) path = `thumbnail/chosen?n=${Number(query.get("pick"))}`;
  return forward((await ctx.params).id, path, { method: "POST", body: await req.text() });
}
