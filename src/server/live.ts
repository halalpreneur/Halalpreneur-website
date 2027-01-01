// Reads the businesses for the PUBLIC pages. It reads only the table live_businesses,
// and that table has no place for a private answer.
// Nothing is remembered between two visits, so a page shows at once what MAS approved or removed.
import { env } from 'cloudflare:workers';
import type { Business, FullBusiness, OrderWay, Product } from '../data/businesses';
import type { Link } from '../data/search';
import { enoughOpenFounders } from '../data/opening';
import { isPaused } from '../data/founder';

const forLabel = 'slug, name, founder, line, category, city, region, sells_in, stage, why, featured, open_to_investors, supports, price_from, products, search_words, photos, founder_photo, live_since, place_no, rating_count, rating_sum, paused_until';
// A shop that is taking a break is not in any list and not in the search. Its own page stays, without order buttons.
const open = "paused_until <= date('now', '+330 minutes')"; // 330 minutes = India
const newestFirst = 'live_since DESC, business_id DESC';
type Row = Record<string, string | number | null>;

// A photo is saved as "HP-7K3F2M/<name>". The first part is the founder's own number, so we leave it out:
// the public address is /photo/<slug>/<name>-big
const photoAddress = (slug: unknown, saved: unknown) => (saved ? `/photo/${slug}/${String(saved).split('/')[1]}` : '');

const asLabel = (r: Row): Business => ({
  slug: String(r.slug), name: String(r.name), founder: String(r.founder), line: String(r.line),
  category: String(r.category), city: String(r.city), region: String(r.region), sellsIn: String(r.sells_in), stage: String(r.stage), story: String(r.why),
  featured: r.featured === 1, openToInvestors: r.open_to_investors === 1,
  supports: Number(r.supports), rated: { count: Number(r.rating_count), sum: Number(r.rating_sum) }, liveSince: String(r.live_since), placeNo: Number(r.place_no), priceFrom: Number(r.price_from), 
  products: JSON.parse(String(r.products)).map((p: Product) => ({ name: p.name, price: p.price, photo: photoAddress(r.slug, p.photo) })), searchWords: String(r.search_words),
  photo: photoAddress(r.slug, JSON.parse(String(r.photos))[0]),
  founderPhoto: photoAddress(r.slug, r.founder_photo),
  paused: isPaused(String(r.paused_until)) ? String(r.paused_until) : '',
});
const asFull = (r: Row): FullBusiness => ({
  ...asLabel(r),
  since: r.since as number | null, ratings: JSON.parse(String(r.ratings)),
  checkedOn: String(r.checked_on), ticked: JSON.parse(String(r.ticked)),
  deliversTo: String(r.delivers_to), readyIn: String(r.ready_in), payBy: String(r.pay_by), returns: String(r.returns),
  about: String(r.about), howToOrder: String(r.how_to_order), offer: String(r.offer), proof: String(r.proof),
  lookingFor: JSON.parse(String(r.looking_for)), orderBy: r.order_by as OrderWay, orderTo: String(r.order_to),
  links: JSON.parse(String(r.links)), logo: photoAddress(r.slug, r.logo),
  morePhotos: JSON.parse(String(r.photos)).slice(1).map((name: string) => photoAddress(r.slug, name)),
});

/** Waits a few seconds for the database, not for ever. */
export function inTime<T>(work: Promise<T>, seconds = 6): Promise<T> {
  const tooLong = new Promise<never>((_, stop) => setTimeout(() => stop(new Error('The database did not answer in time.')), seconds * 1000));
  return Promise.race([work, tooLong]);
}

/** null = the database does not answer. Then the page shows a kind message ( Sorry.astro ). */
async function read<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await inTime(work());
  } catch (error) {
    console.error('A public page could not read the database.', error);
    return null;
  }
}

const everyLabel = `SELECT ${forLabel} FROM live_businesses WHERE ${open} ORDER BY ${newestFirst}`;
/** All live businesses, newest first. */
export const allLive = () => read(async () => (await env.DB.prepare(everyLabel).all<Row>()).results.map(asLabel));

/** The same, and the words that MAS connected in admin. For the pages with the search bar. */
export const forSearch = () =>
  read(async () => {
    const [businesses, links] = await env.DB.batch([
      env.DB.prepare(everyLabel),
      env.DB.prepare(`SELECT w.words, w.category, COALESCE(l.slug, '') AS slug FROM word_links w LEFT JOIN live_businesses l USING (business_id)
                      WHERE w.category <> '' OR l.slug IS NOT NULL ORDER BY w.created_at DESC LIMIT 500`),
    ]);
    return { businesses: (businesses.results as Row[]).map(asLabel), links: links.results as unknown as Link[] };
  });

/** Every live business, to choose one in admin. */
export const liveNames = () => read(async () => (await env.DB.prepare('SELECT slug, name FROM live_businesses ORDER BY name').all<{ slug: string; name: string }>()).results);

/** The address and the day of every live business, for the sitemap. */
export const liveAddresses = () =>
  read(async () => (await env.DB.prepare(`SELECT slug, checked_on FROM live_businesses ORDER BY ${newestFirst}`).all<{ slug: string; checked_on: string }>()).results);

export const isSlug = (text: string) => /^[a-z0-9-]{1,120}$/.test(text);

