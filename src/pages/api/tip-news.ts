// The phone of a helper asks: is a shop that I told you about live now? ( /api/tip-news )
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { answer, readSent } from '../../server/answer';
import { isTicket, liveTips } from '../../server/tips';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.COUNT_LIMIT);
    if (sent instanceof Response) return sent;
    const tickets = Array.isArray(sent.tickets) ? sent.tickets.filter(isTicket).slice(0, 30) : [];
    return answer(200, { live: await liveTips(tickets) });
  } catch (error) {
    console.error('The news about shop tips did not work.', error);
    return answer(503, { live: [] });
  }
};
