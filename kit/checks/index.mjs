// The kit's checks. One file per ledger `check` entry in this folder; each exports
//   id      the file's name, e.g. 'seam-transition'
//   ledger  the ledger ids it enforces, e.g. ['T01']
//   needs   what it reads besides build-data.json and timing.json: [] or ['probe'] (probe.json from kit/probe.mjs)
//   run(d)  d = { build, timing, probe, film }; returns a list of problem strings (empty = green)
// A film waives a finding it has decided on in film.json: "kitChecks": { "waive": [{ "check": "<id>", "match": "<text in the problem>", "reason": "<why>" }] }.
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export async function loadChecks() {
  const files = readdirSync(HERE).filter((f) => f.endsWith('.mjs') && f !== 'index.mjs' && f !== 'lib.mjs').sort();
  const out = [];
  for (const f of files) {
    const m = await import(pathToFileURL(join(HERE, f)).href);
    if (typeof m.run !== 'function' || !m.id || !Array.isArray(m.ledger)) throw new Error(`kit/checks/${f}: a check exports id, ledger and run`);
    if (m.id + '.mjs' !== f) throw new Error(`kit/checks/${f}: id "${m.id}" must be the file's name`);
    out.push({ id: m.id, ledger: m.ledger, needs: m.needs || [], run: m.run });
  }
  return out;
}

// Run every check whose inputs exist. Returns [{ id, ledger, skipped?, problems[], waived[] }].
export async function runChecks(d, { only } = {}) {
  const waive = (d.build && d.build.kitChecks && d.build.kitChecks.waive) || [];
  const results = [];
  for (const c of await loadChecks()) {
    if (only && !only.includes(c.id)) continue;
    if (c.needs.includes('probe') && !d.probe) { results.push({ id: c.id, ledger: c.ledger, skipped: 'no probe.json', problems: [], waived: [] }); continue; }
    const all = c.run(d);
    const problems = [], waived = [];
    for (const p of all) {
      const w = waive.find((x) => x.check === c.id && p.includes(x.match));
      if (w) waived.push({ problem: p, reason: w.reason }); else problems.push(p);
    }
    results.push({ id: c.id, ledger: c.ledger, problems, waived });
  }
  return results;
}
