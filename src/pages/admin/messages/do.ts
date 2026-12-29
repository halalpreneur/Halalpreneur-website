// The buttons on the page Messages ( /admin/messages/do ): done, not done, delete.
import type { APIRoute } from 'astro';
import { goTo, plain, stopStrangers } from '../../../server/login';
import { deleteMessage, isMessageType, setMessage } from '../../../server/messages';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 5_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const type = String(form.get('type'));
  const id = Number(form.get('id'));
  const action = form.get('action');
  if (!isMessageType(type) || !Number.isSafeInteger(id)) return plain(400, 'I do not know this message.');
  if (action === 'done' || action === 'new') await setMessage(type, id, action);
  else if (action === 'delete') await deleteMessage(type, id);
  else return plain(400, 'I do not know this button.');
  return goTo('/admin/messages');
};
