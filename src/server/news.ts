// Who gets notifications, and sending them in small groups. PRIVATE: a public page gets nothing from here.
import { env } from 'cloudflare:workers';
import { evening, keepFor, minuteThere, morning, packed, type Message, type Wish } from '../data/news';
import { inTime } from './live';
import { keyStart, push, type Target } from './push';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

// ---------- Phones join and leave ----------

export interface Joining extends Target, Wish { ahead: number }
/** Saves a phone, or its new wish. "last_sent" stays, so nobody can get more than 2 in a week by saving again. */
export const savePhone = (p: Joining) =>
  inTime(db(
    `INSERT INTO phones (address, p256dh, auth, our_key, city, likes, ahead) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (address) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, our_key = excluded.our_key, city = excluded.city, likes = excluded.likes, ahead = excluded.ahead, bad = 0`,
    p.address, p.p256dh, p.auth, keyStart(), p.city, p.likes.length ? `|${p.likes.join('|')}|` : '', p.ahead,
  ).run());
/** The browser gave this phone a new address. City and wishes stay. */
export const movePhone = (old: string, to: Target) =>
  inTime(db('UPDATE OR REPLACE phones SET address = ?, p256dh = ?, auth = ?, our_key = ? WHERE address = ?', to.address, to.p256dh, to.auth, keyStart(), old).run());
/** Who stops is deleted, not hidden. */
export const removePhone = (address: string) => inTime(db('DELETE FROM phones WHERE address = ?', address).run());

/** How many people turned it on. Without a visit number and with the day only, so nobody can connect the two. */
export const countJoined = () => inTime(db("INSERT INTO events (kind, visit, detail, created_at) VALUES ('news', '', 'on', datetime(date('now', '+330 minutes')))").run());

// ---------- Who gets a message ----------

// The rules in the language of the database. ?1 city, ?2 category, ?3 our key, ?4 the minute of the day in UTC
const fits = "our_key = ?3 AND (?1 = '' OR city IN ('', ?1)) AND (?2 = '' OR likes = '' OR instr(likes, '|' || ?2 || '|') > 0)";
const mayGet = "sent_before < datetime('now', '-7 days')"; // it got at most one in the last 7 days
const hasDay = `(?4 + ahead + 1440) % 1440 BETWEEN ${morning * 60} AND ${evening * 60 - 1}`;
const about = (m: { city: string; category: string }) => [m.city, m.category, keyStart(), minuteThere(0)];

/** all = the city and the wishes fit · get = and they had less than 2 this week · night = of these, it is night there now. */
export async function countPhones(m: { city: string; category: string }) {
  const found = await db(`SELECT COUNT(*) AS fit, COALESCE(SUM(${mayGet}), 0) AS get, COALESCE(SUM(${mayGet} AND NOT (${hasDay})), 0) AS night FROM phones WHERE ${fits}`, ...about(m)).first<{ fit: number; get: number; night: number }>();
  return { all: found!.fit, get: found!.get, night: found!.night };
}

// ---------- Messages ----------

export interface News extends Message { id: number; status: 'sending' | 'done' | 'stopped'; created_at: string; next_at: string; reached: number; last_phone: number; sent: number; gone: number }
/** Starts a message. The same "once" a second time gives the first message again. */
export async function startNews(m: Message, once: string): Promise<number> {
  await db(`INSERT OR IGNORE INTO news (once, title, words, city, category, opens, last_phone) VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM phones))`, once, m.title, m.words, m.city, m.category, m.opens).run();
  return (await db('SELECT id FROM news WHERE once = ?', once).first<number>('id'))!;
}
export const stopNews = (id: number) => db("UPDATE news SET status = 'stopped' WHERE id = ? AND status = 'sending'", id).run();
export const readNews = async () =>
  (await db(`SELECT n.*, (SELECT COUNT(DISTINCT visit) FROM events WHERE kind = 'news' AND detail = 'opened-' || n.id) AS opened FROM news n ORDER BY id DESC LIMIT 20`).all<News & { opened: number }>()).results;

// The free plan gives us 10 milliseconds of computing and 50 outside connections at a time. Locking one message
// takes a part of a millisecond, so one group is small. The clock ( src/worker.ts ) rings every minute, and while MAS
// looks at the page News, his phone asks for the next group at once.
export const groupSize = 12;
const tries = 3; // so often we try one phone with one message. After 3 messages without an answer it is deleted

