// A photo on the founder's private page ( /my/<code>/photo/<id> ): also one that nobody else can see yet.
// It looks only among the photos of the business behind this code, so the id of another shop's photo finds nothing.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { byCode, mayChange, photoById, readPacket } from '../../../../server/more';
import { secretPage } from '../../../../server/founder';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const no = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const b = await byCode(params.code!);
  const name = b && mayChange(b) && photoById(b, await readPacket(b.id), params.id!);
  if (!name) return no();
  const { value, metadata } = await env.PHOTOS.getWithMetadata<{ type: string }>(`${name}-small`, 'stream');
  if (!value) return no();
  const headers = new Headers({ 'Content-Type': metadata?.type ?? 'image/jpeg', 'X-Content-Type-Options': 'nosniff' });
  secretPage(headers);
  return new Response(value, { headers });
};
