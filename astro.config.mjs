// Settings for Astro, the tool that builds the website.
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Made-up businesses to show: 0, 1, 5 or all. Example: SAMPLES=5 npm run build
// When Cloudflare builds the real website it sets WORKERS_CI, and then we show none.
const samples = process.env.SAMPLES ?? (process.env.WORKERS_CI ? '0' : 'all');
if (!['0', '1', '5', 'all'].includes(samples)) throw new Error('SAMPLES must be 0, 1, 5 or all');

export default defineConfig({
  // Pages are made once, when we build. Later, a page that needs fresh data
  // from the database can switch this off with: export const prerender = false
  output: 'static',
  // Makes /explore a file called explore.html, so its address has no "/" at the end.
  build: { format: 'file' },
  trailingSlash: 'never',
  // The adapter makes the website ready for Cloudflare Workers.
  // "passthrough" = use photos as they are, so no extra Cloudflare service is needed.
  adapter: cloudflare({ imageService: 'passthrough' }),
  // We have no visitor login, so we do not need sessions (they would use the free storage).
  session: false,
  devToolbar: { enabled: false },
  vite: { define: { __SAMPLES__: JSON.stringify(samples) } },
});
