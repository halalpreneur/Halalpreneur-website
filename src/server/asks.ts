// "Ask the ummah": what the customer and the founder do. PRIVATE tables: a founder never gets the name or the number.
import { env } from 'cloudflare:workers';
import type { Business, OrderWay } from '../data/businesses';
import { daysOpen, keepDays, mostNewInOneDay, mostOpen } from '../data/ask';
import { newCode, todayInIndia } from '../data/founder';
import { theseLive } from './live';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);
const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const newRef = () => 'A-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join('');

export interface Ask {
  id: number; ref: string; code: string; status: string; what: string; category: string; city: string;
  need_by: string; ends: string; budget: string; name: string; phone: string; reason: string; created_at: string;
}
export type NewAsk = Pick<Ask, 'what' | 'category' | 'city' | 'need_by' | 'budget' | 'name' | 'phone'> & { sendId: string };

/** Saves a request. "many" = this number has too many open ones. "full" = too many from everybody today. */
export async function saveAsk(a: NewAsk): Promise<{ code: string; id: number; fresh: boolean } | 'many' | 'full'> {
  const before = await db('SELECT code, id FROM asks WHERE send_id = ?', a.sendId).first<{ code: string; id: number }>();
  if (before) return { ...before, fresh: false };
  const [open, today] = await env.DB.batch<{ n: number }>([
    db("SELECT COUNT(*) AS n FROM asks WHERE phone = ? AND status IN ('new', 'open') AND ends >= ?", a.phone, todayInIndia()),
    db("SELECT COUNT(*) AS n FROM asks WHERE created_at > datetime('now', '-1 day')"),
  ]);
  if (open.results[0].n >= mostOpen) return 'many';
  if (today.results[0].n >= mostNewInOneDay) return 'full';
  const code = newCode();
  const saved = await db(
    'INSERT INTO asks (ref, send_id, code, what, category, city, need_by, ends, budget, name, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
    newRef(), a.sendId, code, a.what, a.category, a.city, a.need_by, a.need_by || todayInIndia(daysOpen), a.budget, a.name, a.phone,
  ).first<number>('id');
  return { code, id: saved!, fresh: true };
}

export const askByCode = (code: string) => db('SELECT * FROM asks WHERE code = ?', code).first<Ask>();

/** "Close my request": no new answers. */
export const closeAsk = (id: number) => db("UPDATE asks SET status = 'closed', ends = MIN(ends, ?) WHERE id = ? AND status IN ('new', 'open')", todayInIndia(), id).run();

const remove = (which: string, ...values: unknown[]) => [
  ...['ask_answers', 'ask_matches'].map((table) => db(`DELETE FROM ${table} WHERE ask_id IN (SELECT id FROM asks WHERE ${which})`, ...values)),
  db(`DELETE FROM asks WHERE ${which}`, ...values),
];
export const deleteAsk = (id: number) => env.DB.batch(remove('id = ?', id));
/** Once a day: old requests go, with the name and the number. */
export const cleanAsks = () => env.DB.batch(remove('ends < ?', todayInIndia(-keepDays)));

export interface Answer { business: Business; price: string; message: string; orderBy: OrderWay; orderTo: string }
/** The answers a customer sees: only from shops that are live and not taking a break. */
export async function answersTo(askId: number): Promise<Answer[] | null> {
  const { results } = await db(
    `SELECT l.slug, l.order_by, l.order_to, a.price, a.message FROM ask_answers a JOIN live_businesses l USING (business_id)
     WHERE a.ask_id = ? ORDER BY a.created_at`, askId,
  ).all<{ slug: string; order_by: OrderWay; order_to: string; price: string; message: string }>();
  const shops = await theseLive(results.map((r) => r.slug));
  if (!shops) return null;
  return results.flatMap((r) => {
    const business = shops.find((b) => b.slug === r.slug && !b.paused);
    return business ? [{ business, price: r.price, message: r.message, orderBy: r.order_by, orderTo: r.order_to }] : [];
  });
}

// ---------- The founder ---------- ( every call starts from byCode(), so a founder sees only their own )

export interface ForFounder { ref: string; what: string; city: string; need_by: string; budget: string; price: string | null; message: string | null }
const openMatch = "a.status = 'open' AND a.ends >= ?2 AND m.business_id = ?1";

export const asksFor = async (businessId: number) =>
  (await db(
    `SELECT a.ref, a.what, a.city, a.need_by, a.budget, w.price, w.message FROM ask_matches m JOIN asks a ON a.id = m.ask_id
     LEFT JOIN ask_answers w ON w.ask_id = a.id AND w.business_id = m.business_id WHERE ${openMatch} ORDER BY a.id DESC LIMIT 20`,
    businessId, todayInIndia(),
  ).all<ForFounder>()).results;

/** Saves or changes the answer of a founder. False = this request is not open for this founder. */
export async function saveAnswer(businessId: number, ref: string, price: string, message: string): Promise<boolean> {
  const saved = await db(
    `INSERT INTO ask_answers (ask_id, business_id, price, message) SELECT a.id, ?1, ?4, ?5 FROM ask_matches m JOIN asks a ON a.id = m.ask_id WHERE ${openMatch} AND a.ref = ?3
     ON CONFLICT (ask_id, business_id) DO UPDATE SET price = excluded.price, message = excluded.message, seen = 0`,
    businessId, todayInIndia(), ref, price, message,
  ).run();
  return saved.meta.changes > 0;
}
