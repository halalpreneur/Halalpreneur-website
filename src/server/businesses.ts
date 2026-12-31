// Reads and changes the businesses for the admin page. PRIVATE: public pages must never use this file.
import { env } from 'cloudflare:workers';
import type { Listing } from '../data/listing';
import { buyingFacts, linkKinds, maxPhotos } from '../data/listing';
import { checks } from '../data/checks';
import type { OrderWay } from '../data/businesses';
import { makeRateLink, ratingsToLive } from './ratings-admin';
import { deletePhotos, savePhoto, type Photo } from './photos';

export interface Row {
  id: number; ref: string; status: string; created_at: string; updated_at: string;
  private_whatsapp: string; private_email: string; private_revenue: string;
  founder: string; name: string; line: string; category: string; city: string; region: string;
  sells_in: string; stage: string; since: number | null; about: string; why: string;
  products: SavedProduct[]; search_words: string; order_by: OrderWay; order_to: string; how_to_order: string;
  delivers_to: string; ready_in: string; pay_by: string; returns: string; ticked: string[]; live_since: string;
  offer: string; links: { name: string; url: string }[]; looking_for: string[]; proof: string; open_to_investors: number;
  founder_photo: string; logo: string; photos: string[]; photos_missing: number;
  more_code: string; place_no: number;
  agreed_at: string; slug: string; checked_on: string; featured: number; to_founder: string;
}
interface SavedProduct { name: string; price: string; photo?: string } // photo = its name in our storage
export interface Note { id: number; note: string; created_at: string }

// The guard: ONLY these columns are copied to the public table, one by one.
// A private answer is not in this list, and the public table has no place for it.
const publicColumns = [
  'founder', 'name', 'line', 'category', 'city', 'region', 'sells_in', 'stage', 'since', 'about', 'why', 'products', 'search_words',
  'order_by', 'order_to', 'how_to_order', 'delivers_to', 'ready_in', 'pay_by', 'returns', 'offer', 'links', 'looking_for', 'proof', 'open_to_investors',
  'founder_photo', 'logo', 'photos', 'place_no',
].join(', ');

const lists = ['products', 'links', 'looking_for', 'photos', 'ticked'] as const; // saved as JSON text
const open = (row: Record<string, unknown>) => {
  for (const key of lists) row[key] = JSON.parse(String(row[key]));
  return row as unknown as Row;
};
const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

// ---------- Reading ----------

export async function readBusiness(ref: string): Promise<Row | null> {
  const row = await db('SELECT * FROM businesses WHERE ref = ?', ref).first();
  return row && open(row);
}

export async function countByStatus(): Promise<Record<string, number>> {
  const { results } = await db('SELECT status, COUNT(*) AS n FROM businesses GROUP BY status').all<{ status: string; n: number }>();
  return Object.fromEntries(results.map((r) => [r.status, r.n]));
}

export const pageSize = 30;
export async function listBusinesses(status: string, search: string, page: number) {
  // New: who waits longest comes first. All others: the last change comes first.
  const order = status === 'new' ? 'created_at, id' : 'updated_at DESC, id DESC';
  const { results } = await db(
    `SELECT ref, status, name, founder, category, city, created_at, featured, json_extract(photos, '$[0]') AS photo FROM businesses
     WHERE (?1 = '' OR status = ?1)
       AND (?2 = '' OR instr(lower(name || ' ' || founder || ' ' || city || ' ' || ref || ' ' || private_whatsapp || ' ' || order_to), lower(?2)) > 0)
     ORDER BY ${order} LIMIT ?3 OFFSET ?4`,
    status, search, pageSize + 1, page * pageSize,
  ).all<{ ref: string; status: string; name: string; founder: string; category: string; city: string; created_at: string; featured: number; photo: string | null }>();
  return { rows: results.slice(0, pageSize), more: results.length > pageSize };
}

export const nextNew = (exceptRef: string) =>
  db(`SELECT ref FROM businesses WHERE status = 'new' AND ref <> ? ORDER BY created_at, id LIMIT 1`, exceptRef).first<string>('ref');

