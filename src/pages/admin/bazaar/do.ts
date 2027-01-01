// The buttons of Admin → Bazaar.
import type { APIRoute } from 'astro';
import { readJoin } from '../../../data/bazaar';
import { goTo, stopStrangers } from '../../../server/login';
import { currentRound, join, leave } from '../../../server/bazaar';
import { decideWords, saveRound, switchRound } from '../../../server/bazaar-admin';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  const form = await request.formData();
  const action = String(form.get('action') ?? '');
  const done = (what: string, place = '') => goTo(`/admin/bazaar?done=${what}${place}`);

  if (action === 'save') return done(await saveRound((name) => form.get(name)));
  const round = await currentRound();
  if (!round) return done('none');
  const id = Number(form.get('id'));
  if (action === 'on' || action === 'off') {
    await switchRound(round.id, action === 'on');
    return done(action);
  }
  if (action === 'yes' || action === 'no') {
    const changed = await decideWords(round.id, id, action === 'yes', String(form.get('seen') ?? ''));
    return done(changed.meta.changes ? action : 'again', '#shops');
  }
  if (action === 'remove') {
    await leave(round, id);
    return done('removed', '#shops');
  }
  if (action === 'add') {
    // The founder told MAS on WhatsApp. The day must be the founder's, so there is no day filled in for them
    const read = readJoin(round, { last_day: form.get('last_day'), aisle: form.get('aisle') });
    if (!read.join) return done('day', '#invite');
    await join(round, id, read.join);
    return done('added', '#shops');
  }
  return done('none');
};
