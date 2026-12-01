import { defineConfig } from 'shotta';

/** A pattern the command's output never matches. */
export default defineConfig({
  flows: 'shots',
  outDir: '.shotta-unsaid-url',
  server: {
    command: 'node own-port.mjs json',
    url: /listening on (\S+)/,
    readyTimeout: 1500,
    keepAlive: 0,
  },
  profiles: {
    desktop: { viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
  },
});