export const readNotes = async (id: number) =>
  (await db('SELECT id, note, created_at FROM admin_notes WHERE business_id = ? ORDER BY id DESC', id).all<Note>()).results;

/** Everything, for the download. */
export async function readAll() {
  const [businesses, notes] = await env.DB.batch<Record<string, unknown>>([
    db('SELECT * FROM businesses ORDER BY id'),
    db('SELECT business_id, note FROM admin_notes ORDER BY id'),
  ]);
  const notesOf = Map.groupBy(notes.results, (n) => n.business_id);
  return businesses.results.map((row) => ({ ...open(row), notes: (notesOf.get(row.id) ?? []).map((n) => String(n.note)) }));
}

// ---------- Changing ----------

/** The lowest price in rupees. "₹1,200" gives 1200, "₹1.5 lakh" gives 150000, "Ask for price" gives 0. */
export function priceFrom(products: { price: string }[]): number {
  const prices = products.flatMap(({ price }) => {
    const found = price.match(/(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b|lakh|lac|cr)?/i);
    if (!found) return [];
    const times = { k: 1e3, lakh: 1e5, lac: 1e5, cr: 1e7 }[found[2]?.toLowerCase() ?? ''] ?? 1;
    return [Math.round(Number(found[1].replaceAll(',', '')) * times)];
  });
  const real = prices.filter((n) => n > 0);
  return real.length ? Math.min(...real) : 0;
}

// The only place in the whole website that puts answers into live_businesses.
// It takes the old copy away, and puts a new one only when the business is approved.
// So a business that is not approved can never stay on the website.
const copyToLive = (id: number, products: { price: string }[]) => [
  db('DELETE FROM live_businesses WHERE business_id = ?', id),
  db(
    `INSERT INTO live_businesses (business_id, slug, checked_on, live_since, ticked, featured, price_from, supports, ${publicColumns})
     SELECT id, slug, checked_on, live_since, ticked, featured, ?, (SELECT COUNT(*) FROM supports WHERE business_id = businesses.id), ${publicColumns}
     FROM businesses WHERE id = ? AND status = 'approved'`,
    priceFrom(products), id,
  ),
  ratingsToLive(id),
];

/** Changes some columns, and updates the public copy in the same moment. Both work, or nothing changes. */
async function change(b: Row, columns: Record<string, string | number | null>, products = b.products) {
  const names = Object.keys(columns); // always our own names, never something typed
  await env.DB.batch([
    db(`UPDATE businesses SET ${names.map((n) => `${n} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, ...Object.values(columns), b.id),
    ...copyToLive(b.id, products),
  ]);
}

// "Crumbs by Sana" becomes "crumbs-by-sana". Is it taken? Then the city helps, then a random number.
// The founder's own number (HP-…) is never in the address: only the founder and MAS know it.
async function newSlug(b: Row): Promise<string> {
  const simple = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const name = simple(b.name) || simple(b.founder) || 'business'; // a name in Hindi, Urdu or Arabic letters gives nothing
  for (const slug of [name, `${name}-${simple(b.city) || 'shop'}`])
    if (!(await db('SELECT 1 FROM businesses WHERE slug = ? AND id <> ?', slug, b.id).first())) return slug;
  return `${name}-${crypto.randomUUID().slice(0, 6)}`;
}

/** MAS ticked all points. For a live business this means: he checked it again today. */
export async function approve(b: Row) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // like 2026-12-28
  // The first time it goes live it gets its place: 1, 2, 3... Up to 50 it is "One of the first 50"
  await db('UPDATE businesses SET place_no = (SELECT MAX(place_no) + 1 FROM businesses) WHERE id = ? AND place_no = 0', b.id).run();
  await change(b, { status: 'approved', slug: b.slug || (await newSlug(b)), checked_on: today, live_since: b.live_since || today, ticked: JSON.stringify(checks.map((c) => c.key)), to_founder: '' });
  await makeRateLink(b.id);
}
export const setStatus = (b: Row, status: 'needs a fix' | 'rejected' | 'removed', toFounder = '') => change(b, { status, to_founder: toFounder, featured: 0 });
export const setFeatured = (b: Row, on: boolean) => change(b, { featured: on ? 1 : 0 });

