// Tells the editor which settings and storage the server code can use.
/// <reference types="@cloudflare/workers-types" />
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    PHOTOS: KVNamespace;
    FORM_LIMIT: RateLimit;
    LOGIN_LIMIT: RateLimit;
    SUPPORT_LIMIT: RateLimit;
    COUNT_LIMIT: RateLimit;
    // These can be missing. The website must work without them.
    SITE_URL?: string;
    NOTIFY_EMAIL?: string;
    RESEND_API_KEY?: string;
    ADMIN_KEY?: string;
    TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
    PUSH_KEY?: string; // signs our notifications
  }
}

// Made in src/middleware.ts for every page that our server makes
declare namespace App {
  interface Locals {
    site?: string; // our full address, like https://halalpreneur.com
  }
}

// True in our tests, false on the live website. Set in astro.config.mjs.
declare const __TEST__: boolean;
