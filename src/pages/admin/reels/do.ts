// The buttons of Admin → Reels.
import type { APIRoute } from 'astro';
import { clean } from '../../../data/listing';
import { goTo, stopStrangers } from '../../../server/login';
import { addReel, deleteReel, isReel } from '../../../server/reels';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  const form = await request.formData();
  const text = (name: string) => clean(form.get(name)).slice(0, 200);
  const done = (what: string) => goTo(`/admin/reels?done=${what}`);

  if (text('action') === 'delete') {
    await deleteReel(text('code'));
    return done('deleted');
  }
  const name = text('name').slice(0, 60);
  const target = text('target');
  const code = text('code').toLowerCase() || Array.from(crypto.getRandomValues(new Uint8Array(3)), (n) => n.toString(16).padStart(2, '0')).join('');
  // Only a page of our own website, never another one
  if (!name || !isReel(code) || !/^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/.test(target)) return done('wrong');
  return done((await addReel(code, name, target)) ? 'made' : 'taken');
};
