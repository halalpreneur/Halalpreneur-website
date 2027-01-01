// A founder answers a customer's request ( /api/answer ). Only with the secret code of the private page.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isAskRef, maxNote, maxPrice, textProblem } from '../../data/ask';
import { clean } from '../../data/listing';
import { answer, readSent, sorry } from '../../server/answer';
import { saveAnswer } from '../../server/asks';
import { byCode } from '../../server/more';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    const b = await byCode(String(sent.code ?? ''));
    if (!b || b.status !== 'approved') return answer(404, { message: 'This link does not work now. Please message us on Instagram.' });
    const ref = clean(sent.ask);
    const price = clean(sent.price);
    const message = clean(sent.message);
    if (!price || price.length > maxPrice) return answer(400, { message: 'Please write your price, like “₹180 each”.', field: 'price' });
    if (message.length > maxNote) return answer(400, { message: `Please use up to ${maxNote} letters.`, field: 'message' });
    const bad = textProblem(`${price} ${message}`);
    if (bad) return answer(400, { message: `${bad} The customer orders with your order button.`, field: 'message' });
    if (!isAskRef(ref) || !(await saveAnswer(b.id, ref, price, message))) return answer(404, { message: 'This request is closed now.' });
    return answer(200, { ok: true });
  } catch (error) {
    console.error('An answer could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
