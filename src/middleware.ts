// Runs before every page that our server makes.
import { env } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import { safety } from './data/safety';
import { tablesReady } from './server/tables';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next(); // a finished page, made when we build
  await tablesReady();
  // Our full address. WhatsApp and Instagram need it in the link previews.
  context.locals.site = env.SITE_URL?.match(/^https:\/\/[^/\s]+/)?.[0] ?? context.url.origin;

  const response = await next();
  for (const [name, value] of Object.entries(safety))
    if (!response.headers.has(name)) response.headers.set(name, value); // admin has stricter rules of its own
  return response;
});
