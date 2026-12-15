import { NextResponse } from "next/server";

import { ApiError, reprocessBook } from "@/lib/api";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(await reprocessBook(id));
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
