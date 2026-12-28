// What we know about one business, and the one place where pages ask for businesses.
import { sampleBusinesses } from './sample-businesses';

export type Colour = 'red' | 'mus' | 'pnk' | 'crm' | 'blu' | 'dee'; // clay, yellow, pink, cream, violet, green
export type WindowShape = 'arch' | 'oval' | 'plate' | 'tomb'; // the shape of the picture window
export type OrderWay = 'whatsapp' | 'website' | 'app' | 'instagram' | 'phone';

export interface Business {
  slug: string; // the end of its address: /b/crumbs-by-sana
  sample?: boolean; // true = made up, only for testing
  name: string;
  founder: string;
  line: string;
  category: string;
  city: string;
  sellsIn: string;
  stage: string;
  since: number;
  checkedOn: string; // the day MAS approved it, like 2026-12-24
  supports: number; // how many people tapped "I support this"
  priceFrom: number; // 0 = no price yet
  photo: string; // empty = show a drawing instead
  photoPosition?: string;
  morePhotos?: string[];
  founderPhoto?: string;
  cutOut?: string; // a photo without background, for the big story on Home
  art: string; // the name of a drawing in src/art
  colour: Colour;
  window: WindowShape;
  showOnHome?: 'people' | 'story';
  openToInvestors: boolean;
  proof: string; // one thing the founder is proud of
  offer: string;
  howToOrder: string;
  about?: string; // a few words about the business
  story: string; // why the founder started
  lookingFor?: string[]; // like Customers, Advice
  products: { name: string; price: string }[];
  orderBy: OrderWay;
  orderTo: string; // the public order number or link
  links: { name: string; url: string }[];
  searchWords: string;
}

// How many made-up businesses we want: 0, 1, 5 or all. Set in astro.config.mjs.
declare const __SAMPLES__: string;
const five = ['crumbs-by-sana', 'zaytoon-kitchen', 'noor-threads', 'glow-ritual', 'lakdi-studio'];

// Today this gives the made-up businesses, newest first. Later it will read the
// database, and the pages will not need any change.
export function getBusinesses(): Business[] {
  const newestFirst = [...sampleBusinesses].sort((a, b) => b.checkedOn.localeCompare(a.checkedOn));
  if (__SAMPLES__ === 'all') return newestFirst;
  return newestFirst.filter((b) => five.slice(0, Number(__SAMPLES__)).includes(b.slug));
}

export function priceText(b: Business): string {
  if (b.priceFrom) return 'from ₹' + b.priceFrom.toLocaleString('en-IN');
  return b.stage === 'Idea' ? 'coming soon' : 'free';
}

export const firstName = (b: Business) => b.founder.split(' ')[0];

// count(1, 'city', 'cities') gives "1 city". count(7, ...) gives "7 cities".
export const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
