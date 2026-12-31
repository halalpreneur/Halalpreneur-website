// The search brain. The phone and the server use the same file.
// It turns "resin based gifts" + "Indore" into: which businesses, in which order, and why each one is shown.
//   1. read()    cleans the words: forgets "need", "chahiye", "best", repairs spelling, finds a city inside the words
//   2. search()  compares them with every business and makes 3 groups: near, reach, close
import { sortPrice, type Business } from './businesses';
import { categories, categoryOf } from './categories';
import { bigCities, cityName, isAbroad, isTown, otherNames } from './india';
import { score } from './rating';
import { mistakes, sound } from './spelling';
import { extras, fillers, forWhom, meanings } from './words';

/** What the search knows about one business. All of it is public. */
export interface Findable { slug: string; city: string; sellsIn: string; category: string; stage: string; text: string; day: string; price: number | null; score: number }
/** MAS connected these words with a business or a category, in admin. */
export interface Link { words: string; slug: string; category: string }
export type Group = 'near' | 'reach' | 'close' | 'rest';
export interface Found { item: Findable; group: Group; why: string }

export const asFindable = (b: Business): Findable => ({
  slug: b.slug, city: b.city, sellsIn: b.sellsIn, category: b.category, stage: b.stage,
  text: [b.name, b.founder, b.line, ...b.products.map((p) => p.name), b.searchWords].join(' | '),
  day: b.liveSince, price: sortPrice(b), score: Math.round(score(b.rated) * 1000) / 1000,
});

/** "Sort by". Best match has no line here: it is the order that the search makes. */
export const sorts = { rating: 'Highest rated', newest: 'Newest', price: 'Lowest price' };
export type Sort = keyof typeof sorts;
export const isSort = (text: string | null): text is Sort => !!text && Object.hasOwn(sorts, text);
const before: Record<Sort, (a: Findable, b: Findable) => number> = {
  rating: (a, b) => b.score - a.score,
  newest: (a, b) => b.day.localeCompare(a.day),
  price: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0, // no price in rupees: at the end
};
/** Two that are equal stay in the order they had, so the better match comes first. */
export const sorted = (found: Found[], by: Sort | '') => (by ? [...found].sort((a, b) => before[by](a.item, b.item)) : found);

// ---------- Words ----------

const simple = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').normalize('NFC');
const split = (text: string) => simple(text).match(/[\p{L}\p{M}]+|\d+/gu) ?? [];

/** "cakes" and "cake", "boxes" and "box" are the same. */
const stem = (w: string) =>
  w.length < 4 || w.endsWith('ss') ? w : w.replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^s])s$/, '$1');

// The word lists of words.ts, ready to look things up
interface Meaning { category: string; whole: boolean } // whole = a word for the whole category, like "gift"
const list: Meaning[] = [];
const meaningOf = new Map<string, number[]>(); // word -> numbers in the list above
const written = new Map<string, string>(); // short form -> how it is written, to show it to people
function learn(words: string, category: string, whole: boolean) {
  const n = list.push({ category, whole }) - 1;
  for (const word of split(words)) {
    const key = stem(word);
    meaningOf.set(key, [...(meaningOf.get(key) ?? []), n]);
    if (!written.has(key)) written.set(key, word);
  }
}
for (const [category, { all, same }] of Object.entries(meanings)) {
  learn(all, category, true);
  for (const line of same) learn(line, category, false);
}
for (const line of forWhom) for (const whole of [false, true]) learn(line, 'Gifts and home', whole); // "for wife" alone = every gift
const optional = new Set([...forWhom.flatMap(split), ...split(extras)].map(stem));
const forgotten = new Set(split(fillers));
for (const word of optional) if (!written.has(word)) written.set(word, word);

// ---------- 1. Reading what people typed ----------

interface Word {
  typed: string;
  shown: string; // with the spelling repaired
  means: Set<string>; // the word itself, or the words it can stand for when it is not spelled right
  optional: boolean;
}
export interface Query { words: Word[]; city: string; online: boolean; rest: string; repaired: string }

const bigNames = [...bigCities, ...otherNames.filter(([, name]) => bigCities.includes(name)).map(([name]) => name)].map((name) => split(name).join(' '));
/** Finds a city inside the words: "biryani hyderabad", "cake in kota", "kota mein cake". */
function takeCity(words: string[]): [string[], string] {
  for (let i = 0; i < words.length; i++)
    for (const many of [2, 1]) {
      const part = words.slice(i, i + many);
      const name = part.join(' ');
      if (part.length < many) continue;
      const before = /^(in|at|near)$/.test(words[i - 1] ?? '');
      const after = /^(mein|me|main|mai)$/.test(words[i + many] ?? '');
      if (bigNames.includes(name) || ((before || after) && isTown(cityName(name)))) {
        const rest = [...words.slice(0, before ? i - 1 : i), ...words.slice(i + many + (after ? 1 : 0))];
        return [rest, cityName(name)];
      }
    }
  return [words, ''];
}

