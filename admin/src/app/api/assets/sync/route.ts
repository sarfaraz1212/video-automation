import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

async function forward(path: string, init?: RequestInit) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return new Response("Could not reach the API.", { status: 502 });
  }
}

// "Sync assets" on the Library page: ?list=1 is the new drawings, otherwise the running sync's progress.
export function GET(req: Request) {
  return forward(new URL(req.url).searchParams.has("list") ? "/assets/pending" : "/assets/sync");
}

export async function POST(req: Request) {
  return forward("/assets/sync", { method: "POST", body: await req.text() });
}
