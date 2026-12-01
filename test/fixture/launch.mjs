// Starts the fixture's server and leaves it running, as a process manager's
// "up" does: it exits once the app answers, having said where. Asked again,
// it gives back the app already up. Stopping the app is the caller's.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';

const record = path.join(import.meta.dirname, '.shotta-launch', 'app.json');
const answers = (url) =>
  fetch(url).then(
    (response) => response.ok,
    () => false,
  );

let app = null;
try {
  app = JSON.parse(readFileSync(record, 'utf8'));
} catch {
  // none started yet
}
if (app === null || !(await answers(app.url))) {
  const port = await new Promise((resolve) => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: import.meta.dirname,
    detached: true,
    stdio: 'ignore',
    env: { ...process.env, PORT: String(port) },
  });
  child.unref();
  app = { url: `http://127.0.0.1:${port}`, pid: child.pid };
  mkdirSync(path.dirname(record), { recursive: true });
  writeFileSync(record, JSON.stringify(app));
  while (!(await answers(app.url))) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
console.log(app.url);