/** Finds what a word stands for. "known" = every word that our lists and the businesses use. */
function understand(typed: string, isLast: boolean, known: Map<string, string>): Set<string> {
  const word = stem(typed);
  if (known.has(word)) return new Set([word]);
  const mine = sound(word);
  if (word.length > 3) {
    const same = [...known].filter(([, how]) => how === mine).map(([w]) => w);
    if (same.length) return new Set(same);
  }
  // Still typing: "choc" already finds chocolate
  if (isLast && word.length > 2) {
    const starts = [...known.keys()].filter((w) => w.startsWith(word));
    if (starts.length) return new Set(starts);
  }
  const most = mine.length > 6 ? 2 : mine.length > 3 ? 1 : 0;
  let best = most + 1;
  let found: string[] = [];
  if (most) for (const [w, how] of known) {
    if (how[0] !== mine[0] || how.length < 4) continue;
    const wrong = mistakes(mine, how, most);
    if (wrong < best) [best, found] = [wrong, [w]];
    else if (wrong === best && wrong <= most) found.push(w);
  }
  return new Set(found);
}

export function read(text: string, known: Map<string, string>): Query {
  let [words, city] = takeCity(split(text));
  const rest = words.join(' ');
  const online = words.includes('online');
  words = words.filter((w) => w !== 'online' && w.length > (/[a-z]/.test(w) ? 1 : 0));

  // "t shirt" and "tshirt", "skin care" and "skincare", "giftbox" and "gift box" are the same
  const joined: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const both = words[i] + (words[i + 1] ?? '');
    if (words[i + 1] && known.has(stem(both)) && !forgotten.has(words[i + 1])) { joined.push(both); i++; }
    else joined.push(words[i]);
  }
  const all = joined.filter((w) => !forgotten.has(w)).flatMap((w) => {
    if (known.has(stem(w)) || w.length < 6) return [w];
    for (let i = 3; i <= w.length - 3; i++) if (known.has(w.slice(0, i)) && known.has(stem(w.slice(i)))) return [w.slice(0, i), w.slice(i)];
    return [w];
  });

  const result = all.map((typed, i): Word => {
    const means = understand(typed, i === all.length - 1, known);
    // Did we repair the spelling? "choc" for chocolate is not a mistake, so that stays.
    const first = [...means][0];
    const good = !first || [...means].some((m) => m.startsWith(stem(typed)));
    return { typed, shown: good ? typed : written.get(first) ?? first, means, optional: means.size ? [...means].every((w) => optional.has(w)) : /^\d+$/.test(typed) };
  });
  // Only "for wife" or "box"? Then these words are what counts.
  if (result.length && result.every((w) => w.optional)) for (const w of result) w.optional = /^\d+$/.test(w.typed);

  const shown = result.map((w) => w.shown).join(' ');
  return { words: result, city, online, rest, repaired: result.some((w) => w.shown !== w.typed) ? shown : '' };
}

// ---------- 2. Searching ----------