// The public box says only what MAS really looked at. A new price, link or photo is not checked yet,
// so its tick goes away until he checks again.
const without = (b: Row, points: string[]) => JSON.stringify(b.ticked.filter((key) => !points.includes(key)));

/** "slots" = the old place (1 to 4) of each product, so it keeps its photo. */
export async function saveAnswers(b: Row, a: Listing, slots: number[]) {
  const products: SavedProduct[] = a.products.map((p, i) => ({ ...p, ...(b.products[slots[i] - 1]?.photo && { photo: b.products[slots[i] - 1].photo }) }));
  const text = (list: unknown[]) => JSON.stringify(list);
  const isNew = [
    text(products) !== text(b.products) && 'prices',
    text(a.links) !== text(b.links) && 'links',
    (a.orderBy !== b.order_by || a.orderTo !== b.order_to) && 'number',
  ].filter((key) => key !== false);
  await change(b, {
    ticked: without(b, isNew),
    private_whatsapp: a.whatsapp, private_email: a.email, private_revenue: a.revenue,
    founder: a.founder, name: a.name, line: a.line, category: a.category, city: a.city, region: a.region,
    sells_in: a.sellsIn, stage: a.stage, since: a.since, about: a.about, why: a.why,
    products: text(products), search_words: a.searchWords, order_by: a.orderBy, order_to: a.orderTo, how_to_order: a.howToOrder,
    delivers_to: a.deliversTo, ready_in: a.readyIn, pay_by: a.payBy, returns: a.returns,
    offer: a.offer, links: JSON.stringify(a.links), looking_for: JSON.stringify(a.lookingFor), proof: a.proof,
    open_to_investors: a.openToInvestors ? 1 : 0,
  }, products);
  const kept = products.map((p) => p.photo);
  await deletePhotos(productPhotos(b).filter((name) => !kept.includes(name))); // a product went away
}
const productPhotos = (b: Row) => b.products.flatMap((p) => p.photo || []);

/** The saved answers with the names of the form, to fill the edit page. */
export function asForm(b: Row): Record<string, string> {
  const form: Record<string, string> = {
    founder: b.founder, whatsapp: b.private_whatsapp, email: b.private_email, revenue: b.private_revenue,
    name: b.name, line: b.line, category: b.category, city: b.city, region: b.region, sellsIn: b.sells_in, stage: b.stage,
    since: b.since ? String(b.since) : '', about: b.about, why: b.why, searchWords: b.search_words, orderBy: b.order_by, orderTo: b.order_to,
    howToOrder: b.how_to_order, offer: b.offer, proof: b.proof, investors: b.open_to_investors ? 'yes' : 'no',
    lookingFor: b.looking_for.join('\n'),
  };
  b.products.forEach((p, i) => Object.assign(form, { [`product${i + 1}`]: p.name, [`price${i + 1}`]: p.price }));
  for (const f of buyingFacts) form[f.key] = b[f.column];
  for (const kind of linkKinds) form[`link-${kind.key}`] = b.links.find((l) => l.name === kind.name)?.url ?? '';
  return form;
}

// ---------- Photos ----------

// "product-1" is the first product
export type PhotoPlace = 'photos' | 'logo' | 'founder_photo' | `product-${number}`;
export const isPhotoPlace = (text: string): text is PhotoPlace => /^(photos|logo|founder_photo|product-[1-4])$/.test(text);
const withPhoto = (b: Row, i: number, photo?: string) => JSON.stringify(b.products.map((p, n) => (n === i ? { name: p.name, price: p.price, ...(photo && { photo }) } : p)));

