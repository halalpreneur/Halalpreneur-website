// "Tell us what you need" sends here ( /api/need ). No name and no contact.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { readCity } from '../../data/cities';
import { clean, hasEmail, hasPhone } from '../../data/listing';
import { guessCategory } from '../../data/search';
import { answer, readSent, sorry } from '../../server/answer';
import { isVisit, saveNeed } from '../../server/count';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.COUNT_LIMIT);
    if (sent instanceof Response) return sent;
    const words = clean(sent.words).toLowerCase();
    if (!isVisit(sent.visit)) return answer(400, { message: 'Please load the page again.' });
    if (words.length < 2 || words.length > 60) return answer(400, { message: 'Please write it in a few words.' });
    if (hasPhone(words) || hasEmail(words)) return answer(400, { message: 'Please leave out phone numbers and emails. We only need to know what you look for.' });
    await saveNeed(sent.visit, words, readCity(sent.city), guessCategory(words));
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A need could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
