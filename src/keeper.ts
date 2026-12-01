/**
 * Runs detached, outliving the `shotta` that started it: owns the app server,
 * and stops it once no run has used it for a while. Not imported by anything;
 * `server.ts` spawns it with its options as one JSON argument.
 */
import { execFile, spawn } from 'node:child_process';
import {
  openSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';

import { fromUrlPattern, type UrlPattern, urlWatcher } from './app-url.js';

export interface KeeperOptions {
  stateFile: string;
  logFile: string;
  /** The command as configured, before `{port}` was filled in: what a later run compares against. */
  template: string;
  command: string;
  cwd: string;
  port: number;
  /** `server.url` as configured, as text: what a later run compares against. */
  url: string;
  /** Where the app answers, or null when its output is to say. */
  baseUrl: string | null;
  /** What finds the URL in the app's output, when `baseUrl` is null. */
  urlPattern: UrlPattern | null;
  keepAlive: number;
}

/** What a run finds on disk to decide whether an app is already up for it. */
export interface ServerState {
  keeper: number;
  template: string;
  cwd: string;
  /** `server.url` as it was configured when the app was started, as text. */
  url: string;
  /** Null until an app that picks its own address has said where it answers. */
  baseUrl: string | null;
  startedAt: string;
  /**
   * The command exited 0: it started the app and left it to something else.
   * There is then no keeper and nothing kept up, and the file only tells the
   * runs to come to run the command themselves.
   */
  launcher?: boolean;
}

const options: KeeperOptions = JSON.parse(process.argv[2] ?? '');

const log = openSync(options.logFile, 'w');
const group = process.platform !== 'win32';
// The command runs through a shell, so the app is a grandchild at best. Its
// own process group lets the whole tree be taken down together.
const child = spawn(options.command, {
  shell: true,
  cwd: options.cwd,
  detached: group,
  stdio: ['ignore', log, log],
  env: { ...process.env, PORT: String(options.port) },
});

const state: ServerState = {
  keeper: process.pid,
  template: options.template,
  cwd: options.cwd,
  url: options.url,
  baseUrl: options.baseUrl,
  startedAt: new Date().toISOString(),
};
const writeState = (): void =>
  writeFileSync(options.stateFile, `${JSON.stringify(state, null, 2)}\n`);
writeState();

/** The state file still names this keeper: nobody has replaced it. */
function mine(): boolean {
  try {
    const current: ServerState = JSON.parse(
      readFileSync(options.stateFile, 'utf8'),
    );
    return current.keeper === process.pid;
  } catch {
    return false;
  }
}

function kill(signal: NodeJS.Signals): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  try {
    if (group) process.kill(-child.pid, signal);
    else execFile('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  } catch {
    // already gone
  }
}

let stopping = false;
function stop(): void {
  if (stopping) return;
  stopping = true;
  if (mine()) rmSync(options.stateFile, { force: true });
  kill('SIGTERM');
  setTimeout(() => {
    kill('SIGKILL');
    process.exit(0);
  }, 500);
}

child.on('exit', (code) => {
  // Exiting 0 unasked, the command was not the app but what started it. That
  // leaves nothing here to keep up or to stop, so say so and go.
  if (code === 0 && !stopping && mine()) {
    state.launcher = true;
    state.baseUrl = null;
    writeState();
    process.exit(0);
  }
  stop();
});
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

// An app that picks its own address says so in its output, which is in the
// log. The runs waiting for it see the URL once it is in the state file.
if (options.urlPattern !== null) {
  const find = urlWatcher(fromUrlPattern(options.urlPattern));
  const watch = setInterval(() => {
    let url: string | null = null;
    try {
      url = find(readFileSync(options.logFile, 'utf8'));
    } catch {
      // not there to read: nothing said yet
    }
    if (url === null) return;
    clearInterval(watch);
    if (stopping || !mine()) return;
    state.baseUrl = url;
    writeState();
  }, 100);
}

// Every run touches the state file while it is using the app, so the file's
// age is how long the app has sat idle.
const poll = Math.max(250, Math.min(2000, options.keepAlive / 4));
setInterval(() => {
  try {
    const idle = Date.now() - statSync(options.stateFile).mtimeMs;
    if (!mine() || idle > options.keepAlive) stop();
  } catch {
    stop();
  }
}, poll);
