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

// The still of a drawing that is not in the library yet.
export function GET(req: Request) {
  return forward(`/assets/pending/preview?id=${encodeURIComponent(new URL(req.url).searchParams.get("id") ?? "")}`);
}