/** False = there is no room, or the storage is full for today. */
export async function addPhoto(b: Row, place: PhotoPlace, photo: Photo): Promise<boolean> {
  if (place === 'photos' && b.photos.length >= maxPhotos) return false;
  const product = place.startsWith('product-') ? Number(place.slice(8)) - 1 : -1;
  if (product >= b.products.length) return false;
  const name = await savePhoto(b.ref, photo);
  if (!name) return false;
  const ticked = without(b, ['photos']);
  let old = ''; // the photo that the new one replaces
  if (product >= 0) {
    old = b.products[product].photo ?? '';
    await change(b, { ticked, products: withPhoto(b, product, name) });
  } else if (place === 'photos') {
    await change(b, { ticked, photos: JSON.stringify([...b.photos, name]) });
  } else {
    old = b[place as 'logo' | 'founder_photo'];
    await change(b, { ticked, [place]: name });
  }
  if (old) await deletePhotos([old]);
  return true;
}
/** Names of photos that are already in our storage. The keys are the names in the form: logo, productPhoto1... */
export type NewPhotos = { photos?: string[]; logo?: string; founderPhoto?: string } & { [product: `productPhoto${number}`]: string };

/** Puts photos that a founder added later into the listing. Gives back the names it used. */
export async function putPhotos(b: Row, photos: NewPhotos, products: Record<number, string>): Promise<string[]> {
  const more = (photos.photos ?? []).slice(0, Math.max(0, maxPhotos - b.photos.length));
  const newProducts = b.products.map((p, i) => (products[i] ? { ...p, photo: products[i] } : p));
  const used = [...more, photos.logo, photos.founderPhoto, ...b.products.map((_, i) => products[i])].filter((name) => !!name) as string[];
  if (!used.length) return [];
  const old = [photos.logo && b.logo, photos.founderPhoto && b.founder_photo, ...b.products.map((p, i) => products[i] && p.photo)].filter((name) => !!name) as string[];
  await change(b, {
    ticked: without(b, ['photos']), photos: JSON.stringify([...b.photos, ...more]), logo: photos.logo ?? b.logo,
    founder_photo: photos.founderPhoto ?? b.founder_photo, products: JSON.stringify(newProducts),
  });
  await deletePhotos(old);
  return used;
}
export async function removePhoto(b: Row, name: string) {
  if (b.logo === name) await change(b, { logo: '' });
  else if (b.founder_photo === name) await change(b, { founder_photo: '' });
  else if (b.photos.includes(name)) await change(b, { photos: JSON.stringify(b.photos.filter((p) => p !== name)) });
  else if (b.products.some((p) => p.photo === name)) await change(b, { products: withPhoto(b, b.products.findIndex((p) => p.photo === name)) });
  else return; // not a photo of this business
  await deletePhotos([name]);
}
export async function firstPhoto(b: Row, name: string) {
  if (b.photos.includes(name)) await change(b, { photos: JSON.stringify([name, ...b.photos.filter((p) => p !== name)]) });
}

// ---------- Notes, and deleting for ever ----------

export const addNote = (b: Row, note: string) => db('INSERT INTO admin_notes (business_id, note) VALUES (?, ?)', b.id, note).run();
export const deleteNote = (b: Row, id: number) => db('DELETE FROM admin_notes WHERE id = ? AND business_id = ?', id, b.id).run();

/** Our Privacy page promises this: when a founder asks, everything about them goes. */
export async function deleteForEver(b: Row) {
  const waiting = await db('SELECT photos FROM additions WHERE business_id = ?', b.id).first<string>('photos');
  await env.DB.batch([
    ...['live_businesses', 'supports', 'reports', 'admin_notes', 'word_links', 'ratings', 'rate_links', 'additions'].map((table) => db(`DELETE FROM ${table} WHERE business_id = ?`, b.id)),
    ...['events', 'intro_requests', 'shop_tips'].map((table) => db(`UPDATE ${table} SET business_id = NULL WHERE business_id = ?`, b.id)),
    db('DELETE FROM businesses WHERE id = ?', b.id),
  ]);
  await deletePhotos([...b.photos, b.logo, b.founder_photo, ...productPhotos(b), ...Object.values(JSON.parse(waiting ?? '{}') as NewPhotos).flat()].filter(Boolean));
}
