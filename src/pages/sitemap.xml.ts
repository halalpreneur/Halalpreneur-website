// The sitemap ( /sitemap.xml ): a list of all our pages, so Google finds every business.
import type { APIRoute } from 'astro';
import { findPages } from '../data/topics';
import { bazaarNow } from '../server/bazaar';
import { allLive, liveAddresses } from '../server/live';

export const prerender = false;

const pages = ['/', '/explore', '/ask', '/list', '/investors', '/member', '/suggest', '/me', '/app', '/news', '/friday', '/about', '/privacy', '/terms'];

export const GET: APIRoute = async ({ locals }) => {
  const businesses = await liveAddresses(); // null = the database does not answer
  const live = await allLive();
  if (!businesses || !live) return new Response('Please try again later.', { status: 503, headers: { 'Retry-After': '60' } });
  // A slug has only letters, numbers and "-", so nothing in it can break this file
  const bazaar = await bazaarNow();
  const all = [...[...pages, ...(bazaar ? ['/bazaar'] : [])].map((path) => ({ path, day: '' })), ...businesses.map((b) => ({ path: `/b/${b.slug}`, day: b.checked_on })), ...findPages(live).map((p) => ({ path: `/find/${p.slug}`, day: '' }))];
  const lines = all.map(({ path, day }) => `<url><loc>${locals.site}${path}</loc>${day && `<lastmod>${day}</lastmod>`}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join('\n')}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
};
