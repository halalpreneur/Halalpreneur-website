// The founder's private page ( /my/<code> ). PRIVATE: every function starts from the secret code,
// and gives only what belongs to that one business. Never the income, the private contact or MAS's notes.
import { env } from 'cloudflare:workers';
import { buyingFacts } from '../data/listing';
import { isPaused, newCode, todayInIndia, type Numbers, type TipFacts } from '../data/founder';
import { change, type Row } from './businesses';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

/** Rules for every page behind the secret link: never kept, never in Google, and no other website learns the link. */
export function secretPage(headers: Headers) {
  headers.set('Cache-Control', 'no-store');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
}

/** The numbers of one business. Only counts: nothing about who it was. */
export async function numbersOf(id: number): Promise<Numbers> {
  const week = "created_at >= datetime('now', '-7 days')";
  const [events, saves] = await env.DB.batch<Record<string, string | number>>([
    db(`SELECT kind, COUNT(DISTINCT visit) AS total, COUNT(DISTINCT CASE WHEN ${week} THEN visit END) AS week FROM events
        WHERE business_id = ? AND (kind IN ('page', 'order', 'scan') OR (kind = 'share' AND detail = '')) GROUP BY kind`, id),
    db(`SELECT COUNT(*) AS total, COUNT(CASE WHEN ${week} THEN 1 END) AS week FROM supports WHERE business_id = ?`, id),
  ]);
  const of = (kind: string) => {
    const found = events.results.find((r) => r.kind === kind);
    return { week: Number(found?.week ?? 0), total: Number(found?.total ?? 0) };
  };
  return { views: of('page'), orders: of('order'), shares: of('share'), scans: of('scan'), saves: { week: Number(saves.results[0].week), total: Number(saves.results[0].total) } };
}

export async function tipFactsOf(b: Row, views: number): Promise<TipFacts> {
  const ratings = await db("SELECT COUNT(*) FROM ratings WHERE business_id = ? AND status = 'shown' AND stars IS NOT NULL", b.id).first<number>('COUNT(*)');
  return {
    photos: b.photos.length, products: b.products.length, productsWithPhoto: b.products.filter((p) => p.photo).length,
    buyingFacts: buyingFacts.filter((f) => b[f.column]).length, about: !!b.about, founderPhoto: !!b.founder_photo,
    offer: !!b.offer, searchWords: !!b.search_words, ratings: ratings ?? 0, views, idea: b.stage === 'Idea',
  };
}

export const ratingCodeOf = (id: number) => db('SELECT code FROM rate_links WHERE business_id = ?', id).first<string>('code');

// ---------- Pause and delete. These work at once, without MAS: they only take away, and can be undone ----------

export const pause = (b: Row, until: string) => change(b, { paused_until: until });
export const resume = (b: Row) => change(b, { paused_until: '', delete_asked: '' });
/** The page takes no more orders at once. Deleting for ever stays MAS's tap, so a stolen link can't destroy anything. */
export const askDelete = (b: Row) => change(b, { delete_asked: b.delete_asked || todayInIndia(), paused_until: '9999-12-31' });
export { isPaused };

/** A new secret link. The old one stops in the same moment, because the code is looked up at every visit. */
export const changePageLink = (id: number) => db('UPDATE businesses SET more_code = ? WHERE id = ?', newCode(), id).run();

/** MAS opened the listing. From now on the founder reads "We are checking it". */
export const markSeen = (id: number) => db("UPDATE businesses SET seen_on = ? WHERE id = ? AND seen_on = ''", todayInIndia(), id).run();

/** Founders who paused or asked to be deleted, for the first page of admin. */
export const askedToDelete = async () =>
  (await db("SELECT ref, name FROM businesses WHERE delete_asked <> '' AND status NOT IN ('removed', 'rejected') ORDER BY delete_asked LIMIT 10").all<{ ref: string; name: string }>()).results;
