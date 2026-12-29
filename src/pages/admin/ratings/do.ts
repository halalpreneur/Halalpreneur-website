// The buttons on the page Ratings ( /admin/ratings/do ): show, show only the stars, do not show.
import type { APIRoute } from 'astro';
import { goTo, plain, stopStrangers } from '../../../server/login';
import { decide } from '../../../server/ratings-admin';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 5_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const id = Number(form.get('id'));
  const action = form.get('action');
  if (!Number.isSafeInteger(id)) return plain(400, 'I do not know this rating.');
  if (action === 'show' || action === 'stars') await decide(id, 'shown', action === 'stars');
  else if (action === 'hide') await decide(id, 'hidden');
  else return plain(400, 'I do not know this button.');
  return goTo('/admin/ratings');
};
