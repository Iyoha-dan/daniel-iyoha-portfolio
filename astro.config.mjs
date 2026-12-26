// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Replace with the real domain once it is connected in Firebase Hosting.
  site: 'https://daniel-iyoha.web.app',
  server: { port: 4371 },
  build: { format: 'file' },
  // The links in the header fetch their page on hover, so the page turn starts at once.
  prefetch: true,
  devToolbar: { enabled: false },
});
