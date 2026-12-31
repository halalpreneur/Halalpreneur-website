// "I know a good shop" sends here ( /api/suggest ). Only MAS sees it, in admin.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { checkTip } from '../../data/tips';
import { answer, readSent, sorry } from '../../server/answer';
import { robotCheck } from '../../server/spam';
import { isTicket, saveTip } from '../../server/tips';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;
    const robot = await robotCheck(sent, String(sent.human ?? ''), 3);
    if (robot) return answer(400, { message: robot, again: true });
    const { tip, field, message } = checkTip(sent);
    if (!tip) return answer(400, { field, message });
    if (!isTicket(sent.ticket)) return answer(400, { message: 'Please load the page again.' });
    return answer(200, { ok: true, already: await saveTip(tip, sent.ticket) });
  } catch (error) {
    console.error('A shop tip could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
