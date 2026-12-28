// Settings for Cloudflare Workers, the place where the website will live.
// Later the database (D1) and the photo storage (KV) are added here.
import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'halalpreneur-website',
    compatibilityDate: '2026-12-01',
    assets: { notFoundHandling: '404-page' },
  },
});
