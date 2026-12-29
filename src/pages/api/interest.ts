// "What are you looking for?" sends here ( /api/interest ). No name and no contact.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { categories } from '../../data/categories';
import { readCity } from '../../data/cities';
import { answer, readSent, sorry } from '../../server/answer';
import { isVisit, removeInterest, saveInterest, setInterestCity } from '../../server/count';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.COUNT_LIMIT);
    if (sent instanceof Response) return sent;
    const { visit, category } = sent;
    const city = readCity(sent.city);
    if (!isVisit(visit)) return answer(400, { message: 'Please load the page again.' });
    if (category === undefined) await setInterestCity(visit, city);
    else if (!categories.some((c) => c.name === category)) return answer(400, { message: 'Please choose from the list.' });
    else if (sent.on === false) await removeInterest(visit, String(category));
    else await saveInterest(visit, String(category), city);
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A wish could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
