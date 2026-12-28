// Tells the editor which settings and storage the server code can use.
/// <reference types="@cloudflare/workers-types" />
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    PHOTOS: KVNamespace;
    FORM_LIMIT: RateLimit;
    LOGIN_LIMIT: RateLimit;
    // These can be missing. The website must work without them.
    SITE_URL?: string;
    NOTIFY_EMAIL?: string;
    RESEND_API_KEY?: string;
    ADMIN_KEY?: string;
    TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
  }
}
