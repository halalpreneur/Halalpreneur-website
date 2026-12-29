// Shows one photo of a live business to everyone ( /photo/crumbs-by-sana/<name>-small ).
// A photo that no live business uses gets "not found", also when somebody guesses its address.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isSlug, livePhoto } from '../../../server/live';

export const prerender = false;

const no = (status: number) => new Response('No photo here.', { status, headers: { 'Cache-Control': 'no-store' } });

export const GET: APIRoute = async ({ params }) => {
  const [, name, size] = params.photo?.match(/^([\da-f-]{36})-(big|small)$/) ?? [];
  if (!name || !isSlug(params.slug ?? '')) return no(404);
  try {
    const saved = await livePhoto(params.slug!, name);
    if (!saved) return no(404);
    const { value, metadata } = await env.PHOTOS.getWithMetadata<{ type: string }>(`${saved}-${size}`, 'stream');
    if (!value) return no(404);
    return new Response(value, {
      headers: {
        'Content-Type': metadata?.type ?? 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        // The visitor's own phone keeps it for 30 days. A new photo always has a new name.
        'Cache-Control': 'private, max-age=2592000, immutable',
      },
    });
  } catch (error) {
    console.error('A photo could not be read.', error);
    return no(503);
  }
};
