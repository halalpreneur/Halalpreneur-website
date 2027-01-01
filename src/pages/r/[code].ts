// A short link for a reel ( /r/cake1 ): sends the visitor to the right page and says which reel it was.
import type { APIRoute } from 'astro';
import { reelTarget } from '../../server/reels';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const code = String(params.code ?? '').toLowerCase();
  let to = '/';
  try {
    const target = await reelTarget(code);
    if (target) to = `${target}${target.includes('?') ? '&' : '?'}reel=${code}`;
  } catch (error) {
    console.error('A reel link could not be read.', error); // the visitor still gets Home
  }
  return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
};
