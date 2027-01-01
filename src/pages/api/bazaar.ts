// The founder joins the bazaar, changes the offer or leaves ( /api/bazaar ). The secret code of the private page is sent with it.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { phaseOf, readJoin } from '../../data/bazaar';
import { isPaused } from '../../data/founder';
import { answer, readSent, sorry } from '../../server/answer';
import { currentRound, join, leave } from '../../server/bazaar';
import { byCode } from '../../server/more';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    const code = String(sent.code ?? '');
    const b = await byCode(code);
    if (!b) return answer(404, { message: 'This link does not work any more. Please message us on Instagram.' });
    const round = await currentRound();
    const phase = phaseOf(round);
    if (!round || (phase !== 'soon' && phase !== 'open')) return answer(400, { message: 'The bazaar is closed now.' });
    const back = `/my/${code}?bazaar=${sent.do === 'leave' ? 'left' : 'saved'}#bazaar`;

    if (sent.do === 'leave') {
      await leave(round, b.id);
      return answer(200, { ok: true, go: back });
    }
    if (b.status !== 'approved' || b.stage === 'Idea' || isPaused(b.paused_until) || b.delete_asked)
      return answer(400, { message: 'You can join when your shop is live and takes orders.' });
    const read = readJoin(round, sent);
    if (!read.join) return answer(400, { message: read.problem, field: read.field });
    await join(round, b.id, read.join);
    return answer(200, { ok: true, go: back });
  } catch (error) {
    console.error('A founder could not join the bazaar.', error);
    return answer(500, { message: sorry });
  }
};
