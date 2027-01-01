// The bazaar ( /bazaar ): all its words and rules. The phone and the server use the same file.
// A NEW SEASON: add one block to "kinds" below. Dates and the switch are in Admin → Bazaar.
import type { reminders } from './reminders';
import { todayInIndia } from './founder';
import { textProblem } from './ask';

export interface Aisle { key: string; name: string; art: string }
export interface Kind {
  name: string;        // "Ramadan and Eid Bazaar"
  short: string;       // in the menu
  line: string;        // under the big name
  big: string;         // "Eid" in "Order before Eid"
  bigName: string;     // the label of the big day in admin and on the page
  startName: string;   // the first day of the season. "" = this season has none
  moon: boolean;       // the day can move with the moon
  greeting: string;    // on the closed page
  beforeBig: number;   // 1 = the last order day is at the latest the day before the big day
  reminder: keyof typeof reminders; // only from src/data/reminders.ts
  aisles: Aisle[];
  suggest: { opens: string; starts: string; big: string }; // only to fill the form in admin
}

const more: Aisle = { key: 'more', name: 'And more', art: 'matchbox' };

export const kinds: Record<string, Kind> = {
  ramadan: {
    name: 'Ramadan and Eid Bazaar', short: 'Bazaar',
    line: 'Iftar boxes, dates, clothes and Eid gifts from Muslim founders. Order in time, and it arrives before Eid.',
    big: 'Eid', bigName: 'Eid', startName: 'Ramadan', moon: true, greeting: 'Eid Mubarak', beforeBig: 1, reminder: 'help',
    aisles: [
      { key: 'iftar', name: 'Iftar and sehri', art: 'food' }, { key: 'dates', name: 'Dates and sweets', art: 'cake' },
      { key: 'clothes', name: 'Eid clothes', art: 'cloth' }, { key: 'gifts', name: 'Eid gifts', art: 'gift' },
      { key: 'care', name: 'Attar and beauty', art: 'soap' }, { key: 'home', name: 'For the home', art: 'plant' },
      { key: 'kids', name: 'For children', art: 'book' }, more,
    ],
    suggest: { opens: '2027-02-01', starts: '2027-02-08', big: '2027-03-10' },
  },
  adha: {
    name: 'Eid al-Adha Bazaar', short: 'Eid Bazaar',
    line: 'Clothes, sweets, gifts and things for your guests from Muslim founders. Order in time for Eid.',
    big: 'Eid', bigName: 'Eid al-Adha', startName: '', moon: true, greeting: 'Eid Mubarak', beforeBig: 1, reminder: 'brother',
    aisles: [
      { key: 'clothes', name: 'Eid clothes', art: 'cloth' }, { key: 'iftar', name: 'Food for guests', art: 'food' },
      { key: 'dates', name: 'Sweets', art: 'cake' }, { key: 'gifts', name: 'Eid gifts', art: 'gift' },
      { key: 'care', name: 'Attar and beauty', art: 'soap' }, { key: 'home', name: 'For the home', art: 'plant' }, more,
    ],
    suggest: { opens: '2027-05-03', starts: '', big: '2027-05-17' },
  },
  wedding: {
    name: 'Wedding Season Bazaar', short: 'Weddings',
    line: 'Nikah boxes, clothes, gifts and food from Muslim founders. Order in time for your day.',
    big: 'the wedding season', bigName: 'Last day of the season', startName: 'The season', moon: false, greeting: 'Barakah to every new home', beforeBig: 0, reminder: 'ownHands',
    aisles: [
      { key: 'gifts', name: 'Nikah boxes and gifts', art: 'gift' }, { key: 'clothes', name: 'Wedding clothes', art: 'cloth' },
      { key: 'iftar', name: 'Food', art: 'food' }, { key: 'dates', name: 'Dates and sweets', art: 'cake' },
      { key: 'care', name: 'Attar and beauty', art: 'soap' }, { key: 'home', name: 'For the new home', art: 'plant' },
      { key: 'help', name: 'Photos, cards and help', art: 'camera' }, more,
    ],
    suggest: { opens: '2027-11-01', starts: '2027-11-15', big: '2028-02-15' },
  },
};

export interface Round { id: number; kind: string; is_on: number; opens: string; starts: string; big_day: string; title: string; line: string }
export type Phase = 'off' | 'soon' | 'open' | 'over';
/** The bazaar opens and closes by itself. Only the switch and the dates come from MAS. */
export const phaseOf = (r: Round | null, today = todayInIndia()): Phase =>
  !r || !r.is_on || !kinds[r.kind] ? 'off' : today > r.big_day ? 'over' : today < r.opens ? 'soon' : 'open';
export const wordsOf = (r: Round) => ({ ...kinds[r.kind], name: r.title || kinds[r.kind].name, line: r.line || kinds[r.kind].line });

