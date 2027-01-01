// The bazaar in admin ( /admin/bazaar ). Only for MAS.
import { env } from 'cloudflare:workers';
import { addDays, isDay, kinds, type Round } from '../data/bazaar';
import { todayInIndia } from '../data/founder';
import { clean } from '../data/listing';
import { currentRound, type Mine } from './bazaar';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

/** Saves the dates and words. A new kind of season, or a new season long after the last one, gets a new round. */
export async function saveRound(get: (name: string) => unknown): Promise<'saved' | 'dates' | 'past' | 'long'> {
  const text = (name: string) => clean(get(name));
  const kind = text('kind') in kinds ? text('kind') : 'ramadan';
  const opens = text('opens'), starts = kinds[kind].startName ? text('starts') : '', big = text('big_day');
  if (!isDay(opens) || !isDay(big) || (starts && !isDay(starts)) || opens >= big || (starts && starts >= big)) return 'dates';
  if (big < todayInIndia()) return 'past';
  const title = text('title'), line = text('line');
  if (title.length > 40 || line.length > 140) return 'long';
  const now = await currentRound();
  // The moon can move Eid by a day also after the bazaar closed, so a round stays the same for two weeks
  if (now && now.kind === kind && now.big_day >= addDays(todayInIndia(), -14))
    await db('UPDATE bazaars SET opens = ?, starts = ?, big_day = ?, title = ?, line = ? WHERE id = ?', opens, starts, big, title, line, now.id).run();
  else await db('INSERT INTO bazaars (kind, opens, starts, big_day, title, line) VALUES (?, ?, ?, ?, ?, ?)', kind, opens, starts, big, title, line).run();
  return 'saved';
}
export const switchRound = (id: number, on: boolean) => db('UPDATE bazaars SET is_on = ? WHERE id = ?', on ? 1 : 0, id).run();

export interface AdminStall extends Mine { business_id: number; ref: string; name: string; city: string; founder: string }
export interface Invite { business_id: number; ref: string; name: string; city: string; founder: string; category: string; line: string; products: string; whatsapp: string; code: string }
/** The shops in the round, and the live shops that did not join yet. */
export async function adminStalls(round: Round) {
  const [joined, others, visits, orders] = await env.DB.batch<Record<string, unknown>>([
    db(`SELECT s.*, b.ref, b.name, b.city, b.founder FROM bazaar_shops s JOIN businesses b ON b.id = s.business_id WHERE s.bazaar_id = ? ORDER BY s.waiting DESC, s.joined_at LIMIT 100`, round.id),
    db(`SELECT b.id AS business_id, b.ref, b.name, b.city, b.founder, b.category, b.line, b.products, b.private_whatsapp AS whatsapp, b.order_by, b.order_to, b.more_code AS code
        FROM businesses b JOIN live_businesses l ON l.business_id = b.id
        WHERE b.stage <> 'Idea' AND b.id NOT IN (SELECT business_id FROM bazaar_shops WHERE bazaar_id = ?) ORDER BY b.name LIMIT 100`, round.id),
    db(`SELECT COUNT(DISTINCT visit) AS n FROM events WHERE kind = 'page' AND detail = '/bazaar' AND created_at >= ?`, round.opens),
    db(`SELECT COUNT(DISTINCT e.visit || '-' || e.business_id) AS n FROM events e JOIN bazaar_shops s ON s.business_id = e.business_id AND s.bazaar_id = ?1
        WHERE e.kind = 'order' AND e.created_at >= ?2`, round.id, round.opens),
  ]);
  return {
    joined: joined.results as unknown as AdminStall[],
    others: others.results.map((r) => ({ ...r, whatsapp: r.whatsapp || (r.order_by === 'whatsapp' ? r.order_to : '') })) as unknown as Invite[],
    visits: Number(visits.results[0].n), orders: Number(orders.results[0].n),
  };
}

/** "Yes" shows the new words. "No" drops them, and the shop stays in the bazaar. */
export const decideWords = (round: number, business: number, yes: boolean, seen: string) =>
  db(
    `UPDATE bazaar_shops SET ${yes ? 'offer = new_offer, member_offer = new_member_offer' : 'new_offer = offer, new_member_offer = member_offer'}, waiting = 0
     WHERE bazaar_id = ? AND business_id = ? AND waiting = 1 AND changed_at = ?`, // changed in between? Then MAS must look again
    round, business, seen,
  ).run();
export const countWaitingOffers = () => db('SELECT COUNT(*) AS n FROM bazaar_shops WHERE waiting = 1 AND bazaar_id = (SELECT MAX(id) FROM bazaars)').first<number>('n');
