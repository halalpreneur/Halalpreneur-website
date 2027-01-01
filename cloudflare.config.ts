// Settings for Cloudflare Workers, the place where the website will live.
import { existsSync } from 'node:fs';
import { bindings, defineConfig, triggers } from 'cf/config';

// The secret settings. In test mode they come from the file .dev.vars.
// Live, MAS adds them in the Cloudflare dashboard. We do not name them here then, because
// Cloudflare refuses to publish when a named secret is still empty. The website must work
// without them, and start using each one as soon as it is there.
const names = ['SITE_URL', 'NOTIFY_EMAIL', 'RESEND_API_KEY', 'ADMIN_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'PUSH_KEY'];
const testMode = existsSync('.dev.vars') && !process.env.WORKERS_CI; // WORKERS_CI = Cloudflare is building
const secrets = testMode ? Object.fromEntries(names.map((name) => [name, bindings.secret()])) : {};

// In test mode the database needs an id, any id. Live, Cloudflare makes the database and finds it by its name.
// Only if that fails: MAS makes it in the dashboard and adds its id as the build variable D1_DATABASE_ID.
const databaseId = testMode ? '00000000-0000-4000-8000-000000000001' : process.env.D1_DATABASE_ID;

export default defineConfig({
  worker: {
    name: 'halalpreneur-website',
    compatibilityDate: '2026-12-01',
    entrypoint: './src/worker.ts',
    // No extra "preview" addresses for old versions. They would show the same data as the real website.
    previewUrls: false,
    // The daily email. Cloudflare counts in UTC: 03:30 there is 9:00 in the morning in India.
    // And every minute: is there a notification to send? ( src/worker.ts )
    triggers: [triggers.scheduled({ schedule: '30 3 * * *' }), triggers.scheduled({ schedule: '* * * * *' })],
    // Cloudflare gives finished pages directly, and the 404 page for all others. Pages that our server
    // makes fresh for every visit must be named here. If one is missing, people get the 404 page.
    assets: {
      notFoundHandling: '404-page',
      runWorkerFirst: [
        '/', '/b/*', '/rate/*', '/list/more/*', '/my/*', '/saved/labels', '/ask', '/ask/*', '/find/*', '/r/*', '/photo/*', '/api/*', '/admin', '/admin/*', '/sitemap.xml', '/robots.txt',
        ...['/explore', '/investors', '/list', '/list/form', '/member', '/me', '/app', '/saved', '/suggest', '/news', '/friday', '/bazaar', '/about', '/privacy', '/terms'].flatMap((page) => [page, `${page}/`]),
      ],
    },
    env: {
      ...secrets,
      // The database. Its tables are made by the website itself: src/server/tables.ts
      DB: bindings.d1({ name: 'halalpreneur', ...(databaseId && { id: databaseId }) }),
      PHOTOS: bindings.kv(), // the photos of founders
      // Stops one connection from sending the form more than 10 times in a minute
      FORM_LIMIT: bindings.rateLimit({ namespace: '1001', simple: { limit: 10, period: 60 } }),
      // "I support this": 30 in a minute. Many phones can share one connection, so this must not be too low
      SUPPORT_LIMIT: bindings.rateLimit({ namespace: '1003', simple: { limit: 30, period: 60 } }),
      // The counts and "What are you looking for?": small messages, often many from one connection
      COUNT_LIMIT: bindings.rateLimit({ namespace: '1004', simple: { limit: 150, period: 60 } }),
      // Stops one connection from trying the admin key more than 5 times in a minute
      LOGIN_LIMIT: bindings.rateLimit({ namespace: '1002', simple: { limit: 5, period: 60 } }),
    },
  },
});
