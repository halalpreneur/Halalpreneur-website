// The founder form sends here ( /api/list ). This code runs on the server, not on the phone.
import { siteAddress } from '../../data/address';
import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { checkListing, maxPhotos, photoNeeded, promises, type Listing } from '../../data/listing';
import { answer, atMost } from '../../server/answer';
import { tellMas } from '../../server/notify';
import { newCode } from '../../data/founder';
import { deletePhotos, readPhotos, savePhoto, type Photo } from '../../server/photos';
import { notTooMany, robotCheck } from '../../server/spam';
import { joined } from '../../server/tips';

export const prerender = false; // run for every request, do not make a finished page when we build

const maxBytes = 6_000_000; // the whole form with all photos

// The form asks this before the last step: is there an "I am human" check to show?
export const GET: APIRoute = () =>
  answer(200, { turnstile: env.TURNSTILE_SECRET_KEY ? (env.TURNSTILE_SITE_KEY ?? '') : '' });

export const POST: APIRoute = async ({ request, url }) => {
  try {
    if (Number(request.headers.get('content-length')) > maxBytes) return answer(413, { message: 'The photos are too big. Please take one or two out and try again.' });
    if (!(await notTooMany(request))) return answer(429, { message: 'Too many forms from here. Please wait one minute and tap Send again.' });

    let form: FormData;
    let raw: Record<string, unknown>;
    try {
      form = await atMost(request, maxBytes).formData();
      raw = JSON.parse(String(form.get('answers')));
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a form');
    } catch {
      return answer(400, { message: 'The form did not arrive complete. Please tap Send again.' });
    }

    const sendId = String(raw.sendId ?? '');
    if (!/^[\da-f-]{36}$/.test(sendId)) return answer(400, { message: 'Please open the form again and tap Send.' });

    // Made-up businesses for testing (test-data) have this mark. The live website never takes them.
    if (!__TEST__ && sendId.startsWith('00000000-')) return answer(400, { message: 'This is only for testing.' });

    // The internet broke after we saved it? Then this is the second try, and it is already here.
    const before = await findOld(sendId);
    if (before) return answer(200, { ...before, photosMissing: 0 });

    const robot = await robotCheck(raw, String(form.get('human') ?? ''));
    if (robot) return answer(400, { message: robot, again: true });

    const { errors, listing, slots } = checkListing(raw);
    const fields = ['founderPhoto', 'logo', ...Array.from({ length: maxPhotos }, (_, i) => `photo${i + 1}`), ...slots.map((n) => `productPhoto${n}`)];
    const { photos, wrong } = await readPhotos(form, fields);
    Object.assign(errors, wrong);
    if (!photos.has('photo1')) errors.photos ??= photoNeeded;
    if (Object.keys(errors).length) return answer(400, { errors });

    const saved = await save(sendId, listing, slots, photos);

    // Somebody told us about this shop? Then their phone can hear that it is live. A mistake here must not stop the founder
    waitUntil(joined(saved.ref, raw.invite, listing).catch((error) => console.error('The tip was not found.', error)));
    // The form is safe now. The email goes out after the founder has the answer.
    waitUntil(
      tellMas({ ref: saved.ref, name: listing.name, category: listing.category, city: listing.city }, siteAddress(env.SITE_URL) || url.origin)
        .then((sent) => sent && env.DB.prepare('UPDATE businesses SET emailed_at = CURRENT_TIMESTAMP WHERE ref = ?').bind(saved.ref).run())
        .catch((error) => console.error('The email did not go out.', error)),
    );
    return answer(200, saved);
  } catch (error) {
    console.error('The form could not be saved.', error);
    return answer(500, { message: 'Something broke on our side. Your answers are still safe on this device. Please try again in a few minutes.' });
  }
};

// more = the end of the founder's private page /my/<code>
// The code comes again only on the same day: after a new link from admin, an old phone must not learn it.
const findOld = (sendId: string) => env.DB.prepare("SELECT ref, CASE WHEN created_at > datetime('now', '-1 day') THEN more_code ELSE '' END AS more FROM businesses WHERE send_id = ?").bind(sendId).first<{ ref: string; more: string }>();

// Like HP-7K3F2M. Without 0, O, 1, I and L, because people mix them up.
function newRef(): string {
  const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  return 'HP-' + Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => letters[n % letters.length]).join('');
}

async function save(sendId: string, b: Listing, slots: number[], photos: Map<string, Photo>) {
  const ref = newRef();
  const more = newCode();
  const names = new Map<string, string>();
  await Promise.all([...photos].map(async ([field, photo]) => names.set(field, await savePhoto(ref, photo))));
  const saved = [...names.values()].filter(Boolean);
  const photosMissing = photos.size - saved.length;
  const shop = Array.from({ length: maxPhotos }, (_, i) => names.get(`photo${i + 1}`)).filter(Boolean);
  const products = b.products.map((p, i) => ({ ...p, photo: names.get(`productPhoto${slots[i]}`) || undefined })); // JSON leaves "undefined" out

  const row: Record<string, string | number | null> = {
    ref, send_id: sendId, more_code: more,
    private_whatsapp: b.whatsapp, private_email: b.email, private_revenue: b.revenue,
    founder: b.founder, name: b.name, line: b.line, category: b.category, city: b.city, region: b.region,
    sells_in: b.sellsIn, stage: b.stage, since: b.since, about: b.about, why: b.why,
    products: JSON.stringify(products), search_words: b.searchWords, order_by: b.orderBy, order_to: b.orderTo, how_to_order: b.howToOrder,
    delivers_to: b.deliversTo, ready_in: b.readyIn, pay_by: b.payBy, returns: b.returns,
    offer: b.offer, links: JSON.stringify(b.links), looking_for: JSON.stringify(b.lookingFor),
    proof: b.proof, open_to_investors: b.openToInvestors ? 1 : 0,
    founder_photo: names.get('founderPhoto') ?? '', logo: names.get('logo') ?? '', photos: JSON.stringify(shop),
    photos_missing: photosMissing,
    agreed_at: new Date().toISOString(), agreed_text: promises.join('\n'),
  };
  // The answers go in with "?", never inside the command itself. So nobody can change the command.
  const columns = Object.keys(row);
  try {
    const { meta } = await env.DB.prepare(
      `INSERT INTO businesses (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ON CONFLICT (send_id) DO NOTHING`,
    ).bind(...Object.values(row)).run();
    if (meta.changes) return { ref, more, photosMissing };
  } catch (error) {
    await deletePhotos(saved); // no row, so nobody would ever find these photos
    throw error;
  }
  // The same form arrived twice at the same moment. Keep the first one.
  await deletePhotos(saved);
  return { ...(await findOld(sendId))!, photosMissing: 0 };
}
