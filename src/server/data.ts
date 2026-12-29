// Reads the counts and the contacts. PRIVATE, only for admin.
import { env } from 'cloudflare:workers';

export interface Contact { member_no: number; name: string; city: string; whatsapp: string; email: string; wants_updates: number; created_at: string; same_as: number | null }
export interface Search { words: string; category: string; city: string; n: number; last: string }
export interface Opened { ref: string; name: string; opens: number; orders: number; shares: number; supports: number }

/** Everything on the Data page. days = 0 means: since the start. */
export async function readData(days: number) {
  const since = days ? `-${days} days` : '-100 years';
  const ask = (text: string) => env.DB.prepare(text).bind(since);
  const inTime = "created_at >= datetime('now', ?1)";
  // A visitor counts once, also when he opens a page ten times. "visit" is the random number of a visit.
  const searches = (which: string, most: number) =>
    ask(`SELECT detail AS words, category, city, COUNT(DISTINCT visit) AS n, MAX(created_at) AS last FROM events
         WHERE kind = 'search' AND ${inTime} AND ${which} GROUP BY detail, category, city ORDER BY n DESC, last DESC LIMIT ${most}`);
  const [steps, wishes, nothing, found, businesses, live] = await env.DB.batch([
    ask(`SELECT kind, detail, COUNT(DISTINCT visit) AS visits, COUNT(*) AS n FROM events
         WHERE kind IN ('invite-seen', 'invite-opened', 'contact') AND ${inTime} GROUP BY kind, detail
         UNION ALL SELECT 'visitors', '', COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'page' AND ${inTime}
         UNION ALL SELECT 'card', '', COUNT(DISTINCT visit), COUNT(*) FROM events WHERE kind = 'share' AND detail = 'card' AND ${inTime}`),
    ask(`SELECT category, city, COUNT(*) AS n FROM interests WHERE ${inTime} GROUP BY category, city ORDER BY n DESC`),
    searches('results = 0', 30),
    searches('results > 0', 10),
    ask(`SELECT b.ref, b.name, COUNT(DISTINCT CASE WHEN e.kind = 'page' THEN e.visit END) AS opens, COUNT(DISTINCT CASE WHEN e.kind = 'order' THEN e.visit END) AS orders,
           COUNT(DISTINCT CASE WHEN e.kind = 'share' THEN e.visit END) AS shares, (SELECT COUNT(*) FROM supports s WHERE s.business_id = b.id AND s.${inTime}) AS supports
         FROM live_businesses l JOIN businesses b ON b.id = l.business_id LEFT JOIN events e ON e.business_id = b.id AND e.${inTime}
         GROUP BY b.id ORDER BY opens DESC, b.name`),
    env.DB.prepare('SELECT category, COUNT(*) AS n FROM live_businesses GROUP BY category'),
  ]);
  const step = (kind: string, detail = '') => (steps.results as { kind: string; detail: string; visits: number; n: number }[]).find((s) => s.kind === kind && s.detail === detail);
  // A contact has no visit number, so there we count the lines
  const whatsapp = step('contact', 'whatsapp')?.n ?? 0;
  const email = step('contact', 'email')?.n ?? 0;
  return {
    visitors: step('visitors')?.visits ?? 0, seen: step('invite-seen')?.visits ?? 0, opened: step('invite-opened')?.visits ?? 0,
    whatsapp, email, contacts: whatsapp + email, cards: step('card')?.visits ?? 0,
    wishes: wishes.results as { category: string; city: string; n: number }[],
    nothing: nothing.results as unknown as Search[],
    found: found.results as unknown as Search[],
    businesses: businesses.results as unknown as Opened[],
    live: Object.fromEntries((live.results as { category: string; n: number }[]).map((r) => [r.category, r.n])),
  };
}

/** The newest contacts first. "same_as" = this person joined before, with that number. */
export async function readContacts(most = 100_000): Promise<Contact[]> {
  const { results } = await env.DB.prepare(
    `SELECT member_no, name, city, whatsapp, email, wants_updates, created_at, MIN(member_no) OVER (PARTITION BY whatsapp, email) AS same_as
     FROM contacts ORDER BY member_no DESC LIMIT ?`).bind(most).all<Contact>();
  return results.map((c) => ({ ...c, same_as: c.same_as === c.member_no ? null : c.same_as }));
}
export const countContacts = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM contacts').first<number>('n')) ?? 0;
export const deleteContact = (number: number) => env.DB.prepare('DELETE FROM contacts WHERE member_no = ?').bind(number).run();