interface Ready { item: Findable; has: Set<string>; meanings: Set<number>; city: string }
/** Prepares the businesses once. After that every search is fast. */
export function makeSearch(items: Findable[], links: Link[] = []) {
  const ready = items.map((item): Ready => {
    const parts = split(item.text);
    // "gift box" in a text also counts as "giftbox"
    const has = new Set([...parts, ...parts.slice(1).map((w, i) => parts[i] + w)].map(stem));
    for (const w of has) if (!written.has(w)) written.set(w, w);
    return { item, has, meanings: new Set([...has].flatMap((w) => meaningOf.get(w) ?? [])), city: cityName(item.city) };
  });
  const known = new Map<string, string>();
  const add = (w: string) => !known.has(w) && known.set(w, sound(w));
  for (const { item } of ready) split(item.text).forEach((w) => w.length > 2 && !forgotten.has(w) && add(stem(w)));
  for (const w of [...meaningOf.keys(), ...optional]) add(w);
  for (const link of links) split(link.words).forEach((w) => add(stem(w)));

  const connected = links.map((link) => {
    const words = read(link.words, known).words;
    return { ...link, needs: words.filter((w) => !w.optional || words.every((x) => x.optional)).map((w) => stem(w.typed)) };
  }).filter((link) => link.needs.length);

  return ({ text = '', city = '', category = '' }: { text?: string; city?: string; category?: string }) => {
    const query = read(text, known);
    const town = query.city || (city.trim() && cityName(city));
    const must = query.words.filter((w) => !w.optional);
    const told = new Set(query.words.flatMap((w) => [stem(w.typed), ...w.means]));
    const hits = connected.filter((link) => link.needs.every((w) => told.has(w)));
    const ideas = must.map((w) => new Set([...w.means].flatMap((m) => meaningOf.get(m) ?? [])));
    const wanted = new Set(ideas.flatMap((set) => [...set].map((n) => list[n].category)));
    const everything = !must.length && !category;

    /** 3 = the same word, 2 = another word for it, 1 = its whole category, 0 = no */
    const fits = (word: Word, idea: Set<number>, b: Ready) => {
      if ([...word.means].some((w) => b.has.has(w))) return 3;
      const same = [...idea].filter((n) => !list[n].whole);
      if (same.some((n) => b.meanings.has(n))) return 2;
      return [...idea].some((n) => list[n].whole && list[n].category === b.item.category) ? 1 : 0;
    };

    const found: (Found & { points: number })[] = [];
    for (const b of ready) {
      const { place, why } = placeOf(b.item, b.city, town);
      const marks = must.map((word, i) => fits(word, ideas[i], b));
      const connectedHere = hits.some((link) => link.slug === b.item.slug || (link.category && link.category === b.item.category));
      const isIt = everything || connectedHere || (category ? b.item.category === category : marks.every(Boolean));
      const extra = query.words.filter((w) => w.optional && [...w.means].some((m) => b.has.has(m))).length;
      let points = marks.reduce((sum, n) => sum + n, 0) + extra + (connectedHere ? 3 : 0) - (b.item.stage === 'Idea' ? 5 : 0);
      if (query.online && b.item.sellsIn === 'online') points += 4;

      if (isIt && place !== 'far') found.push({ item: b.item, group: place, why, points });
      else if (isIt) found.push({ item: b.item, group: everything ? 'rest' : 'close', why, points: 50 + points });
      else {
        // Close matches: a part of the words fits, or it is the same kind of business
        const part = marks.findIndex((n) => n > 0);
        const kind = wanted.has(b.item.category);
        if ((part < 0 && !kind) || place === 'far') { found.push({ item: b.item, group: 'rest', why, points: { near: 1, reach: 0, far: -1 }[place] }); continue; }
        const what = part < 0 ? categoryOf(b.item.category).short : must[part].shown;
        found.push({ item: b.item, group: 'close', why: `${what[0].toUpperCase()}${what.slice(1)}, ${why[0].toLowerCase()}${why.slice(1)}`, points: (part < 0 ? 0 : 100) + points });
      }
    }
    const order: Group[] = ['near', 'reach', 'close', 'rest'];
    // Same points? Then the order stays as it was: the newest first.
    found.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || b.points - a.points);
    const only = (group: Group) => found.filter((f) => f.group === group);
    return {
      near: only('near'), reach: only('reach'), close: only('close'), rest: only('rest'),
      city: town, cityFromWords: query.city, words: query.city ? query.rest : text.trim(), repaired: query.repaired, everything,
      /** the category we would put this search in, for MAS */
      guess: category || [...wanted][0] || '',
    };
  };
}

/** Can this person buy here? And the words that we print on the label. */
export function placeOf(b: Pick<Findable, 'sellsIn' | 'category'>, home: string, town: string): { place: 'near' | 'reach' | 'far'; why: string } {
  const sends = !['Services', 'Travel', 'Education', 'Tech and apps', 'Media and content', 'Social impact', 'Health and fitness'].includes(b.category);
  if (town && town === home) return { place: 'near', why: `In ${town}` };
  if (b.sellsIn === 'online') return { place: 'reach', why: 'Works online' };
  const outside = town && isAbroad(town);
  if (b.sellsIn === 'across India' && !outside) return { place: 'reach', why: sends ? `Delivers ${town ? `to ${town}` : 'across India'}` : town ? `Open to people from ${town}` : 'Across India' };
  if (b.sellsIn === 'outside India') return { place: !town || outside ? 'reach' : 'far', why: 'Sells outside India' };
  if (b.sellsIn === 'across India') return { place: 'far', why: 'Only inside India' };
  return { place: town ? 'far' : 'reach', why: `Only in ${home}` };
}

/** Which category do these words belong to? Empty = we do not know. */
export const guessCategory = (() => {
  let ask: ReturnType<typeof makeSearch> | undefined;
  return (text: string) => {
    const guess = (ask ??= makeSearch([]))({ text }).guess;
    return categories.some((c) => c.name === guess) ? guess : '';
  };
})();
