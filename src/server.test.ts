import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { ensureServer } from './server.js';

const dir = mkdtempSync(path.join(tmpdir(), 'shotta-server-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Started for one run, so in this process: no keeper, and no build. */
const start = (command: string) =>
  ensureServer(
    { command, url: /https?:\/\/\S+/, readyTimeout: 5000, keepAlive: 0 },
    { cwd: dir, outDir: dir, log: () => {} },
  );

describe('a command that exits', () => {
  it('has failed to start the app, when it exits with anything but 0', async () => {
    await expect(
      start(`node -e "console.error('boom'); process.exit(3)"`),
    ).rejects.toThrow(/exited before saying where it answers[\s\S]*boom/);
  });

  it('has to have said where the app is, when it exits 0', async () => {
    await expect(start(`node -e "console.log('all done')"`)).rejects.toThrow(
      /exited without saying where it answers[\s\S]*all done/,
    );
  });
});
