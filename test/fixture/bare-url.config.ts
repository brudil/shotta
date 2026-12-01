import { defineConfig } from 'shotta';

/**
 * The app picks its own port and prints its URL and nothing else. Started and
 * stopped with every run.
 */
export default defineConfig({
  flows: 'shots',
  outDir: '.shotta-bare-url',
  actionTimeout: 1500,
  server: { command: 'node own-port.mjs', url: /https?:\/\/\S+/, keepAlive: 0 },
  profiles: {
    desktop: { viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
  },
  failWhen: [{ selector: 'text=Something went wrong' }],
});
