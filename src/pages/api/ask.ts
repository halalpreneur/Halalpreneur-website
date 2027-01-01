// "Ask the ummah" ( /api/ask ): a new request, and "close" or "delete" from the customer's private link.
import { siteAddress } from '../../data/address';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isAskCode, maxBudget, maxWhat, readNeedBy, textProblem } from '../../data/ask';
import { readCity } from '../../data/cities';
import { clean, hasEmail, hasPhone, readPhone } from '../../data/listing';
import { guessCategory } from '../../data/search';
import { answer, readSent, sorry } from '../../server/answer';
import { askByCode, closeAsk, deleteAsk, saveAsk } from '../../server/asks';
import { tellAboutAsk } from '../../server/notify';
import { robotCheck } from '../../server/spam';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;

    if (sent.do === 'close' || sent.do === 'delete') {
      const code = String(sent.code ?? '');
      const a = isAskCode(code) ? await askByCode(code) : null;
      if (!a) return answer(404, { message: 'This request is not here any more.' });
      await (sent.do === 'close' ? closeAsk(a.id) : deleteAsk(a.id));
      return answer(200, { ok: true });
    }

    const wrong = (field: string, message: string) => answer(400, { message, field });
    const what = clean(sent.what);
    const city = readCity(sent.city);
    const needBy = readNeedBy(clean(sent.need_by));
    const budget = clean(sent.budget);
    const name = clean(sent.name);
    const phone = readPhone(clean(sent.phone));
    const sendId = clean(sent.sendId);
    if (what.length < 10) return wrong('what', 'Please write a little more: what you need, and how many.');
    if (what.length > maxWhat) return wrong('what', `Please use up to ${maxWhat} letters.`);
    const bad = textProblem(what);
    if (bad) return wrong('what', bad);
    if (!city) return wrong('city', 'Please write your city.');
    if (needBy === null) return wrong('need_by', 'Please choose a day from today, within 6 months. Or leave it empty.');
    if (budget.length > maxBudget || textProblem(budget)) return wrong('budget', 'Please write the budget in a few words, like “under ₹200 each”.');
    if (name.length < 2 || name.length > 60 || hasPhone(name) || hasEmail(name)) return wrong('name', 'Please write your name.');
    if (!phone) return wrong('phone', 'Please write your WhatsApp number, like 98765 43210. Outside India, start with + and the country code.');
    if (sent.agree !== 'yes') return wrong('agree', 'Please tick the box first.');
    if (!/^[\da-f-]{36}$/.test(sendId)) return answer(400, { message: 'Please load the page again.' });
    const robot = await robotCheck(sent, String(sent.human ?? ''), 8);
    if (robot) return answer(400, { message: robot, again: true });

    const saved = await saveAsk({ sendId, what, city, need_by: needBy, budget, name, phone, category: guessCategory(what) });
    if (saved === 'many') return answer(429, { message: 'You have 3 open requests already. Close one on its private page, then send a new one.' });
    if (saved === 'full') return answer(429, { message: 'We got very many requests today. Please try again tomorrow.' });
    if (saved.fresh) tellAboutAsk(saved.id, siteAddress(env.SITE_URL) || url.origin);
    return answer(200, { ok: true, go: `/ask/${saved.code}` });
  } catch (error) {
    console.error('A request could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
