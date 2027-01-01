// "Report this page" sends here ( /api/report ). MAS gets an email at once, and reads it in admin, under Messages.
import { siteAddress } from '../../data/address';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { clean } from '../../data/listing';
import { answer, readSent, sorry } from '../../server/answer';
import { tellAboutReport } from '../../server/notify';
import { inTime } from '../../server/live';
import { robotCheck } from '../../server/spam';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;
    const message = clean(sent.message, true);
    if (message.length < 5) return answer(400, { message: 'Please write a few words about what is wrong.', field: 'message' });
    if (message.length > 600) return answer(400, { message: 'This is too long. Please use up to 600 letters.', field: 'message' });
    const robot = await robotCheck(sent, String(sent.human ?? ''), 3);
    if (robot) return answer(400, { message: robot, again: true });

    const saved = await inTime(
      env.DB.prepare('INSERT INTO reports (business_id, message) SELECT business_id, ? FROM live_businesses WHERE slug = ? RETURNING id, business_id')
        .bind(message, clean(sent.slug)).first<{ id: number; business_id: number }>(),
    );
    if (!saved) return answer(404, { message: 'This business is not listed any more.' });
    tellAboutReport(saved.id, saved.business_id, siteAddress(env.SITE_URL) || url.origin);
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A report could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
