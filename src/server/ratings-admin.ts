// Reads ratings, shows them, hides them. PRIVATE, only for admin.
import { env } from 'cloudflare:workers';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

export interface Check {
  id: number; stars: number; words: string; status: 'waiting' | 'shown' | 'hidden'; rated_at: string;
  business: string; ref: string;
  came_by: 'order' | 'link';
  hours: number; // between the order tap and the rating. 0 = this browser never tapped order
  same_day: number; // how many ratings this business got within one day before or after this one
}

/** 1. What waits for MAS. 2. The last ones he decided. */
export async function readRatings() {
  const list = (which: string, order: string) =>
    db(`SELECT r.id, r.stars, r.words, r.status, r.rated_at, r.came_by, b.name AS business, b.ref,
          CAST((julianday(r.rated_at) - julianday(r.started_at)) * 24 AS INTEGER) AS hours,
          (SELECT COUNT(*) FROM ratings x WHERE x.business_id = r.business_id AND x.stars IS NOT NULL AND abs(julianday(x.rated_at) - julianday(r.rated_at)) <= 1) AS same_day
        FROM ratings r JOIN businesses b ON b.id = r.business_id WHERE r.stars IS NOT NULL AND ${which} ORDER BY ${order} LIMIT 50`);
  const [waiting, decided] = await env.DB.batch([list("r.status = 'waiting'", 'r.rated_at, r.id'), list("r.status <> 'waiting'", 'r.rated_at DESC, r.id DESC')]);
  return { waiting: waiting.results as unknown as Check[], decided: decided.results as unknown as Check[] };
}
export const countWaitingRatings = async () =>
  (await db("SELECT COUNT(*) AS n FROM ratings WHERE stars IS NOT NULL AND status = 'waiting'").first<number>('n')) ?? 0;

/** Copies the approved ratings of one business to its public line. The only place that does this. */
export const ratingsToLive = (businessId: number) => {
  const shown = "FROM ratings WHERE business_id = ?1 AND status = 'shown' AND stars IS NOT NULL";
  return db(`UPDATE live_businesses SET
      rating_count = (SELECT COUNT(*) ${shown}),
      rating_sum = (SELECT COALESCE(SUM(stars), 0) ${shown}),
      ratings = (SELECT json_group_array(json_object('stars', stars, 'words', words, 'month', substr(rated_at, 1, 7)))
                 FROM (SELECT stars, words, rated_at ${shown} AND words <> '' ORDER BY rated_at DESC, id DESC LIMIT 10))
    WHERE business_id = ?1`, businessId);
};

/** Shows or hides one rating. "onlyStars" takes the words away for ever. */
export async function decide(id: number, status: 'shown' | 'hidden', onlyStars = false) {
  const business = await db('SELECT business_id FROM ratings WHERE id = ? AND stars IS NOT NULL', id).first<number>('business_id');
  if (!business) return;
  await env.DB.batch([
    db(`UPDATE ratings SET status = ?${onlyStars ? ", words = ''" : ''} WHERE id = ?`, status, id),
    ratingsToLive(business),
  ]);
}

// ---------- The rating link of a founder ----------

const newCode = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12);
export const rateCode = (businessId: number) => db('SELECT code FROM rate_links WHERE business_id = ?', businessId).first<string>('code');
/** Every founder gets a link at the first approval. It stays the same later. */
export const makeRateLink = (businessId: number) => db('INSERT OR IGNORE INTO rate_links (business_id, code) VALUES (?, ?)', businessId, newCode()).run();
/** For a link that was misused. The old link stops at once. */
export const changeRateLink = (businessId: number) =>
  db('INSERT INTO rate_links (business_id, code) VALUES (?, ?) ON CONFLICT (business_id) DO UPDATE SET code = excluded.code', businessId, newCode()).run();
