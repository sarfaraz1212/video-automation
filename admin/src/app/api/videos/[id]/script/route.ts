import { NextResponse } from "next/server";

import { ApiError, getScript } from "@/lib/api";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(await getScript(id, new URL(req.url).searchParams.get("video")), {
      headers: { "cache-control": "no-store" },
    });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: "Could not load the script." }, { status });
  }
}
