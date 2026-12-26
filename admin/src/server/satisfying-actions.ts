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

const at = (runId: string) => `/satisfying-videos/${encodeURIComponent(runId)}`;

export async function createSatisfyingVideo(body: {
  type: string;
  name: string;
  /** base64, without a data: prefix */
  picture: string;
  /** null: the usual length of the style */
  seconds: number | null;
  channel: string;
  top: string;
  end: string;
  look: string | null;
  claude: boolean;
  model: string;
  effort: string;
}): Promise<Result<{ runId: string }>> {
  try {
    const r = await api<{ run_id: string }>("/satisfying-videos", { method: "POST", body: JSON.stringify(body) });
    return { ok: true, runId: r.run_id };
  } catch (err) {
    return fail(err, "Could not start the video.");
  }
}

/** New words, colours or length: the film is made again without Claude. */
export async function editSatisfyingVideo(
  runId: string,
  change: { top: string; end: string; look: string; seconds: number },
): Promise<Result> {
  return post(`${at(runId)}/edit`, change, "Could not change the video.");
}

/** The step and everything after it are made again. */
export async function retrySatisfyingStage(runId: string, stage: string): Promise<Result> {
  return post(`${at(runId)}/stages/${encodeURIComponent(stage)}/retry`, undefined, "Could not retry the step.");
}
