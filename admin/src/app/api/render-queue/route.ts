import { NextResponse } from "next/server";

import { ApiError, getRenderQueue } from "@/lib/api";

// The shell polls this. It adds the signed-in user's token, which the browser cannot send to the API itself.
export async function GET() {
  try {
    return NextResponse.json(await getRenderQueue(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