/** Sends the next small group of the oldest open message. null = nothing to do now. */
export async function sendGroup(only = 0): Promise<{ id: number; sent: number } | null> {
  if (!keyStart()) return null;
  const m = await db("SELECT * FROM news WHERE status = 'sending' AND next_at <= datetime('now') AND (?1 = 0 OR id = ?1) ORDER BY id LIMIT 1", only).first<News>();
  if (!m) return null;

  // Take the phones first, then send. If something breaks off, a phone gets nothing, but never the same message twice.
  const { results: phones } = await db(
    `UPDATE phones SET sent_before = last_sent, last_sent = datetime('now'), last_turn = ?5 WHERE id IN (
       SELECT id FROM phones WHERE id > ?6 AND id <= ?7 AND last_turn < ?5 AND ${fits} AND ${mayGet} AND ${hasDay} ORDER BY id LIMIT ?8)
     RETURNING id, address, p256dh, auth, ahead, bad`,
    ...about(m), m.id, m.reached, m.last_phone, groupSize,
  ).all<Target & { id: number; ahead: number; bad: number }>();

  const text = packed(m.id, m);
  const answers = await Promise.all(phones.map((phone) => push(text, phone, keepFor(minuteThere(phone.ahead)))));
  const ids = (which: string) => phones.filter((_, i) => answers[i] === which).map((phone) => phone.id);
  const [sent, gone, failed] = ['sent', 'gone', 'failed'].map(ids);
  // Nobody in a whole group answered? Then the problem is not the phones. We wait, and hold it against nobody.
  const outage = failed.length >= 5 && failed.length === phones.length;
  const these = 'id IN (SELECT value FROM json_each(?1))';

  const work = [db('UPDATE news SET sent = sent + ?, gone = gone + ?, reached = MAX(reached, ?) WHERE id = ?', sent.length, gone.length, Math.max(0, ...phones.map((p) => p.id)), m.id)];
  if (gone.length) work.push(db(`DELETE FROM phones WHERE ${these}`, JSON.stringify(gone)));
  if (phones.some((p) => p.bad)) work.push(db(`UPDATE phones SET bad = 0 WHERE bad > 0 AND ${these}`, JSON.stringify(sent)));
  if (failed.length) {
    // They got nothing, so it does not count for their 2 in a week
    work.push(db(`UPDATE phones SET last_sent = sent_before, sent_before = '', bad = bad + ?2, last_turn = CASE WHEN ?2 = 1 AND (bad + 1) % ${tries} = 0 THEN ?3 ELSE ?3 - 1 END WHERE ${these}`, JSON.stringify(failed), outage ? 0 : 1, m.id));
    work.push(db(`DELETE FROM phones WHERE bad >= ${tries * 3}`));
    // Another group, sent at the same moment, may have closed the message already. Then we open it again for the next try
    work.push(db("UPDATE news SET status = 'sending', reached = 0, next_at = datetime('now', '+10 minutes') WHERE id = ? AND status = 'done' AND created_at > datetime('now', '-1 day')", m.id));
  }
  await env.DB.batch(work);
  if (phones.length === groupSize && !outage) return { id: m.id, sent: sent.length };

  // We went through all phones. Does anybody still wait, because it is night there or there was no answer? Then again in 10 minutes, for one day.
  // Looking and closing is one command. With two, a group sent at the same moment could free a phone in between, and it would be missed.
  await db(
    `UPDATE news SET reached = 0, next_at = datetime('now', '+10 minutes'), status = CASE WHEN created_at > datetime('now', '-1 day')
       AND EXISTS (SELECT 1 FROM phones WHERE id <= ?5 AND last_turn < ?6 AND ${fits} AND ${mayGet}) THEN status ELSE 'done' END
     WHERE id = ?6 AND status = 'sending'`,
    ...about(m), m.last_phone, m.id,
  ).run();
  return { id: m.id, sent: sent.length };
}

export const readOne = (id: number) => db('SELECT id, status, sent, gone, next_at > datetime(\'now\') AS waits FROM news WHERE id = ?', id).first<{ id: number; status: string; sent: number; gone: number; waits: number }>();

/** MAS tries a message on his own phone first. It counts for nobody. */
export async function tryOut(m: Message, address: string) {
  const phone = await db('SELECT address, p256dh, auth FROM phones WHERE address = ? AND our_key = ?', address, keyStart()).first<Target>();
  return phone ? push(packed(0, m), phone, 600) : 'missing';
}

