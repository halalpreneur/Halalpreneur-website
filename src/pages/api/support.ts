// The heart sends here ( /api/support ): one more support, or one less when "on" is false.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { answer, readSent, sorry } from '../../server/answer';
import { isSlug, support } from '../../server/live';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    const slug = String(sent.slug ?? '');
    const browser = String(sent.browser ?? ''); // a random number, made on the visitor's phone
    if (!isSlug(slug) || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(browser)) return answer(400, { message: 'Please load the page again.' });
    const count = await support(slug, browser, sent.on !== false);
    return count === null ? answer(404, { message: 'This business is not listed any more.' }) : answer(200, { count });
  } catch (error) {
    console.error('A support could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
