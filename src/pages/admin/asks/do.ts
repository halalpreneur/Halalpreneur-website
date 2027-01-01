// The buttons of one request in admin.
import type { APIRoute } from 'astro';
import { isAskRef, maxWhat } from '../../../data/ask';
import { categories } from '../../../data/categories';
import { readCity } from '../../../data/cities';
import { clean } from '../../../data/listing';
import { deleteAsk } from '../../../server/asks';
import { askByRef, openAsk, rejectAsk, removeAnswer } from '../../../server/asks-admin';
import { goTo, plain, stopStrangers } from '../../../server/login';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  const form = await request.formData();
  const text = (name: string, max = 400) => clean(form.get(name)).slice(0, max);
  const ref = text('ref');
  const a = isAskRef(ref) ? await askByRef(ref) : null;
  if (!a) return plain(404, 'This request is not here any more.');
  const done = (what: string) => goTo(`/admin/asks/${ref}?done=${what}`);

  switch (text('action')) {
    case 'open': {
      const what = text('what', maxWhat);
      const city = readCity(form.get('city'));
      if (what.length < 5 || !city) return done('words');
      const category = categories.some((c) => c.name === text('category')) ? text('category') : '';
      const shops = form.getAll('shop').map(Number).filter(Number.isSafeInteger).slice(0, 40);
      await openAsk(a, { what, city, category }, shops);
      return done(shops.length ? 'sent' : 'nobody');
    }
    case 'reject':
      await rejectAsk(a.id, text('reason', 200));
      return done('rejected');
    case 'remove-answer':
      await removeAnswer(a.id, Number(form.get('shop')));
      return done('removed');
    case 'delete':
      if (form.get('sure') !== 'yes') return done('');
      await deleteAsk(a.id);
      return goTo('/admin/asks?done=deleted');
    default:
      return plain(400, 'I do not know this button.');
  }
};
