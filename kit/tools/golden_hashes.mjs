// Writes sha256 + size of index.html, timing.json and every compositions/*.html of a built film into a json file.
// Used once to record the Zorawar v6 golden: node kit/tools/golden_hashes.mjs <v6 dir> <out.json>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function hashes(dir) {
  const h = (f) => { const b = readFileSync(join(dir, f)); return { sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length }; };
  const files = { 'index.html': h('index.html'), 'timing.json': h('timing.json') };
  for (const f of readdirSync(join(dir, 'compositions')).filter((x) => x.endsWith('.html')).sort()) files[`compositions/${f}`] = h(`compositions/${f}`);
  return files;
}

if (process.argv[1] && process.argv[1].endsWith('golden_hashes.mjs') && process.argv[2]) {
  writeFileSync(process.argv[3], JSON.stringify(hashes(process.argv[2]), null, 1) + '\n');
  console.log('wrote', process.argv[3]);
}
