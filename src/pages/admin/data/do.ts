// The button on the Data page ( /admin/data/do ): deletes a contact when a person asks for it.
import type { APIRoute } from 'astro';
import { deleteContact } from '../../../server/data';
import { goTo, plain, stopStrangers } from '../../../server/login';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 5_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const number = Number(form.get('number'));
  if (form.get('action') !== 'delete' || !Number.isSafeInteger(number)) return plain(400, 'I do not know this button.');
  await deleteContact(number);
  return goTo('/admin/data?done=deleted');
};
