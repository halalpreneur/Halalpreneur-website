// The buttons on the Data page ( /admin/data/do ): connect search words, and delete a contact when a person asks for it.
import type { APIRoute } from 'astro';
import { categories } from '../../../data/categories';
import { clean } from '../../../data/listing';
import { connectWords, deleteContact, disconnectWords, isLive } from '../../../server/data';
import { goTo, plain, stopStrangers } from '../../../server/login';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 20_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const action = form.get('action');
  const words = [...new Set(form.getAll('words').map((text) => clean(text).toLowerCase()))].filter((text) => text && text.length <= 60).slice(0, 45);

  if (action === 'connect') {
    // "to" is "category:Travel" or "business:12"
    const [kind, value] = String(form.get('to') ?? '').split(/:(.*)/);
    if (!words.length || !value) return goTo('/admin/data?done=choose#missing');
    if (kind === 'category' && categories.some((c) => c.name === value)) await connectWords(words, { category: value });
    else if (kind === 'business' && (await isLive(Number(value)))) await connectWords(words, { business: Number(value) });
    else return plain(400, 'I do not know this business or category.');
    return goTo('/admin/data?done=connected#missing');
  }
  if (action === 'disconnect' && words[0]) {
    await disconnectWords(words[0]);
    return goTo('/admin/data?done=disconnected#missing');
  }
  const number = Number(form.get('number'));
  if (action !== 'delete' || !Number.isSafeInteger(number)) return plain(400, 'I do not know this button.');
  await deleteContact(number);
  return goTo('/admin/data?done=deleted');
};
