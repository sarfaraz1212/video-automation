import { NextResponse } from "next/server";

import { ApiError, getPipeline } from "@/lib/api";

// The pipeline panel polls this. It adds the signed-in user's token, which the browser cannot send to the API itself.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(await getPipeline(id), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
