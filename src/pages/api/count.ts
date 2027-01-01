// The counts come here ( /api/count ): page opened, order tapped, shared, searched, invite seen and opened.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { categories } from '../../data/categories';
import { readCity } from '../../data/cities';
import { clean, hasEmail, hasPhone } from '../../data/listing';
import { answer, readSent } from '../../server/answer';
import { isVisit, saveEvent } from '../../server/count';
import { isSlug } from '../../server/live';
import { isReel } from '../../server/reels';
import { isMas } from '../../server/login';

export const prerender = false;

const pages = ['/', '/explore', '/ask', '/bazaar', '/list', '/list/form', '/investors', '/about', '/privacy', '/terms', '/member', '/suggest', '/saved', '/me', '/app', '/news', '/friday'];
const appSteps = ['asked', 'outside', 'added', 'opened']; // asked to add it, left Instagram, added it, opened from the home screen
const newsSteps = ['asked', 'blocked']; // tapped "Turn on", and said no to the phone. "on" is counted in api/push.ts, without a visit number

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.COUNT_LIMIT);
    if (sent instanceof Response) return sent;
    if (await isMas(request)) return answer(200, { ok: true }); // MAS's own taps would make the numbers wrong
    const { kind, visit } = sent;
    const slug = isSlug(String(sent.slug ?? '')) ? String(sent.slug) : '';
    const no = () => answer(400, { message: 'We do not know this.' });
    if (!isVisit(visit)) return no();

    const reel = isReel(String(sent.reel ?? '')) ? String(sent.reel) : ''; // which reel brought this visit
    const save = (event: Parameters<typeof saveEvent>[0]) => saveEvent({ ...event, reel });

    if (kind === 'page' && slug) await save({ kind, visit, slug, detail: '/b' });
    else if (kind === 'scan' && slug) await save({ kind, visit, slug }); // the QR code on a poster or a parcel
    else if (kind === 'page' && (pages.includes(String(sent.page)) || /^\/find\/[a-z0-9-]{1,80}$/.test(String(sent.page)))) await save({ kind, visit, detail: String(sent.page) });
    else if (kind === 'ask') await save({ kind, visit });
    else if (kind === 'order' && slug) await save({ kind, visit, slug });
    else if (kind === 'share') await save({ kind, visit, slug, detail: sent.card === true ? 'card' : sent.kit === true ? 'kit' : '' });
    else if (kind === 'app' && appSteps.includes(String(sent.step))) await save({ kind, visit, detail: String(sent.step) });
    else if (kind === 'news' && newsSteps.includes(String(sent.step))) await save({ kind, visit, detail: String(sent.step) });
    else if (kind === 'news' && sent.step === 'opened' && Number.isSafeInteger(sent.id)) await save({ kind, visit, detail: `opened-${sent.id}` });
    else if (kind === 'invite-seen' || kind === 'invite-opened') await save({ kind, visit });
    else if (kind === 'search') {
      const words = clean(sent.words).toLowerCase();
      const results = Number(sent.results);
      if (words.length > 60 || !Number.isSafeInteger(results) || results < 0) return no();
      if (hasPhone(words) || hasEmail(words)) return answer(200, { ok: true }); // someone's contact: we do not want it here
      const category = categories.some((c) => c.name === sent.category) ? String(sent.category) : '';
      const city = readCity(sent.city);
      if (words || category || city) await save({ kind, visit, detail: words, results, category, city });
    } else return no();
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A count could not be saved.', error);
    return answer(503, { message: 'Not counted.' });
  }
};
