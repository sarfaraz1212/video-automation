import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

const PASSED = ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "etag"];

// Streams a rendered film with the signed-in user's token. Range goes through so the browser's player can seek.
export async function GET(req: Request, ctx: { params: Promise<{ id: string; name: string }> }) {
  const { id, name } = await ctx.params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const range = req.headers.get("range");
  try {
    const res = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}/renders/${encodeURIComponent(name)}`, {
      cache: "no-store",
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(range ? { range } : {}) },
    });
    const headers = new Headers();
    for (const h of PASSED) {
      const v = res.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(res.body, { status: res.status, headers });
  } catch {
    return new Response("Could not reach the API.", { status: 502 });
  }
}
