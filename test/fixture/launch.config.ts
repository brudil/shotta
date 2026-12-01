import { defineConfig } from 'shotta';

/** The command starts the app, says where it is, and exits. */
export default defineConfig({
  flows: 'shots',
  outDir: '.shotta-launch',
  actionTimeout: 1500,
  server: { command: 'node launch.mjs', url: /https?:\/\/\S+/ },
  profiles: {
    desktop: { viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
  },
  failWhen: [{ selector: 'text=Something went wrong' }],
});
