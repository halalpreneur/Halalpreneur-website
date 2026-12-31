// The buttons on the page Shops ( /admin/shops/do ): I sent it, not now, back, delete.
import type { APIRoute } from 'astro';
import { goTo, plain, stopStrangers } from '../../../server/login';
import { deleteTip, markTip } from '../../../server/tips';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 5_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const id = Number(form.get('id'));
  const action = form.get('action');
  if (!Number.isSafeInteger(id)) return plain(400, 'I do not know this shop.');
  if (action === 'invited' || action === 'new' || action === 'no') await markTip(id, action);
  else if (action === 'delete') await deleteTip(id);
  else return plain(400, 'I do not know this button.');
  return goTo('/admin/shops');
};
