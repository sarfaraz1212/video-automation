import { NextResponse } from "next/server";

import { ApiError, deleteBook } from "@/lib/api";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const videos = new URL(req.url).searchParams.get("videos") === "true";
  try {
    return NextResponse.json(await deleteBook(id, videos));
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    return NextResponse.json({ error: status === 502 ? "Could not reach the API." : "Request failed." }, { status });
  }
}
