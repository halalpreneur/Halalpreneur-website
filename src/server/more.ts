// Changes by the founder: new answers and photos from the private page /my/<code>/change. PRIVATE.
// Nothing here goes on the website. It waits until MAS approves the change in admin. Until then the old page stays.
import { env } from 'cloudflare:workers';
import { checkListing, clean, isMoreCode, maxPhotos, maxProducts, moreKeys } from '../data/listing';
import { asForm, change, putPhotos, readBusiness, saveAnswers, type NewPhotos, type Row } from './businesses';
import { inTime } from './live';
import { deletePhotos } from './photos';

/** photos = new ones. gone = names of photos to take away. first = the name of the new main photo. */
export interface Packet { answers: Record<string, string>; photos: NewPhotos; gone: string[]; first: string; created_at: string }

export const readPacket = async (id: number): Promise<Packet | null> => {
  const row = await env.DB.prepare('SELECT answers, photos, gone, first_photo, created_at FROM additions WHERE business_id = ?').bind(id)
    .first<{ answers: string; photos: string; gone: string; first_photo: string; created_at: string }>();
  return row && { answers: JSON.parse(row.answers), photos: JSON.parse(row.photos), gone: JSON.parse(row.gone), first: row.first_photo, created_at: row.created_at };
};

/** The business behind a secret link. A wrong or old code finds nothing. */
export async function byCode(code: string): Promise<Row | null> {
  if (!isMoreCode(code)) return null;
  const ref = await inTime(env.DB.prepare('SELECT ref FROM businesses WHERE more_code = ?').bind(code).first<string>('ref'));
  return ref ? readBusiness(ref) : null;
}
/** A rejected or removed listing can't be changed any more. */
export const mayChange = (b: Row) => !['rejected', 'removed'].includes(b.status);

// A founder knows a photo only by the last part of its name. So nobody can point at the photo of another shop:
// we look only among the photos of this one business.
export const photoId = (name: string) => name.split('/')[1];
export const savedPhotos = (b: Row) => [...b.photos, b.logo, b.founder_photo, ...b.products.map((p) => p.photo ?? '')].filter(Boolean);
export const photoById = (b: Row, packet: Packet | null, id: string) =>
  [...savedPhotos(b), ...names(packet?.photos)].find((name) => photoId(name) === id);

/** What the page shows in the boxes: the saved answers, and on top what already waits. No private answer. */
export async function forFounder(b: Row) {
  const packet = await readPacket(b.id);
  const all: Record<string, string> = { ...asForm(b), ...packet?.answers };
  return { packet, answers: Object.fromEntries(moreKeys.map((key) => [key, all[key] ?? ''])) };
}

