// The rules for notifications: how often, when, how long. Phone and server both use this file.
import { categories } from './categories';
import { readCity } from './cities';
import { clean } from './listing';

export const mostInAWeek = 2;
export const morning = 9; // from 9 in the morning ...
export const evening = 21; // ... until 9 in the evening, on the clock of that phone
export const longest = { title: 40, words: 110 }; // a locked phone shows about this much

/** The minute of the day on the clock of a phone. "ahead" = minutes before UTC, 330 in India. */
export const minuteThere = (ahead: number, now = Date.now()) => (((Math.floor(now / 60_000) + ahead) % 1440) + 1440) % 1440;
export const isDay = (minute: number) => minute >= morning * 60 && minute < evening * 60;
/** For how many seconds Google or Apple may keep a message for a phone that is off. It ends in the evening, so nothing comes at night. */
export const keepFor = (minute: number) => Math.max(0, evening * 60 - minute) * 60;

// Only these companies bring notifications to phones and browsers. We never send to another address.
const carriers = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)+push\.apple\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)+notify\.windows\.com$/];
export function isCarrier(address: unknown): address is string {
  if (typeof address !== 'string' || address.length > 1000) return false;
  try {
    const url = new URL(address);
    if (__TEST__ && url.hostname === 'localhost') return true; // our tests have a pretend carrier
    return url.protocol === 'https:' && !url.port && !url.username && carriers.some((name) => name.test(url.hostname));
  } catch {
    return false;
  }
}

export interface Wish { city: string; likes: string[] }
/** What a person chose. All categories ticked is the same as none: everything. */
export function readWish(sent: Record<string, unknown>): Wish {
  const asked = Array.isArray(sent.likes) ? sent.likes : [];
  const likes = categories.map((c) => c.name).filter((name) => asked.includes(name));
  return { city: readCity(sent.city), likes: likes.length === categories.length ? [] : likes };
}

export interface Message { title: string; words: string; city: string; category: string; opens: string }
/** Reads what MAS wrote. "problem" = what he must change first. */
export function readMessage(get: (name: string) => unknown): { message?: Message; problem?: string } {
  const title = clean(get('title'));
  const words = clean(get('words'));
  const opens = clean(get('opens'));
  const city = readCity(get('city'));
  if (!title || !words) return { problem: 'empty' };
  if (title.length > longest.title || words.length > longest.words) return { problem: 'long' };
  if (clean(get('city')) && !city) return { problem: 'city' };
  if (!isOurPage(opens)) return { problem: 'page' };
  const category = categories.find((c) => c.name === get('category'))?.name ?? '';
  return { message: { title, words, city, category, opens: opens === 'fits' ? shopsThatFit(city, category) : opens } };
}
/** A message may open only our own public pages. */
export const isOurPage = (page: string) => page === 'fits' || /^\/(friday|explore|list|bazaar)?$/.test(page) || /^\/b\/[a-z0-9-]{1,120}$/.test(page);
function shopsThatFit(city: string, category: string) {
  const search = new URLSearchParams({ ...(category && { category }), ...(city && { city }) });
  return `/explore${search.size ? `?${search}` : ''}`;
}
/** What the locked message holds. The helper on the phone ( src/app/service-worker.js ) shows it. */
export const packed = (id: number, m: Pick<Message, 'title' | 'words' | 'opens'>) =>
  JSON.stringify({ id, title: m.title, body: m.words, url: `${m.opens}${m.opens.includes('?') ? '&' : '?'}news=${id}` });
