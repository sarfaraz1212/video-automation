// Shared by the kit tests: paths and the child environment come from env.json (ffmpeg on PATH, temp on E:).
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CFG = JSON.parse(readFileSync(join(ROOT, 'env.json'), 'utf8'));

export function kitEnv(extra = {}) {
  const env = { ...process.env };
  const front = [dirname(CFG.ffmpeg), dirname(CFG.node)].map((p) => p.replace(/\//g, '\\'));
  env.PATH = [...front, env.PATH || env.Path || ''].join(delimiter);
  for (const [k, v] of Object.entries(CFG.env)) env[k] = v.replace(/\//g, '\\');
  mkdirSync(env.TMP, { recursive: true });
  return { ...env, ...extra };
}
