// "I know a good shop". PRIVATE: what people told us, and what MAS did with it.
// A public page never gets anything from here, only this one answer: "the shop you told us about is live now".
import { env } from 'cloudflare:workers';
import type { Listing } from '../data/listing';
import { readInstagram, type Tip } from '../data/tips';
import { inTime } from './live';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);
export const isInvite = (text: unknown): text is string => typeof text === 'string' && /^[\da-f]{16}$/.test(text);
export const isTicket = (text: unknown): text is string => typeof text === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(text);

/** Is a business with this Instagram page already on the website? This is public anyway. */
const liveWith = (instagram: string) =>
  db(
    `SELECT name, slug FROM live_businesses WHERE instr(lower(links || order_to || '"'), 'instagram.com/' || ?1 || '/') > 0
       OR instr(lower(links || order_to || '"'), 'instagram.com/' || ?1 || '"') > 0 OR instr(lower(links || order_to || '"'), 'instagram.com/' || ?1 || '?') > 0 LIMIT 1`,
    instagram,
  ).first<{ name: string; slug: string }>();

/** Saves a tip. Gives back the business when it is already live, then nothing is saved. */
export async function saveTip(tip: Tip, ticket: string) {
  const live = await inTime(liveWith(tip.instagram));
  if (live) return live;
  await inTime(env.DB.batch([
    db('INSERT INTO shop_tips (shop, city, instagram, code) VALUES (?, ?, ?, ?) ON CONFLICT (instagram) DO NOTHING', tip.shop, tip.city, tip.instagram, crypto.randomUUID().replaceAll('-', '').slice(0, 16)),
    db('INSERT OR IGNORE INTO tip_tickets (tip_id, ticket) SELECT id, ? FROM shop_tips WHERE instagram = ?', ticket, tip.instagram),
  ]));
  return null;
}

/** Which of these tickets belong to a shop that is live now? */
export async function liveTips(tickets: string[]) {
  if (!tickets.length) return [];
  const { results } = await inTime(db(
    `SELECT t.ticket, l.name, l.slug FROM tip_tickets t JOIN shop_tips s ON s.id = t.tip_id JOIN live_businesses l ON l.business_id = s.business_id
     WHERE t.ticket IN (${tickets.map(() => '?').join(', ')})`, ...tickets,
  ).all<{ ticket: string; name: string; slug: string }>());
  return results;
}

/** What the invitation link fills into the form: only what the owner knows anyway. */
export const invited = async (code: unknown) =>
  isInvite(code) ? inTime(db("SELECT shop, city, instagram FROM shop_tips WHERE code = ? AND status <> 'no'", code).first<Tip>()) : null;

/** The owner sent the form. We find the tip by the invitation link, or by the Instagram name. */
export async function joined(ref: string, code: unknown, b: Listing) {
  const page = [b.orderBy === 'instagram' ? b.orderTo : '', b.links.find((l) => l.name === 'Instagram')?.url ?? ''].map((url) => (url ? readInstagram(url) : '')).filter(Boolean);
  await db(
    `UPDATE shop_tips SET business_id = (SELECT id FROM businesses WHERE ref = ?1) WHERE business_id IS NULL AND (code = ?2 OR instagram IN (?3, ?4))`,
    ref, isInvite(code) ? code : '-', page[0] ?? '-', page[1] ?? '-',
  ).run();
}

// ---------- For admin ----------

export interface TipRow extends Tip { id: number; code: string; status: string; created_at: string; people: number; ref: string | null; business: string | null; business_status: string | null }

export const readTips = async () =>
  (await db(
    `SELECT s.*, (SELECT COUNT(*) FROM tip_tickets WHERE tip_id = s.id) AS people, b.ref, b.name AS business, b.status AS business_status
     FROM shop_tips s LEFT JOIN businesses b ON b.id = s.business_id ORDER BY people DESC, s.created_at LIMIT 300`,
  ).all<TipRow>()).results;
export const countNewTips = () => db("SELECT COUNT(*) AS n FROM shop_tips WHERE status = 'new' AND business_id IS NULL").first<number>('n');
export const markTip = (id: number, status: 'new' | 'invited' | 'no') => db('UPDATE shop_tips SET status = ? WHERE id = ?', status, id).run();
export const deleteTip = (id: number) => env.DB.batch([db('DELETE FROM tip_tickets WHERE tip_id = ?', id), db('DELETE FROM shop_tips WHERE id = ?', id)]);
