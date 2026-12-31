// "Add more": a founder adds answers and photos with the own link /list/more/<code>. PRIVATE.
// Nothing here goes on the website. It waits until MAS taps "Use these answers" in admin.
import { env } from 'cloudflare:workers';
import { checkListing, clean, isMoreCode, maxPhotos, maxProducts, moreKeys } from '../data/listing';
import { asForm, putPhotos, readBusiness, saveAnswers, type NewPhotos, type Row } from './businesses';
import { inTime } from './live';
import { deletePhotos } from './photos';

export interface Packet { answers: Record<string, string>; photos: NewPhotos; created_at: string }

const readPacket = async (id: number): Promise<Packet | null> => {
  const row = await env.DB.prepare('SELECT answers, photos, created_at FROM additions WHERE business_id = ?').bind(id).first<{ answers: string; photos: string; created_at: string }>();
  return row && { answers: JSON.parse(row.answers), photos: JSON.parse(row.photos), created_at: row.created_at };
};
export { readPacket };

/** The business behind a founder's link. A rejected or removed one has no link any more. */
export async function byMoreCode(code: string): Promise<Row | null> {
  if (!isMoreCode(code)) return null;
  const ref = await inTime(env.DB.prepare("SELECT ref FROM businesses WHERE more_code = ? AND status NOT IN ('rejected', 'removed')").bind(code).first<string>('ref'));
  return ref ? readBusiness(ref) : null;
}

/** What the page shows in the boxes: the saved answers, and on top what already waits. No private answer. */
export async function forFounder(b: Row) {
  const packet = await readPacket(b.id);
  const all: Record<string, string> = { ...asForm(b), ...packet?.answers };
  const has = { photos: b.photos.length + (packet?.photos.photos?.length ?? 0), logo: !!(b.logo || packet?.photos.logo), founderPhoto: !!(b.founder_photo || packet?.photos.founderPhoto) };
  return { name: b.name, answers: Object.fromEntries(moreKeys.map((key) => [key, all[key] ?? ''])), has, waiting: !!packet };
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
  return { answers, errors: wrong, slots };
}

/** Keeps the packet for MAS. A second one comes on top of the first, and photos it replaces are deleted. */
export async function keepPacket(b: Row, before: Packet | null, answers: Record<string, string>, photos: NewPhotos) {
  const all: NewPhotos = { ...before?.photos, ...photos, photos: [...(before?.photos.photos ?? []), ...(photos.photos ?? [])].slice(0, Math.max(0, maxPhotos - b.photos.length)) };
  if (!all.photos!.length) delete all.photos;
  if (!Object.keys(answers).length && !Object.keys(all).length) {
    await env.DB.prepare('DELETE FROM additions WHERE business_id = ?').bind(b.id).run();
  } else {
    await env.DB.prepare('INSERT INTO additions (business_id, answers, photos) VALUES (?1, ?2, ?3) ON CONFLICT (business_id) DO UPDATE SET answers = ?2, photos = ?3, created_at = CURRENT_TIMESTAMP')
      .bind(b.id, JSON.stringify(answers), JSON.stringify(all)).run();
  }
  const kept = names(all);
  await deletePhotos([...names(before?.photos), ...names(photos)].filter((name) => !kept.includes(name)));
}
export const names = (photos: NewPhotos = {}): string[] => Object.values(photos).flat().filter((name) => !!name);

/** MAS says yes. False = the answers do not fit together any more, for example after MAS changed something. */
export async function usePacket(b: Row): Promise<boolean> {
  const packet = await readPacket(b.id);
  if (!packet) return true;
  const { errors, listing, slots } = checkListing({ ...asForm(b), ...promised, ...packet.answers });
  if (Object.keys(errors).length) return false;
  if (Object.keys(packet.answers).length) await saveAnswers(b, listing, slots);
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

/** MAS says no. */
export async function dropPacket(b: Row) {
  const packet = await readPacket(b.id);
  await env.DB.prepare('DELETE FROM additions WHERE business_id = ?').bind(b.id).run();
  await deletePhotos(names(packet?.photos));
}

/** All businesses with a waiting packet, for the first page of admin. */
export const listPackets = async () =>
  (await env.DB.prepare('SELECT b.ref, b.name FROM additions a JOIN businesses b ON b.id = a.business_id ORDER BY a.created_at LIMIT 10').all<{ ref: string; name: string }>()).results;
