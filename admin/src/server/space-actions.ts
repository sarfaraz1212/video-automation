"use server";

import { api } from "@/lib/api";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (err: unknown, fallback: string): { ok: false; error: string } => {
  const status = (err as { status?: number }).status;
  try {
    const parsed = JSON.parse((err as { message?: string }).message ?? "") as { detail?: unknown };
    if ((status === 409 || status === 422) && typeof parsed.detail === "string")
      return { ok: false, error: parsed.detail };
  } catch {
    // the error text was not JSON: the fallback below is the answer
  }
  return { ok: false, error: fallback };
};

const post = async (path: string, body: unknown, fallback: string): Promise<Result> => {
  try {
    await api(path, { method: "POST", ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { ok: true };
  } catch (err) {
    return fail(err, fallback);
  }
};

const at = (runId: string) => `/space-videos/${encodeURIComponent(runId)}`;

export async function createSpaceVideo(body: {
  idea: string;
  voice: boolean;
  language: string;
  seconds: number;
}): Promise<Result<{ runId: string }>> {
  try {
    const r = await api<{ run_id: string }>("/space-videos", { method: "POST", body: JSON.stringify(body) });
    return { ok: true, runId: r.run_id };
  } catch (err) {
    return fail(err, "Could not start the video.");
  }
}

/** Answers and a note from the pause: the plan (or only its fact check) is made again. */
export async function sendSpaceFeedback(runId: string, answers: Record<string, string>, note: string): Promise<Result> {
  return post(`${at(runId)}/feedback`, { answers, note }, "Could not send the answers.");
}

export async function approveSpacePlan(runId: string): Promise<Result> {
  return post(`${at(runId)}/approval`, undefined, "Could not approve the plan.");
}

export async function retrySpaceStage(runId: string, stage: string): Promise<Result> {
  return post(`${at(runId)}/stages/${encodeURIComponent(stage)}/retry`, undefined, "Could not retry the stage.");
}

/** Runs the stages a retry marked stale, or goes on with a run that stopped between stages. */
export async function confirmSpaceVideo(runId: string): Promise<Result> {
  return post(`${at(runId)}/confirm`, undefined, "Could not continue.");
}
