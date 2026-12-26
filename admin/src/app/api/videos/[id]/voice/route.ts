import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// The ElevenLabs card: GET the text and the line times, POST the take (the MP3 as the body). Adds the signed-in user's token.
async function forward(id: string, init: RequestInit, type: string, name?: string | null) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/voice`, {
      cache: "no-store",
      ...init,
      headers: {
        "content-type": type,
        ...(name ? { "x-filename": name } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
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
  return forward((await ctx.params).id, {}, "application/json");
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return forward(
    (await ctx.params).id,
    { method: "POST", body: await req.arrayBuffer() },
    "audio/mpeg",
    req.headers.get("x-filename"),
  );
}
