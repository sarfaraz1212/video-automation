import { type NextRequest, NextResponse } from "next/server";

import { ApiError, getPosts, type PostsQuery } from "@/lib/api";

const KEYS = ["platform", "type", "q", "from", "to", "sort", "cursor"] as const;

// The Posts page asks here. It adds the signed-in user's token, which the browser cannot send to the API itself.
export async function GET(req: NextRequest) {
  const query: Record<string, string> = {};
  for (const key of KEYS) {
    const value = req.nextUrl.searchParams.get(key);
    if (value) query[key] = value;
  }
  try {
    return NextResponse.json(await getPosts(query as PostsQuery), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
