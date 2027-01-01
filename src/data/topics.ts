// The pages for Google, like "Cakes in Hyderabad" ( /find/cakes-in-hyderabad ).
// A page exists only when at least 3 live shops IN that city fit. So there is never an empty or a copied page.
import type { Business } from './businesses';
import { categories } from './categories';
import { cityName } from './india';

export const leastShops = 3;

// A shop fits a topic only when the founder wrote one of these words. The categories come after them.
const byWords = [
  ['cakes', 'Cakes', 'cake cupcake brownie'],
  ['biryani', 'Biryani', 'biryani'],
  ['home-food', 'Home-cooked food', 'home-cooked tiffin meal'],
  ['sweets-and-desserts', 'Sweets and desserts', 'sweet mithai dessert'],
  ['kurtas', 'Kurtas', 'kurta kurti'],
  ['abayas-and-hijabs', 'Abayas and hijabs', 'abaya hijab'],
  ['perfumes-and-attar', 'Perfumes and attar', 'perfume attar ittar'],
  ['soaps-and-skin-care', 'Soaps and skin care', 'soap skincare serum'],
  ['gifts', 'Gifts', 'gift hamper'],
  ['nikah-shops', 'Nikah shops', 'nikah'],
  ['mehndi', 'Mehndi', 'mehndi henna'],
  ['honey-and-dates', 'Honey and dates', 'honey dates'],
  ['pickles', 'Pickles', 'pickle achar'],
].map(([slug, many, words]) => ({ slug, many, test: new RegExp(`(?<![\\p{L}])(${words.split(' ').join('|')})(e?s)?(?![\\p{L}])`, 'iu') }));

const textOf = (b: Business) => [b.name, b.line, ...b.products.map((p) => p.name), b.searchWords].join(' | ');
const topics = [
  ...byWords.map((t) => ({ slug: t.slug, many: t.many, fits: (b: Business) => t.test.test(textOf(b)) })),
  ...categories.filter((c) => c.name !== 'Other').map((c) => ({ slug: c.many.replaceAll(' ', '-'), many: c.many[0].toUpperCase() + c.many.slice(1), fits: (b: Business) => b.category === c.name })),
];

const slugOf = (city: string) => city.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export interface Found { slug: string; many: string; city: string; shops: Business[]; also: Business[] }

/** Every page that may exist now. "shops" are in the city, "also" deliver there from another city. */
export function findPages(live: Business[]): Found[] {
  const open = live.filter((b) => b.stage !== 'Idea' && !b.paused);
  const cities = new Map<string, Business[]>();
  for (const b of open) {
    const city = cityName(b.city);
    cities.set(city, [...(cities.get(city) ?? []), b]);
  }
  const pages: Found[] = [];
  for (const [city, here] of cities) {
    if (here.length < leastShops || !slugOf(city)) continue; // letters we can't put in an address
    const seen = new Set<string>(); // two topics with the very same shops would be one page twice
    for (const topic of topics) {
      const shops = here.filter(topic.fits);
      const same = shops.map((b) => b.slug).sort().join();
      if (shops.length < leastShops || seen.has(same)) continue;
      seen.add(same);
      const also = open.filter((b) => cityName(b.city) !== city && b.sellsIn === 'across India' && topic.fits(b)).slice(0, 6);
      pages.push({ slug: `${topic.slug}-in-${slugOf(city)}`, many: topic.many, city, shops, also });
    }
  }
  return pages;
}