// ---------- Days ----------
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);
export const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(asDate(text).getTime()) && asDate(text).toISOString().startsWith(text);
export const addDays = (day: string, n: number) => new Date(asDate(day).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((asDate(to).getTime() - asDate(from).getTime()) / 86_400_000);
/** "Wed, 3 March" */
export const shortDay = (day: string) => asDate(day).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const plainDay = (day: string) => asDate(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The latest day anybody can name as "last day to order". */
export const latestDay = (r: Round) => addDays(r.big_day, -kinds[r.kind].beforeBig);
/** When MAS moves Eid ( the moon ), an older choice is never later than the new latest day. */
export const lastDayOf = (r: Round, chosen: string) => (chosen > latestDay(r) ? latestDay(r) : chosen);
/** What we propose to a founder: a week before, but never a day that is gone. */
export function suggestedDay(r: Round, today = todayInIndia()): string {
  const day = addDays(r.big_day, -7);
  const first = today > r.opens ? today : r.opens;
  return day < first ? lastDayOf(r, first) : day;
}
export function leftText(day: string, today = todayInIndia()): string {
  const n = daysBetween(today, day);
  return n < 0 ? 'Closed' : n === 0 ? 'Last day today' : n === 1 ? 'Last day tomorrow' : `${n} days left`;
}
/** The big counter: "12" + "days to Eid" */
export function countdown(r: Round, today = todayInIndia()): { n: number; words: string } | null {
  const kind = kinds[r.kind];
  if (phaseOf(r, today) === 'off' || today > r.big_day) return null;
  if (r.starts && kind.startName && today < r.starts) {
    const n = daysBetween(today, r.starts);
    return { n, words: `${n === 1 ? 'day' : 'days'} to ${kind.startName === 'The season' ? 'the season' : kind.startName}` };
  }
  const n = daysBetween(today, r.big_day);
  return { n, words: `${n === 1 ? 'day' : 'days'} to ${kind.moon ? kind.big : 'the end of the season'}` };
}

// ---------- A shop in the bazaar ----------
export const maxOffer = 80;
export const maxMemberOffer = 60;

const guesses: [string, RegExp][] = [
  ['iftar', /iftar|sehri|suhoor|tiffin|meal|biryani|haleem|snack|pickle|kitchen|food/i],
  ['dates', /date|khajur|sweet|mithai|cake|biscuit|cookie|chocolate|bak(e|ing|er)/i],
  ['clothes', /kurta|abaya|hijab|thobe|saree|suit|dress|cloth|fashion|stole|scarf|cap\b/i],
  ['care', /attar|itr|perfume|soap|mehendi|henna|beauty|skin|oil\b/i],
  ['kids', /child|kids|toy|puzzle|story ?book/i],
  ['gifts', /gift|hamper|box|tohfa|nikah|favou?r/i],
  ['home', /home|decor|wood|frame|lamp|candle|pot|prayer mat|musalla/i],
];
/** The aisle we propose, from what the shop sells. The founder can change it. */
export function guessAisle(kind: string, b: { line: string; category: string; products: { name: string }[] }): string {
  const text = [b.line, ...b.products.map((p) => p.name), b.category].join(' ');
  const has = (key: string) => kinds[kind].aisles.some((a) => a.key === key);
  return guesses.find(([key, words]) => has(key) && words.test(text))?.[0] ?? 'more';
}

export interface Joined { aisle: string; lastDay: string; offer: string; memberOffer: string }
/** Checks what a founder typed. The phone and the server use it. */
export function readJoin(r: Round, raw: Record<string, unknown>): { join?: Joined; problem?: string; field?: string } {
  const text = (name: string) => String(raw[name] ?? '').replace(/\s+/g, ' ').trim();
  const lastDay = text('last_day');
  const first = todayInIndia() > r.opens ? todayInIndia() : r.opens;
  if (!isDay(lastDay) || lastDay < first || lastDay > latestDay(r))
    return { problem: `Please choose a last order day from ${plainDay(first > latestDay(r) ? latestDay(r) : first)} to ${plainDay(latestDay(r))}.`, field: 'last_day' };
  const aisle = kinds[r.kind].aisles.some((a) => a.key === text('aisle')) ? text('aisle') : 'more';
  const offer = text('offer'), memberOffer = text('member_offer');
  for (const [field, value, most] of [['offer', offer, maxOffer], ['member_offer', memberOffer, maxMemberOffer]] as const) {
    if (value.length > most) return { problem: `Please use up to ${most} letters.`, field };
    const wrong = textProblem(value);
    if (wrong) return { problem: wrong, field };
  }
  return { join: { aisle, lastDay, offer, memberOffer } };
}

/** The extra line in a ready order message, so the founder knows it is for the big day. */
export const orderNote = (r: Round) => `Please tell me if it reaches before ${kinds[r.kind].moon ? kinds[r.kind].big : plainDay(r.big_day)}.`;
