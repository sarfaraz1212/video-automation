import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// "Continue with local model": saves the choice and carries the run on. Adds the signed-in user's token.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/voice/choice`, {
      method: "POST",
      cache: "no-store",
      body: await req.text(),
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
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
