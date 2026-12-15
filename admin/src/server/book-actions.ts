"use server";

import { revalidatePath } from "next/cache";

import { api } from "@/lib/api";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (err: unknown, fallback: string): { ok: false; error: string } => {
  const status = (err as { status?: number }).status;
  const detail = (err as { message?: string }).message ?? "";
  try {
    const parsed = JSON.parse(detail) as { detail?: string };
    if ((status === 409 || status === 422) && parsed.detail) return { ok: false, error: parsed.detail };
  } catch {
    // the error text was not JSON: the fallback below is the answer
  }
  return { ok: false, error: fallback };
};

/** Makes a new version of one Chapter's video. Only on request; the API refuses without a chosen style or while another one is being made. */
export async function generateChapterVideo(
  bookId: string,
  n: number,
  language: string,
): Promise<Result<{ runId: string }>> {
  try {
    const r = await api<{ run_id: string }>(`/books/${encodeURIComponent(bookId)}/chapters/${n}/video`, {
      method: "POST",
      body: JSON.stringify({ language }),
    });
    revalidatePath(`/dashboard/books/${bookId}`);
    return { ok: true, runId: r.run_id };
  } catch (err) {
    return fail(err, "Could not start the Chapter video.");
  }
}

const post = async (path: string, body: unknown, fallback: string): Promise<Result> => {
  try {
    await api(path, { method: "POST", ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { ok: true };
  } catch (err) {
    return fail(err, fallback);
  }
};

/** The one pause: approve the script (voice and animation work starts) or reject it. */
export async function approveScript(runId: string, approved: boolean): Promise<Result> {
  return post(`/chapter-videos/${encodeURIComponent(runId)}/approval`, { approved }, "Could not record the answer.");
}

export async function retryChapterStage(runId: string, stage: string): Promise<Result> {
  return post(
    `/chapter-videos/${encodeURIComponent(runId)}/stages/${encodeURIComponent(stage)}/retry`,
    undefined,
    "Could not retry the stage.",
  );
}

/** Runs the stages a retry marked stale. */
export async function confirmStale(runId: string): Promise<Result> {
  return post(`/chapter-videos/${encodeURIComponent(runId)}/confirm`, undefined, "Could not continue.");
}
