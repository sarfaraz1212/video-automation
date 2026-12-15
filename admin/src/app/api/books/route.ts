import { NextResponse } from "next/server";

import { ApiError, uploadBook } from "@/lib/api";

// The browser posts the PDF here; this adds the signed-in user's token and passes the bytes on.
export async function POST(req: Request) {
  const filename = new URL(req.url).searchParams.get("filename") ?? "";
  try {
    return NextResponse.json(await uploadBook(filename, await req.arrayBuffer()), {
      headers: { "cache-control": "no-store" },
    });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    let error = "Request failed.";
    if (status === 422) error = "That file is not a PDF.";
    else if (status === 502) error = "Could not reach the API.";
    return NextResponse.json({ error }, { status });
  }
}
