// A phone turns notifications on or off, or changes its city and wishes ( /api/push ).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isCarrier, readWish } from '../../data/news';
import { answer, readSent, sorry } from '../../server/answer';
import { countJoined, movePhone, removePhone, savePhone } from '../../server/news';
import { keyStart, publicKey, toBytes, type Target } from '../../server/push';

export const prerender = false;

/** Our public key. The helper on the phone asks for it when the browser changed its address. */
export const GET: APIRoute = () => answer(200, { key: publicKey() });

/** The address and the two keys of a phone, or null when they can't be right. */
function readTarget(sent: Record<string, unknown>): Target | null {
  const { address, p256dh, auth } = sent;
  try {
    const point = toBytes(String(p256dh));
    if (!isCarrier(address) || point.length !== 65 || point[0] !== 4 || toBytes(String(auth)).length !== 16) return null;
    return { address, p256dh: String(p256dh), auth: String(auth) };
  } catch {
    return null;
  }
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.SUPPORT_LIMIT);
    if (sent instanceof Response) return sent;
    if (sent.action === 'off') {
      if (typeof sent.address === 'string') await removePhone(sent.address);
      return answer(200, { ok: true });
    }
    if (!publicKey()) return answer(503, { message: 'Notifications are not ready yet. Please try again another day.' });
    const target = readTarget(sent);
    if (!target) return answer(400, { message: 'Your browser gave us an address we do not know. Please try another browser.' });
    // It joined with an older key of ours. The phone must ask its browser once more, with this one
    if (keyStart(String(sent.key ?? '')) !== keyStart()) return answer(409, { key: publicKey() });
    if (sent.action === 'moved') {
      await movePhone(String(sent.old ?? ''), target);
      return answer(200, { ok: true });
    }
    const ahead = Number(sent.ahead);
    await savePhone({ ...target, ...readWish(sent), ahead: Number.isInteger(ahead) && ahead >= -720 && ahead <= 840 ? ahead : 330 });
    if (sent.first === true) await countJoined();
    return answer(200, { ok: true });
  } catch (error) {
    console.error('A phone could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
