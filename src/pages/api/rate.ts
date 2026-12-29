// "Send my rating" sends here ( /api/rate ). Nothing shows on the website before MAS approves it.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { checkRating, isRateCode, isTicket } from '../../data/rating';
import { answer, readSent, sorry } from '../../server/answer';
import { isSlug } from '../../server/live';
import { saveRating } from '../../server/ratings';
import { robotCheck } from '../../server/spam';

export const prerender = false;

const no = {
  again: [409, 'You rated this business already. Each phone can rate it once.'],
  early: [403, 'That was very soon after your order. Please rate it when it has arrived.'],
  'no-order': [403, 'Only people who tapped the order button, or have the link from the founder, can rate.'],
  gone: [404, 'This link does not work any more. Please ask the founder for a new one.'],
} as const;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;
    const { stars, words, problem, field } = checkRating(sent);
    if (problem) return answer(400, { message: problem, field });
    const ticket = String(sent.ticket ?? '');
    const code = String(sent.code ?? '');
    const slug = String(sent.slug ?? '');
    if (!isTicket(ticket) || !(isRateCode(code) || (!code && isSlug(slug)))) return answer(400, { message: 'Please load the page again.' });
    const robot = await robotCheck(sent, String(sent.human ?? ''), 3);
    if (robot) return answer(400, { message: robot, again: true });

    const result = await saveRating(code ? { code } : { slug }, ticket, stars, words);
    if (result === 'saved') return answer(200, { ok: true });
    const [status, message] = no[result];
    return answer(status, { message: result === 'gone' && !code ? 'This business is not listed any more.' : message, again: true });
  } catch (error) {
    console.error('A rating could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
