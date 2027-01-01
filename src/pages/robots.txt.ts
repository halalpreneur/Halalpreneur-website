// Tells Google and others where the sitemap is ( /robots.txt ).
import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = ({ locals }) =>
  new Response(`User-agent: *\nDisallow: /api/\nDisallow: /r/\n\nSitemap: ${locals.site}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
