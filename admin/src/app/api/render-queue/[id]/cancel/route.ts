import { NextResponse } from "next/server";

import { ApiError, cancelRenderJob } from "@/lib/api";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(await cancelRenderJob(Number(id)), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
