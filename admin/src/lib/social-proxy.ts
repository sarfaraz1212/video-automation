import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

/** Forwards /api/integrations, /api/social-accounts and /api/publish to the publishing module the API mounts at /social.
 * The paths stay the same, because the OAuth binding cookie is scoped to /api/integrations/<provider>/callback. */
export async function forwardSocial(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const headers: Record<string, string> = {};
  for (const h of ["content-type", "idempotency-key", "cookie"]) {
    const v = req.headers.get(h);
    if (v) headers[h] = v;
  }
  if (token) headers.authorization = `Bearer ${token}`;
  try {
    const res = await fetch(`${API_URL}/social${url.pathname}${url.search}`, {
      method: req.method,
      cache: "no-store",
      redirect: "manual", // the OAuth callback answers 303 to the Connections page: pass it to the browser
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.text(),
    });
    const out = new Headers({ "cache-control": "no-store" });
    for (const h of ["content-type", "location"]) {
      const v = res.headers.get(h);
      if (v) out.set(h, v);
    }
    for (const c of res.headers.getSetCookie()) out.append("set-cookie", c);
    return new Response(res.status === 204 ? null : res.body, { status: res.status, headers: out });
  } catch {
    return Response.json({ error: { code: "unreachable", message: "Could not reach the API." } }, { status: 502 });
  }
}
