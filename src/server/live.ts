// Reads the businesses for the PUBLIC pages. It reads only the table live_businesses,
// and that table has no place for a private answer.
// Nothing is remembered between two visits, so a page shows at once what MAS approved or removed.
import { env } from 'cloudflare:workers';
import type { Business, FullBusiness, OrderWay, Product } from '../data/businesses';
import type { Link } from '../data/search';

const forLabel = 'slug, name, founder, line, category, city, region, sells_in, stage, why, featured, open_to_investors, supports, price_from, products, search_words, photos, founder_photo, live_since, place_no, rating_count, rating_sum';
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

const everyLabel = `SELECT ${forLabel} FROM live_businesses ORDER BY ${newestFirst}`;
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

/** The address and the day of every live business, for the sitemap. */
export const liveAddresses = () =>
  read(async () => (await env.DB.prepare(`SELECT slug, checked_on FROM live_businesses ORDER BY ${newestFirst}`).all<{ slug: string; checked_on: string }>()).results);

export const isSlug = (text: string) => /^[a-z0-9-]{1,120}$/.test(text);

/** One business, and 3 others like it: same category first, then same city, then the newest. */
export const oneLive = (slug: string) =>
  read(async () => {
    if (!isSlug(slug)) return { business: undefined, similar: [] };
    const [one, others] = await env.DB.batch<Row>([
      env.DB.prepare('SELECT * FROM live_businesses WHERE slug = ?').bind(slug),
      env.DB.prepare(
        `SELECT ${forLabel} FROM live_businesses, (SELECT category AS my_category, city AS my_city FROM live_businesses WHERE slug = ?1)
         WHERE slug <> ?1 ORDER BY (category = my_category) * 2 + (city = my_city) DESC, ${newestFirst} LIMIT 3`,
      ).bind(slug),
    ]);
    return { business: one.results[0] && asFull(one.results[0]), similar: others.results.map(asLabel) };
  });

/** One business as an example for founders: a featured one, or the newest. */
export const exampleSlug = () =>
  read(() => env.DB.prepare(`SELECT slug FROM live_businesses ORDER BY featured DESC, ${newestFirst} LIMIT 1`).first<string>('slug'));

/** The name of a photo in our storage, but only when a live business shows it now. */
export async function livePhoto(slug: string, name: string): Promise<string | undefined> {
  const row = await inTime(env.DB.prepare('SELECT photos, logo, founder_photo, products FROM live_businesses WHERE slug = ?').bind(slug).first<Row>());
  if (!row) return undefined;
  return [...JSON.parse(String(row.photos)), row.logo, row.founder_photo, ...JSON.parse(String(row.products)).map((p: Product) => p.photo)].find((saved) => saved && saved.split('/')[1] === name);
}

/** Saves one support. The database allows each browser only once for each business. Gives back the real count. */
export async function support(slug: string, browser: string): Promise<number | null> {
  const [, , count] = await inTime(env.DB.batch<{ supports: number }>([
    env.DB.prepare('INSERT OR IGNORE INTO supports (business_id, browser_id) SELECT business_id, ?2 FROM live_businesses WHERE slug = ?1').bind(slug, browser),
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
