// The sitemap ( /sitemap.xml ): a list of all our pages, so Google finds every business.
import type { APIRoute } from 'astro';
import { liveAddresses } from '../server/live';

export const prerender = false;

const pages = ['/', '/explore', '/list', '/investors', '/member', '/suggest', '/me', '/app', '/news', '/friday', '/about', '/privacy', '/terms'];

export const GET: APIRoute = async ({ locals }) => {
  const businesses = await liveAddresses(); // null = the database does not answer
  if (!businesses) return new Response('Please try again later.', { status: 503, headers: { 'Retry-After': '60' } });
  // A slug has only letters, numbers and "-", so nothing in it can break this file
  const all = [...pages.map((path) => ({ path, day: '' })), ...businesses.map((b) => ({ path: `/b/${b.slug}`, day: b.checked_on }))];
  const lines = all.map(({ path, day }) => `<url><loc>${locals.site}${path}</loc>${day && `<lastmod>${day}</lastmod>`}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join('\n')}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
};
