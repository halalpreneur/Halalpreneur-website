// Reads the counts and the contacts. PRIVATE, only for admin.
import { env } from 'cloudflare:workers';

export interface Contact { member_no: number; name: string; city: string; whatsapp: string; email: string; wants_updates: number; created_at: string; same_as: number | null }
export interface Search { words: string; category: string; city: string; n: number; last: string }
/** Words that nobody could answer. searched = found nothing, asked = tapped "Find someone". */
export interface Missing { words: string; category: string; cities: string; searched: number; asked: number; last: string }
export interface WordLink { words: string; category: string; ref: string | null; name: string | null }
export interface Opened { ref: string; name: string; opens: number; orders: number; shares: number; scans: number; supports: number }

/** Everything on the Data page. days = 0 means: since the start. */
export async function readData(days: number) {
  const since = days ? `-${days} days` : '-100 years';
  const ask = (text: string) => env.DB.prepare(text).bind(since);
  const inTime = "created_at >= datetime('now', ?1)";
  // A visitor counts once, also when he opens a page ten times. "visit" is the random number of a visit.
  const searches = (which: string, most: number) =>
    ask(`SELECT detail AS words, category, city, COUNT(DISTINCT visit) AS n, MAX(created_at) AS last FROM events
         WHERE kind = 'search' AND ${inTime} AND ${which} GROUP BY detail, category, city ORDER BY n DESC, last DESC LIMIT ${most}`);
  const [steps, wishes, missing, found, businesses, live, links, shops] = await env.DB.batch([
    ask(`SELECT kind, detail, COUNT(DISTINCT visit) AS visits, COUNT(*) AS n FROM events
         WHERE kind IN ('invite-seen', 'invite-opened', 'contact') AND ${inTime} GROUP BY kind, detail
         UNION ALL SELECT 'visitors', '', COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'page' AND ${inTime}
         UNION ALL SELECT 'card', '', COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'share' AND detail = 'card' AND ${inTime}
         UNION ALL SELECT 'app', detail, COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'app' AND ${inTime} GROUP BY detail
         UNION ALL SELECT 'news', CASE WHEN detail LIKE 'opened-%' THEN 'opened' ELSE detail END, COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'news' AND ${inTime} GROUP BY 2`),
    ask(`SELECT category, city, COUNT(*) AS n FROM interests WHERE ${inTime} GROUP BY category, city ORDER BY n DESC`),
    ask(`SELECT words, category, group_concat(DISTINCT NULLIF(city, '')) AS cities, COUNT(DISTINCT s_visit) AS searched, COUNT(DISTINCT n_visit) AS asked, MAX(created_at) AS last FROM (
           SELECT detail AS words, CASE WHEN detail = '' THEN category ELSE '' END AS category, city, visit AS s_visit, NULL AS n_visit, created_at FROM events WHERE kind = 'search' AND results = 0 AND ${inTime}
           UNION ALL SELECT words, '', city, NULL, visit, created_at FROM needs WHERE ${inTime})
         WHERE words NOT IN (SELECT words FROM word_links) GROUP BY words, category ORDER BY COUNT(DISTINCT s_visit) + COUNT(DISTINCT n_visit) DESC, last DESC LIMIT 40`),
    searches('results > 0', 10),
    ask(`SELECT b.ref, b.name, COUNT(DISTINCT CASE WHEN e.kind = 'page' THEN e.visit END) AS opens, COUNT(DISTINCT CASE WHEN e.kind = 'order' THEN e.visit END) AS orders,
           COUNT(DISTINCT CASE WHEN e.kind = 'share' THEN e.visit END) AS shares, COUNT(DISTINCT CASE WHEN e.kind = 'scan' THEN e.visit END) AS scans, (SELECT COUNT(*) FROM supports s WHERE s.business_id = b.id AND s.${inTime}) AS supports
         FROM live_businesses l JOIN businesses b ON b.id = l.business_id LEFT JOIN events e ON e.business_id = b.id AND e.${inTime}
         GROUP BY b.id ORDER BY opens DESC, b.name`),
    env.DB.prepare('SELECT category, COUNT(*) AS n FROM live_businesses GROUP BY category'),
    env.DB.prepare('SELECT w.words, w.category, b.ref, b.name FROM word_links w LEFT JOIN businesses b ON b.id = w.business_id ORDER BY w.created_at DESC, w.words'),
    env.DB.prepare('SELECT business_id AS id, name, city FROM live_businesses ORDER BY name'),
  ]);
  const step = (kind: string, detail = '') => (steps.results as { kind: string; detail: string; visits: number; n: number }[]).find((s) => s.kind === kind && s.detail === detail);
  // A contact has no visit number, so there we count the lines
  const whatsapp = step('contact', 'whatsapp')?.n ?? 0;
  const email = step('contact', 'email')?.n ?? 0;
  return {
    visitors: step('visitors')?.visits ?? 0, seen: step('invite-seen')?.visits ?? 0, opened: step('invite-opened')?.visits ?? 0,
    whatsapp, email, contacts: whatsapp + email, cards: step('card')?.visits ?? 0,
    app: Object.fromEntries(['asked', 'outside', 'added', 'opened'].map((name) => [name, step('app', name)?.visits ?? 0])),
    news: { asked: step('news', 'asked')?.visits ?? 0, on: step('news', 'on')?.n ?? 0, blocked: step('news', 'blocked')?.visits ?? 0, opened: step('news', 'opened')?.visits ?? 0 },
    wishes: wishes.results as { category: string; city: string; n: number }[],
    missing: missing.results as unknown as Missing[],
    links: links.results as unknown as WordLink[],
    shops: shops.results as unknown as { id: number; name: string; city: string }[],
    found: found.results as unknown as Search[],
    businesses: businesses.results as unknown as Opened[],
    live: Object.fromEntries((live.results as { category: string; n: number }[]).map((r) => [r.category, r.n])),
  };
}

/** From now on, who searches these words finds this business, or this category. */
export async function connectWords(words: string[], to: { category: string } | { business: number }) {
  const [category, business] = 'category' in to ? [to.category, null] : ['', to.business];
  await env.DB.batch(words.map((text) =>
    env.DB.prepare('INSERT INTO word_links (words, category, business_id) VALUES (?1, ?2, ?3) ON CONFLICT (words) DO UPDATE SET category = ?2, business_id = ?3').bind(text, category, business)));
}
export const disconnectWords = (words: string) => env.DB.prepare('DELETE FROM word_links WHERE words = ?').bind(words).run();
export const isLive = async (id: number) => !!(await env.DB.prepare('SELECT 1 FROM live_businesses WHERE business_id = ?').bind(id).first());

/** The newest contacts first. "same_as" = this person joined before, with that number. */
export async function readContacts(most = 100_000): Promise<Contact[]> {
  const { results } = await env.DB.prepare(
    `SELECT member_no, name, city, whatsapp, email, wants_updates, created_at, MIN(member_no) OVER (PARTITION BY whatsapp, email) AS same_as
     FROM contacts ORDER BY member_no DESC LIMIT ?`).bind(most).all<Contact>();
  return results.map((c) => ({ ...c, same_as: c.same_as === c.member_no ? null : c.same_as }));
}
export const countContacts = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM contacts').first<number>('n')) ?? 0;
export const deleteContact = (number: number) => env.DB.prepare('DELETE FROM contacts WHERE member_no = ?').bind(number).run();