const promised = { promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes' }; // ticked when the founder sent the form
const isPhotoError = (field: string) => field === 'photos';

/** Takes only the answers from our list that are really different. */
export function onlyNew(b: Row, before: Packet | null, sent: Record<string, unknown>) {
  const now = asForm(b);
  const answers = { ...before?.answers };
  for (const key of moreKeys) {
    if (typeof sent[key] !== 'string') continue;
    const text = clean(sent[key], true);
    if (text === (now[key] ?? '')) delete answers[key];
    else answers[key] = text;
  }
  const { errors, slots } = checkListing({ ...now, ...promised, ...answers });
  // An old answer that MAS wrote himself is not the founder's problem
  const wrong = Object.fromEntries(Object.entries(errors).filter(([field]) => moreKeys.includes(field) || isPhotoError(field)));

  // Photos to take away, and the new main photo. Only names of this business get through
  const own = (id: string) => savedPhotos(b).find((name) => photoId(name) === id);
  const gone = typeof sent.gone === 'string' ? [...new Set(sent.gone.split('\n').map((id) => own(id)).filter((name) => !!name) as string[])] : (before?.gone ?? []);
  let first = typeof sent.first === 'string' ? (own(sent.first) ?? '') : (before?.first ?? '');
  if (!b.photos.includes(first) || gone.includes(first) || first === b.photos.find((name) => !gone.includes(name))) first = '';
  return { answers, errors: wrong, slots, gone, first };
}

/** How many photos of the business there are, if MAS approves this. */
export const photosAfter = (b: Row, gone: string[], added: number) => b.photos.filter((name) => !gone.includes(name)).length + added;

/** Keeps the change for MAS. A second one comes on top of the first, and new photos it replaces are deleted. */
export async function keepPacket(b: Row, before: Packet | null, { answers, gone, first }: { answers: Record<string, string>; gone: string[]; first: string }, photos: NewPhotos) {
  const room = maxPhotos - photosAfter(b, gone, 0);
  const all: NewPhotos = { ...before?.photos, ...photos, photos: [...(before?.photos.photos ?? []), ...(photos.photos ?? [])].slice(0, Math.max(0, room)) };
  if (!all.photos!.length) delete all.photos;
  if (!Object.keys(answers).length && !Object.keys(all).length && !gone.length && !first) {
    await env.DB.prepare('DELETE FROM additions WHERE business_id = ?').bind(b.id).run();
  } else {
    await env.DB.prepare(`INSERT INTO additions (business_id, answers, photos, gone, first_photo) VALUES (?1, ?2, ?3, ?4, ?5)
      ON CONFLICT (business_id) DO UPDATE SET answers = ?2, photos = ?3, gone = ?4, first_photo = ?5, created_at = CURRENT_TIMESTAMP`)
      .bind(b.id, JSON.stringify(answers), JSON.stringify(all), JSON.stringify(gone), first).run();
  }
  const kept = names(all);
  await deletePhotos([...names(before?.photos), ...names(photos)].filter((name) => !kept.includes(name)));
}
export const names = (photos: NewPhotos = {}): string[] => Object.values(photos).flat().filter((name) => !!name);

/** Takes away the photos the founder no longer wants, and puts the chosen one first. */
async function arrangePhotos(b: Row, gone: string[], first: string) {
  if (!gone.length && !first) return;
  const left = b.photos.filter((name) => !gone.includes(name));
  await change(b, {
    ticked: JSON.stringify(b.ticked.filter((key) => key !== 'photos')),
    photos: JSON.stringify(left.includes(first) ? [first, ...left.filter((name) => name !== first)] : left),
    logo: gone.includes(b.logo) ? '' : b.logo,
    founder_photo: gone.includes(b.founder_photo) ? '' : b.founder_photo,
    products: JSON.stringify(b.products.map((p) => (p.photo && gone.includes(p.photo) ? { name: p.name, price: p.price } : p))),
  });
  await deletePhotos(savedPhotos(b).filter((name) => gone.includes(name)));
}

/** MAS says yes. False = the answers do not fit together any more, for example after MAS changed something. */
export async function usePacket(b: Row): Promise<boolean> {
  const packet = await readPacket(b.id);
  if (!packet) return true;
  const { errors, listing, slots } = checkListing({ ...asForm(b), ...promised, ...packet.answers });
  if (Object.keys(errors).length) return false;
  if (Object.keys(packet.answers).length) await saveAnswers(b, listing, slots);
  await arrangePhotos((await readBusiness(b.ref))!, packet.gone, packet.first);
  const photos = { ...packet.photos };
  // A photo belongs to a place in the form. When a product before it is gone, it moves up with its product
  const products: Record<number, string> = {};
  for (let n = 1; n <= maxProducts; n++) {
    const name = photos[`productPhoto${n}`] as string | undefined;
    if (name && slots.includes(n)) products[slots.indexOf(n)] = name;
  }
  const used = await putPhotos((await readBusiness(b.ref))!, photos, products);
  await env.DB.prepare('DELETE FROM additions WHERE business_id = ?').bind(b.id).run();
  await deletePhotos(names(photos).filter((name) => !used.includes(name)));
  return true;
}

/** MAS says no, or the founder takes the change back. */
export async function dropPacket(b: Row) {
  const packet = await readPacket(b.id);
  await env.DB.prepare('DELETE FROM additions WHERE business_id = ?').bind(b.id).run();
  await deletePhotos(names(packet?.photos));
}

/** All businesses with a waiting change, for the first page of admin. */
export const listPackets = async () =>
  (await env.DB.prepare('SELECT b.ref, b.name FROM additions a JOIN businesses b ON b.id = a.business_id ORDER BY a.created_at LIMIT 10').all<{ ref: string; name: string }>()).results;
