// node kit/tools/shim.mjs <film dir>: writes <film dir>/kit.mjs, which re-exports the whole kit by absolute file URL, so a film
// that lives anywhere writes `import { ... } from '../kit.mjs'` in its scenes. The blocks of kit/blocks.json come first; every
// other export of the same modules follows (the first module that has a name wins).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(KIT);

export async function shimSource() {
  const index = JSON.parse(readFileSync(join(KIT, 'blocks.json'), 'utf8'));
  const modules = [...new Set([...index.modules, ...Object.values(index.blocks).map((b) => b.module)])];
  const loaded = {};
  for (const m of modules) loaded[m] = await import(pathToFileURL(join(ROOT, m)).href);
  const from = new Map();   // exported name -> [module, name in the module]
  for (const [name, b] of Object.entries(index.blocks)) if (loaded[b.module] && (b.export || name) in loaded[b.module]) from.set(name, [b.module, b.export || name]);
  for (const m of modules) for (const k of Object.keys(loaded[m])) if (k !== 'default' && !from.has(k)) from.set(k, [m, k]);
  const by = new Map();
  for (const [name, [m, k]] of from) by.set(m, [...(by.get(m) || []), name === k ? name : `${k} as ${name}`]);
  return '// Made by kit/tools/shim.mjs. Do not edit.\n'
    + [...by].map(([m, names]) => `export { ${names.sort().join(', ')} } from '${pathToFileURL(join(ROOT, m)).href}';`).join('\n') + '\n';
}

export async function writeShim(filmDir) {
  const file = join(resolve(filmDir), 'kit.mjs');
  writeFileSync(file, await shimSource());
  return file;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv[2]) { console.error('usage: node kit/tools/shim.mjs <film dir>'); process.exit(2); }
  console.log(await writeShim(process.argv[2]));
}
