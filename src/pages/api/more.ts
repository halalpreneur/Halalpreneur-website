// The page "Add more" sends here ( /api/more ). The answers wait for MAS, nothing goes live by itself.
import type { APIRoute } from 'astro';
import { maxPhotos, maxProducts } from '../../data/listing';
import type { NewPhotos } from '../../server/businesses';
import { answer, atMost, sorry } from '../../server/answer';
import { byMoreCode, keepPacket, onlyNew, readPacket } from '../../server/more';
import { readPhotos, savePhoto } from '../../server/photos';
import { notTooMany, robotCheck } from '../../server/spam';

export const prerender = false;

const maxBytes = 6_000_000;

export const POST: APIRoute = async ({ request }) => {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, { message: 'Please use the page on Halalpreneur.' });
    if (Number(request.headers.get('content-length')) > maxBytes) return answer(413, { message: 'The photos are too big. Please take one or two out and try again.' });
    if (!(await notTooMany(request))) return answer(429, { message: 'Too many from here at once. Please wait one minute and try again.' });
    let form: FormData;
    let sent: Record<string, unknown>;
    try {
      form = await atMost(request, maxBytes).formData();
      sent = JSON.parse(String(form.get('answers')));
      if (!sent || typeof sent !== 'object' || Array.isArray(sent)) throw new Error('not a form');
    } catch {
      return answer(400, { message: 'It did not arrive complete. Please try again.' });
    }
    const robot = await robotCheck(sent, String(form.get('human') ?? ''), 3);
    if (robot) return answer(400, { message: robot, again: true });
    const b = await byMoreCode(String(sent.code ?? ''));
    if (!b) return answer(404, { message: 'This link does not work any more. Please message me on Instagram.' });

    const before = await readPacket(b.id);
    const { answers, errors, slots } = onlyNew(b, before, sent);
    const { photos, wrong } = await readPhotos(form, [
      'founderPhoto', 'logo', ...Array.from({ length: maxPhotos }, (_, i) => `photo${i + 1}`), ...slots.filter((n) => n <= maxProducts).map((n) => `productPhoto${n}`),
    ]);
    const found = { ...errors, ...wrong };
    if (Object.keys(found).length) return answer(400, { errors: found });

    const saved: NewPhotos = {};
    let photosMissing = 0;
    for (const [field, photo] of photos) {
      const name = await savePhoto(b.ref, photo);
      if (!name) photosMissing++;
      else if (/^photo\d$/.test(field)) saved.photos = [...(saved.photos ?? []), name];
      else saved[field as 'logo'] = name;
    }
    await keepPacket(b, before, answers, saved);
    return answer(200, { ok: true, photosMissing });
  } catch (error) {
    console.error('More answers could not be saved.', error);
    return answer(500, { message: sorry });
  }
};
