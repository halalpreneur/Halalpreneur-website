// What a public page knows about one business. There is no private answer in this list.
// The businesses themselves come from the database: see src/server/live.ts
import type { Rated, Rating } from './rating';

export type Colour = 'red' | 'mus' | 'pnk' | 'crm' | 'blu' | 'dee'; // clay, yellow, pink, cream, violet, green
export type WindowShape = 'arch' | 'oval' | 'plate' | 'tomb'; // the shape of the picture window
export type OrderWay = 'whatsapp' | 'website' | 'app' | 'instagram' | 'phone';

export interface Product { name: string; price: string; photo: string } // photo: an address like the ones below. Can be empty

/** Enough for a label on Home and Explore. */
export interface Business {
  slug: string; // the end of its address: /b/crumbs-by-sana
  name: string;
  founder: string;
  line: string;
  category: string;
  city: string;
  region: string; // state or country
  sellsIn: string; // my city, across India, online or outside India
  stage: string;
  story: string; // why the founder started. Can be empty
  featured: boolean; // MAS tapped "Feature it" in admin
  openToInvestors: boolean;
  supports: number; // how many browsers tapped the heart
  rated: Rated; // only ratings that MAS approved
  liveSince: string; // the day it came to the website, like 2026-12-24
  placeNo: number; // 1 = the first business that went live. Up to 50 it is "One of the first 50"
  priceFrom: number; // the lowest price in rupees. 0 = no price in rupees
  products: Product[];
  searchWords: string; // the words customers use to find it. The founder wrote them
  // Addresses of photos. Add "-big" or "-small" to get one of the two sizes. Empty = show a drawing
  photo: string;
  founderPhoto: string;
  paused: string; // '' = open. Else the day it comes back, 9999-12-31 when no day is set
}

/** Everything else, only for the page of the business. */
export interface FullBusiness extends Business {
  since: number | null;
  ratings: Rating[]; // the newest 10 that have words
  about: string;
  checkedOn: string; // the last day MAS checked it
  ticked: string[]; // what he ticked then: keys of src/data/checks.ts
  deliversTo: string;
  readyIn: string;
  payBy: string;
  returns: string;
  howToOrder: string;
  offer: string;
  proof: string; // one thing the founder is proud of
  lookingFor: string[]; // like Customers, Advice
  orderBy: OrderWay;
  orderTo: string; // the public order number or link
  links: { name: string; url: string }[];
  logo: string;
  morePhotos: string[];
}

const isFree = (b: { products: { price: string }[] }) => b.products.some((p) => /^free$/i.test(p.price));
/** For "lowest price". null = we do not know a price in rupees. */
export const sortPrice = (b: Pick<Business, 'priceFrom' | 'products'>): number | null => b.priceFrom || (isFree(b) ? 0 : null);

export function priceText(b: Business): string {
  if (b.priceFrom) return 'from ₹' + b.priceFrom.toLocaleString('en-IN');
  if (b.stage === 'Idea') return 'coming soon';
  if (isFree(b)) return 'free';
  return b.products.find((p) => /\d/.test(p.price))?.price ?? 'ask for price'; // a price like "AED 40"
}

export const firstName = (b: Pick<Business, 'founder'>) => b.founder.split(' ')[0];

// count(1, 'city', 'cities') gives "1 city". count(7, ...) gives "7 cities".
export const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
