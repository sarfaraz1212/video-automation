"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ApiError, type AuthUser, api, type VideoRun } from "@/lib/api";
import { LOGIN_PATH, SESSION_COOKIE } from "@/lib/session";

const MONTH_S = 60 * 60 * 24 * 30;

export async function loginAction(
  email: string,
  password: string,
  remember: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let result: { token: string; user: AuthUser };
  try {
    result = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, null);
  } catch (err) {
    const status = (err as { status?: number }).status;
    return { ok: false, error: status === 401 ? "Wrong email or password." : "Could not reach the API." };
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: MONTH_S } : {}),
  });
  return { ok: true };
}

export async function logoutAction(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect(LOGIN_PATH);
}

/** Save the brief and start the pipeline in one go. */
export async function makeVideoAction(body: Record<string, unknown>): Promise<{ id: string; started: boolean }> {
  const run = await api<VideoRun>("/videos", { method: "POST", body: JSON.stringify(body) });
  try {
    await api(`/videos/${encodeURIComponent(run.id)}/start`, { method: "POST" });
  } catch (err) {
    // 503: the brief is saved, but n8n would not start the pipeline (it is off, or the workflow is not active)
    if ((err as { status?: number }).status === 503) return { id: run.id, started: false };
    throw err;
  }
  return { id: run.id, started: true };
}

export async function startPipelineAction(id: string): Promise<void> {
  await api(`/videos/${encodeURIComponent(id)}/start`, { method: "POST" });
}

/** Start over from the first step; the API keeps the old work in runs/_old. Returns the reason when it fails (a thrown error loses its text in production). */
export async function restartPipelineAction(id: string): Promise<{ error: string }> {
  try {
    await api(`/videos/${encodeURIComponent(id)}/restart`, { method: "POST" });
    return { error: "" };
  } catch (e) {
    if (!(e instanceof ApiError)) return { error: "Could not reach the API." };
    try {
      return { error: String((JSON.parse(e.message) as { detail?: unknown }).detail ?? e.message) };
    } catch {
      return { error: e.message };
    }
  }
}

/** Carry on a stopped run from the first step that is not done. */
export async function continuePipelineAction(id: string): Promise<void> {
  await api(`/videos/${encodeURIComponent(id)}/continue`, { method: "POST" });
}

/** The kill switch: stops the running pipeline now. */
export async function killPipelineAction(id: string): Promise<{ killed: boolean }> {
  return api(`/videos/${encodeURIComponent(id)}/kill`, { method: "POST" });
}

/** Approve the script, with whatever the person changed, so the pipeline carries on. */
export async function approveScriptAction(
  id: string,
  script: { hooks: { kind: string; text: string }[]; pick: number; paragraphs: string[] },
  video?: string,
): Promise<void> {
  await api(`/videos/${encodeURIComponent(id)}/approve`, { method: "POST", body: JSON.stringify({ script, video }) });
}

/** Delete a video and everything saved for it. The API refuses while it is running. */
export async function deleteVideoAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await api(`/videos/${encodeURIComponent(id)}`, { method: "DELETE" });
    revalidatePath("/dashboard/videos");
    revalidatePath("/dashboard/default");
    return { ok: true };
  } catch (err) {
    const status = (err as { status?: number }).status;
    return {
      ok: false,
      error: status === 409 ? "This video is running. Stop it first." : "Could not delete the video.",
    };
  }
}
