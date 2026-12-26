// Starts the project:  npm start
//
// First what is missing for the panel is installed (packages, the API's Python environment, the panel's build, a login). Then each service starts:
//   needed by every Workspace       the API (:8000) and the panel (:3000)
//   needed by some Workspaces       Ollama (:11434), n8n (:5678), Docker with SearXNG (:8080), the upload worker
// A service that is not on this PC, or stops, is reported and left out; the rest keeps running. Ctrl+C stops what was started here.
// What each service prints goes to pipeline/tmp/logs/<service>.log.
//
//   npm run dev     the API and the panel in development mode, nothing else
//   npm run login   another login, or a new password
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { connect } from 'node:net';
import { delimiter, dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WINDOWS = process.platform === 'win32';
const at = (...p) => join(ROOT, ...p);
const LOGS = at('pipeline', 'tmp', 'logs');
const PYTHON = WINDOWS ? at('api', '.venv', 'Scripts', 'python.exe') : at('api', '.venv', 'bin', 'python');
const mode = process.argv[2] ?? 'start';

const say = (text) => console.log(text);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
class Stop extends Error {}

if (Number(process.versions.node.split('.')[0]) < 22) {
  say(`Node.js 22 or newer is needed, this is ${process.versions.node}. Get it with: winget install OpenJS.NodeJS.LTS`);
  process.exit(1);
}
const { loadEnv } = await import('../kit/envcfg.mjs'); // needs Node 22, so not at the top
const cfg = loadEnv();
const TOOL_ENV = { ...process.env, ...cfg.env }; // caches and temporary files stay on the project's drive

// ---------- helpers ----------
/** Runs a command to its end: {code, out}. `show` lets it write to this window. */
function run(command, args, { cwd = ROOT, env = TOOL_ENV, show = false, shell = false, timeout = 0 } = {}) {
  return new Promise((done) => {
    let out = '';
    const child = spawn(command, args, { cwd, env, shell, timeout, windowsHide: true, stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('error', (e) => done({ code: -1, out: String(e.message) }));
    child.on('close', (code) => done({ code: code ?? -1, out }));
  });
}

/** npm without npm.cmd, which Node does not start directly on Windows. */
const npm = (args, cwd) => {
  const cli = process.env.npm_execpath;
  return cli?.endsWith('.js') ? run(process.execPath, [cli, ...args], { cwd, show: true }) : run('npm', args, { cwd, show: true, shell: WINDOWS });
};

function which(name) {
  for (const dir of (process.env.PATH ?? process.env.Path ?? '').split(delimiter)) {
    for (const end of WINDOWS ? ['.exe', '.cmd'] : ['']) if (dir && existsSync(join(dir, name + end))) return join(dir, name + end);
  }
  return null;
}

/** Does something listen on this port of this PC? */
function listening(port) {
  return new Promise((done) => {
    const socket = connect({ port, host: '127.0.0.1' });
    const end = (yes) => { socket.destroy(); done(yes); };
    socket.setTimeout(1500, () => end(false));
    socket.on('connect', () => end(true));
    socket.on('error', () => end(false));
  });
}

function newest(path) {
  if (!existsSync(path)) return 0;
  const s = statSync(path);
  return s.isDirectory() ? Math.max(0, ...readdirSync(path).map((f) => newest(join(path, f)))) : s.mtimeMs;
}

// ---------- what must be there first ----------
async function packages() {
  for (const [folder, proof, need] of [['admin', 'next', true], ['kit', 'hyperframes', false]]) {
    if (existsSync(at(folder, 'node_modules', proof))) continue;
    say(`Installing the packages of ${folder} (the first time takes a few minutes) ...`);
    const { code } = await npm(['ci'], at(folder));
    if (code && need) throw new Stop(`The packages of ${folder} could not be installed. Check the internet connection and run npm start again.`);
    if (code) say('  Not installed. The panel works, but no video can be rendered until npm ci --prefix kit succeeds.');
  }
}

async function python() {
  const ready = async () => existsSync(PYTHON) && (await run(PYTHON, ['-c', 'import fastapi, uvicorn, httpx, cryptography, pydantic_settings, numpy'])).code === 0;
  if (await ready()) return;
  if (!existsSync(PYTHON)) {
    let found = null;
    for (const [command, ...args] of WINDOWS ? [['python'], ['py', '-3']] : [['python3'], ['python']]) {
      if ((await run(command, [...args, '-c', 'import sys; sys.exit(sys.version_info < (3, 12))'])).code === 0) { found = [command, ...args]; break; }
    }
    if (!found) throw new Stop('Python 3.12 or newer was not found (the project is made with 3.13). Get it with: winget install Python.Python.3.13   then open a new window and run npm start again.');
    say('Making the Python environment of the API ...');
    if ((await run(found[0], [...found.slice(1), '-m', 'venv', at('api', '.venv')], { show: true })).code) throw new Stop('api/.venv could not be made.');
  }
  say('Installing the Python packages of the API ...');
  await run(PYTHON, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '-r', at('api', 'requirements.txt')], { show: true });
  if (!(await ready())) throw new Stop('The Python packages of the API could not be installed. Check the internet connection and run npm start again.');
}

/** The user types it; it is never made up here. */
async function login(always = false) {
  if (!always) {
    if (process.env.VP_ADMIN_D1 === '1') return;
    const count = await run(PYTHON, ['-c', 'import sys; sys.path.insert(0, "api"); from sqlite_db import admin_db; print(admin_db().query("SELECT COUNT(*) AS n FROM users")[0]["n"])']);
    if (count.code || Number(count.out.trim()) > 0) return;
    say('\nThis PC has no login for the panel yet. Choose one:');
  }
  if (!process.stdin.isTTY) return say('  No login was made: run npm run login in a terminal.');
  const db = process.env.VP_ADMIN_SQLITE ?? at('pipeline', 'tmp', 'admin-local.db');
  const { code } = await run(PYTHON, [at('api', 'seed.py'), '--ask'], { show: true, env: { ...TOOL_ENV, VP_ADMIN_SQLITE: db } });
  if (code) say('  No login was made: run npm run login to try again.');
}

/** What a film needs besides the packages. Missing is said here and in the panel; it stops nothing. */
async function filmTools() {
  if (existsSync(cfg.hyperframes) && !existsSync(cfg.chrome)) {
    say('Getting the browser HyperFrames draws with ...');
    if ((await run(process.execPath, [cfg.hyperframes, 'browser', 'ensure'], { show: true })).code) say('  It could not be downloaded. No video can be rendered until it is there.');
  }
  for (const tool of ['ffmpeg', 'ffprobe']) {
    if (!existsSync(cfg[tool])) say(`${tool} was not found, so no video can be rendered. Get it with: winget install Gyan.FFmpeg   then open a new window and run npm start again.`);
  }
}

async function build() {
  const made = at('admin', '.next', 'BUILD_ID');
  const old = existsSync(made);
  if (old && statSync(made).mtimeMs >= Math.max(...['src', 'public', 'package-lock.json', 'next.config.mjs'].map((p) => newest(at('admin', p))))) return;
  say('Building the panel (about a minute) ...');
  if (!(await npm(['run', 'build'], at('admin'))).code) return;
  if (!old) throw new Stop('The panel could not be built. The reason is above.');
  say('  The new build failed (see above), so the panel starts as it was before.');
}

// ---------- the services ----------
const running = new Map();
const left = []; // [service, why it is not running]
let stopping = false;

function start(name, command, args, cwd = ROOT) {
  const log = join(LOGS, `${name}.log`);
  const file = openSync(log, 'w');
  // no windowsHide: it would give the service a console of its own on Windows, and Ctrl+C here would not reach it
  const child = spawn(command, args, { cwd, env: process.env, stdio: ['ignore', file, file] });
  closeSync(file);
  running.set(name, child);
  let ended = false;
  const end = (why) => {
    if (ended) return;
    ended = true;
    running.delete(name);
    if (stopping) return;
    const last = readFileSync(log, 'utf8').trim().split(/\r?\n/).slice(-6).map((l) => `    ${l}`).join('\n');
    say(`\n${name} stopped (${why}).${running.size ? ' Everything else keeps running.' : ''} The end of ${log}:\n${last}`);
  };
  child.on('error', (e) => end(e.message));
  child.on('exit', (code, signal) => end(signal ?? `code ${code}`));
}

async function api() {
  if (await listening(8000)) return say('API: already running');
  start('api', PYTHON, ['run.py'], at('api'));
}

async function panel(dev) {
  if (await listening(3000)) return say('Panel: already running');
  if (!dev) await build();
  start('panel', process.execPath, [at('admin', 'node_modules', 'next', 'dist', 'bin', 'next'), dev ? 'dev' : 'start', '--hostname', '127.0.0.1', '--port', '3000'], at('admin'));
}

async function ollama() {
  if (await listening(11434)) return;
  const exe = which('ollama');
  if (!exe) return left.push(['Ollama', 'not on this PC (Sikh History, and books without a table of contents)']);
  start('ollama', exe, ['serve']);
}

async function n8n() {
  if (await listening(5678)) return;
  const home = process.env.N8N_HOME ?? join(parse(ROOT).root, 'n8n');
  if (!WINDOWS || !existsSync(join(home, 'node_modules', '.bin', 'n8n.cmd'))) return left.push(['n8n', 'not on this PC (Sikh History)']);
  start('n8n', 'cmd.exe', ['/d', '/c', at('n8n', 'start-n8n.cmd')]);
}

async function uploads(apiWasUp) {
  if (apiWasUp) return; // it was started together with that API
  if (!existsSync(at('api', '.env'))) return left.push(['Uploads', 'publishing is not set up (docs/social-publishing)']);
  start('uploads', PYTHON, ['social_host.py'], at('api'));
}

/** Docker Desktop, then the search container once the engine answers (up to 5 minutes, in the background). */
async function docker() {
  if (await listening(8080)) return;
  const beside = join(ROOT, '..', 'Docker', 'DockerDesktop', 'resources', 'bin', 'docker.exe');
  const exe = which('docker') ?? (existsSync(beside) ? beside : null);
  if (!exe) return left.push(['Docker', 'not on this PC (Sikh History)']);
  const up = async () => (await run(exe, ['info'], { timeout: 20000 })).code === 0;
  if (!(await up())) {
    const desktop = [join(parse(ROOT).root, 'Docker', 'DockerDesktop', 'Docker Desktop.exe'), join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Docker', 'Docker', 'Docker Desktop.exe')].find((p) => WINDOWS && existsSync(p));
    if (!desktop) return left.push(['Docker', 'installed, but its engine is not running (Sikh History)']);
    say('Docker Desktop is starting; the search engine follows by itself.');
    spawn(desktop, [], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    for (let i = 0; i < 60 && !stopping && !(await up()); i++) await wait(5000);
    if (stopping) return;
  }
  const { code } = await run(exe, ['start', 'searxng']);
  say(code ? 'Docker runs, but there is no searxng container yet: README, step 3 (Sikh History).' : 'Search engine: running');
}

// ---------- stopping ----------
async function stop() {
  if (stopping) return;
  stopping = true;
  say('\nStopping ...');
  // On Windows the console has already sent Ctrl+C to every service; a video that is being made has its own process group and goes on.
  if (!WINDOWS) for (const child of running.values()) child.kill('SIGTERM');
  for (let i = 0; i < 40 && running.size; i++) await wait(200);
  for (const child of running.values()) child.kill();
  process.exit(0);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);

// ---------- go ----------
/** An optional service never stops the others, whatever goes wrong in it. */
const optional = (name, task) => task.catch((e) => left.push([name, e.message]));

try {
  mkdirSync(LOGS, { recursive: true });
  if (mode === 'login') {
    await python();
    await login(true);
    process.exit(0);
  }
  await packages();
  await python();
  await login();
  await filmTools();
  const apiWasUp = await listening(8000);
  await api();
  let search = null;
  if (mode !== 'dev') {
    search = optional('Docker', docker());
    await Promise.all([optional('Ollama', ollama()), optional('n8n', n8n()), optional('Uploads', uploads(apiWasUp))]);
    await Promise.race([search, wait(3000)]);
  }
  await panel(mode === 'dev');
  for (let i = 0; i < 120 && !((await listening(3000)) && (await listening(8000))) && !stopping; i++) await wait(500);
  if (!stopping) {
    if (left.length) say(`\nNot running, and that is fine unless you need them:\n${left.map(([n, why]) => `  ${n}: ${why}`).join('\n')}\nThe panel shows what each Workspace is missing.`);
    const ok = (await listening(3000)) && (await listening(8000));
    say(ok ? '\nReady: open http://localhost:3000   (Ctrl+C here stops it)' : `\nThe panel or the API did not start. Look in ${LOGS}`);
  }
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  say(`\n${e.message}`);
  stopping = true;
  for (const child of running.values()) child.kill();
  process.exitCode = 1;
}
