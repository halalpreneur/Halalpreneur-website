// What a customer can do: tap order, open the founder's rating link, rate once.
// This file only WRITES ratings. Reading and approving them is only for admin: src/server/ratings-admin.ts
import { env } from 'cloudflare:workers';
import { waitHours } from '../data/rating';
import { inTime } from './live';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

/** This browser tapped the order button. Only now it may rate, and only after some hours. An idea has nothing to rate yet. */
export async function saveOrder(slug: string, ticket: string): Promise<void> {
  await inTime(db(`INSERT OR IGNORE INTO ratings (business_id, ticket, came_by) SELECT business_id, ?2, 'order' FROM live_businesses WHERE slug = ?1 AND stage <> 'Idea'`, slug, ticket).run());
}

/** Which live business belongs to this rating link? */
export const businessOfLink = (code: string) =>
  inTime(db('SELECT l.slug, l.name, l.founder FROM rate_links r JOIN live_businesses l USING (business_id) WHERE r.code = ?', code).first<{ slug: string; name: string; founder: string }>());

type Answer = 'saved' | 'again' | 'early' | 'no-order' | 'gone';

/** Saves the stars. "by" = the founder's link (code), or the business where this browser tapped order (slug). */
export async function saveRating(by: { code: string } | { slug: string }, ticket: string, stars: number, words: string): Promise<Answer> {
  const business = await inTime('code' in by
    ? db('SELECT business_id FROM rate_links JOIN live_businesses USING (business_id) WHERE code = ?', by.code).first<number>('business_id')
    : db('SELECT business_id FROM live_businesses WHERE slug = ?', by.slug).first<number>('business_id'));
  if (!business) return 'gone';

  // The database itself makes sure that a second rating changes nothing, also when two arrive in the same moment
  const { meta } = await inTime('code' in by
    ? db(`INSERT INTO ratings (business_id, ticket, came_by, stars, words, rated_at) VALUES (?, ?, 'link', ?, ?, CURRENT_TIMESTAMP)
          ON CONFLICT (business_id, ticket) DO UPDATE SET came_by = 'link', stars = excluded.stars, words = excluded.words, rated_at = excluded.rated_at WHERE ratings.stars IS NULL`, business, ticket, stars, words).run()
    : db(`UPDATE ratings SET stars = ?3, words = ?4, rated_at = CURRENT_TIMESTAMP
          WHERE business_id = ?1 AND ticket = ?2 AND stars IS NULL AND started_at <= datetime('now', '-${waitHours} hours')`, business, ticket, stars, words).run());
  if (meta.changes) return 'saved';

  const old = await inTime(db('SELECT stars FROM ratings WHERE business_id = ? AND ticket = ?', business, ticket).first<{ stars: number | null }>());
  return !old ? 'no-order' : old.stars ? 'again' : 'early';
}
