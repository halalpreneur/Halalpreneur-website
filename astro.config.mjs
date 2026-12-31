// Settings for Astro, the tool that builds the website.
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import serviceWorker from './scripts/make-service-worker.mjs';

// The live website is built by Cloudflare (it sets WORKERS_CI) or with LIVE=1. All other builds are for testing.
const test = !process.env.WORKERS_CI && process.env.LIVE !== '1';

export default defineConfig({
  // Pages are made once, when we build. A page that needs fresh data from the
  // database switches this off with: export const prerender = false
  output: 'static',
  // Makes /explore a file called explore.html, so its address has no "/" at the end.
  // The styles come inside the page, so a phone with slow internet shows it one trip earlier.
  build: { format: 'file', inlineStylesheets: 'always' },
  trailingSlash: 'never',
  // The adapter makes the website ready for Cloudflare Workers.
  // "passthrough" = use photos as they are, so no extra Cloudflare service is needed.
  adapter: cloudflare({ imageService: 'passthrough' }),
  // We have no visitor login, so we do not need sessions (they would use the free storage).
  session: false,
  integrations: [serviceWorker], // makes /sw.js, so the website opens without internet
  devToolbar: { enabled: false },
  vite: {
    define: { __TEST__: JSON.stringify(test) },
    // Every script is its own file, never inside the page. So the browser may refuse all other scripts (src/data/safety.ts).
    build: { assetsInlineLimit: (file) => (/\.[cm]?[jt]s$|astro/.test(file) ? false : undefined) },
  },
});
