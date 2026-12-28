// Settings for Astro, the tool that builds the website.
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  // Pages are made once, when we build. Later, a page that needs fresh data
  // from the database can switch this off with: export const prerender = false
  output: 'static',
  // The adapter makes the website ready for Cloudflare Workers.
  // "passthrough" = use photos as they are, so no extra Cloudflare service is needed.
  adapter: cloudflare({ imageService: 'passthrough' }),
  // We have no visitor login, so we do not need sessions (they would use the free storage).
  session: false,
  devToolbar: { enabled: false },
});
