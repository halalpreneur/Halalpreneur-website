// Runs before every page that our server makes.
import { moveHome, siteAddress } from './data/address';
import { env } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import { safety } from './data/safety';
import { tablesReady } from './server/tables';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next(); // a finished page, made when we build
  // Our own domain is set? Then the old addresses send people to it
  const move = moveHome(context.request, env.SITE_URL);
  if (move) return new Response(null, { status: 301, headers: { Location: move, 'Cache-Control': 'max-age=3600' } });
  await tablesReady();
  // Our full address. WhatsApp and Instagram need it in the link previews.
  context.locals.site = siteAddress(env.SITE_URL) || context.url.origin;

  const response = await next();
  for (const [name, value] of Object.entries(safety))
    if (!response.headers.has(name)) response.headers.set(name, value); // admin has stricter rules of its own
  return response;
});
