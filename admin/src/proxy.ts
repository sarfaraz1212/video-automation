import { type NextRequest, NextResponse } from "next/server";

import { LOGIN_PATH, SESSION_COOKIE } from "@/lib/session";

// Cheap gate on the cookie only. The dashboard layout checks the token with the API.
export function proxy(req: NextRequest) {
  const signedIn = Boolean(req.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = req.nextUrl;
  const onLogin = pathname.startsWith("/auth/");

  // The dashboard sends people here when the API rejects their saved login. Drop that cookie, or the line
  // below would send them straight back to the dashboard and the two would redirect forever.
  if (onLogin && req.nextUrl.searchParams.has("expired")) {
    const res = NextResponse.next();
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  if (!signedIn && !onLogin) return NextResponse.redirect(new URL(LOGIN_PATH, req.url));
  if (signedIn && (onLogin || pathname === "/")) return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/auth/:path*"],
};
