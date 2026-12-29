// The order button sends here ( /api/order ), so this browser may rate the business later.
// It sends a random number, no name and no visit number.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isTicket } from '../../data/rating';
import { answer, readSent, sorry } from '../../server/answer';
import { isSlug } from '../../server/live';
import { saveOrder } from '../../server/ratings';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    const slug = String(sent.slug ?? '');
    const ticket = String(sent.ticket ?? '');
    if (!isSlug(slug) || !isTicket(ticket)) return answer(400, { message: 'Please load the page again.' });
    await saveOrder(slug, ticket);
    return answer(200, { ok: true });
  } catch (error) {
    console.error('An order tap could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