/** One business, and 4 others like it: same category first, then same city, then the newest. */
export const oneLive = (slug: string) =>
  read(async () => {
    if (!isSlug(slug)) return { business: undefined, similar: [] };
    const [one, others] = await env.DB.batch<Row>([
      env.DB.prepare('SELECT * FROM live_businesses WHERE slug = ?').bind(slug),
      env.DB.prepare(
        `SELECT ${forLabel} FROM live_businesses, (SELECT category AS my_category, city AS my_city FROM live_businesses WHERE slug = ?1)
         WHERE slug <> ?1 AND ${open} ORDER BY (category = my_category) * 2 + (city = my_city) DESC, ${newestFirst} LIMIT 4`,
      ).bind(slug),
    ]);
    return { business: one.results[0] && asFull(one.results[0]), similar: others.results.map(asLabel) };
  });

/** The shops of the last Friday Drop, and its day. */
export const lastFridayDrop = () =>
  read(async () => {
    const { results } = await env.DB.prepare(`SELECT ${forLabel}, drop_on FROM live_businesses WHERE ${open} AND drop_on <> '' AND drop_on = (SELECT MAX(drop_on) FROM live_businesses) ORDER BY business_id`).all<Row>();
    return { day: String(results[0]?.drop_on ?? ''), shops: results.map(asLabel) };
  });

/** Some businesses by their addresses, in the same order: the saved shops of a visitor. One that is not live is left out. */
export const theseLive = (slugs: string[]) =>
  read(async () => {
    const wanted = [...new Set(slugs.filter(isSlug))].slice(0, 60); // the database takes at most 100 at once
    if (!wanted.length) return [];
    const rows = (await env.DB.prepare(`SELECT ${forLabel} FROM live_businesses WHERE slug IN (${wanted.map(() => '?').join()})`).bind(...wanted).all<Row>()).results.map(asLabel);
    return rows.sort((a, b) => wanted.indexOf(a.slug) - wanted.indexOf(b.slug));
  });

// "For investors" comes into the menu only when enough founders are open to it ( src/data/opening.ts ).
// The menu is on every page, so we remember the answer for 5 minutes. When the database is slow or away, the link stays out.
let menu = { until: 0, show: false };
export async function investorsInMenu(): Promise<boolean> {
  if (Date.now() < menu.until) return menu.show;
  let show = false;
  try {
    const open = await inTime(env.DB.prepare('SELECT COUNT(*) AS n FROM live_businesses WHERE open_to_investors = 1 AND paused_until <= date(\'now\', \'+330 minutes\')').first<number>('n'), 1);
    show = (open ?? 0) >= enoughOpenFounders;
  } catch {}
  menu = { until: __TEST__ ? 0 : Date.now() + 5 * 60_000, show };
  return show;
}

/** For the page "For founders": one business as an example and one with a story. Featured ones first, then the newest. */
export const forFounders = () =>
  read(async () => {
    const [first, told] = await env.DB.batch<Row>(['', "AND why <> ''"].map((where) => env.DB.prepare(`SELECT ${forLabel} FROM live_businesses WHERE ${open} ${where} ORDER BY featured DESC, ${newestFirst} LIMIT 1`)));
    return { example: first.results[0] && String(first.results[0].slug), story: told.results[0] && asLabel(told.results[0]) };
  });

/** The name of a photo in our storage, but only when a live business shows it now. */
export async function livePhoto(slug: string, name: string): Promise<string | undefined> {
  const row = await inTime(env.DB.prepare('SELECT photos, logo, founder_photo, products FROM live_businesses WHERE slug = ?').bind(slug).first<Row>());
  if (!row) return undefined;
  return [...JSON.parse(String(row.photos)), row.logo, row.founder_photo, ...JSON.parse(String(row.products)).map((p: Product) => p.photo)].find((saved) => saved && saved.split('/')[1] === name);
}

/** Saves one support, or takes it back. The database allows each browser only once for each business. Gives back the real count. */
export async function support(slug: string, browser: string, on: boolean): Promise<number | null> {
  const change = on
    ? 'INSERT OR IGNORE INTO supports (business_id, browser_id) SELECT business_id, ?2 FROM live_businesses WHERE slug = ?1'
    : 'DELETE FROM supports WHERE business_id = (SELECT business_id FROM live_businesses WHERE slug = ?1) AND browser_id = ?2';
  const [, , count] = await inTime(env.DB.batch<{ supports: number }>([
    env.DB.prepare(change).bind(slug, browser),
    env.DB.prepare('UPDATE live_businesses SET supports = (SELECT COUNT(*) FROM supports s WHERE s.business_id = live_businesses.business_id) WHERE slug = ?').bind(slug),
    env.DB.prepare('SELECT supports FROM live_businesses WHERE slug = ?').bind(slug),
  ]));
  return count.results[0]?.supports ?? null; // null = this business is not on the website any more
}

/** Rules for a public page that shows businesses. (The safety rules for all pages are in src/data/safety.ts.) */
export function pageRules(response: { status?: number; headers: Headers }, databaseWorks = true) {
  response.headers.set('Cache-Control', 'no-cache'); // always ask us again, so a removed business is gone at once
  if (databaseWorks) return;
  response.status = 503; // 503 = "try again later". Google then keeps our pages
  response.headers.set('Retry-After', '60');
}
