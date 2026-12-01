import { defineConfig } from 'shotta';

/** The app picks its own port and says where it is in a line of JSON. */
export default defineConfig({
  flows: 'shots',
  outDir: '.shotta-json-url',
  actionTimeout: 1500,
  server: {
    command: 'node own-port.mjs json',
    url: /"url":\s*"([^"]+)"/,
  },
  profiles: {
    desktop: { viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
  },
  failWhen: [{ selector: 'text=Something went wrong' }],
});
