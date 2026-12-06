// Run the kit's checks on a built project and write them into its build-report.json.
//   node kit/run_checks.mjs <project dir> [--only id,id]
// Reads build-data.json, timing.json and (when it exists) probe.json from the project. A check that needs the probe is skipped when there is none.
// Prints one line per check; exit 1 when a check has a problem that the film has not waived.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runChecks } from './checks/index.mjs';

export function loadProject(dir) {
  const rd = (f) => (existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : null);
  return { build: rd('build-data.json'), timing: rd('timing.json'), probe: rd('probe.json'), report: rd('build-report.json') };
}

export async function checkProject(dir, only) {
  const d = loadProject(dir);
  if (!d.build || !d.timing) throw new Error(`${dir}: build-data.json and timing.json are needed (run kit/build.mjs first)`);
  const results = await runChecks(d, { only });
  const problems = results.flatMap((r) => r.problems.map((p) => `[${r.id}] ${p}`));
  if (!only && d.report) {
    d.report.checks = results.map((r) => ({ id: r.id, ledger: r.ledger, ...(r.skipped ? { skipped: r.skipped } : {}), problems: r.problems.length, waived: r.waived.length }));
    d.report.checkProblems = problems;
    writeFileSync(join(dir, 'build-report.json'), JSON.stringify(d.report, null, 1) + '\n');
  }
  return { results, problems };
}

if (process.argv[1] && process.argv[1].endsWith('run_checks.mjs')) {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : undefined;
  const dir = resolve(args.find((a) => !a.startsWith('--') && a !== (only && args[args.indexOf('--only') + 1])));
  const { results, problems } = await checkProject(dir, only);
  for (const r of results) {
    const state = r.skipped ? `skipped (${r.skipped})` : r.problems.length ? `${r.problems.length} problem(s)` : 'ok';
    console.log(`${r.id.padEnd(20)} ${r.ledger.join(',').padEnd(12)} ${state}${r.waived.length ? `, ${r.waived.length} waived` : ''}`);
  }
  if (problems.length) { console.log(`\nPROBLEMS (${problems.length}):\n - ${problems.join('\n - ')}`); process.exitCode = 1; }
  else console.log('\n0 check problems');
}
