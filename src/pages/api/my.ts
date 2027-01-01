// The buttons on the founder's private page ( /api/my ): pause, open again, ask to delete, take a change back.
// The secret code is sent with it: without the right code nothing happens.
import { siteAddress } from '../../data/address';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { readBackDay } from '../../data/founder';
import { answer, readSent, sorry } from '../../server/answer';
import { askDelete, isPaused, pause, resume } from '../../server/founder';
import { byCode, dropPacket, mayChange } from '../../server/more';
import { tellAboutDelete } from '../../server/notify';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    const b = await byCode(String(sent.code ?? ''));
    if (!b || !mayChange(b)) return answer(404, { message: 'This link does not work any more. Please message us on Instagram.' });

    if (sent.do === 'pause' && b.status === 'approved' && !b.delete_asked) {
      const until = readBackDay(String(sent.until ?? ''));
      if (!until) return answer(400, { message: 'Please choose a day after today, within one year. Or leave it empty.' });
      await pause(b, until);
    } else if (sent.do === 'open' && (isPaused(b.paused_until) || b.delete_asked)) {
      await resume(b);
    } else if (sent.do === 'delete') {
      await askDelete(b);
      if (!b.delete_asked) tellAboutDelete(b.ref, b.name, siteAddress(env.SITE_URL) || url.origin);
    } else if (sent.do === 'undo') {
      await dropPacket(b);
    } else return answer(400, { message: 'This does not work now. Please open your page again.' });
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A founder button did not work.', error);
    return answer(500, { message: sorry });
  }
};
