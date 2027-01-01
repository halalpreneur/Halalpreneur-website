// "Ask the ummah" in admin: check a request, choose the founders, read the answers. PRIVATE, only for MAS.
import { env } from 'cloudflare:workers';
import { placeOf, makeSearch, asFindable } from '../data/search';
import { cityName } from '../data/india';
import { todayInIndia } from '../data/founder';
import type { Ask } from './asks';
import type { Business } from '../data/businesses';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

export interface AskLine extends Ask { matches: number; answers: number; unseen: number }
export const listAsks = async () =>
  (await db(
    `SELECT a.*, (SELECT COUNT(*) FROM ask_matches m WHERE m.ask_id = a.id) AS matches, (SELECT COUNT(*) FROM ask_answers w WHERE w.ask_id = a.id) AS answers,
       (SELECT COUNT(*) FROM ask_answers w WHERE w.ask_id = a.id AND w.seen = 0) AS unseen
     FROM asks a ORDER BY a.status = 'new' DESC, unseen DESC, (a.status = 'open' AND a.ends >= ?) DESC, a.id DESC LIMIT 100`, todayInIndia(),
  ).all<AskLine>()).results;

export const countNewAsks = async () =>
  (await db("SELECT (SELECT COUNT(*) FROM asks WHERE status = 'new') + (SELECT COUNT(DISTINCT ask_id) FROM ask_answers WHERE seen = 0) AS n").first<number>('n')) ?? 0;

export const askByRef = (ref: string) => db('SELECT * FROM asks WHERE ref = ?', ref).first<Ask>();

/** A live shop as MAS needs it here: also the private number and the secret link, to write to the founder. */
export interface Shop { id: number; slug: string; name: string; founder: string; city: string; private_whatsapp: string; more_code: string; matched: number; price: string | null; message: string | null }
export async function shopsFor(askId: number): Promise<Shop[]> {
  const { results } = await db(
    `SELECT b.id, l.slug, l.name, l.founder, l.city, b.private_whatsapp, b.more_code, (m.ask_id IS NOT NULL) AS matched, w.price, w.message
     FROM live_businesses l JOIN businesses b ON b.id = l.business_id
     LEFT JOIN ask_matches m ON m.business_id = b.id AND m.ask_id = ?1 LEFT JOIN ask_answers w ON w.business_id = b.id AND w.ask_id = ?1
     ORDER BY l.name`, askId,
  ).all<Shop>();
  return results;
}

// Words of a request that say how much or by when, not what
const notThings = new Set('under below less than upto rs rupees inr each per piece pieces pcs need needs needed want wanted required for around about by before date budget price with and the a an of in at to some any good best order buy my our i we'.split(' '));

export interface Fit { slug: string; points: number; why: string }
/** Which founders fit? It uses the same search as Explore, one word at a time. The best come first. */
export function fitting(ask: { what: string; category: string; city: string }, live: Business[]): Fit[] {
  const city = cityName(ask.city);
  const can = live.filter((b) => !b.paused && b.stage !== 'Idea' && placeOf(b, cityName(b.city), city).place !== 'far');
  const search = makeSearch(can.map(asFindable));
  const words = [...new Set(ask.what.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [])].filter((w) => w.length > 2 && !notThings.has(w)).slice(0, 8);
  const found = new Map(can.map((b) => [b.slug, { points: 0, words: [] as string[] }]));
  for (const word of words) {
    const result = search({ text: word, city });
    if (result.everything) continue; // a word that says nothing
    for (const hit of [...result.near, ...result.reach]) {
      const shop = found.get(hit.item.slug)!;
      shop.points += 3;
      shop.words.push(word);
    }
  }
  return can
    .map((b) => {
      const { points, words } = found.get(b.slug)!;
      const same = !!ask.category && b.category === ask.category;
      const { place, why } = placeOf(b, cityName(b.city), city);
      const reasons = [words.length && `Fits: ${words.join(', ')}`, same && 'Same category', why].filter(Boolean).join(' · ');
      return { slug: b.slug, points: points + (same ? 2 : 0) + (place === 'near' && (points || same) ? 2 : 0), why: reasons };
    })
    .filter((f) => f.points > 0)
    .sort((a, b) => b.points - a.points);
}

/** Opens a request (or changes it) with the founders MAS ticked. Only live shops can be added. */
export async function openAsk(a: Ask, changes: { what: string; category: string; city: string }, shops: number[]) {
  const ends = a.need_by || todayInIndia(30);
  await env.DB.batch([
    db("UPDATE asks SET status = 'open', what = ?, category = ?, city = ?, ends = ?, reason = '' WHERE id = ?", changes.what, changes.category, changes.city, a.status === 'open' ? a.ends : ends, a.id),
    db('DELETE FROM ask_matches WHERE ask_id = ?', a.id),
    ...shops.map((id) => db('INSERT OR IGNORE INTO ask_matches (ask_id, business_id) SELECT ?, business_id FROM live_businesses WHERE business_id = ?', a.id, id)),
  ]);
}
export const rejectAsk = (id: number, reason: string) => env.DB.batch([
  db("UPDATE asks SET status = 'rejected', reason = ?, ends = ? WHERE id = ?", reason, todayInIndia(), id),
  db('DELETE FROM ask_matches WHERE ask_id = ?', id),
]);
export const removeAnswer = (askId: number, businessId: number) => db('DELETE FROM ask_answers WHERE ask_id = ? AND business_id = ?', askId, businessId).run();
export const sawAnswers = (askId: number) => db('UPDATE ask_answers SET seen = 1 WHERE ask_id = ?', askId).run();
