// The buttons on the pages News and Friday Drop ( /admin/news/do ).
import type { APIRoute } from 'astro';
import { readMessage } from '../../../data/news';
import { answer } from '../../../server/answer';
import { openFriday } from '../../../server/businesses';
import { goTo, plain, stopStrangers } from '../../../server/login';
import { readOne, sendGroup, startNews, stopNews, tryOut } from '../../../server/news';
import { publicKey } from '../../../server/push';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 10_000) return plain(413, 'This is too long.');
  const form = await request.formData();
  const action = form.get('action');
  const id = Number(form.get('id'));

  switch (action) {
    case 'send': {
      if (!publicKey()) return goTo('/admin/news?done=key');
      if (form.get('sure') !== 'yes') return goTo('/admin/news?done=sure');
      const { message, problem } = readMessage((name) => form.get(name));
      if (!message) return goTo(`/admin/news?done=${problem}`);
      await startNews(message, onceOf(form));
      return goTo('/admin/news?done=sent');
    }
    case 'open': // the Friday Drop, without a notification
    case 'open-send': {
      const silent = action === 'open' || !publicKey();
      if (form.get('sure') !== 'yes') return goTo('/admin/friday?done=sure');
      const { message, problem } = readMessage((name) => form.get(name));
      if (!silent && !message) return goTo(`/admin/friday?done=${problem}`); // before anything opens
      const many = await openFriday();
      if (!many) return goTo('/admin/friday?done=none');
      if (!silent) await startNews(message!, onceOf(form));
      return goTo(`/admin/friday?done=${silent ? 'opened' : 'sent'}`);
    }
    case 'stop':
      await stopNews(id);
      return goTo('/admin/news?done=stopped');
    case 'go': { // the page asks for the next small group while MAS looks at it
      await sendGroup(id);
      return answer(200, (await readOne(id)) ?? { status: 'done' });
    }
    case 'try': {
      const { message, problem } = readMessage((name) => form.get(name));
      return answer(200, { result: message ? await tryOut(message, String(form.get('address') ?? '')) : problem });
    }
    default:
      return plain(400, 'I do not know this button.');
  }
};
/** The random number of this page, so a double tap sends once. */
const onceOf = (form: FormData) => String(form.get('once') || crypto.randomUUID()).slice(0, 60);
