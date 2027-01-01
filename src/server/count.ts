// Saves the counts and the contacts. This file only WRITES. Reading them is only for admin: src/server/data.ts
import { env } from 'cloudflare:workers';
import type { checkMember } from '../data/member';
import { inTime } from './live';

export const isVisit = (text: unknown): text is string => typeof text === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(text);

export interface Event { kind: string; visit: string; slug?: string; detail?: string; results?: number | null; category?: string; city?: string; reel?: string }

/** Saves one count. With a "slug" it counts for that business, but only when the business is live. */
export function saveEvent({ kind, visit, slug = '', detail = '', results = null, category = '', city = '', reel = '' }: Event) {
  const columns = 'INSERT INTO events (kind, visit, detail, results, category, city, reel, business_id)';
  const values = [kind, visit, detail, results, category, city, reel];
  const work = slug
    ? env.DB.prepare(`${columns} SELECT ?, ?, ?, ?, ?, ?, ?, business_id FROM live_businesses WHERE slug = ?`).bind(...values, slug)
    : env.DB.prepare(`${columns} VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`).bind(...values);
  return inTime(work.run());
}

/** "What are you looking for?": a tap saves it, a second tap takes it back. */
export const saveInterest = (visit: string, category: string, city: string) =>
  inTime(env.DB.prepare('INSERT INTO interests (visit, category, city) VALUES (?, ?, ?) ON CONFLICT (visit, category) DO UPDATE SET city = excluded.city').bind(visit, category, city).run());
export const removeInterest = (visit: string, category: string) =>
  inTime(env.DB.prepare('DELETE FROM interests WHERE visit = ? AND category = ?').bind(visit, category).run());
/** The city often comes after the first tap. Then it goes to everything this visit tapped. */
export const setInterestCity = (visit: string, city: string) =>
  inTime(env.DB.prepare('UPDATE interests SET city = ? WHERE visit = ?').bind(city, visit).run());

/** "Tell us what you need". The same words twice in one visit count once. */
export const saveNeed = (visit: string, words: string, city: string, category: string) =>
  inTime(env.DB.prepare('INSERT INTO needs (visit, words, city, category) VALUES (?, ?, ?, ?) ON CONFLICT (visit, words) DO UPDATE SET city = excluded.city').bind(visit, words, city, category).run());

/** Saves a contact and gives back the member number. There is no visit number here, and only the day in India. */
export async function saveMember(person: NonNullable<ReturnType<typeof checkMember>['person']>): Promise<number> {
  const today = "datetime(date('now', '+330 minutes'))"; // India is 330 minutes ahead
  const [saved] = await inTime(env.DB.batch<{ member_no: number }>([
    env.DB.prepare(`INSERT INTO contacts (name, city, whatsapp, email, wants_updates, agreed_at, created_at) VALUES (?, ?, ?, ?, ?, ${today}, ${today}) RETURNING member_no`)
      .bind(person.name, person.city, person.by === 'whatsapp' ? person.contact : '', person.by === 'email' ? person.contact : '', person.updates ? 1 : 0),
    env.DB.prepare(`INSERT INTO events (kind, visit, detail, created_at) VALUES ('contact', '', ?, ${today})`).bind(person.by),
  ]));
  return saved.results[0].member_no;
}
