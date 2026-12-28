// Shows one photo, only to MAS ( /admin/photo/HP-7K3F2M/<name>-small ).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { keepPrivate, plain, stopStrangers } from '../../../server/login';

export const prerender = false;

export const GET: APIRoute = async ({ request, params }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  // Only real photo names, so nothing else in the storage can be opened
  if (!/^HP-[2-9A-Z]{6}\/[\da-f-]{36}-(big|small)$/.test(params.name ?? '')) return plain(404, 'No photo here.');
  const { value, metadata } = await env.PHOTOS.getWithMetadata<{ type: string }>(params.name!, 'arrayBuffer');
  if (!value) return plain(404, 'No photo here.');
  const headers = new Headers({ 'Content-Type': metadata?.type ?? 'image/jpeg' });
  keepPrivate(headers);
  headers.set('Cache-Control', 'private, max-age=600'); // MAS's phone keeps it for 10 minutes
  return new Response(value, { headers });
};
