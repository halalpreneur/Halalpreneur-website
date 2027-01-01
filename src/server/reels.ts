// Short links for reels. Admin makes them and reads the counts; /r/<code> only asks for the page.
import { env } from 'cloudflare:workers';
import { inTime } from './live';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);
export const isReel = (text: string) => /^[a-z0-9-]{2,20}$/.test(text);

export const reelTarget = async (code: string) => (isReel(code) ? inTime(db('SELECT target FROM reels WHERE code = ?', code).first<string>('target'), 3) : null);

export interface Reel { code: string; name: string; target: string; created_at: string; visits: number; orders: number; asks: number }
/** "days" = 0 means since the start. One visit counts once. */
export async function readReels(days: number): Promise<Reel[]> {
  const since = days ? `-${days} days` : '-100 years';
  const of = (kind: string) => `(SELECT COUNT(DISTINCT visit) FROM events e WHERE e.reel = r.code AND e.kind = '${kind}' AND e.created_at >= datetime('now', ?1))`;
  return (await db(`SELECT r.*, ${of('page')} AS visits, ${of('order')} AS orders, ${of('ask')} AS asks FROM reels r ORDER BY r.created_at DESC, r.code LIMIT 100`, since).all<Reel>()).results;
}
/** False = this short name is taken. */
export const addReel = async (code: string, name: string, target: string) =>
  (await db('INSERT OR IGNORE INTO reels (code, name, target) VALUES (?, ?, ?)', code, name, target).run()).meta.changes > 0;
export const deleteReel = (code: string) => env.DB.batch([db('DELETE FROM reels WHERE code = ?', code), db("UPDATE events SET reel = '' WHERE reel = ?", code)]);
