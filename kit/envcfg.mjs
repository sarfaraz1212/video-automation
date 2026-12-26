// env.json with env.local.json over it, resolved the same way as scripts/envcfg.py.
import { existsSync, readFileSync, globSync } from 'node:fs';
import { join, dirname, resolve, delimiter } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = ['node', 'ffmpeg', 'ffprobe', 'python', 'chrome', 'claude', 'rclone', 'omnivoice_python'];
const posix = (p) => p.replace(/\\/g, '/');

function expand(v) {
  if (Array.isArray(v)) return v.map(expand);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, expand(x)]));
  if (typeof v !== 'string' || !(v.startsWith('~') || v.includes('${ROOT}'))) return v;
  const path = resolve(v.replace('${ROOT}', ROOT).replace(/^~/, homedir()));
  return posix(path.includes('*') ? globSync(posix(path)).sort().at(-1) || path : path);
}

function find(name) {
  if (/[\\/]/.test(name)) return name;
  if (name === 'node') return posix(process.execPath);
  const ends = process.platform === 'win32' ? ['.exe', '.cmd', ''] : [''];
  for (const dir of (process.env.PATH || process.env.Path || '').split(delimiter)) {
    for (const end of ends) if (dir && existsSync(join(dir, name + end))) return posix(join(dir, name + end));
  }
  return name;
}

export function loadEnv(root = ROOT) {
  const read = (n) => (existsSync(join(root, n)) ? JSON.parse(readFileSync(join(root, n), 'utf8')) : {});
  const base = read('env.json');
  const mine = read('env.local.json');
  const cfg = expand({ ...base, ...mine, env: { ...base.env, ...mine.env } });
  for (const k of TOOLS) if (cfg[k]) cfg[k] = find(cfg[k]);
  return cfg;
}
